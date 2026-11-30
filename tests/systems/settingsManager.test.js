'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createSandbox } = require('../helpers/sandbox');
const { createElement } = require('../helpers/fakeDom');

function setup(seed = {}) {
    const sandbox = createSandbox({ localStorage: seed });
    sandbox.load('js/systems/SettingsManager.js');
    return sandbox;
}

test('SettingsManager: get usa valor padrao quando nao ha save', () => {
    const sandbox = setup();
    assert.equal(sandbox.evaluate('SettingsManager.get("volume")'), 0.7);
    assert.equal(sandbox.evaluate('SettingsManager.get("showFps")'), false);
});

test('SettingsManager: get retorna padrao para chave desconhecida', () => {
    const sandbox = setup();
    assert.equal(sandbox.evaluate('SettingsManager.get("inexistente")'), undefined);
});

test('SettingsManager: get le valor persistido', () => {
    const sandbox = setup({ atf_settings: JSON.stringify({ volume: 0.25 }) });
    assert.equal(sandbox.evaluate('SettingsManager.get("volume")'), 0.25);
});

test('SettingsManager: getAll mistura padroes com save', () => {
    const sandbox = setup({ atf_settings: JSON.stringify({ showFps: true }) });
    const all = sandbox.evaluate('SettingsManager.getAll()');
    assert.equal(all.volume, 0.7);
    assert.equal(all.fullscreen, true);
    assert.equal(all.showFps, true);
});

test('SettingsManager: set persiste configuracao', () => {
    const sandbox = setup();
    sandbox.evaluate('SettingsManager.set("volume", 0.4)');
    const saved = JSON.parse(sandbox.localStorage.getItem('atf_settings'));
    assert.equal(saved.volume, 0.4);
});

test('SettingsManager: onChange recebe chave e valor', () => {
    const sandbox = setup();
    sandbox.evaluate('__recebido = null; SettingsManager.onChange((k, v) => { __recebido = [k, v]; }); SettingsManager.set("showFps", true)');
    assert.deepEqual(sandbox.evaluate('__recebido'), ['showFps', true]);
});

test('SettingsManager: erro em listener nao interrompe outros listeners', () => {
    const sandbox = setup();
    sandbox.evaluate(`
        __contador = 0;
        SettingsManager.onChange(() => { throw new Error("falhou"); });
        SettingsManager.onChange(() => { __contador++; });
        SettingsManager.set("volume", 0.2);
    `);
    assert.equal(sandbox.evaluate('__contador'), 1);
});

test('SettingsManager: brightness padrao nao cria filtro CSS', () => {
    const sandbox = setup();
    const canvas = createElement('canvas');
    sandbox.document._set('game-canvas', canvas);

    sandbox.evaluate('SettingsManager._applyBrightness()');
    assert.equal(canvas.style.filter, 'none');

    sandbox.evaluate('SettingsManager.setBrightness(0.8)');
    assert.equal(canvas.style.filter, 'brightness(0.8)');
});

test('SettingsManager: setVolume limita valor abaixo de zero', () => {
    const sandbox = setup();
    sandbox.evaluate('SettingsManager.setVolume(-3)');
    assert.equal(sandbox.evaluate('SettingsManager.get("volume")'), 0);
});

test('SettingsManager: setVolume limita valor acima de um', () => {
    const sandbox = setup();
    sandbox.evaluate('SettingsManager.setVolume(4)');
    assert.equal(sandbox.evaluate('SettingsManager.get("volume")'), 1);
});

test('SettingsManager: setVolume atualiza volume do jogo e audio do menu', () => {
    const sandbox = setup();
    const menuAudio = createElement('audio');
    sandbox.document._set('som-hover-menu', menuAudio);
    sandbox.set('game', { sound: { volume: 1 } });
    sandbox.evaluate('SettingsManager.setVolume(0.5)');
    assert.equal(sandbox.evaluate('game.sound.volume'), 0.5);
    assert.equal(menuAudio.volume, 0.05);
});

test('SettingsManager: applyShowFps notifica toggle global', () => {
    const sandbox = setup();
    let recebido = null;
    sandbox.window.toggleFpsDisplay = (value) => {
        recebido = value;
    };
    sandbox.evaluate('SettingsManager.applyShowFps(true)');
    assert.equal(recebido, true);
    assert.equal(sandbox.evaluate('SettingsManager.get("showFps")'), true);
});

test('SettingsManager: applyAll aplica volume e fps', () => {
    const sandbox = setup({ atf_settings: JSON.stringify({ volume: 0.3, showFps: true }) });
    sandbox.set('game', { sound: { volume: 1 } });
    let fpsRecebido = null;
    sandbox.window.toggleFpsDisplay = (value) => {
        fpsRecebido = value;
    };
    sandbox.evaluate('SettingsManager.applyAll()');
    assert.equal(sandbox.evaluate('game.sound.volume'), 0.3);
    assert.equal(fpsRecebido, true);
});

