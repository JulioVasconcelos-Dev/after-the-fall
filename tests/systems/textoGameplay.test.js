'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createSandbox } = require('../helpers/sandbox');
const { createFakeScene, createFakeGraphics } = require('../helpers/fakePhaser');

function setup() {
    const sandbox = createSandbox();
    sandbox.load('js/systems/TextoGameplay.js');
    return sandbox;
}

function sceneComTweens() {
    const scene = createFakeScene();
    const tweens = [];
    scene.tweens = {
        add(config) {
            tweens.push(config);
            return config;
        },
        killTweensOf() {}
    };
    scene._tweens = tweens;
    return scene;
}

function sceneComGraficos() {
    const scene = createFakeScene();
    const chamadas = { fillRect: 0, strokeRect: 0, fillStyle: [] };
    const graficos = createFakeGraphics();
    graficos.fillStyle = function (cor) {
        chamadas.fillStyle.push(cor);
        return this;
    };
    graficos.fillRect = function () {
        chamadas.fillRect++;
        return this;
    };
    graficos.strokeRect = function () {
        chamadas.strokeRect++;
        return this;
    };
    scene.add.graphics = () => graficos;
    scene._graficos = graficos;
    scene._chamadas = chamadas;
    return scene;
}

test('TextoGameplay: criarPrompt devolve texto oculto com origem inferior', () => {
    const sandbox = setup();
    const scene = sceneComTweens();
    sandbox.set('__scene', scene);
    const texto = sandbox.run('TextoGameplay.criarPrompt(__scene)');
    assert.equal(texto.visible, false);
    assert.equal(texto.originX, 0.5);
    assert.equal(texto.originY, 1);
    assert.equal(texto._atfAtivo, false);
});

test('TextoGameplay: atualizarProximidade exibe, posiciona e define conteudo', () => {
    const sandbox = setup();
    const scene = sceneComTweens();
    sandbox.set('__scene', scene);
    const texto = sandbox.run('TextoGameplay.criarPrompt(__scene)');
    sandbox.set('__texto', texto);
    sandbox.evaluate('TextoGameplay.atualizarProximidade(__texto, true, {x: 100, y: 200}, -60, "[F] Abrir", true)');
    assert.equal(texto.text, '[F] Abrir');
    assert.equal(texto.x, 100);
    assert.equal(texto.y, 140);
    assert.equal(texto._atfAtivo, true);
    assert.equal(texto.visible, true);
    assert.equal(scene._tweens.length, 1);
    assert.equal(scene._tweens[0].alpha, 1);
});

test('TextoGameplay: atualizarProximidade nao reinicia tween a cada frame', () => {
    const sandbox = setup();
    const scene = sceneComTweens();
    sandbox.set('__scene', scene);
    const texto = sandbox.run('TextoGameplay.criarPrompt(__scene)');
    sandbox.set('__texto', texto);
    sandbox.evaluate('TextoGameplay.atualizarProximidade(__texto, true, {x: 10, y: 20}, -50, "[F] X", false)');
    sandbox.evaluate('TextoGameplay.atualizarProximidade(__texto, true, {x: 11, y: 21}, -50, "[F] X", false)');
    sandbox.evaluate('TextoGameplay.atualizarProximidade(__texto, true, {x: 12, y: 22}, -50, "[F] X", false)');
    assert.equal(scene._tweens.length, 1);
    assert.equal(texto.x, 12);
    assert.equal(texto.y, -28);
});

test('TextoGameplay: atualizarProximidade esconde com fade de saida', () => {
    const sandbox = setup();
    const scene = sceneComTweens();
    sandbox.set('__scene', scene);
    const texto = sandbox.run('TextoGameplay.criarPrompt(__scene)');
    sandbox.set('__texto', texto);
    sandbox.evaluate('TextoGameplay.atualizarProximidade(__texto, true, {x: 0, y: 0}, 0, "[F] X", false)');
    sandbox.evaluate('TextoGameplay.atualizarProximidade(__texto, false)');
    assert.equal(texto._atfAtivo, false);
    assert.equal(scene._tweens.length, 2);
    assert.equal(scene._tweens[1].alpha, 0);
});

test('TextoGameplay: indicador de bau mostra tres quadrados vazios', () => {
    const sandbox = setup();
    const scene = sceneComGraficos();
    sandbox.set('__scene', scene);
    const indicador = sandbox.run('TextoGameplay.criarIndicadorBau(__scene)');
    sandbox.set('__ind', indicador);
    sandbox.evaluate('TextoGameplay.atualizarIndicadorBau(__ind, 3, 3, 100, 200, true)');
    assert.equal(scene._chamadas.strokeRect, 3);
    assert.equal(indicador.visivel, true);
});

test('TextoGameplay: indicador mostra dois quadrados apos romper um', () => {
    const sandbox = setup();
    const scene = sceneComGraficos();
    sandbox.set('__scene', scene);
    const indicador = sandbox.run('TextoGameplay.criarIndicadorBau(__scene)');
    sandbox.set('__ind', indicador);
    sandbox.evaluate('TextoGameplay.atualizarIndicadorBau(__ind, 2, 3, 100, 200, true)');
    assert.equal(scene._chamadas.strokeRect, 2);
    assert.equal(indicador.visivel, true);
});

test('TextoGameplay: indicador mostra um quadrado no ultimo selo', () => {
    const sandbox = setup();
    const scene = sceneComGraficos();
    sandbox.set('__scene', scene);
    const indicador = sandbox.run('TextoGameplay.criarIndicadorBau(__scene)');
    sandbox.set('__ind', indicador);
    sandbox.evaluate('TextoGameplay.atualizarIndicadorBau(__ind, 1, 3, 100, 200, true)');
    assert.equal(scene._chamadas.strokeRect, 1);
    assert.equal(indicador.visivel, true);
});

test('TextoGameplay: indicador de bau oculto nao redesenha', () => {
    const sandbox = setup();
    const scene = sceneComGraficos();
    sandbox.set('__scene', scene);
    const indicador = sandbox.run('TextoGameplay.criarIndicadorBau(__scene)');
    sandbox.set('__ind', indicador);
    sandbox.evaluate('TextoGameplay.atualizarIndicadorBau(__ind, 2, 3, 100, 200, false)');
    assert.equal(scene._chamadas.fillRect, 0);
    assert.equal(indicador.visivel, false);
});

test('TextoGameplay: destruirIndicadorBau destroi os graficos', () => {
    const sandbox = setup();
    const scene = sceneComGraficos();
    sandbox.set('__scene', scene);
    const indicador = sandbox.run('TextoGameplay.criarIndicadorBau(__scene)');
    sandbox.set('__ind', indicador);
    sandbox.evaluate('TextoGameplay.destruirIndicadorBau(__ind)');
    assert.equal(scene._graficos.active, false);
});

test('TextoGameplay: mostrarToast cria container e agenda fechamento', () => {
    const sandbox = setup();
    const scene = sceneComTweens();
    sandbox.set('__scene', scene);
    const container = sandbox.run('TextoGameplay.mostrarToast(__scene, "Terço Sagrado", "Item obtido", 1000)');
    assert.ok(container);
    assert.equal(scene.time.timers.length, 1);
    assert.equal(scene._tweens.length, 1);
});
