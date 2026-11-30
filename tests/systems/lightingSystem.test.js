'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createSandbox } = require('../helpers/sandbox');
const { createFakeScene, createFakeSprite } = require('../helpers/fakePhaser');

function setup() {
    const sandbox = createSandbox();
    sandbox.load('js/systems/LightingSystem.js');
    return sandbox;
}

test('LightingSystem: configuracao base de escuridao e resolucao', () => {
    const sandbox = setup();
    assert.equal(sandbox.evaluate('LIGHTING_CONFIG.darkness'), 0.1);
    assert.equal(sandbox.evaluate('LIGHTING_CONFIG.resolutionDivisor'), 2);
    assert.equal(sandbox.evaluate('LIGHTING_CONFIG.overlayDepth'), 80);
    assert.equal(sandbox.evaluate('LIGHTING_CONFIG.glowDepth'), 81);
});

test('LightingSystem: init cria render texture em baixa resolucao', () => {
    const sandbox = setup();
    const scene = createFakeScene();
    sandbox.set('__scene', scene);
    sandbox.evaluate('LightingSystem.init(__scene)');

    assert.equal(sandbox.evaluate('LightingSystem._state.rt.width'), 640);
    assert.equal(sandbox.evaluate('LightingSystem._state.rt.height'), 360);
    assert.equal(sandbox.evaluate('LightingSystem._state.rt.scaleX'), 2);
    assert.equal(sandbox.evaluate('LightingSystem._state.rt.alpha'), 0.1);
    assert.equal(sandbox.evaluate('LightingSystem._state.rt.depth'), 80);
    assert.equal(sandbox.evaluate('LightingSystem._state.rt.texture.filterMode'), 1);
});

test('LightingSystem: init aceita escuridao e divisor customizados', () => {
    const sandbox = setup();
    const scene = createFakeScene();
    sandbox.set('__scene', scene);
    sandbox.evaluate('LightingSystem.init(__scene, { darkness: 0.3, resolutionDivisor: 4 })');

    assert.equal(sandbox.evaluate('LightingSystem._state.rt.width'), 320);
    assert.equal(sandbox.evaluate('LightingSystem._state.rt.height'), 180);
    assert.equal(sandbox.evaluate('LightingSystem._state.rt.alpha'), 0.3);
});

test('LightingSystem: update sem init nao lanca erro', () => {
    const sandbox = setup();
    sandbox.set('__scene', createFakeScene());
    assert.doesNotThrow(() => sandbox.evaluate('LightingSystem.update(__scene, 16)'));
});

test('LightingSystem: mobile nao cria overlay escuro', () => {
    const sandbox = setup();
    sandbox.run('var jogoUsaControlesMobile = function () { return true; };');
    sandbox.set('__scene', createFakeScene());

    assert.equal(sandbox.evaluate('LightingSystem.init(__scene)'), null);
    assert.equal(sandbox.evaluate('LightingSystem._state'), null);
});

test('LightingSystem: Canvas renderer nao cria overlay escuro', () => {
    const sandbox = setup();
    sandbox.set('Phaser', { WEBGL: 2, Textures: { FilterMode: { LINEAR: 0, NEAREST: 1 } } });
    sandbox.set('game', { renderer: { type: 1 } });
    sandbox.set('__scene', createFakeScene());

    assert.equal(sandbox.evaluate('LightingSystem.init(__scene)'), null);
    assert.equal(sandbox.evaluate('LightingSystem._state'), null);
});

