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
    sandbox.evaluate('InventarioManager.adicionarItem("cruz")');
    assert.deepEqual(sandbox.evaluate('InventarioManager.itens'), ['cruz']);
});

test('InventarioManager: remover item existente', () => {
    const sandbox = setup();
    sandbox.evaluate('InventarioManager.adicionarItem("cruz"); InventarioManager.adicionarItem("agua_benta")');
    assert.equal(sandbox.evaluate('InventarioManager.removerItem("cruz")'), true);
    assert.deepEqual(sandbox.evaluate('InventarioManager.itens'), ['agua_benta']);
});

test('InventarioManager: remover item ausente retorna false', () => {
    const sandbox = setup();
    assert.equal(sandbox.evaluate('InventarioManager.removerItem("cruz")'), false);
});

test('InventarioManager: temItem identifica item presente', () => {
    const sandbox = setup();
    sandbox.evaluate('InventarioManager.adicionarItem("cruz")');
    assert.equal(sandbox.evaluate('InventarioManager.temItem("cruz")'), true);
    assert.equal(sandbox.evaluate('InventarioManager.temItem("agua_benta")'), false);
});

test('InventarioManager: quantidade conta repeticoes', () => {
    const sandbox = setup();
    sandbox.evaluate('InventarioManager.adicionarItem("cruz"); InventarioManager.adicionarItem("cruz"); InventarioManager.adicionarItem("agua_benta")');
    assert.equal(sandbox.evaluate('InventarioManager.quantidade("cruz")'), 2);
    assert.equal(sandbox.evaluate('InventarioManager.quantidade("agua_benta")'), 1);
});

test('InventarioManager: getItensAgrupados agrupa por chave', () => {
    const sandbox = setup();
    sandbox.evaluate('InventarioManager.adicionarItem("cruz"); InventarioManager.adicionarItem("cruz"); InventarioManager.adicionarItem("agua_benta")');
    assert.deepEqual(sandbox.evaluate('InventarioManager.getItensAgrupados()'), { cruz: 2, agua_benta: 1 });
});

test('InventarioManager: adicionarAlmas acumula recursos', () => {
    const sandbox = setup();
    sandbox.evaluate('InventarioManager.adicionarAlmas(50); InventarioManager.adicionarAlmas(25)');
    assert.equal(sandbox.evaluate('InventarioManager.almas'), 75);
});

test('InventarioManager: gastarAlmas desconta apenas com saldo suficiente', () => {
    const sandbox = setup();
    sandbox.evaluate('InventarioManager.adicionarAlmas(50)');
    assert.equal(sandbox.evaluate('InventarioManager.gastarAlmas(30)'), true);
    assert.equal(sandbox.evaluate('InventarioManager.almas'), 20);
    assert.equal(sandbox.evaluate('InventarioManager.gastarAlmas(50)'), false);
    assert.equal(sandbox.evaluate('InventarioManager.almas'), 20);
});

test('InventarioManager: progressao inicia nivel 1 nas tres categorias', () => {
    const sandbox = setup();
    const info = sandbox.evaluate('InventarioManager.getProgressaoInfo()');
    assert.equal(info.arma.nivelAtual, 1);
    assert.equal(info.vida.nivelAtual, 1);
    assert.equal(info.stamina.nivelAtual, 1);
});

test('InventarioManager: uparCategoria gasta almas e sobe nivel', () => {
    const sandbox = setup();
    sandbox.evaluate('InventarioManager.adicionarAlmas(200)');
    const r = sandbox.evaluate('InventarioManager.uparCategoria("arma")');
    assert.equal(r.ok, true);
    assert.equal(r.novoNivel, 2);
    assert.equal(sandbox.evaluate('InventarioManager.almas'), 100);
});

test('InventarioManager: uparCategoria sem almas retorna erro', () => {
    const sandbox = setup();
    sandbox.evaluate('InventarioManager.adicionarAlmas(10)');
    const r = sandbox.evaluate('InventarioManager.uparCategoria("arma")');
    assert.equal(r.ok, false);
    assert.equal(r.msg, 'Almas insuficientes');
});

test('InventarioManager: getBonusCalculados acumula bonus linearmente', () => {
    const sandbox = setup();
    sandbox.evaluate('InventarioManager.adicionarAlmas(5000)');
    sandbox.evaluate('InventarioManager.uparCategoria("arma"); InventarioManager.uparCategoria("arma")');
    const bonus = sandbox.evaluate('InventarioManager.getBonusCalculados()');
    assert.equal(bonus.weaponDamage, 25 + 10 + 15);
    assert.equal(bonus.weaponHitStop, 40);
});

