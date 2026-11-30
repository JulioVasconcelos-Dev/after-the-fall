'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createSandbox } = require('../helpers/sandbox');

class FakeKeyboardEvent {
    constructor(tipo, init) {
        this.type = tipo;
        Object.assign(this, init);
    }
}

function noBody(sandbox, id) {
    const filhos = sandbox.document.body.children.slice();
    for (let indice = 0; indice < filhos.length; indice++) {
        const elemento = filhos[indice];
        if (elemento.id === id) return elemento;
        if (Array.isArray(elemento.children)) filhos.push(...elemento.children);
    }
    return null;
}

function tocar(sandbox, acao, quantidade = 1) {
    const container = noBody(sandbox, 'controles-mobile');
    const botao = container.children.find((item) => item.dataset.acao === acao);
    for (let i = 0; i < quantidade; i++) {
        botao._listeners.pointerdown[0]({ preventDefault() {} });
        botao._listeners.pointerup[0]({ preventDefault() {} });
    }
}

function criarSandboxMobile(opcoes = {}) {
    const eventos = [];
    const sandbox = createSandbox({
        globals: {
            navigator: Object.assign(
                { userAgent: opcoes.ua || 'Mozilla/5.0 (Windows NT 10.0)' },
                opcoes.userAgentData ? { userAgentData: opcoes.userAgentData } : {}
            ),
            matchMedia: opcoes.matchMedia || (() => ({ matches: false })),
            KeyboardEvent: FakeKeyboardEvent,
            sessionStorage: opcoes.sessionStorage || { getItem() { return null; }, setItem() {} },
            PointerEvent: opcoes.PointerEvent === undefined ? function PointerEvent() {} : opcoes.PointerEvent
        }
    });

    sandbox.context.location.search = opcoes.search || '';
    sandbox.window.dispatchEvent = (evento) => {
        eventos.push(evento);
        return true;
    };
    sandbox.window.addEventListener = () => {};
    sandbox.window.PointerEvent = sandbox.context.PointerEvent;
    sandbox.load('js/systems/MobileSupport.js');
    return { sandbox, eventos };
}

test('Mobile: ?mobile=1 forca o modo mesmo em desktop', () => {
    const { sandbox } = criarSandboxMobile({ search: '?mobile=1' });
    assert.equal(sandbox.evaluate('MobileSupport.detectar()'), true);
});

test('Mobile: ?mobile=0 desativa mesmo com ponteiro coarse', () => {
    const { sandbox } = criarSandboxMobile({
        search: '?mobile=0',
        matchMedia: () => ({ matches: true })
    });
    assert.equal(sandbox.evaluate('MobileSupport.detectar()'), false);
});

test('Mobile: ponteiro coarse detecta celular', () => {
    const { sandbox } = criarSandboxMobile({ matchMedia: () => ({ matches: true }) });
    assert.equal(sandbox.evaluate('MobileSupport.detectar()'), true);
});

test('Mobile: userAgentData.mobile detecta celular', () => {
    const { sandbox } = criarSandboxMobile({ userAgentData: { mobile: true } });
    assert.equal(sandbox.evaluate('MobileSupport.detectar()'), true);
});

