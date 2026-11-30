'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createSandbox } = require('../helpers/sandbox');
const { createGameSandbox } = require('../helpers/gameSandbox');
const { createFakeScene, createFakeSprite } = require('../helpers/fakePhaser');

function criarCenaFase2(sandbox) {
    const cena = {
        boss: { isDead: true },
        _phase3Started: false,
        _transicaoFinalIniciada: false,
        jogadorMorto: false,
        time: { paused: true, delayedCall() { throw new Error('this.time nao deve ser usado na transicao final'); } },
        physics: { pause() {}, pauseWorld() {} },
        sound: { sounds: [] },
        scene: {
            iniciadas: [],
            isActive() { return false; },
            stop() {},
            start(chave) { this.iniciadas.push(chave); }
        }
    };
    sandbox.set('__sceneFase2', cena);
    sandbox.run('Object.setPrototypeOf(__sceneFase2, Fase2Scene.prototype)');
    return cena;
}

function configurarFase2() {
    const sandbox = createSandbox();
    sandbox.loadMany([
        'js/systems/InventarioManager.js',
        'js/scenes/Fase2Scene.js'
    ]);
    sandbox.setMany({
        gamePaused: true,
        inventoryOpen: true,
        player: null
    });
    sandbox.run(`
        var __agendados = [];
        setTimeout = function (funcao, ms) { __agendados.push({ funcao: funcao, ms: ms }); return __agendados.length; };
        document._set('hud-jogo');
    `);
    return sandbox;
}

test('Fase2: boss derrotado inicia cena final mesmo pausada e com relogio travado', () => {
    const sandbox = configurarFase2();
    const cena = criarCenaFase2(sandbox);

    sandbox.run('Fase2Scene.prototype.update.call(__sceneFase2)');

    assert.deepEqual(cena.scene.iniciadas, []);
    assert.equal(cena._phase3Started, true);
    assert.equal(sandbox.evaluate('document.getElementById("hud-jogo").style.display'), 'none');

    const agendados = sandbox.evaluate('__agendados');
    assert.equal(agendados.length, 1);
    assert.equal(agendados[0].ms, 700);

    sandbox.run('__agendados[0].funcao()');
    assert.deepEqual(cena.scene.iniciadas, ['CenaFinal']);
});

test('Fase2: transicao final nao dispara duas vezes', () => {
    const sandbox = configurarFase2();
    const cena = criarCenaFase2(sandbox);

    sandbox.run('Fase2Scene.prototype.update.call(__sceneFase2)');
    sandbox.run('Fase2Scene.prototype.update.call(__sceneFase2)');
    sandbox.run('__agendados.forEach(function (item) { item.funcao(); })');

    assert.equal(sandbox.evaluate('__agendados.length'), 1);
    assert.deepEqual(cena.scene.iniciadas, ['CenaFinal']);
});

test('Fase2: boss vivo nao inicia cena final', () => {
    const sandbox = configurarFase2();
    const cena = criarCenaFase2(sandbox);
    cena.boss.isDead = false;
    cena.time.delayedCall = () => {};

    sandbox.run('Fase2Scene.prototype.update.call(__sceneFase2)');

    assert.equal(cena._phase3Started, false);
    assert.equal(sandbox.evaluate('__agendados.length'), 0);
});

function criarCenaFinal(sandbox) {
    const eventos = { on: {}, once: {}, botoes: [] };
    const cena = createFakeScene({
        cache: { audio: { has: () => false } },
        textures: { exists: () => false },
        input: {
            enabled: true,
            on(nome, callback) { eventos.on[nome] = callback; },
            once(nome, callback) { eventos.once[nome] = callback; },
            off() {},
            keyboard: {
                on() {},
                once(nome, callback) { eventos.once[nome] = callback; },
                off() {}
            },
            activePointer: { rightButtonDown: () => false }
        },
        scene: { start() {}, stop() {}, restart() {} }
    });
    cena.add.text = (x, y, texto, estilo) => {
        const objeto = createFakeSprite({ x, y, texto, estilo });
        objeto.on = (nome, callback) => { eventos.botoes.push({ nome, callback, objeto }); };
        return objeto;
    };
    cena._chavesImagem = [];
    cena.add.image = (x, y, chave) => {
        cena._chavesImagem.push(chave);
        return createFakeSprite({ x, y, chave });
    };
    cena._eventos = eventos;
    sandbox.set('__cenaFinal', cena);
    sandbox.run('finalCreate.call(__cenaFinal)');
    return cena;
}

test('Cutscene final: toque na tela permite pular e usa texturas validas', () => {
    const sandbox = createGameSandbox();
    const cena = criarCenaFinal(sandbox);

    assert.equal(typeof cena._eventos.on.pointerdown, 'function');
    assert.equal(cena._eventos.botoes.some((evento) => evento.nome === 'pointerdown'), true);
    assert.ok(cena._chavesImagem.length >= 3);
    assert.equal(cena._chavesImagem.every((chave) => typeof chave === 'string' && chave.length > 0), true);
    assert.match(sandbox.evaluate('textoFinalRef.text'), /escuridão/);

    let fades = 0;
    cena.cameras.main.fadeOut = () => { fades++; };
    cena._eventos.on.pointerdown();

    assert.equal(sandbox.evaluate('mudandoDeCenaFinal'), true);
    assert.equal(fades, 1);
});

test('Cutscene final: Encerramento oferece toque e ENTER para voltar ao menu', () => {
    const sandbox = createGameSandbox();
    const cena = criarCenaFinal(sandbox);
    sandbox.run('mudandoDeCenaFinal = false; finalVoltandoAoMenu = false;');
    sandbox.run('encerrarJogoDefinitivamente.call(__cenaFinal)');

    const htmlEnter = sandbox.document.body.children.find((elemento) =>
        String(elemento.innerText || '').includes('Toque'));
    assert.ok(htmlEnter);
    assert.equal(typeof htmlEnter.onclick, 'function');
    assert.equal(typeof cena._eventos.once.pointerdown, 'function');
    assert.equal(typeof cena._eventos.once['keydown-ENTER'], 'function');

    let fades = 0;
    cena.cameras.main.fadeOut = (duracao) => { fades++; assert.equal(duracao, 2000); };
    htmlEnter.onclick();

    assert.equal(sandbox.evaluate('finalVoltandoAoMenu'), true);
    assert.equal(fades, 1);

    htmlEnter.onclick();
    assert.equal(fades, 1);
});
