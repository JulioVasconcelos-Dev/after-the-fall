'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createSandbox } = require('../helpers/sandbox');
const { createFakeScene, createFakeSprite } = require('../helpers/fakePhaser');

function setup() {
    const sandbox = createSandbox();
    const transicoes = [];

    sandbox.set('InventarioManager', { hudVisivel: false });
    sandbox.set('TransicaoManager', {
        ir(scene, destino) {
            transicoes.push(destino);
        }
    });

    sandbox.load('js/scenes/CorredorScene.js');

    return { sandbox, transicoes };
}

function tecla() {
    return { isDown: false, _justDown: false };
}

function criarCena() {
    const scene = createFakeScene();
    scene.W = 1280;
    scene.H = 720;
    scene.chaoY = 633.6;
    scene.worldWidth = 4800;
    scene.saindo = false;
    scene.player = createFakeSprite({ x: 200, y: 500 });
    scene.player.body.blocked.down = true;
    scene.player.body.right = 240;
    scene.textoPrompt = createFakeSprite({ width: 30, height: 30 });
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
    scene.teclaCorrida = tecla();
    return scene;
}

function atualizar(sandbox, scene) {
    const CorredorScene = sandbox.get('CorredorScene');
    scene.sairPeloCorredor = CorredorScene.prototype.sairPeloCorredor;
    CorredorScene.prototype.update.call(scene);
}

test('CorredorScene: preload carrega o asset Corredor.png', () => {
    const { sandbox } = setup();
    const scene = createFakeScene();
    const carregados = [];

    scene.textures.exists = () => false;
    scene.load = {
        image(key, path) {
            carregados.push({ key, path });
        },
        spritesheet(key, path) {
            carregados.push({ key, path });
        }
    };

    const CorredorScene = sandbox.get('CorredorScene');
    CorredorScene.prototype.preload.call(scene);

    const corredor = carregados.find((item) => item.key === 'corredor_fundo');
    assert.ok(corredor, 'deve carregar a textura do corredor');
    assert.equal(corredor.path, '../assets/maps/Corredor.png');

    const nuvens = carregados.find((item) => item.key === 'nuvens');
    assert.ok(nuvens, 'deve carregar a textura das nuvens');
    assert.equal(nuvens.path, '../assets/maps/nuvens.png?v=10');
});

test('CorredorScene: nuvens de fundo avancam com o tempo', () => {
    const { sandbox } = setup();
    const scene = criarCena();
    scene.nuvens = createFakeSprite();
    scene.time.now = 1000;

    atualizar(sandbox, scene);

    assert.ok(scene.nuvens.tilePositionX > 0);
    assert.equal(scene.nuvens.tilePositionY, 170);
});

test('CorredorScene: player usa escala dobrada', () => {
    const { sandbox } = setup();
    assert.equal(sandbox.evaluate('CORREDOR_ESCALA_PLAYER'), 4);
});

test('CorredorScene: prompt de saida aparece no fim do corredor', () => {
    const { sandbox } = setup();
    const scene = criarCena();
    scene.player.body.right = scene.worldWidth - 20;

    atualizar(sandbox, scene);

    assert.equal(scene.objetoProximo, 'saida');
    assert.match(scene.textoPrompt.text, /mundo/i);
    assert.equal(scene.textoPrompt.visible, true);
});

test('CorredorScene: prompt fica oculto antes do fim do corredor', () => {
    const { sandbox } = setup();
    const scene = criarCena();
    scene.player.body.right = 240;

    atualizar(sandbox, scene);

    assert.equal(scene.objetoProximo, null);
    assert.equal(scene.textoPrompt.visible, false);
});

test('CorredorScene: F no fim leva para o mundo exterior', () => {
    const { sandbox, transicoes } = setup();
    const scene = criarCena();
    scene.player.body.right = scene.worldWidth - 20;
    scene.teclaF._justDown = true;

    atualizar(sandbox, scene);

    assert.deepEqual(transicoes, ['CenaJogo']);
    assert.equal(sandbox.evaluate('InventarioManager.hudVisivel'), true);
    assert.equal(scene.saindo, true);
});

test('CorredorScene: F fora do fim nao transiciona', () => {
    const { sandbox, transicoes } = setup();
    const scene = criarCena();
    scene.player.body.right = 240;
    scene.teclaF._justDown = true;

    atualizar(sandbox, scene);

    assert.deepEqual(transicoes, []);
    assert.equal(scene.saindo, false);
});

test('CorredorScene: transicao nao acontece duas vezes', () => {
    const { sandbox, transicoes } = setup();
    const scene = criarCena();
    const CorredorScene = sandbox.get('CorredorScene');

    CorredorScene.prototype.sairPeloCorredor.call(scene);
    CorredorScene.prototype.sairPeloCorredor.call(scene);

    assert.deepEqual(transicoes, ['CenaJogo']);
});

test('CorredorScene: andar para a direita move e anima o player', () => {
    const { sandbox } = setup();
    const scene = criarCena();
    scene.cursors.right.isDown = true;

    atualizar(sandbox, scene);

    assert.equal(scene.player.body.velocity.x, sandbox.evaluate('CORREDOR_VELOCIDADE_CAMINHADA'));
    assert.equal(scene.player.flipX, false);
    assert.equal(scene.player.anims.currentAnim.key, 'walk');
});

test('CorredorScene: andar para a esquerda vira o player', () => {
    const { sandbox } = setup();
    const scene = criarCena();
    scene.cursors.left.isDown = true;

    atualizar(sandbox, scene);

    assert.ok(scene.player.body.velocity.x < 0);
    assert.equal(scene.player.flipX, true);
    assert.equal(scene.player.anims.currentAnim.key, 'walk');
});

test('CorredorScene: parado usa animacao idle', () => {
    const { sandbox } = setup();
    const scene = criarCena();

    atualizar(sandbox, scene);

    assert.equal(scene.player.body.velocity.x, 0);
    assert.equal(scene.player.anims.currentAnim.key, 'idle');
});

test('CorredorScene: Shift corre e usa animacao run quando existir', () => {
    const { sandbox } = setup();
    const scene = criarCena();
    scene.anims._keys.add('run');
    scene.cursors.right.isDown = true;
    scene.teclaCorrida.isDown = true;

    atualizar(sandbox, scene);

    assert.equal(scene.player.body.velocity.x, sandbox.evaluate('CORREDOR_VELOCIDADE_CORRIDA'));
    assert.equal(scene.player.anims.currentAnim.key, 'run');
});

test('CorredorScene: pulo no chao aplica forca negativa', () => {
    const { sandbox } = setup();
    const scene = criarCena();
    scene.cursors.jump._justDown = true;

    atualizar(sandbox, scene);

    assert.equal(scene.player.body.velocity.y, sandbox.evaluate('CORREDOR_FORCA_PULO'));
});

test('CorredorScene: update nao move o player durante a saida', () => {
    const { sandbox } = setup();
    const scene = criarCena();
    scene.saindo = true;
    scene.cursors.right.isDown = true;

    atualizar(sandbox, scene);

    assert.equal(scene.player.body.velocity.x, 0);
});
