'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createSandbox } = require('../helpers/sandbox');

function criarCamera(overrides = {}) {
    return {
        x: 0,
        y: 0,
        width: 1280,
        height: 720,
        originX: 0.5,
        originY: 0.5,
        scrollX: 0,
        scrollY: 0,
        zoomX: 1,
        zoomY: 1,
        ...overrides
    };
}

function criarCena(camera = criarCamera()) {
    return {
        sys: {
            isActive() { return true; },
            isPaused() { return false; },
            isSleeping() { return false; }
        },
        cameras: { main: camera }
    };
}

function criarAmbiente() {
    class FakeText {
        constructor(scene, x, y, text, style) {
            this.scene = scene;
            this.x = x;
            this.y = y;
            this.text = text || '';
            this.style = {
                fontFamily: 'Courier New',
                fontSize: '16px',
                fontStyle: '',
                color: '#ffffff',
                backgroundColor: null,
                align: 'left',
                stroke: '#ffffff',
                strokeThickness: 0,
                shadowOffsetX: 0,
                shadowOffsetY: 0,
                shadowColor: '#000000',
                shadowBlur: 0,
                wordWrapWidth: null,
                wordWrapCallback: null,
                wordWrapUseAdvanced: false,
                metrics: { fontSize: 16 },
                ...(style || {})
            };
            this.padding = { left: 0, top: 0, right: 0, bottom: 0 };
            this.width = 100;
            this.height = 20;
            this.displayOriginX = 0;
            this.displayOriginY = 0;
            this.scrollFactorX = 1;
            this.scrollFactorY = 1;
            this.depth = 0;
            this.visible = true;
            this.alpha = 1;
            this.active = true;
            this.parentContainer = null;
            this.letterSpacing = 0;
            this.lineSpacing = 0;
        }

        updateText() {
            this.ultimaCor = this.style.color;
            this.ultimoStroke = this.style.strokeThickness;
            return this;
        }

        getWorldTransformMatrix() {
            return { a: 1, b: 0, c: 0, d: 1, tx: this.x, ty: this.y };
        }

        getWrappedText() {
            return [this.text];
        }
    }

    class FakeGameObjectFactory {
        constructor(scene) {
            this.scene = scene;
        }

        text(x, y, conteudo, estilo) {
            return new FakeText(this.scene, x, y, conteudo, estilo);
        }
    }

    const phaser = {
        GameObjects: {
            Text: FakeText,
            GameObjectFactory: FakeGameObjectFactory
        },
        Core: {
            Events: { POST_RENDER: 'postrender' }
        }
    };

    const sandbox = createSandbox({ Phaser: phaser });
    sandbox.load('js/systems/TextoManager.js');

    return {
        sandbox,
        phaser,
        FakeText,
        FakeGameObjectFactory,
        criarTexto(cena, overrides = {}) {
            const factory = new FakeGameObjectFactory(cena);
            const texto = factory.text(10, 20, 'texto', {});
            Object.assign(texto, overrides);
            return texto;
        }
    };
}

function criarJogo() {
    return {
        events: { on() {} },
        canvas: {
            width: 1280,
            height: 720,
            getBoundingClientRect() {
                return { left: 0, top: 0, width: 1280, height: 720 };
            }
        }
    };
}

test('TextoManager: exposto globalmente com a API esperada', () => {
    const { sandbox } = criarAmbiente();
    const api = sandbox.get('TextoManager');

    assert.ok(api);
    ['instalar', 'instalarJogo', 'registrar', 'atualizarTodos', 'projetarPonto']
        .forEach((nome) => assert.equal(typeof api[nome], 'function', `${nome} deve ser funcao`));
    assert.equal(sandbox.window.TextoManager, api);
});

test('TextoManager: cria overlay de texto no body', () => {
    const { sandbox } = criarAmbiente();
    const overlay = sandbox.get('TextoManager').obterOverlay();

    assert.ok(overlay);
    assert.equal(overlay.id, 'atf-texto-overlay');
    assert.equal(overlay.parentNode, sandbox.document.body);
    assert.equal(overlay.style.pointerEvents, 'none');
});

test('TextoManager: fabrica registra espelho e esconde texto do canvas', () => {
    const { sandbox, criarTexto } = criarAmbiente();

    const texto = criarTexto(criarCena(), {
        style: { color: '#ffcc66', metrics: { fontSize: 16 } }
    });

    assert.ok(texto._atfTextoEspelho);
    assert.equal(texto.ultimaCor, null);
    assert.equal(texto.ultimoStroke, 0);
    assert.equal(texto.style.color, '#ffcc66');
    assert.equal(sandbox.get('TextoManager').obterEspelhos().length, 1);
});