test('LightingSystem: luz visivel e desenhada na render texture', () => {
    const sandbox = setup();
    const scene = createFakeScene();
    sandbox.set('__scene', scene);
    sandbox.evaluate('LightingSystem.init(__scene)');
    sandbox.set('__light', { x: 200, y: 200, radius: 100, color: 0xffcc44, intensity: 1 });
    sandbox.evaluate('LightingSystem.addLight(__light); LightingSystem.update(__scene, 16)');

    assert.equal(sandbox.evaluate('LightingSystem._state.rt.fillCalls'), 1);
    assert.equal(sandbox.evaluate('LightingSystem._state.rt.eraseCalls'), 1);
    assert.equal(sandbox.evaluate('LightingSystem._state.activeLights'), 1);
    assert.equal(sandbox.evaluate('LightingSystem._state.glowSprites.length'), 1);
    assert.equal(sandbox.evaluate('LightingSystem._state.glowSprites[0].tint'), 0xffcc44);
});

test('LightingSystem: luz fora da camera e ignorada', () => {
    const sandbox = setup();
    const scene = createFakeScene();
    sandbox.set('__scene', scene);
    sandbox.evaluate('LightingSystem.init(__scene)');
    sandbox.set('__light', { x: -5000, y: 200, radius: 100 });
    sandbox.evaluate('LightingSystem.addLight(__light); LightingSystem.update(__scene, 16)');

    assert.equal(sandbox.evaluate('LightingSystem._state.rt.eraseCalls'), 0);
    assert.equal(sandbox.evaluate('LightingSystem._state.activeLights'), 0);
});

test('LightingSystem: posicao da luz respeita scroll da camera e divisor', () => {
    const sandbox = setup();
    const scene = createFakeScene();
    scene.cameras.main.scrollX = 100;
    scene.cameras.main.scrollY = 40;
    sandbox.set('__scene', scene);
    sandbox.evaluate('LightingSystem.init(__scene)');
    sandbox.set('__light', { x: 300, y: 240, radius: 80 });
    sandbox.evaluate('LightingSystem.addLight(__light); LightingSystem.update(__scene, 16)');

    assert.equal(sandbox.evaluate('LightingSystem._state.stamp.x'), 100);
    assert.equal(sandbox.evaluate('LightingSystem._state.stamp.y'), 100);
});

test('LightingSystem: fonte com varios itens cria um brilho por item ativo', () => {
    const sandbox = setup();
    const scene = createFakeScene();
    sandbox.set('__scene', scene);
    sandbox.evaluate('LightingSystem.init(__scene)');

    const orbA = createFakeSprite({ x: 100, y: 100 });
    const orbB = createFakeSprite({ x: 300, y: 100 });
    const orbC = createFakeSprite({ x: 500, y: 100 });
    orbC.collected = true;
    sandbox.set('__items', [orbA, orbB, orbC]);
    sandbox.evaluate(`
        LightingSystem.addSource({
            id: "almas",
            color: 0x9b59b6,
            radius: 90,
            intensity: 0.55,
            getItems: function() { return __items; }
        });
        LightingSystem.update(__scene, 16);
    `);

    assert.equal(sandbox.evaluate('LightingSystem._state.rt.eraseCalls'), 2);
    assert.equal(sandbox.evaluate('LightingSystem._state.glowSprites.length'), 2);
    assert.equal(sandbox.evaluate('LightingSystem._state.glowSprites[0].tint'), 0x9b59b6);
});

test('LightingSystem: itens inativos e invisiveis sao ignorados', () => {
    const sandbox = setup();
    const scene = createFakeScene();
    sandbox.set('__scene', scene);
    sandbox.evaluate('LightingSystem.init(__scene)');
    sandbox.set('__items', [
        createFakeSprite({ x: 100, y: 100, active: false }),
        createFakeSprite({ x: 300, y: 100, visible: false }),
        createFakeSprite({ x: 500, y: 100 })
    ]);
    sandbox.evaluate(`
        LightingSystem.addSource({ id: "teste", getItems: function() { return __items; } });
        LightingSystem.update(__scene, 16);
    `);

    assert.equal(sandbox.evaluate('LightingSystem._state.rt.eraseCalls'), 1);
});

