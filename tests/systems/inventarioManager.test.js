'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createSandbox } = require('../helpers/sandbox');

function setup(seed = {}) {
    const sandbox = createSandbox({ localStorage: seed });
    sandbox.load('js/systems/InventarioManager.js');
    return sandbox;
}

test('InventarioManager: adicionar item na lista', () => {
    const sandbox = setup();
    sandbox.evaluate('InventarioManager.adicionar("cruz")');
    assert.deepEqual(sandbox.evaluate('InventarioManager.itens'), ['cruz']);
});

test('InventarioManager: remover item existente', () => {
    const sandbox = setup();
    sandbox.evaluate('InventarioManager.adicionar("cruz"); InventarioManager.adicionar("agua_benta")');
    assert.equal(sandbox.evaluate('InventarioManager.remover("cruz")'), true);
    assert.deepEqual(sandbox.evaluate('InventarioManager.itens'), ['agua_benta']);
});

test('InventarioManager: remover item ausente retorna false', () => {
    const sandbox = setup();
    assert.equal(sandbox.evaluate('InventarioManager.remover("cruz")'), false);
});

test('InventarioManager: tem identifica item presente', () => {
    const sandbox = setup();
    sandbox.evaluate('InventarioManager.adicionar("cruz")');
    assert.equal(sandbox.evaluate('InventarioManager.tem("cruz")'), true);
    assert.equal(sandbox.evaluate('InventarioManager.tem("agua_benta")'), false);
});

test('InventarioManager: quantidade conta repeticoes', () => {
    const sandbox = setup();
    sandbox.evaluate('InventarioManager.adicionar("cruz"); InventarioManager.adicionar("cruz"); InventarioManager.adicionar("agua_benta")');
    assert.equal(sandbox.evaluate('InventarioManager.quantidade("cruz")'), 2);
    assert.equal(sandbox.evaluate('InventarioManager.quantidade("agua_benta")'), 1);
});

test('InventarioManager: adicionarAlmas acumula recursos', () => {
    const sandbox = setup();
    sandbox.evaluate('InventarioManager.adicionarAlmas(50); InventarioManager.adicionarAlmas(25)');
    assert.equal(sandbox.evaluate('InventarioManager.almas'), 75);
});

test('InventarioManager: salvar persiste dados no localStorage', () => {
    const sandbox = setup();
    sandbox.evaluate('InventarioManager.adicionar("cruz"); InventarioManager.adicionarAlmas(10); InventarioManager.salvar()');
    const saved = JSON.parse(sandbox.localStorage.getItem('atf_save'));
    assert.deepEqual(saved.itens, ['cruz']);
    assert.equal(saved.almas, 10);
    assert.equal(saved.armaNivel, 1);
});

test('InventarioManager: carregar restaura dados salvos', () => {
    const sandbox = setup({ atf_save: JSON.stringify({ itens: ['agua_benta'], almas: 42, armaNivel: 3, armaDano: 45 }) });
    sandbox.evaluate('InventarioManager.carregar()');
    assert.deepEqual(sandbox.evaluate('InventarioManager.itens'), ['agua_benta']);
    assert.equal(sandbox.evaluate('InventarioManager.almas'), 42);
    assert.equal(sandbox.evaluate('InventarioManager.armaNivel'), 3);
    assert.equal(sandbox.evaluate('InventarioManager.armaDano'), 45);
});

test('InventarioManager: resetar limpa estado e remove save', () => {
    const sandbox = setup({ atf_save: '{}' });
    sandbox.evaluate('InventarioManager.adicionar("cruz"); InventarioManager.adicionarAlmas(9); InventarioManager.resetar()');
    assert.deepEqual(sandbox.evaluate('InventarioManager.itens'), []);
    assert.equal(sandbox.evaluate('InventarioManager.almas'), 0);
    assert.equal(sandbox.evaluate('InventarioManager.armaDano'), 25);
    assert.equal(sandbox.evaluate('InventarioManager.hudVisivel'), false);
    assert.equal(sandbox.localStorage.getItem('atf_save'), null);
});
