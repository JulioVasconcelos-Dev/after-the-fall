'use strict';

// DIAGNOSTICO / REGRESSAO — HUD por cena no Phaser 3.
//
// Semantica real do Phaser 3:
//   - O emitter global do jogo (game.events) NAO emite eventos de ciclo de vida de cena.
//   - Cada cena emite "start"/"shutdown" no proprio emitter (scene.events / scene.sys.events).
//   - NAO existe "scenestart"/"scenestop" no Phaser.
//
// A assinatura antiga (game.events.on("scenestart", ...)) nunca disparava, deixando
// sceneAllowsHud = false para sempre; por isso onActivity() (dano/ataque/Tab) retornava
// cedo e o HUD nunca aparecia.

const test = require('node:test');
const assert = require('node:assert/strict');
const { createGameSandbox } = require('../helpers/gameSandbox');

function createEmitter() {
    const listeners = new Map();
    return {
        on(event, fn) {
            if (!listeners.has(event)) listeners.set(event, []);
            listeners.get(event).push(fn);
        },
        emit(event, ...args) {
            (listeners.get(event) || []).slice().forEach((fn) => fn(...args));
        },
        listenerCount(event) {
            return (listeners.get(event) || []).length;
        }
    };
}

function createScene(key) {
    return { sys: { settings: { key } }, events: createEmitter() };
}

function createGame(scenes) {
    return {
        events: createEmitter(),
        scene: {
            scenes,
            getScenes() { return scenes; }
        }
    };
}

function createFadeState() {
    return {
        isVisible: false,
        sceneAllowsHud: false,
        forceVisible: false,
        autoHideTimer: null
    };
}

function onActivity(state) {
    if (!state.sceneAllowsHud) return;
    state.isVisible = true;
}

test('DIAGNOSTICO: assinatura antiga (game.events "scenestart") nunca dispara', () => {
    const scene = createScene('CenaJogo');
    const game = createGame([scene]);
    const state = createFadeState();

    game.events.on('scenestart', () => {
        state.sceneAllowsHud = true;
    });

    // Phaser realmente emite "start" no emitter da cena, nao no emitter global.
    scene.events.emit('start', scene.sys);

    assert.equal(
        state.sceneAllowsHud,
        false,
        'game.events nunca recebe "scenestart"; a cena nunca libera o HUD'
    );

    onActivity(state);
    assert.equal(state.isVisible, false, 'onActivity retorna cedo quando sceneAllowsHud e false');
});

test('DIAGNOSTICO: Phaser nao possui os eventos "scenestart"/"scenestop"', () => {
    const known = [
        'boot', 'start', 'ready', 'create', 'shutdown', 'destroy',
        'pause', 'resume', 'sleep', 'wake', 'transition_init',
        'transition_start', 'transition_complete', 'transition_out',
        'transition_wake', 'pre_update', 'update', 'post_update',
        'pre_render', 'render'
    ];
    assert.ok(known.includes('start'));
    assert.ok(known.includes('shutdown'));
    assert.ok(!known.includes('scenestart'));
    assert.ok(!known.includes('scenestop'));
});

test('DIAGNOSTICO: assinar no emitter da cena com "start"/"shutdown" funciona', () => {
    const sceneA = createScene('CenaLoading');
    const sceneB = createScene('CenaJogo');
    const game = createGame([sceneA, sceneB]);
    const state = createFadeState();

    const gameplayScenes = new Set(['CenaJogo', 'Fase2Scene', 'Fase3Scene']);
    const isGameplay = (key) => gameplayScenes.has(key);

    game.scene.scenes.forEach((scene) => {
        scene.events.on('start', () => {
            state.sceneAllowsHud = isGameplay(scene.sys.settings.key);
            if (state.sceneAllowsHud) onActivity(state);
        });
        scene.events.on('shutdown', () => {
            state.sceneAllowsHud = false;
            state.isVisible = false;
        });
    });

    sceneA.events.emit('start', sceneA.sys);
    assert.equal(state.sceneAllowsHud, false, 'cena de loading nao libera HUD');
    assert.equal(state.isVisible, false);

    sceneB.events.emit('start', sceneB.sys);
    assert.equal(state.sceneAllowsHud, true, 'cena de gameplay libera HUD');
    assert.equal(state.isVisible, true, 'HUD aparece ao entrar na gameplay');

    sceneB.events.emit('shutdown', sceneB.sys);
    assert.equal(state.sceneAllowsHud, false);
    assert.equal(state.isVisible, false);
});

