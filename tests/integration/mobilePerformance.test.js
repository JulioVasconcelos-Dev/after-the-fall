'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { ROOT } = require('../helpers/sandbox');
const { createGameSandbox } = require('../helpers/gameSandbox');

function read(relativePath) {
    return fs.readFileSync(path.join(ROOT, relativePath), 'utf8');
}

test('Mobile: cache do iframe evita busca no DOM a cada frame', () => {
    const sandbox = createGameSandbox();
    const iframe = { isConnected: true, contentWindow: {} };
    sandbox.document._set('hud-jogo', iframe);
    sandbox.set('__iframe', iframe);

    const original = sandbox.document.getElementById;
    let buscas = 0;
    sandbox.document.getElementById = function (id) {
        if (id === 'hud-jogo') buscas++;
        return original.call(this, id);
    };

    assert.equal(sandbox.evaluate('obterHudIframe() === __iframe'), true);
    assert.equal(sandbox.evaluate('obterHudIframe() === __iframe'), true);
    assert.equal(sandbox.evaluate('obterHudIframe() === __iframe'), true);
    assert.equal(buscas, 1);
});

test('Mobile: cache do iframe se atualiza quando o elemento troca', () => {
    const sandbox = createGameSandbox();
    const antigo = { isConnected: true };
    const novo = { isConnected: true };
    sandbox.document._set('hud-jogo', antigo);
    sandbox.set('__antigo', antigo);
    sandbox.set('__novo', novo);

    assert.equal(sandbox.evaluate('obterHudIframe() === __antigo'), true);

    sandbox.document._set('hud-jogo', novo);
    antigo.isConnected = false;

    assert.equal(sandbox.evaluate('obterHudIframe() === __novo'), true);
});

test('Mobile: comandos do HUD continuam chegando ao iframe cacheado', () => {
    const sandbox = createGameSandbox();
    const chamadas = [];
    const iframe = {
        isConnected: true,
        contentWindow: {
            atualizarVida(vida) { chamadas.push(['vida', vida]); },
            atualizarStamina(stamina) { chamadas.push(['stamina', stamina]); },
            atualizarLoucura(loucura) { chamadas.push(['loucura', loucura]); }
        }
    };
    sandbox.document._set('hud-jogo', iframe);

    sandbox.run('obterHudIframe().contentWindow.atualizarVida(80)');
    sandbox.run('obterHudIframe().contentWindow.atualizarStamina(42)');
    sandbox.run('obterHudIframe().contentWindow.atualizarLoucura(17)');

    assert.deepEqual(chamadas, [['vida', 80], ['stamina', 42], ['loucura', 17]]);
});

test('Mobile: main.js nao busca o iframe com getElementById fora do cache', () => {
    const source = read('js/main.js');
    const buscasDiretas = source.match(/document\.getElementById\("hud-jogo"\)/g) || [];

    assert.equal(buscasDiretas.length, 0);
    assert.match(source, /function obterHudIframe\(\)/);
    assert.match(source, /_hudIframeCache\.isConnected !== false/);
});

test('Mobile: Fase2 usa o cache do iframe e nao cria a tecla L a cada frame', () => {
    const source = read('js/scenes/Fase2Scene.js');
    const buscasDiretas = source.match(/document\.getElementById\("hud-jogo"\)/g) || [];

    assert.equal(buscasDiretas.length, 1, 'so o fallback isolado pode usar getElementById');
    assert.match(source, /function obterHudIframeFase2\(\)/);
    assert.match(source, /this\.teclaDefesa = this\.input\.keyboard\.addKey/);
    assert.match(source, /const teclaDefesa = this\.teclaDefesa \|\|/);
});

test('Mobile: resolucao logica e escala FIT permanecem intactas', () => {
    const source = read('js/main.js');

    assert.match(source, /width:\s*1280/);
    assert.match(source, /height:\s*720/);
    assert.match(source, /Phaser\.Scale\.FIT/);
    assert.match(source, /Phaser\.Scale\.CENTER_BOTH/);
});
