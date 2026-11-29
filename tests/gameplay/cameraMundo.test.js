'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createGameSandbox } = require('../helpers/gameSandbox');
const { ROOT } = require('../helpers/sandbox');

function read(relativePath) {
    return fs.readFileSync(path.join(ROOT, relativePath), 'utf8');
}

function criarCamera(height = 720) {
    const camera = {
        height,
        bounds: null,
        follow: null,
        deadzone: null,
        offset: null,
        centro: null,
        roundPixels: false,
        setBounds(x, y, largura, altura) {
            this.bounds = { x, y, largura, altura };
        },
        startFollow(alvo, arredondar, lerpX, lerpY) {
            this.follow = { alvo, arredondar, lerpX, lerpY };
        },
        setDeadzone(largura, altura) {
            this.deadzone = { largura, altura };
        },
        centerOn(x, y) {
            this.centro = { x, y };
        },
        followOffset: {
            set(x, y) {
                camera.offset = { x, y };
            }
        }
    };
    return camera;
}

test('Camera: limites nunca ficam menores que a viewport logica', () => {
    const sandbox = createGameSandbox();
    const camera = criarCamera(720);
    sandbox.set('__cameraMundo', camera);

    const altura = sandbox.evaluate('configurarLimitesCamera(__cameraMundo, 8300, 640)');

    assert.equal(altura, 720);
    assert.deepEqual(camera.bounds, { x: 0, y: 0, largura: 8300, altura: 720 });
});

test('Camera: mundo mais alto que a viewport preserva seus limites', () => {
    const sandbox = createGameSandbox();
    const camera = criarCamera(720);
    sandbox.set('__cameraMundo', camera);

    const altura = sandbox.evaluate('configurarLimitesCamera(__cameraMundo, 3000, 900)');

    assert.equal(altura, 900);
    assert.deepEqual(camera.bounds, { x: 0, y: 0, largura: 3000, altura: 900 });
});

test('Camera: entrada no mundo centraliza no jogador e zera o offset vertical', () => {
    const sandbox = createGameSandbox();
    const camera = criarCamera(720);
    const alvo = { x: 120, y: 560 };
    sandbox.set('__cameraMundo', { cameras: { main: camera } });
    sandbox.set('__alvoMundo', alvo);

    sandbox.run('configurarCameraDeMundo(__cameraMundo, __alvoMundo, 8300, 640, { arredondar: false })');

    assert.deepEqual(camera.bounds, { x: 0, y: 0, largura: 8300, altura: 720 });
    assert.deepEqual(camera.follow, { alvo, arredondar: false, lerpX: 1, lerpY: 1 });
    assert.deepEqual(camera.deadzone, { largura: 300, altura: 200 });
    assert.deepEqual(camera.offset, { x: -50, y: 0 });
    assert.deepEqual(camera.centro, { x: 120, y: 560 });
    assert.equal(camera.roundPixels, true);
});

test('Camera: configuracao tolera camera sem APIs opcionais', () => {
    const sandbox = createGameSandbox();
    sandbox.set('__cameraMundo', { cameras: { main: { height: 720 } } });
    sandbox.set('__alvoMundo', { x: 10, y: 20 });

    const altura = sandbox.evaluate('configurarCameraDeMundo(__cameraMundo, __alvoMundo, 8300, 640)');

    assert.equal(altura, 720);
});

test('Camera: todas as fases usam a configuracao centralizada', () => {
    const principal = read('js/main.js');
    const fase2 = read('js/scenes/Fase2Scene.js');
    const fase3 = read('js/scenes/Fase3Scene.js');

    assert.match(principal, /function configurarCameraDeMundo/);
    assert.match(principal, /configurarCameraDeMundo\(this, player, LARGURA_FASE1_VISUAL, mapWorldHeight/);
    assert.match(fase2, /configurarCameraDeMundo\(this, player, this\.worldWidth, this\.worldHeight/);
    assert.match(fase3, /configurarCameraDeMundo\(this, player, this\.worldWidth, this\.worldHeight/);
    assert.doesNotMatch(principal, /followOffset\.set\(-50,\s*30\)/);
    assert.doesNotMatch(fase2, /followOffset\.set\(-50,\s*30\)/);
    assert.doesNotMatch(fase3, /followOffset\.set\(-50,\s*30\)/);
});