test('main.js usa a assinatura valida de eventos de cena', () => {
    const fs = require('node:fs');
    const path = require('node:path');
    const source = fs.readFileSync(
        path.join(__dirname, '..', '..', 'js', 'main.js'),
        'utf8'
    );
    // Nao deve mais registrar eventos inexistentes no emitter global do jogo.
    assert.ok(
        !source.includes('game.events.on("scenestart"'),
        'main.js nao deve registrar "scenestart" no emitter global'
    );
    assert.ok(
        !source.includes('game.events.on("scenestop"'),
        'main.js nao deve registrar "scenestop" no emitter global'
    );
    // Deve escutar start/shutdown no emitter de cada cena.
    assert.ok(
        source.includes('scene.events.on("start"'),
        'main.js deve escutar "start" em scene.events'
    );
    assert.ok(
        source.includes('scene.events.on("shutdown"'),
        'main.js deve escutar "shutdown" em scene.events'
    );
    assert.ok(
        source.includes('_attachHudSceneListeners'),
        'main.js deve anexar os listeners de cena no ready do jogo'
    );
});

test('INTEGRACAO: start de gameplay envia fadeIn; saida envia fadeOut', () => {
    const sandbox = createGameSandbox();

    // Evita timers reais de auto-hide durante o teste.
    sandbox.run('setTimeout = () => 0; clearTimeout = () => {};');

    // Iframe fake que captura os comandos de fade.
    sandbox.run(`
        var __hudCommands = [];
        var __iframe = document.createElement('iframe');
        __iframe.contentWindow = {
            hudFadeCommand: function (cmd, data) { __hudCommands.push({ cmd: cmd, data: data }); }
        };
        document._set('hud-jogo', __iframe);
    `);

    // Emitters fieis: eventos ficam no emitter da cena.
    sandbox.run(`
        function __makeEmitter() {
            var map = {};
            return {
                on: function (evt, fn) { (map[evt] = map[evt] || []).push(fn); },
                emit: function (evt) {
                    var args = Array.prototype.slice.call(arguments, 1);
                    (map[evt] || []).forEach(function (fn) { fn.apply(null, args); });
                }
            };
        }
        var __loading = { sys: { settings: { key: 'CenaLoading' } }, events: __makeEmitter() };
        var __jogo = { sys: { settings: { key: 'CenaJogo' } }, events: __makeEmitter() };
        game.scene.scenes = [__loading, __jogo];
        game.scene.getScenes = function () { return [__loading]; };
    `);

    sandbox.run('_attachHudSceneListeners(); _markIframeReady();');

    // Sync inicial: CenaLoading ativa -> HUD bloqueado e oculto.
    assert.equal(sandbox.evaluate('_hudFadeState.sceneAllowsHud'), false);
    assert.equal(sandbox.evaluate('_hudFadeState.isVisible'), false);

    // Entra na gameplay.
    sandbox.run('game.scene.getScenes = function () { return [__jogo]; }; __jogo.events.emit("start", __jogo.sys);');
    assert.equal(sandbox.evaluate('_hudFadeState.sceneAllowsHud'), true, 'gameplay libera HUD');
    assert.equal(sandbox.evaluate('_hudFadeState.isVisible'), true, 'HUD fica visivel');

    let commands = sandbox.evaluate('__hudCommands');
    assert.equal(commands[commands.length - 1].cmd, 'fadeIn', 'deve enviar fadeIn ao iframe');

    // Saida da gameplay para uma cena nao-gameplay.
    sandbox.run('game.scene.getScenes = function () { return [__loading]; }; __jogo.events.emit("shutdown", __jogo.sys);');
    assert.equal(sandbox.evaluate('_hudFadeState.sceneAllowsHud'), false, 'saida bloqueia HUD');

    commands = sandbox.evaluate('__hudCommands');
    assert.equal(commands[commands.length - 1].cmd, 'fadeOut', 'deve enviar fadeOut ao iframe');
});

test('HUD: fadeIn enviado antes do iframe pronto e reenviado no load', () => {
    const sandbox = createGameSandbox();

    sandbox.run('setTimeout = () => 0; clearTimeout = () => {};');
    sandbox.run(`
        var __hudCommands = [];
        var __iframe = document.createElement('iframe');
        __iframe.contentWindow = {
            hudFadeCommand: function (cmd, data) { __hudCommands.push({ cmd: cmd, data: data }); }
        };
        document._set('hud-jogo', __iframe);
    `);

    assert.equal(sandbox.evaluate('_hudIframeReady'), false);

    sandbox.run('_hudFadeSetVisible(true, true)');
    assert.equal(sandbox.evaluate('__hudCommands.length'), 0);
    assert.equal(sandbox.evaluate('_pendingHudFadeCommands.length'), 1);

    sandbox.run('_markIframeReady()');
    const commands = sandbox.evaluate('__hudCommands');
    assert.equal(commands.length, 1);
    assert.equal(commands[0].cmd, 'fadeIn');
    assert.equal(sandbox.evaluate('_pendingHudFadeCommands.length'), 0);

    sandbox.run('_hudFadeSetVisible(true)');
    assert.equal(sandbox.evaluate('__hudCommands.length'), 1);
});

test('HUD: main.js possui uma unica implementacao de _hudFadeSend', () => {
    const fs = require('node:fs');
    const path = require('node:path');
    const source = fs.readFileSync(
        path.join(__dirname, '..', '..', 'js', 'main.js'),
        'utf8'
    );
    assert.equal((source.match(/function _hudFadeSend/g) || []).length, 1);
});
