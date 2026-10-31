'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createGameSandbox } = require('../helpers/gameSandbox');
const { createFakeScene } = require('../helpers/fakePhaser');

function setup() {
    const sandbox = createGameSandbox();
    sandbox.setMany({
        inventory: [],
        selectedHandItem: 'espada',
        souls: 0
    });
    sandbox.run('setTimeout = () => 0; clearTimeout = () => {};');
    const scene = createFakeScene();
    scene.sys.settings = { key: 'CenaJogo' };
    sandbox.set('__scene', scene);
    sandbox.run('game.scene.getScene = (key) => key === "CenaJogo" ? __scene : null;');
    return { sandbox, scene };
}

test('HUD: cria tres slots de item no canto inferior direito', () => {
    const { sandbox } = setup();
    assert.doesNotThrow(() => sandbox.run('createHandHud(__scene)'));
    assert.deepEqual(
        sandbox.evaluate('Object.keys(handHudSlots).sort()'),
        ['agua_benta', 'cruz', 'espada']
    );
    assert.equal(sandbox.evaluate('handHudContainer.depth'), 600);
});

test('HUD: mensagem de item fica centralizada sobre os slots', () => {
    const { sandbox } = setup();
    sandbox.run('createHandHud(__scene)');

    const mensagem = sandbox.get('handHudMessageText');
    const larguraTotal = 3 * 64 + 2 * 8;

    assert.equal(mensagem.x, larguraTotal / 2);
    assert.equal(mensagem.originX, 0.5);
    assert.equal(mensagem.originY, 1);
});

test('Pause: menu centralizado na viewport independente do scroll', () => {
    const { sandbox, scene } = setup();
    sandbox.run('createPauseMenu(__scene)');

    const camera = scene.cameras.main;
    camera.scrollX = 1000;
    camera.scrollY = 500;

    sandbox.run('updatePauseMenuPosition(__scene)');

    assert.equal(sandbox.get('pauseMenu.x'), camera.width / 2);
    assert.equal(sandbox.get('pauseMenu.y'), camera.height / 2);
});

test('HUD: selecionar item atualiza o estado e nao lanca erro', () => {
    const { sandbox } = setup();
    sandbox.run('createHandHud(__scene)');
    sandbox.run('inventory = ["cruz"]; selectHandItem("cruz")');
    assert.equal(sandbox.evaluate('selectedHandItem'), 'cruz');
});

test('HUD: slot vazio nao permite selecionar item ausente', () => {
    const { sandbox } = setup();
    sandbox.run('createHandHud(__scene)');
    sandbox.run('selectHandItem("agua_benta")');
    assert.equal(sandbox.evaluate('selectedHandItem'), 'espada');
});

test('Pause: abre pausa a fisica e fecha retomando', () => {
    const { sandbox, scene } = setup();
    sandbox.run('createPauseMenu(__scene)');
    sandbox.run('openPauseMenu()');

    assert.equal(sandbox.evaluate('gamePaused'), true);
    assert.equal(scene.physics.paused, true);
    assert.equal(sandbox.evaluate('pauseMenu.visible'), true);

    sandbox.run('closePauseMenu()');
    assert.equal(sandbox.evaluate('gamePaused'), false);
    assert.equal(scene.physics.paused, false);
});

test('Pause: navegacao por teclado move a selecao', () => {
    const { sandbox } = setup();
    sandbox.run('createPauseMenu(__scene); openPauseMenu()');

    sandbox.run('pauseMenu._upKey._justDown = true; handlePauseInput(__scene);');
    assert.equal(sandbox.evaluate('pauseMenu._selectedIndex'), 2);

    sandbox.run('pauseMenu._upKey._justDown = false; pauseMenu._downKey._justDown = true; handlePauseInput(__scene);');
    assert.equal(sandbox.evaluate('pauseMenu._selectedIndex'), 0);
});

test('Pause: ENTER executa a opcao selecionada', () => {
    const { sandbox } = setup();
    sandbox.run('createPauseMenu(__scene); openPauseMenu()');

    sandbox.run('pauseMenu._selectedIndex = 0; pauseMenu._enterKey._justDown = true; handlePauseInput(__scene);');
    assert.equal(sandbox.evaluate('gamePaused'), false);
});

test('Pause: abre e fecha a aba de configuracoes', () => {
    const { sandbox } = setup();
    sandbox.run('createPauseMenu(__scene); openPauseMenu()');

    assert.doesNotThrow(() => sandbox.run('openPauseConfig(__scene)'));
    assert.equal(sandbox.evaluate('pauseMenu._configOpen'), true);

    sandbox.run('closePauseConfig()');
    assert.equal(sandbox.evaluate('pauseMenu._configOpen'), false);
});

test('Pause: esc com configuracao aberta volta ao menu principal', () => {
    const { sandbox } = setup();
    sandbox.run('createPauseMenu(__scene); openPauseMenu(); openPauseConfig(__scene)');

    sandbox.run('togglePauseMenu()');
    assert.equal(sandbox.evaluate('gamePaused'), true);
    assert.equal(sandbox.evaluate('pauseMenu._configOpen'), false);
    assert.equal(sandbox.evaluate('pauseMenu.visible'), true);
});