test('SettingsManager: applyFullscreen ativa fullscreen do navegador', () => {
    const sandbox = setup();
    let pediuFullscreen = false;
    sandbox.document.documentElement.requestFullscreen = () => {
        pediuFullscreen = true;
        return Promise.resolve();
    };
    sandbox.evaluate('SettingsManager.applyFullscreen(true)');
    assert.equal(pediuFullscreen, true);
    assert.equal(sandbox.evaluate('SettingsManager.get("fullscreen")'), true);
});

test('SettingsManager: applyFullscreen desativa quando esta em fullscreen', () => {
    const sandbox = setup();
    let saiuFullscreen = false;
    sandbox.document.fullscreenElement = {};
    sandbox.document.exitFullscreen = () => {
        saiuFullscreen = true;
        return Promise.resolve();
    };
    sandbox.evaluate('SettingsManager.applyFullscreen(false)');
    assert.equal(saiuFullscreen, true);
    assert.equal(sandbox.evaluate('SettingsManager.get("fullscreen")'), false);
});

test('SettingsManager: migra volume legado para masterVolume', () => {
    const sandbox = setup({ atf_settings: JSON.stringify({ volume: 0.35 }) });
    assert.equal(sandbox.evaluate('SettingsManager.get("masterVolume")'), 0.35);
    assert.equal(sandbox.evaluate('SettingsManager.get("volume")'), 0.35);
});

test('SettingsManager: setMasterVolume mantem alias volume sincronizado', () => {
    const sandbox = setup();
    sandbox.evaluate('SettingsManager.setMasterVolume(0.42)');
    assert.equal(sandbox.evaluate('SettingsManager.get("volume")'), 0.42);
});

test('SettingsManager: valores invalidos caem no padrao', () => {
    const sandbox = setup({ atf_settings: JSON.stringify({ musicVolume: 'abc', brightness: 99, showFps: 'sim' }) });
    assert.equal(sandbox.evaluate('SettingsManager.get("musicVolume")'), 0.7);
    assert.equal(sandbox.evaluate('SettingsManager.get("brightness")'), 1.5);
    assert.equal(sandbox.evaluate('SettingsManager.get("showFps")'), true);
});

test('SettingsManager: reduceMotion inicia desligado e persiste', () => {
    const sandbox = setup();
    assert.equal(sandbox.evaluate('SettingsManager.get("reduceMotion")'), false);
    sandbox.evaluate('SettingsManager.setReduceMotion(true)');
    assert.equal(sandbox.evaluate('SettingsManager.get("reduceMotion")'), true);
});

test('SettingsManager: applyShake respeita screenShake desligado', () => {
    const sandbox = setup();
    const camera = { calls: 0, shake() { this.calls++; } };
    sandbox.set('__cam', camera);
    sandbox.evaluate('SettingsManager.setScreenShake(false); SettingsManager.applyShake(__cam, 100, 0.01)');
    assert.equal(camera.calls, 0);
});

test('SettingsManager: applyShake respeita reduceMotion ligado', () => {
    const sandbox = setup();
    const camera = { calls: 0, shake() { this.calls++; } };
    sandbox.set('__cam', camera);
    sandbox.evaluate('SettingsManager.setScreenShake(true); SettingsManager.setReduceMotion(true); SettingsManager.applyShake(__cam, 100, 0.01)');
    assert.equal(camera.calls, 0);
});

test('SettingsManager: applyShake aplica quando permitido', () => {
    const sandbox = setup();
    const camera = { calls: 0, shake() { this.calls++; } };
    sandbox.set('__cam', camera);
    sandbox.evaluate('SettingsManager.setScreenShake(true); SettingsManager.setReduceMotion(false); SettingsManager.applyShake(__cam, 100, 0.01)');
    assert.equal(camera.calls, 1);
});

test('SettingsManager: offChange remove listener', () => {
    const sandbox = setup();
    sandbox.evaluate(`
        __contador = 0;
        const unsubscribe = SettingsManager.onChange(() => { __contador++; });
        unsubscribe();
        SettingsManager.set('showFps', true);
    `);
    assert.equal(sandbox.evaluate('__contador'), 0);
});

test('SettingsManager: resetDefaults restaura valores padrao', () => {
    const sandbox = setup();
    sandbox.evaluate('SettingsManager.setMasterVolume(0.1); SettingsManager.setScreenShake(false); SettingsManager.resetDefaults()');
    assert.equal(sandbox.evaluate('SettingsManager.get("masterVolume")'), 0.7);
    assert.equal(sandbox.evaluate('SettingsManager.get("screenShake")'), true);
});