test('LightingSystem: raio padrao e usado quando a luz nao informa raio', () => {
    const sandbox = setup();
    const scene = createFakeScene();
    sandbox.set('__scene', scene);
    sandbox.evaluate('LightingSystem.init(__scene)');
    sandbox.set('__light', { x: 200, y: 200 });
    sandbox.evaluate('LightingSystem.addLight(__light); LightingSystem.update(__scene, 16)');

    const esperado = (120 * 2.2) / 128;
    const escala = sandbox.evaluate('LightingSystem._state.glowSprites[0].scaleX');
    assert.ok(Math.abs(escala - esperado) < 0.0001);
});

test('LightingSystem: shutdown destroi estado e limpa luzes', () => {
    const sandbox = setup();
    const scene = createFakeScene();
    sandbox.set('__scene', scene);
    sandbox.evaluate('LightingSystem.init(__scene)');
    sandbox.set('__light', { x: 200, y: 200 });
    sandbox.evaluate('LightingSystem.addLight(__light); LightingSystem.shutdown(__scene)');

    assert.equal(sandbox.evaluate('LightingSystem._state'), null);
});

test('LightingSystem: chaves de fade usadas pelas luzes do player existem', () => {
    const sandbox = setup();
    const chaves = ['attack', 'defenseIn', 'defenseOut', 'doubleJump', 'cruz'];

    chaves.forEach((chave) => {
        const config = sandbox.evaluate(`LIGHTING_CONFIG.fade["${chave}"]`);
        assert.ok(config, `fade ausente para ${chave}`);
        assert.equal(typeof config.fadeInMs, 'number');
        assert.equal(typeof config.fadeOutMs, 'number');
    });
});

test('LightingSystem: fade in e fade out aplicam intensidade e removem a luz', () => {
    const sandbox = setup();
    const scene = createFakeScene();
    sandbox.set('__scene', scene);
    sandbox.evaluate('LightingSystem.init(__scene)');
    sandbox.set('__items', [{
        x: 200,
        y: 200,
        lightId: 'teste_fade',
        fadeConfig: 'attack',
        intensity: 1,
        glowAlpha: 0.5
    }]);
    sandbox.run(`
        LightingSystem.addSource({ id: "teste_fade", getItems: function() { return __items; } });
        LightingSystem.update(__scene, 30);
        LightingSystem.update(__scene, 30);
    `);

    assert.equal(sandbox.evaluate('LightingSystem._state.activeLights'), 1);
    const alphaCheio = sandbox.evaluate('LightingSystem._state.glowSprites[0].alpha');
    assert.ok(alphaCheio > 0.45, `alpha cheio esperado ~0.5, obtido ${alphaCheio}`);

    sandbox.run('__items = []; LightingSystem.update(__scene, 0)');
    assert.equal(sandbox.evaluate('LightingSystem._state.activeLights'), 1);

    sandbox.run('LightingSystem.update(__scene, 90)');
    const alphaMeio = sandbox.evaluate('LightingSystem._state.glowSprites[0].alpha');
    assert.ok(alphaMeio > 0 && alphaMeio < alphaCheio, `alpha intermediario esperado, obtido ${alphaMeio}`);

    sandbox.run('LightingSystem.update(__scene, 100)');
    assert.equal(sandbox.evaluate('LightingSystem._state.activeLights'), 0);
    assert.equal(sandbox.evaluate('LightingSystem._lightTrackers.size'), 0);
});

test('LightingSystem: fadeConfig invalido nao cria tracker', () => {
    const sandbox = setup();
    const scene = createFakeScene();
    sandbox.set('__scene', scene);
    sandbox.evaluate('LightingSystem.init(__scene)');
    sandbox.set('__light', {
        x: 200,
        y: 200,
        lightId: 'sem_fade',
        fadeConfig: 'inexistente'
    });
    sandbox.evaluate('LightingSystem.addLight(__light); LightingSystem.update(__scene, 16)');

    assert.equal(sandbox.evaluate('LightingSystem._lightTrackers.size'), 0);
    assert.equal(sandbox.evaluate('LightingSystem._state.activeLights'), 1);
});
