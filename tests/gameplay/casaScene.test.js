'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createSandbox } = require('../helpers/sandbox');
const { createFakeScene, createFakeSprite } = require('../helpers/fakePhaser');

function setup() {
    const sandbox = createSandbox();
    sandbox.load('js/scenes/CasaScene.js');
    return sandbox;
}

function tecla() {
    return { isDown: false, _justDown: false };
}

function criarCena() {
    const scene = createFakeScene();
    scene.W = 1280;
    scene.H = 720;
    scene.chaoY = 633.6;
    scene.player = createFakeSprite({ x: 100, y: 100 });
    scene.player.body.blocked.down = true;
    scene.espada = createFakeSprite({ x: 100, y: 100 });
    scene.textoPrompt = createFakeSprite({ width: 30, height: 30 });
    scene.textoMensagem = createFakeSprite({ width: 300, height: 40 });
    scene.cursors = {
        left: tecla(),
        right: tecla(),
        up: tecla(),
        arrowLeft: tecla(),
        arrowRight: tecla(),
        arrowUp: tecla(),
        jump: tecla()
    };
    scene.teclaF = tecla();
    return scene;
}

function atualizar(sandbox, scene) {
    const CasaScene = sandbox.get('CasaScene');
    CasaScene.prototype.update.call(scene);
}

test('CasaScene: prompt do terço usa o texto curto de interação', () => {
    const sandbox = setup();
    const scene = criarCena();

    atualizar(sandbox, scene);

    assert.equal(scene.objetoProximo, 'espada');
    const esperado = sandbox.evaluate('typeof textoInteracaoMobile === "function" ? textoInteracaoMobile() : "F"');
    assert.equal(scene.textoPrompt.text, esperado);
    assert.equal(scene.textoPrompt.visible, true);
    assert.doesNotMatch(scene.textoPrompt.text, /Interagir/i);
});

test('CasaScene: mensagem de coleta fica acima do personagem', () => {
    const sandbox = setup();
    const scene = criarCena();
    const CasaScene = sandbox.get('CasaScene');

    CasaScene.prototype.mostrarMensagem.call(scene, 'Você obteve: Terço Sagrado');

    assert.equal(scene.textoMensagem.text, 'Você obteve: Terço Sagrado');
    assert.equal(scene.textoMensagem.visible, true);
    assert.equal(scene.textoMensagem.x, scene.W / 2);
    assert.equal(scene.textoMensagem.y, scene.H * 0.15);
    assert.ok(scene.textoMensagem.y < scene.H * 0.25);
});

test('CasaScene: prompt da saída continua orientando a ir para o mundo', () => {
    const sandbox = setup();
    const scene = criarCena();
    scene.player.x = scene.W - 40;
    scene.player.body.right = scene.W - 20;
    scene.espada = null;

    atualizar(sandbox, scene);

    assert.equal(scene.objetoProximo, 'saida');
    assert.match(scene.textoPrompt.text, /mundo/i);
    assert.equal(scene.textoPrompt.visible, true);
});

test('CasaScene: nuvens de fundo avancam com o tempo', () => {
    const sandbox = setup();
    const scene = criarCena();
    scene.nuvens = createFakeSprite();
    scene.time.now = 1000;

    atualizar(sandbox, scene);

    assert.ok(scene.nuvens.tilePositionX > 0);
    assert.equal(scene.nuvens.tilePositionY, 170);
});
