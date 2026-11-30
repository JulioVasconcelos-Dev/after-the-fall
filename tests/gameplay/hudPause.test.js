'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createGameSandbox } = require('../helpers/gameSandbox');
const { createFakeScene, createFakeSprite } = require('../helpers/fakePhaser');

function setup(mobile = false) {
    const sandbox = createGameSandbox();
    sandbox.setMany({
        inventory: [],
        selectedHandItem: 'espada',
        souls: 0
    });
    sandbox.run('setTimeout = () => 0; clearTimeout = () => {};');
    sandbox.set('MobileSupport', { detectar: () => mobile });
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

test('HUD mobile: esconde os slots e mantem os botoes 1/2/3 sincronizados', () => {
    const chamadas = [];
    const { sandbox } = setup(true);
    sandbox.set('MobileSupport', {
        detectar: () => true,
        atualizarItemSelecionado: (chave, nome) => chamadas.push([chave, nome])
    });

    sandbox.run('createHandHud(__scene)');
    assert.equal(sandbox.evaluate('handHudContainer.visible'), false);

    sandbox.run('selectedHandItem = "cruz"; updateSelectedItemText()');
    assert.deepEqual(chamadas, [
        ['espada', 'A Palavra de Deus'],
        ['cruz', 'Cruz Sagrada']
    ]);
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

function capturarElementos(scene) {
    const areas = [];
    const textos = [];
    const criarRetangulo = scene.add.rectangle.bind(scene.add);
    const criarTexto = scene.add.text.bind(scene.add);

    scene.add.rectangle = (...args) => {
        const area = criarRetangulo(...args);
        area.__args = args;
        area.__handlers = {};
        area.on = (evento, callback) => {
            area.__handlers[evento] = callback;
            return area;
        };
        areas.push(area);
        return area;
    };
    scene.add.text = (x, y, conteudo, estilo) => {
        const texto = criarTexto(x, y, conteudo, estilo);
        texto.__conteudo = conteudo;
        texto.__estilo = estilo;
        textos.push(texto);
        return texto;
    };

    return { areas, textos };
}

test('Pause mobile: opcoes ganham areas de toque grandes e fonte maior', () => {
    const { sandbox, scene } = setup(true);
    const elementos = capturarElementos(scene);

    sandbox.run('createPauseMenu(__scene)');
    const menu = sandbox.get('pauseMenu');

    assert.equal(menu._mobile, true);
    assert.equal(menu._largura, 420);
    assert.equal(menu._opcaoHits.length, 3);
    menu._opcaoHits.forEach((area) => {
        assert.ok(area.__args[2] >= 380, 'area de toque deve ser larga');
        assert.ok(area.__args[3] >= 50, 'area de toque deve ter altura confortavel');
        assert.equal(area.scrollFactorX, 0, 'hit test nao pode seguir o scroll da camera');
        assert.equal(area.scrollFactorY, 0, 'hit test nao pode seguir o scroll da camera');
    });

    const textosOpcao = elementos.textos.filter((texto) =>
        /^(CONTINUAR|CONFIGURAÇÕES|MENU PRINCIPAL)$/.test(texto.__conteudo));
    assert.equal(textosOpcao.length, 3);
    textosOpcao.forEach((texto) => {
        assert.ok(parseInt(texto.__estilo.fontSize, 10) >= 20);
    });
});

// Reproduz o calculo de hit test do Phaser para um objeto dentro de container.
function areaAtingeToqueComScroll(menu, area, scrollX, scrollY) {
    const ponteiroX = menu.x + area.x;
    const ponteiroY = menu.y + area.y;
    const mundoX = ponteiroX + scrollX;
    const mundoY = ponteiroY + scrollY;
    const localX = mundoX + (scrollX * area.scrollFactorX) - scrollX - menu.x - area.x;
    const localY = mundoY + (scrollY * area.scrollFactorY) - scrollY - menu.y - area.y;

    return Math.abs(localX) <= area.__args[2] / 2 &&
        Math.abs(localY) <= area.__args[3] / 2;
}

test('Pause mobile: toque continua funcionando com a camera deslocada', () => {
    const { sandbox, scene } = setup(true);
    capturarElementos(scene);

    sandbox.run('createPauseMenu(__scene); openPauseMenu()');
    const menu = sandbox.get('pauseMenu');
    const continuar = menu._opcaoHits[0];

    assert.equal(areaAtingeToqueComScroll(menu, continuar, 900, 320), true);

    continuar.scrollFactorX = 1;
    continuar.scrollFactorY = 1;
    assert.equal(areaAtingeToqueComScroll(menu, continuar, 900, 320), false);
});

test('Pause mobile: toque em CONTINUAR fecha a pausa', () => {
    const { sandbox, scene } = setup(true);
    capturarElementos(scene);

    sandbox.run('createPauseMenu(__scene); openPauseMenu()');
    assert.equal(sandbox.evaluate('gamePaused'), true);

    const continuar = sandbox.get('pauseMenu')._opcaoHits[0];
    assert.equal(typeof continuar.__handlers.pointerdown, 'function');
    continuar.__handlers.pointerdown();

    assert.equal(sandbox.evaluate('gamePaused'), false);
    assert.equal(scene.physics.paused, false);
});

test('Pause mobile: configuracao tem X, VOLTAR sem ESC e alvos grandes', () => {
    const { sandbox, scene } = setup(true);
    const elementos = capturarElementos(scene);

    sandbox.run('createPauseMenu(__scene); openPauseMenu(); openPauseConfig(__scene)');
    const menu = sandbox.get('pauseMenu');

    assert.ok(elementos.areas.some((area) => area.__args[3] >= 40), 'toggles e sliders precisam de alvos maiores');
    assert.ok(elementos.areas.some((area) => area.__args[2] >= 250 && area.__args[3] >= 50), 'VOLTAR precisa de area grande');
    assert.ok(elementos.textos.some((texto) => texto.__conteudo === 'X'));
    assert.ok(elementos.textos.some((texto) => texto.__conteudo === 'VOLTAR'));
    assert.ok(!elementos.textos.some((texto) => texto.__conteudo === 'VOLTAR [ESC]'));
    assert.ok(menu._opcaoHits.every((area) => area.interactive === false));
    elementos.areas.forEach((area) => {
        assert.equal(area.scrollFactorX, 0, 'configuracao tambem ignora o scroll da camera');
        assert.equal(area.scrollFactorY, 0, 'configuracao tambem ignora o scroll da camera');
    });

    sandbox.run('closePauseConfig()');
    assert.ok(menu._opcaoHits.every((area) => area.interactive === true));
});

test('Pause desktop: painel e areas mantêm o tamanho original', () => {
    const { sandbox, scene } = setup(false);
    capturarElementos(scene);

    sandbox.run('createPauseMenu(__scene)');
    const menu = sandbox.get('pauseMenu');

    assert.equal(menu._mobile, false);
    assert.equal(menu._largura, 300);
    assert.ok(menu._opcaoHits.every((area) => area.__args[3] === 34));
});

function prepararPostPipeline(sandbox, scene) {
    let aplicados = 0;
    scene.cameras.main.getPostPipeline = () => null;
    scene.cameras.main.setPostPipeline = () => { aplicados++; };
    sandbox.run('Phaser.WEBGL = 2; createVignette(__scene);');
    sandbox.run('game.renderer = { type: 2, pipelines: { has: () => true } };');
    sandbox.run('game.cameras = { main: __scene.cameras.main };');
    return () => aplicados;
}

test('Seguro mobile: resizeVignette nao aplica shader na camera', () => {
    const { sandbox, scene } = setup(true);
    const aplicados = prepararPostPipeline(sandbox, scene);

    sandbox.run('resizeVignette(1280, 720)');
    assert.equal(aplicados(), 0);
});

test('Seguro desktop: resizeVignette mantem o blur de borda', () => {
    const { sandbox, scene } = setup(false);
    const aplicados = prepararPostPipeline(sandbox, scene);

    sandbox.run('resizeVignette(1280, 720)');
    assert.equal(aplicados(), 1);
});

function contarGrao(scene) {
    let criados = 0;
    scene.add.tileSprite = () => {
        criados++;
        return createFakeSprite();
    };
    return () => criados;
}

test('Cores mobile: vinheta leve e sem grao aleatorio', () => {
    const { sandbox, scene } = setup(true);
    const graos = contarGrao(scene);

    sandbox.run('createVignette(__scene)');
    sandbox.run('criarFilmGrain(__scene)');

    assert.equal(sandbox.get('vignetteOverlay.alpha'), 0.22);
    assert.equal(graos(), 0);
});

test('Cores desktop: vinheta e grao permanecem como antes', () => {
    const { sandbox, scene } = setup(false);
    const graos = contarGrao(scene);

    sandbox.run('createVignette(__scene)');
    sandbox.run('criarFilmGrain(__scene)');

    assert.equal(sandbox.get('vignetteOverlay.alpha'), 0.45);
    assert.equal(graos(), 1);
});