test('TextoManager: projeta ponto com scroll e escala do canvas', () => {
    const { sandbox } = criarAmbiente();
    const camera = criarCamera({ scrollX: 40, scrollY: 60 });
    const retangulo = { left: 100, top: 50, width: 2560, height: 1440 };
    const tamanho = { largura: 1280, altura: 720 };

    const ponto = sandbox.get('TextoManager').projetarPonto(640, 360, 40, 60, camera, retangulo, tamanho);

    assert.equal(ponto.x, 1300);
    assert.equal(ponto.y, 650);
    assert.equal(ponto.escalaX, 2);
    assert.equal(ponto.escalaY, 2);
});

test('TextoManager: projeta ponto com zoom e origem da camera', () => {
    const { sandbox } = criarAmbiente();
    const camera = criarCamera({ zoomX: 2, zoomY: 2, originX: 0.5, originY: 0.5 });
    const retangulo = { left: 0, top: 0, width: 1280, height: 720 };
    const tamanho = { largura: 1280, altura: 720 };

    const ponto = sandbox.get('TextoManager').projetarPonto(1000, 500, 0, 0, camera, retangulo, tamanho);

    assert.equal(ponto.x, 1360);
    assert.equal(ponto.y, 640);
    assert.equal(ponto.escalaX, 2);
});

test('TextoManager: atualizarTodos posiciona e estiliza o elemento', () => {
    const { sandbox, criarTexto } = criarAmbiente();
    const cena = criarCena(criarCamera({ scrollX: 40 }));

    const texto = criarTexto(cena, {
        x: 100,
        y: 50,
        text: 'Ola',
        style: {
            fontFamily: 'Courier New',
            fontSize: '18px',
            fontStyle: 'bold',
            color: '#ffcc66',
            backgroundColor: '#000000',
            stroke: '#111111',
            strokeThickness: 2,
            metrics: { fontSize: 18 }
        }
    });

    sandbox.get('TextoManager').atualizarTodos();

    const elemento = texto._atfTextoEspelho.elemento;
    assert.equal(elemento.textContent, 'Ola');
    assert.equal(elemento.style.display, 'block');
    assert.equal(elemento.style.fontFamily, 'Courier New');
    assert.equal(elemento.style.fontSize, '18px');
    assert.equal(elemento.style.fontWeight, 'bold');
    assert.equal(elemento.style.color, '#ffcc66');
    assert.equal(elemento.style.backgroundColor, '#000000');
    assert.equal(elemento.style.webkitTextStroke, '2px #111111');
    assert.match(elemento.style.transform, /translate\(60px, 50px\)/);
});

test('TextoManager: texto invisivel fica oculto mas continua registrado', () => {
    const { sandbox, criarTexto } = criarAmbiente();
    const texto = criarTexto(criarCena());
    texto.visible = false;

    sandbox.get('TextoManager').atualizarTodos();

    assert.equal(texto._atfTextoEspelho.elemento.style.display, 'none');
    assert.equal(sandbox.get('TextoManager').obterEspelhos().length, 1);
});

test('TextoManager: container invisivel oculta o texto e container usa scrollFactor', () => {
    const { sandbox, criarTexto } = criarAmbiente();
    const cena = criarCena(criarCamera({ scrollX: 40 }));
    const texto = criarTexto(cena, { x: 100, y: 50 });
    const container = {
        visible: true,
        alpha: 0.5,
        scrollFactorX: 0,
        scrollFactorY: 0,
        depth: 600,
        parentContainer: null
    };
    texto.parentContainer = container;

    sandbox.get('TextoManager').atualizarTodos();

    const elemento = texto._atfTextoEspelho.elemento;
    assert.match(elemento.style.transform, /translate\(100px, 50px\)/);
    assert.equal(elemento.style.zIndex, '600');
    assert.equal(elemento.style.opacity, '0.5');

    container.visible = false;
    sandbox.get('TextoManager').atualizarTodos();
    assert.equal(elemento.style.display, 'none');
});

test('TextoManager: texto destruido remove o espelho', () => {
    const { sandbox, criarTexto } = criarAmbiente();
    const texto = criarTexto(criarCena());

    texto.active = false;
    sandbox.get('TextoManager').atualizarTodos();

    assert.equal(sandbox.get('TextoManager').obterEspelhos().length, 0);
    assert.equal(texto._atfTextoEspelho.elemento.parentNode, null);
});

test('TextoManager: cena dormindo oculta os textos', () => {
    const { sandbox, criarTexto } = criarAmbiente();
    const cena = criarCena();
    const texto = criarTexto(cena);

    cena.sys.isActive = () => false;
    cena.sys.isSleeping = () => true;

    sandbox.get('TextoManager').atualizarTodos();

    assert.equal(texto._atfTextoEspelho.elemento.style.display, 'none');
});

test('TextoManager: instalarJogo registra atualizacao por frame', () => {
    const { sandbox } = criarAmbiente();
    let registrou = false;
    const jogo = criarJogo();
    jogo.events.on = (evento, callback) => {
        if (evento === 'postrender' && typeof callback === 'function') {
            registrou = true;
        }
    };

    sandbox.get('TextoManager').instalarJogo(jogo);

    assert.equal(registrou, true);
});
