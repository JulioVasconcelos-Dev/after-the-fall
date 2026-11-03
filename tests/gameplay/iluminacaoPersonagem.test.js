'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createSandbox } = require('../helpers/sandbox');

function setup() {
    const sandbox = createSandbox();
    sandbox.load('js/systems/LightingSystem.js');
    return sandbox;
}

function playerState(overrides = {}) {
    return Object.assign({
        x: 500,
        y: 400,
        direction: 1,
        comboStep: 0,
        attacking: false,
        defending: false,
        defendingRelease: false,
        jumpCount: 0,
        onGround: true
    }, overrides);
}

test('Iluminacao: player parado nao emite luz', () => {
    const sandbox = setup();
    sandbox.set('__state', playerState());
    assert.equal(sandbox.evaluate('computePlayerLights(__state).length'), 0);
});

test('Iluminacao: ataque 1 acende a frente do player', () => {
    const sandbox = setup();
    sandbox.set('__state', playerState({ attacking: true, comboStep: 1 }));
    const lights = sandbox.evaluate('computePlayerLights(__state)');

    assert.equal(lights.length, 1);
    assert.equal(lights[0].color, 0xffcc44);
    assert.equal(lights[0].radius, 140);
    assert.ok(lights[0].x > 500);
    assert.equal(lights[0].y, 400);
});

test('Iluminacao: ataque 1 acompanha a direcao do player', () => {
    const sandbox = setup();
    sandbox.set('__state', playerState({ attacking: true, comboStep: 1, direction: -1 }));
    const lights = sandbox.evaluate('computePlayerLights(__state)');

    assert.ok(lights[0].x < 500);
});

test('Iluminacao: ataque 2 acende a frente mais acima', () => {
    const sandbox = setup();
    sandbox.set('__state', playerState({ attacking: true, comboStep: 2 }));
    const lights = sandbox.evaluate('computePlayerLights(__state)');

    assert.equal(lights.length, 1);
    assert.ok(lights[0].x > 500);
    assert.ok(lights[0].y < 400);
});

test('Iluminacao: ataque 3 comeca apenas com a luz da frente', () => {
    const sandbox = setup();
    sandbox.set('__state', playerState({ attacking: true, comboStep: 3, time: 1000, attackStartTime: 1000 }));
    const lights = sandbox.evaluate('computePlayerLights(__state)');

    assert.equal(lights.length, 1);
    assert.equal(lights[0].id, "sword_3_front");
    assert.ok(lights[0].x > 500);
});

test('Iluminacao: ataque 3 acende traseira apos 300ms', () => {
    const sandbox = setup();
    sandbox.set('__state', playerState({ attacking: true, comboStep: 3, time: 1500, attackStartTime: 1000 }));
    const lights = sandbox.evaluate('computePlayerLights(__state)');

    assert.equal(lights.length, 2);
    const ids = lights.map((l) => l.id);
    assert.ok(ids.includes("sword_3_front"));
    assert.ok(ids.includes("sword_3_rear"));
    const xs = lights.map((l) => l.x);
    assert.ok(xs.some((x) => x > 500));
    assert.ok(xs.some((x) => x < 500));
});

test('Iluminacao: ataque 3 inverte frente e traseira ao olhar para a esquerda', () => {
    const sandbox = setup();
    sandbox.set('__state', playerState({ attacking: true, comboStep: 3, direction: -1, time: 1500, attackStartTime: 1000 }));
    const lights = sandbox.evaluate('computePlayerLights(__state)');

    const frente = lights.find((l) => l.id === "sword_3_front");
    const traseira = lights.find((l) => l.id === "sword_3_rear");
    assert.ok(frente);
    assert.ok(traseira);
    assert.ok(frente.x < 500);
    assert.ok(traseira.x > 500);
});

test('Iluminacao: defesa emite luz dourada', () => {
    const sandbox = setup();
    sandbox.set('__state', playerState({ defending: true }));
    const lights = sandbox.evaluate('computePlayerLights(__state)');

    assert.equal(lights.length, 1);
    assert.equal(lights[0].color, 0xffcc44);
    assert.equal(lights[0].radius, 130);
    assert.ok(lights[0].y < 400);
});

test('Iluminacao: release da defesa mantem a luz', () => {
    const sandbox = setup();
    sandbox.set('__state', playerState({ defendingRelease: true }));
    assert.equal(sandbox.evaluate('computePlayerLights(__state).length'), 1);
});

test('Iluminacao: pulo duplo no ar emite luz dourada', () => {
    const sandbox = setup();
    sandbox.set('__state', playerState({ jumpCount: 2, onGround: false }));
    const lights = sandbox.evaluate('computePlayerLights(__state)');

    assert.equal(lights.length, 1);
    assert.equal(lights[0].color, 0xffcc44);
    assert.equal(lights[0].radius, 130);
});

test('Iluminacao: segundo pulo no chao nao emite luz', () => {
    const sandbox = setup();
    sandbox.set('__state', playerState({ jumpCount: 2, onGround: true }));
    assert.equal(sandbox.evaluate('computePlayerLights(__state).length'), 0);
});

test('Iluminacao: configuracao da alma e roxa e suave', () => {
    const sandbox = setup();
    assert.equal(sandbox.evaluate('LIGHTING_CONFIG.soulColor'), 0x9b59b6);
    assert.equal(sandbox.evaluate('LIGHTING_CONFIG.soulRadius'), 60);
    assert.equal(sandbox.evaluate('LIGHTING_CONFIG.soulIntensity'), 0.15);
});