test('Mobile: userAgent de iPhone detecta celular', () => {
    const { sandbox } = criarSandboxMobile({ ua: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0)' });
    assert.equal(sandbox.evaluate('MobileSupport.detectar()'), true);
});

test('Mobile: desktop sem sinal nao ativa controles', () => {
    const { sandbox } = criarSandboxMobile();
    assert.equal(sandbox.evaluate('MobileSupport.detectar()'), false);
    assert.equal(sandbox.evaluate('MobileSupport.initInput()'), false);
    assert.equal(noBody(sandbox, 'controles-mobile'), null);
});

test('Mobile: initInput cria botoes e marca o body', () => {
    const { sandbox } = criarSandboxMobile({ search: '?mobile=1' });
    assert.equal(sandbox.evaluate('MobileSupport.initInput()'), true);

    const container = noBody(sandbox, 'controles-mobile');
    assert.ok(container, 'container de controles deve existir');
    assert.equal(container.children.filter((filho) => filho.dataset.acao).length, 13);
    assert.equal(container.children.length, 14); // 13 botoes + etiqueta item
    assert.equal(noBody(sandbox, 'atf-orientacao') !== null, true);
    assert.ok(noBody(sandbox, 'atf-item-atual'));

    const acoes = container.children.filter((filho) => filho.dataset.acao).map((botao) => botao.dataset.acao);
    ['corrida', 'esquerda', 'direita', 'pulo', 'ataque', 'interagir', 'esquiva', 'defesa', 'inventario',
        'espada', 'aguaBenta', 'cruz', 'pausa'].forEach((acao) => {
        assert.ok(acoes.includes(acao), `botao ${acao} deve existir`);
    });
    ['subir', 'descer'].forEach((acao) => {
        assert.equal(acoes.includes(acao), false, `botao ${acao} nao deve existir`);
    });

    const pausa = container.children.find((botao) => botao.dataset.acao === 'pausa');
    assert.equal(pausa.textContent, 'X');
    const correr = container.children.find((botao) => botao.dataset.acao === 'corrida');
    assert.equal(correr.textContent, 'CORRER');
});

test('Mobile: botao de corrida toggle ativa/desativa corrida', () => {
    const { sandbox, eventos } = criarSandboxMobile({ search: '?mobile=1' });
    sandbox.evaluate('MobileSupport.initInput()');

    const container = noBody(sandbox, 'controles-mobile');
    const botaoCorrida = container.children.find((botao) => botao.dataset.acao === 'corrida');

    // Primeira ativação (apenas pointerdown dispara o toggle)
    botaoCorrida._listeners.pointerdown[0]({ preventDefault() {} });

    assert.equal(sandbox.evaluate('MobileSupport._estado.corridaAtiva'), true);
    const shiftDown = eventos.filter((evento) => evento.keyCode === 16 && evento.type === 'keydown');
    assert.equal(shiftDown.length, 1);

    // Segunda ativação (desliga)
    botaoCorrida._listeners.pointerdown[0]({ preventDefault() {} });

    assert.equal(sandbox.evaluate('MobileSupport._estado.corridaAtiva'), false);
    const shiftUp = eventos.filter((evento) => evento.keyCode === 16 && evento.type === 'keyup');
    assert.equal(shiftUp.length, 1);
});

test('Mobile: toque em botoes de andar nao altera corrida', () => {
    const { sandbox, eventos } = criarSandboxMobile({ search: '?mobile=1' });
    sandbox.evaluate('MobileSupport.initInput()');

    tocar(sandbox, 'esquerda', 2);
    tocar(sandbox, 'direita', 2);

    assert.equal(sandbox.evaluate('MobileSupport._estado.corridaAtiva'), false);
    assert.equal(eventos.some((evento) => evento.keyCode === 16), false);
});

test('Mobile: esconder controles desliga corrida ativa', () => {
    const { sandbox, eventos } = criarSandboxMobile({ search: '?mobile=1' });
    sandbox.evaluate('MobileSupport.initInput()');

    const container = noBody(sandbox, 'controles-mobile');
    const botaoCorrida = container.children.find((botao) => botao.dataset.acao === 'corrida');

    // Ativa corrida (apenas pointerdown dispara o toggle)
    botaoCorrida._listeners.pointerdown[0]({ preventDefault() {} });
    assert.equal(sandbox.evaluate('MobileSupport._estado.corridaAtiva'), true);

    // Esconde controles
    sandbox.evaluate('MobileSupport.setVisivel(false)');

    assert.equal(sandbox.evaluate('MobileSupport._estado.corridaAtiva'), false);
    assert.equal(sandbox.evaluate('Boolean(MobileSupport._estado.pressionadas.corrida)'), false);
    const shiftUp = eventos.filter((evento) => evento.keyCode === 16 && evento.type === 'keyup');
    assert.equal(shiftUp.length, 1);
});

test('Mobile: sessionStorage preserva ?mobile=1 na sessao', () => {
    const session = { store: {}, getItem(k) { return this.store[k] || null; }, setItem(k, v) { this.store[k] = String(v); } };
    const { sandbox } = criarSandboxMobile({ search: '?mobile=1', sessionStorage: session });
    assert.equal(sandbox.evaluate('MobileSupport.detectar()'), true);
    assert.equal(session.store.atf_mobile_mode, '1');
});

test('Mobile: toque gera keydown e keyup com o codigo da tecla', () => {
    const { sandbox, eventos } = criarSandboxMobile({ search: '?mobile=1' });
    sandbox.evaluate('MobileSupport.initInput()');

    const container = noBody(sandbox, 'controles-mobile');
    const botaoAtaque = container.children.find((botao) => botao.dataset.acao === 'ataque');
    botaoAtaque._listeners.pointerdown[0]({ preventDefault() {} });
    botaoAtaque._listeners.pointerup[0]({ preventDefault() {} });

    assert.equal(eventos.length, 2);
    assert.equal(eventos[0].type, 'keydown');
    assert.equal(eventos[0].keyCode, 75);
    assert.equal(eventos[0].code, 'KeyK');
    assert.equal(eventos[1].type, 'keyup');
    assert.equal(eventos[1].keyCode, 75);
});

test('Mobile: toque repetido nao duplica keydown', () => {
    const { sandbox, eventos } = criarSandboxMobile({ search: '?mobile=1' });
    sandbox.evaluate('MobileSupport.initInput()');

    sandbox.evaluate('MobileSupport.pressionar("pulo")');
    sandbox.evaluate('MobileSupport.pressionar("pulo")');
    assert.equal(eventos.length, 1);

    sandbox.evaluate('MobileSupport.soltar("pulo")');
    assert.equal(eventos.length, 2);
    assert.equal(eventos[1].type, 'keyup');
    assert.equal(eventos[1].keyCode, 32);
});

test('Mobile: esconder controles solta todas as teclas', () => {
    const { sandbox, eventos } = criarSandboxMobile({ search: '?mobile=1' });
    sandbox.evaluate('MobileSupport.initInput()');
    sandbox.evaluate('MobileSupport.pressionar("esquerda")');
    sandbox.evaluate('MobileSupport.pressionar("pausa")');
    sandbox.evaluate('MobileSupport.setVisivel(false)');

    const container = noBody(sandbox, 'controles-mobile');
    assert.equal(container.style.display, 'none');
    assert.deepEqual(eventos.map((evento) => evento.type), ['keydown', 'keydown', 'keyup', 'keyup']);
    assert.equal(sandbox.evaluate('Object.keys(MobileSupport._estado.pressionadas).length'), 0);
});

test('Mobile: pointerleave solta o botao', () => {
    const { sandbox, eventos } = criarSandboxMobile({ search: '?mobile=1' });
    sandbox.evaluate('MobileSupport.initInput()');
    const container = noBody(sandbox, 'controles-mobile');
    const botao = container.children.find((item) => item.dataset.acao === 'ataque');
    botao._listeners.pointerdown[0]({ preventDefault() {} });
    const sair = botao._listeners.pointerleave || botao._listeners.pointerout;
    sair[0]({ preventDefault() {} });
    assert.deepEqual(eventos.map((evento) => evento.type), ['keydown', 'keyup']);
});

test('Mobile: so cenas de gameplay mostram os controles', () => {
    const { sandbox } = criarSandboxMobile();
    ['CasaScene', 'CorredorScene', 'CenaJogo', 'Fase2Scene', 'Fase3Scene'].forEach((cena) => {
        assert.equal(sandbox.evaluate(`MobileSupport.cenaUsaControles("${cena}")`), true, cena);
    });
    ['CenaLoading', 'CenaCutscene', 'CenaFinal', 'CoopSurvivalScene', 'CoopPauseScene'].forEach((cena) => {
        assert.equal(sandbox.evaluate(`MobileSupport.cenaUsaControles("${cena}")`), false, cena);
    });
});

test('Mobile: menu esconde coop e sair', () => {
    const { sandbox } = criarSandboxMobile({ search: '?mobile=1' });
    const coop = sandbox.document._set('btn-cooperativo');
    const sair = sandbox.document._set('btn-sair');

    assert.equal(sandbox.evaluate('MobileSupport.aplicarMenu()'), true);
    assert.equal(coop.style.display, 'none');
    assert.equal(sair.style.display, 'none');
    assert.equal(noBody(sandbox, 'atf-orientacao') !== null, true);
});

test('Mobile: botoes 1/2/3 indicam o item equipado', () => {
    const { sandbox } = criarSandboxMobile({ search: '?mobile=1' });
    sandbox.evaluate('MobileSupport.initInput()');
    const container = noBody(sandbox, 'controles-mobile');
    const botao = (acao) => container.children.find((filho) => filho.dataset.acao === acao);

    assert.equal(noBody(sandbox, 'atf-item-atual').textContent, 'NA MÃO: A PALAVRA DE DEUS');
    assert.equal(botao('espada').className.includes('atf-item-selecionado'), true);
    assert.equal(botao('espada').getAttribute('aria-pressed'), 'true');
    assert.equal(botao('aguaBenta').getAttribute('aria-pressed'), 'false');

    sandbox.evaluate('MobileSupport.atualizarItemSelecionado("agua_benta", "Água Benta")');
    assert.equal(noBody(sandbox, 'atf-item-atual').textContent, 'NA MÃO: ÁGUA BENTA');
    assert.equal(botao('espada').className.includes('atf-item-selecionado'), false);
    assert.equal(botao('aguaBenta').className.includes('atf-item-selecionado'), true);
    assert.equal(botao('aguaBenta').getAttribute('aria-label'), 'Água Benta (2)');
});
