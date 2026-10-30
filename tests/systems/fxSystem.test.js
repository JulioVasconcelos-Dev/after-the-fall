'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createSandbox } = require('../helpers/sandbox');
const { createFakeScene, createFakeSprite } = require('../helpers/fakePhaser');

function setup() {
    const sandbox = createSandbox();
    sandbox.load('js/systems/FXSystem.js');
    return sandbox;
}

function createFxScene() {
    const sprites = [];
    const scene = createFakeScene();
    scene.add.sprite = (x, y, key, frame) => {
        const sprite = createFakeSprite({ x, y, textureKey: key, frame });
        sprites.push(sprite);
        return sprite;
    };
    scene.tweens.add = (config) => config;
    scene.sprites = sprites;
    return scene;
}

test('FXSystem: mapeamento de linhas de sangue possui os grupos esperados', () => {
    const sandbox = setup();
    assert.deepEqual(sandbox.evaluate('Object.keys(FXSystem.BLOOD_ROW_DATA)'), ['1', '2', '3', '5', '6', '7', '9']);
});

test('FXSystem: animacoes de sangue mapeiam ataque e morte', () => {
    const sandbox = setup();
    assert.deepEqual(sandbox.evaluate('FXSystem.BLOOD_ANIMS.attack1'), ['blood_row2']);
    assert.deepEqual(sandbox.evaluate('FXSystem.BLOOD_ANIMS.death'), ['blood_row1']);
    assert.equal(sandbox.evaluate('FXSystem.BLOOD_ANIMS.attack3.length'), 3);
});

test('FXSystem: createBloodAnimations cria todas as animacoes ausentes', () => {
    const sandbox = setup();
    const scene = createFakeScene();
    sandbox.set('__scene', scene);
    sandbox.evaluate('FXSystem.createBloodAnimations(__scene)');
    assert.equal(scene.anims._keys.size, 7);
    assert.equal(scene.anims.exists('blood_row7'), true);
});

test('FXSystem: createBloodAnimations nao duplica animacoes existentes', () => {
    const sandbox = setup();
    const scene = createFakeScene();
    scene.anims._keys.add('blood_row1');
    let criadas = 0;
    const originalCreate = scene.anims.create.bind(scene.anims);
    scene.anims.create = (config) => {
        criadas++;
        return originalCreate(config);
    };
    sandbox.set('__scene', scene);
    sandbox.evaluate('FXSystem.createBloodAnimations(__scene)');
    assert.equal(criadas, 6);
});

test('FXSystem: showBloodHit sem cena nao cria efeito', () => {
    const sandbox = setup();
    sandbox.set('__enemy', Object.assign(createFakeSprite(), { direction: 1 }));
    assert.doesNotThrow(() => sandbox.run('FXSystem.showBloodHit(__enemy, 1)'));
});

test('FXSystem: showBloodHit ignora inimigo inativo', () => {
    const sandbox = setup();
    const scene = createFxScene();
    sandbox.set('__scene', scene);
    sandbox.set('__enemy', Object.assign(createFakeSprite({ active: false }), { direction: 1 }));
    sandbox.evaluate('FXSystem.scene = __scene; FXSystem.showBloodHit(__enemy, 1)');
    assert.equal(scene.sprites.length, 0);
});

test('FXSystem: showBloodHit do primeiro golpe usa animacao vertical', () => {
    const sandbox = setup();
    const scene = createFxScene();
    sandbox.set('__scene', scene);
    sandbox.set('__enemy', Object.assign(createFakeSprite(), { direction: 1 }));
    sandbox.evaluate('FXSystem.scene = __scene; FXSystem.showBloodHit(__enemy, 1)');
    assert.equal(scene.sprites.length, 1);
    assert.equal(scene.sprites[0].anims.currentAnim.key, 'blood_row2');
});

test('FXSystem: showBloodDeath usa animacao de morte', () => {
    const sandbox = setup();
    const scene = createFxScene();
    sandbox.set('__scene', scene);
    sandbox.set('__enemy', Object.assign(createFakeSprite(), { x: 40, y: 50 }));
    sandbox.evaluate('FXSystem.scene = __scene; FXSystem.showBloodDeath(__enemy)');
    assert.equal(scene.sprites.length, 1);
    assert.equal(scene.sprites[0].anims.currentAnim.key, 'blood_row1');
});

test('FXSystem: updateDust nao cria poeira sem cena', () => {
    const sandbox = setup();
    sandbox.set('__player', createFakeSprite());
    assert.doesNotThrow(() => sandbox.run('FXSystem.updateDust(__player, 16, true, true)'));
});

test('FXSystem: updateDust nao cria poeira parado', () => {
    const sandbox = setup();
    const scene = createFxScene();
    sandbox.set('__scene', scene);
    sandbox.set('__player', createFakeSprite());
    sandbox.evaluate('FXSystem.scene = __scene; FXSystem.updateDust(__player, 16, false, true)');
    assert.equal(scene.sprites.length, 0);
});

test('FXSystem: updateDust cria poeira correndo no chao', () => {
    const sandbox = setup();
    const scene = createFxScene();
    sandbox.set('__scene', scene);
    sandbox.set('__player', createFakeSprite({ x: 100, y: 200 }));
    sandbox.evaluate('FXSystem.scene = __scene; FXSystem._lastDustTime = 0; FXSystem.updateDust(__player, 16, true, true)');
    assert.equal(scene.sprites.length, 1);
});

test('FXSystem: tamanho de sangue de morte e maior que o de hit', () => {
    const sandbox = setup();
    assert.ok(sandbox.evaluate('FXSystem.BLOOD_DEATH_SIZE.w') > sandbox.evaluate('FXSystem.BLOOD_HIT_SIZE.w'));
    assert.ok(sandbox.evaluate('FXSystem.BLOOD_DEATH_SIZE.h') > sandbox.evaluate('FXSystem.BLOOD_HIT_SIZE.h'));
});
