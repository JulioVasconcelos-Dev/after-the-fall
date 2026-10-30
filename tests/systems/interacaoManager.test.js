'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createSandbox } = require('../helpers/sandbox');

function setup() {
    const sandbox = createSandbox();
    sandbox.load('js/systems/InteracaoManager.js');
    return sandbox;
}

test('InteracaoManager: registrar adiciona objeto e callback', () => {
    const sandbox = setup();
    sandbox.evaluate('InteracaoManager.registrar({ active: true, x: 0, y: 0 }, () => {})');
    assert.equal(sandbox.evaluate('InteracaoManager.objetos.length'), 1);
    assert.equal(typeof sandbox.evaluate('InteracaoManager.objetos[0].callback'), 'function');
});

test('InteracaoManager: remover retira objeto registrado', () => {
    const sandbox = setup();
    const objeto = { active: true, x: 0, y: 0 };
    sandbox.set('__objeto', objeto);
    sandbox.evaluate('InteracaoManager.registrar(__objeto, () => {}); InteracaoManager.remover(__objeto)');
    assert.equal(sandbox.evaluate('InteracaoManager.objetos.length'), 0);
});

test('InteracaoManager: limpar zera objetos e objeto proximo', () => {
    const sandbox = setup();
    sandbox.evaluate('InteracaoManager.registrar({ active: true, x: 0, y: 0 }, () => {}); InteracaoManager.objetoProximo = {}; InteracaoManager.limpar()');
    assert.equal(sandbox.evaluate('InteracaoManager.objetos.length'), 0);
    assert.equal(sandbox.evaluate('InteracaoManager.objetoProximo'), null);
});

test('InteracaoManager: atualizar detecta objeto dentro do raio', () => {
    const sandbox = setup();
    sandbox.evaluate('InteracaoManager.registrar({ active: true, x: 50, y: 0 }, () => {})');
    const proximo = sandbox.evaluate('InteracaoManager.atualizar(0, 0)');
    assert.equal(proximo.objeto.x, 50);
});

test('InteracaoManager: atualizar ignora objeto fora do raio', () => {
    const sandbox = setup();
    sandbox.evaluate('InteracaoManager.registrar({ active: true, x: 200, y: 0 }, () => {})');
    assert.equal(sandbox.evaluate('InteracaoManager.atualizar(0, 0)'), null);
});

test('InteracaoManager: atualizar ignora objeto inativo', () => {
    const sandbox = setup();
    sandbox.evaluate('InteracaoManager.registrar({ active: false, x: 10, y: 0 }, () => {})');
    assert.equal(sandbox.evaluate('InteracaoManager.atualizar(0, 0)'), null);
});

test('InteracaoManager: interagir executa callback do objeto proximo', () => {
    const sandbox = setup();
    sandbox.evaluate(`
        __chamou = false;
        __objeto = { active: true, x: 10, y: 0 };
        InteracaoManager.registrar(__objeto, () => { __chamou = true; });
        InteracaoManager.atualizar(0, 0);
        InteracaoManager.interagir();
    `);
    assert.equal(sandbox.evaluate('__chamou'), true);
});