test('InventarioManager: salvar persiste dados no localStorage', () => {
    const sandbox = setup();
    sandbox.evaluate('InventarioManager.adicionarItem("cruz"); InventarioManager.adicionarAlmas(10); InventarioManager.salvar()');
    const saved = JSON.parse(sandbox.localStorage.getItem('atf_save'));
    assert.deepEqual(saved.itens, ['cruz']);
    assert.equal(saved.almas, 10);
    assert.equal(saved.progressao.arma.nivel, 1);
});

test('InventarioManager: carregar restaura dados salvos', () => {
    const sandbox = setup({
        atf_save: JSON.stringify({
            itens: ['agua_benta'],
            almas: 42,
            progressao: {
                arma: { nivel: 3, nodosDesbloqueados: [1, 2, 3] },
                vida: { nivel: 1, nodosDesbloqueados: [1] },
                stamina: { nivel: 1, nodosDesbloqueados: [1] }
            }
        })
    });
    sandbox.evaluate('InventarioManager.carregar()');
    assert.deepEqual(sandbox.evaluate('InventarioManager.itens'), ['agua_benta']);
    assert.equal(sandbox.evaluate('InventarioManager.almas'), 42);
    assert.equal(sandbox.evaluate('InventarioManager.getProgressaoInfo().arma.nivelAtual'), 3);
});

test('InventarioManager: carregar migra save antigo sem progressao', () => {
    const sandbox = setup({
        atf_save: JSON.stringify({ itens: [], almas: 0, armaNivel: 3, vidaMaxima: 150, staminaMaxima: 125 })
    });
    sandbox.evaluate('InventarioManager.carregar()');
    const info = sandbox.evaluate('InventarioManager.getProgressaoInfo()');
    assert.equal(info.arma.nivelAtual, 3);
    assert.equal(info.vida.nivelAtual, 3);
    assert.equal(info.stamina.nivelAtual, 2);
});

test('InventarioManager: carregado marca que o estado ja foi lido', () => {
    const sandbox = setup();
    assert.equal(sandbox.evaluate('InventarioManager.carregado'), false);
    assert.equal(sandbox.evaluate('InventarioManager.carregar()'), false);
    assert.equal(sandbox.evaluate('InventarioManager.carregado'), true);
});

test('InventarioManager: resetar limpa estado e remove save', () => {
    const sandbox = setup({ atf_save: '{}' });
    sandbox.evaluate('InventarioManager.adicionarItem("cruz"); InventarioManager.adicionarAlmas(9); InventarioManager.resetar()');
    assert.deepEqual(sandbox.evaluate('InventarioManager.itens'), []);
    assert.equal(sandbox.evaluate('InventarioManager.almas'), 0);
    assert.equal(sandbox.evaluate('InventarioManager.getBonusCalculados().weaponDamage'), 25);
    assert.equal(sandbox.evaluate('InventarioManager.hudVisivel'), false);
    assert.equal(sandbox.evaluate('InventarioManager.carregado'), false);
    assert.equal(sandbox.localStorage.getItem('atf_save'), null);
});

test('InventarioManager: carregar normaliza progressao invalida', () => {
    const sandbox = setup({
        atf_save: JSON.stringify({
            itens: 'invalido',
            almas: -20,
            progressao: {
                arma: { nivel: 99, nodosDesbloqueados: [1, 99] },
                vida: { nivel: 'abc', nodosDesbloqueados: 'invalido' },
                stamina: { nivel: 0, nodosDesbloqueados: [1, 2, 3] }
            }
        })
    });

    assert.equal(sandbox.evaluate('InventarioManager.carregar()'), true);
    assert.deepEqual(sandbox.evaluate('InventarioManager.itens'), []);
    assert.equal(sandbox.evaluate('InventarioManager.almas'), 0);

    const info = sandbox.evaluate('InventarioManager.getProgressaoInfo()');
    assert.equal(info.arma.nivelAtual, 5);
    assert.deepEqual(info.arma.nodos.map((nodo) => nodo.desbloqueado), [true, true, true, true, true]);
    assert.equal(info.vida.nivelAtual, 1);
    assert.equal(info.stamina.nivelAtual, 1);
});
