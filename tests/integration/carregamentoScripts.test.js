'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { ROOT, createSandbox } = require('../helpers/sandbox');

function scriptsDoJogoHtml() {
    const html = fs.readFileSync(path.join(ROOT, 'html', 'jogo.html'), 'utf8');
    return Array.from(html.matchAll(/<script[^>]+src="([^"]+)"/g))
        .map((match) => match[1])
        .filter((ref) => !ref.startsWith('http'));
}

function paraCaminhoRaiz(ref) {
    return ref.replace(/^\.\.\//, '').split('?')[0];
}

test('Carregamento: todos os scripts de jogo.html carregam sem erro', () => {
    const scripts = scriptsDoJogoHtml();
    assert.ok(scripts.length > 0, 'jogo.html deve referenciar scripts locais');

    const sandbox = createSandbox();
    scripts.forEach((ref) => {
        const rel = paraCaminhoRaiz(ref);
        assert.doesNotThrow(() => sandbox.load(rel), `Falha ao carregar ${rel}`);
    });
});

test('Carregamento: globais esperados existem apos carregar tudo', () => {
    const sandbox = createSandbox();
    scriptsDoJogoHtml().forEach((ref) => sandbox.load(paraCaminhoRaiz(ref)));

    [
        'SettingsManager',
        'InventarioManager',
        'TransicaoManager',
        'InteracaoManager',
        'SaveManager',
        'FXSystem',
        'LightingSystem',
        'LoucuraSystem',
        'spawnSoulOrbs',
        'createSoulOrbTexture',
        'updateSoulOrbs',
        'clearAllSoulOrbs',
        'game'
    ].forEach((nome) => {
        assert.notEqual(sandbox.evaluate(`typeof ${nome}`), 'undefined', `${nome} deve estar definido`);
    });

    ['CasaScene', 'CorredorScene', 'Fase2Scene'].forEach((nome) => {
        assert.equal(sandbox.evaluate(`typeof ${nome}`), 'function', `${nome} deve ser uma classe`);
    });

    assert.notEqual(sandbox.window.LoucuraOverlay, undefined, 'LoucuraOverlay deve estar exposto em window');
    assert.equal(typeof sandbox.window.LoucuraOverlay.ativar, 'function');
    assert.equal(typeof sandbox.window.LoucuraOverlay.desativar, 'function');
});

test('Carregamento: configuracao do Phaser e criada com as cenas esperadas', () => {
    const sandbox = createSandbox();
    scriptsDoJogoHtml().forEach((ref) => sandbox.load(paraCaminhoRaiz(ref)));

    const game = sandbox.get('game');
    assert.ok(game, 'instancia do Phaser.Game deve existir');
    assert.ok(Array.isArray(game.config.scene), 'config.scene deve ser uma lista');

    const chaves = game.config.scene.map((cena) => cena.key || cena);
    ['CenaLoading', 'CenaCutscene', 'CenaJogo', 'CenaFinal'].forEach((chave) => {
        assert.ok(chaves.includes(chave), `cena ${chave} deve estar registrada`);
    });
    assert.ok(game.config.scene.includes(sandbox.get('CasaScene')));
    assert.ok(game.config.scene.includes(sandbox.get('CorredorScene')));
    assert.ok(game.config.scene.includes(sandbox.get('Fase2Scene')));
});
