'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createSandbox } = require('../helpers/sandbox');
const { createFakeScene } = require('../helpers/fakePhaser');

function setup() {
    const sandbox = createSandbox();
    sandbox.load('js/systems/TransicaoManager.js');
    return sandbox;
}

function createTransitionScene() {
    const chamadas = [];
    let aoCompletar = null;
    const scene = createFakeScene({
        cameras: {
            main: {
                fadeOut(duration, r, g, b) {
                    chamadas.push(['fadeOut', duration, r, g, b]);
                },
                once(event, callback) {
                    if (event === 'camerafadeoutcomplete') aoCompletar = callback;
                }
            }
        },
        scene: {
            start(key, data) {
                chamadas.push(['start', key, data]);
            }
        }
    });
    return {
        scene,
        chamadas,
        completar() {
            if (aoCompletar) aoCompletar();
        }
    };
}

test('TransicaoManager: ir desabilita input durante transicao', () => {
    const sandbox = setup();
    const transition = createTransitionScene();
    sandbox.set('__scene', transition.scene);
    sandbox.evaluate('TransicaoManager.ir(__scene, "Fase2Scene")');
    assert.equal(transition.scene.input.enabled, false);
});

test('TransicaoManager: ir dispara fadeOut de 600ms', () => {
    const sandbox = setup();
    const transition = createTransitionScene();
    sandbox.set('__scene', transition.scene);
    sandbox.evaluate('TransicaoManager.ir(__scene, "Fase2Scene")');
    assert.deepEqual(transition.chamadas[0], ['fadeOut', 600, 0, 0, 0]);
});

test('TransicaoManager: ir inicia cena destino somente apos fade', () => {
    const sandbox = setup();
    const transition = createTransitionScene();
    sandbox.set('__scene', transition.scene);
    sandbox.evaluate('TransicaoManager.ir(__scene, "Fase2Scene", { fase: 2 })');
    assert.equal(transition.chamadas.length, 1);
    transition.completar();
    assert.equal(transition.chamadas[1][0], 'start');
    assert.equal(transition.chamadas[1][1], 'Fase2Scene');
    assert.equal(transition.chamadas[1][2].fase, 2);
});

test('TransicaoManager: ir aceita destino sem dados extras', () => {
    const sandbox = setup();
    const transition = createTransitionScene();
    sandbox.set('__scene', transition.scene);
    sandbox.evaluate('TransicaoManager.ir(__scene, "CenaFinal")');
    transition.completar();
    assert.equal(transition.chamadas[1][0], 'start');
    assert.equal(transition.chamadas[1][1], 'CenaFinal');
    assert.equal(Object.keys(transition.chamadas[1][2]).length, 0);
});
