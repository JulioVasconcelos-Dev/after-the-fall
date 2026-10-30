'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createSandbox } = require('../helpers/sandbox');
const { createFakeScene, createFakeSprite } = require('../helpers/fakePhaser');

function setup() {
    const sandbox = createSandbox();
    sandbox.load('js/systems/SoulOrbManager.js');
    return sandbox;
}

test('SoulOrbManager: configuracao base de almas por orb', () => {
    const sandbox = setup();
    assert.equal(sandbox.evaluate('SOUL_ORB_CONFIG.soulsPerOrb'), 10);
    assert.equal(sandbox.evaluate('SOUL_ORB_CONFIG.maxActiveOrbs'), 40);
    assert.equal(sandbox.evaluate('SOUL_ORB_CONFIG.collectDistance'), 35);
});

test('SoulOrbManager: spawn nao cria orbs em cena inativa', () => {
    const sandbox = setup();
    const scene = createFakeScene({ sys: { isActive: () => false } });
    sandbox.set('__scene', scene);
    sandbox.evaluate('spawnSoulOrbs(__scene, 0, 0, 50)');
    assert.equal(sandbox.evaluate('_soulOrbs.length'), 0);
});

test('SoulOrbManager: quantidade de orbs usa divisao por dez', () => {
    const sandbox = setup();
    sandbox.set('__scene', createFakeScene());
    sandbox.evaluate('spawnSoulOrbs(__scene, 0, 0, 25)');
    assert.equal(sandbox.evaluate('_soulOrbs.length'), 2);
});

test('SoulOrbManager: pelo menos um orb e criado para poucas almas', () => {
    const sandbox = setup();
    sandbox.set('__scene', createFakeScene());
    sandbox.evaluate('spawnSoulOrbs(__scene, 0, 0, 3)');
    assert.equal(sandbox.evaluate('_soulOrbs.length'), 1);
});

test('SoulOrbManager: sobras de almas vao para o ultimo orb', () => {
    const sandbox = setup();
    sandbox.set('__scene', createFakeScene());
    sandbox.evaluate('spawnSoulOrbs(__scene, 0, 0, 25)');
    assert.equal(sandbox.evaluate('_soulOrbs[0].soulValue'), 10);
    assert.equal(sandbox.evaluate('_soulOrbs[1].soulValue'), 15);
});

test('SoulOrbManager: limite de orbs ativos e respeitado', () => {
    const sandbox = setup();
    sandbox.set('__scene', createFakeScene());
    sandbox.evaluate('_soulOrbs = new Array(40).fill({}); spawnSoulOrbs(__scene, 0, 0, 100)');
    assert.equal(sandbox.evaluate('_soulOrbs.length'), 40);
});

test('SoulOrbManager: clearAllSoulOrbs destroi todos e limpa lista', () => {
    const sandbox = setup();
    const orbs = [createFakeSprite(), createFakeSprite()];
    sandbox.set('__orbs', orbs);
    sandbox.evaluate('_soulOrbs = __orbs; clearAllSoulOrbs()');
    assert.equal(sandbox.evaluate('_soulOrbs.length'), 0);
    assert.equal(orbs[0].active, false);
    assert.equal(orbs[1].active, false);
});

test('SoulOrbManager: update nao falha sem player', () => {
    const sandbox = setup();
    sandbox.set('player', null);
    sandbox.set('__orb', createFakeSprite());
    const scene = createFakeScene();
    sandbox.set('__scene', scene);
    sandbox.evaluate('_soulOrbs = [__orb]; updateSoulOrbs(__scene, 16)');
    assert.equal(sandbox.evaluate('_soulOrbs.length'), 1);
});

test('SoulOrbManager: collectSoulOrb soma almas e marca coletado', () => {
    const sandbox = setup();
    const orb = Object.assign(createFakeSprite(), { soulValue: 15, collected: false });
    let almas = 0;
    sandbox.set('__orb', orb);
    sandbox.set('__scene', createFakeScene());
    sandbox.set('adicionarAlmas', (value) => {
        almas += value;
    });
    sandbox.evaluate('_soulOrbs = [__orb]; collectSoulOrb(__scene, __orb, 0)');
    assert.equal(almas, 15);
    assert.equal(orb.collected, true);
});

test('SoulOrbManager: createSoulOrbTexture nao recria textura existente', () => {
    const sandbox = setup();
    let criou = false;
    const scene = createFakeScene();
    scene.textures.exists = () => true;
    scene.textures.createCanvas = () => {
        criou = true;
        return { getContext: () => ({}), refresh() {} };
    };
    sandbox.set('__scene', scene);
    sandbox.evaluate('createSoulOrbTexture(__scene)');
    assert.equal(criou, false);
});
