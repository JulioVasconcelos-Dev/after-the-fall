'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createSandbox } = require('../helpers/sandbox');

function setup() {
    const sandbox = createSandbox();
    sandbox.loadMany([
        'js/systems/InventarioManager.js',
        'js/systems/SaveManager.js',
        'js/systems/inventario.js'
    ]);
    sandbox.setMany({
        playerHealth: 50,
        playerMaxHealth: 100,
        stamina: 90,
        maxStamina: 100,
        staminaRegen: 10,
        inventory: [],
        souls: 0
    });
    sandbox.set('updateSelectedItemText', () => {});
    sandbox.run('setTimeout = () => 0; clearTimeout = () => {};');
    return sandbox;
}

test('Progressao: uparCategoria arma sobe nivel, gasta almas e recalcula dano', () => {
    const sandbox = setup();
    sandbox.evaluate('InventarioManager.adicionarAlmas(200); InventarioManager.uparCategoria("arma")');
    const info = sandbox.evaluate('InventarioManager.getProgressaoInfo()');
    assert.equal(info.arma.nivelAtual, 2);
    assert.equal(info.arma.custoProximo, 160);
    assert.equal(sandbox.evaluate('InventarioManager.almas'), 100);
    assert.equal(sandbox.evaluate('InventarioManager.getBonusCalculados().weaponDamage'), 35);
});

test('Progressao: uparCategoria bloqueia sem almas suficientes', () => {
    const sandbox = setup();
    sandbox.evaluate('InventarioManager.adicionarAlmas(50)');
    const r = sandbox.evaluate('InventarioManager.uparCategoria("arma")');
    assert.equal(r.ok, false);
    assert.equal(sandbox.evaluate('InventarioManager.getProgressaoInfo().arma.nivelAtual'), 1);
});

test('Progressao: uparCategoria respeita nivel maximo cinco', () => {
    const sandbox = setup();
    sandbox.evaluate('InventarioManager.adicionarAlmas(99999)');
    for (let i = 0; i < 4; i++) sandbox.evaluate('InventarioManager.uparCategoria("arma")');
    const r = sandbox.evaluate('InventarioManager.uparCategoria("arma")');
    assert.equal(r.ok, false);
    assert.equal(sandbox.evaluate('InventarioManager.getProgressaoInfo().arma.nivelAtual'), 5);
});

test('Progressao: atualizarHUDProgressao aplica vida maxima da categoria vida', () => {
    const sandbox = setup();
    sandbox.evaluate('InventarioManager.adicionarAlmas(200); InventarioManager.uparCategoria("vida"); atualizarHUDProgressao()');
    assert.equal(sandbox.evaluate('playerMaxHealth'), 125);
    assert.equal(sandbox.evaluate('hpMax'), 125);
});

test('Progressao: atualizarHUDProgressao aplica stamina e regeneracao', () => {
    const sandbox = setup();
    sandbox.evaluate('InventarioManager.adicionarAlmas(500); InventarioManager.uparCategoria("stamina"); InventarioManager.uparCategoria("stamina"); atualizarHUDProgressao()');
    assert.equal(sandbox.evaluate('maxStamina'), 150);
    assert.equal(sandbox.evaluate('staminaRegen'), 13);
    assert.equal(sandbox.evaluate('spMax'), 150);
});

test('Progressao: adicionarAlmas wrapper atualiza souls e manager', () => {
    const sandbox = setup();
    sandbox.evaluate('adicionarAlmas(30)');
    assert.equal(sandbox.evaluate('souls'), 30);
    assert.equal(sandbox.evaluate('InventarioManager.almas'), 30);
});

test('Progressao: adicionarAlmas wrapper nunca deixa valor negativo', () => {
    const sandbox = setup();
    sandbox.evaluate('souls = 10; adicionarAlmas(-50)');
    assert.equal(sandbox.evaluate('souls'), 0);
    assert.equal(sandbox.evaluate('InventarioManager.almas'), 0);
});

test('Progressao: gastarAlmas nunca deixa valor negativo', () => {
    const sandbox = setup();
    sandbox.evaluate('InventarioManager.adicionarAlmas(10)');
    assert.equal(sandbox.evaluate('InventarioManager.gastarAlmas(50)'), false);
    assert.equal(sandbox.evaluate('InventarioManager.almas'), 10);
});

test('Progressao: sincronizarInventarioManager espelha array legado e almas', () => {
    const sandbox = setup();
    sandbox.set('inventory', ['cruz', 'cruz', 'agua_benta']);
    sandbox.set('souls', 42);
    sandbox.evaluate('sincronizarInventarioManager()');
    assert.equal(sandbox.evaluate('InventarioManager.quantidade("cruz")'), 2);
    assert.equal(sandbox.evaluate('InventarioManager.quantidade("agua_benta")'), 1);
    assert.equal(sandbox.evaluate('InventarioManager.almas'), 42);
});

test('Progressao: salvar sincroniza SaveManager quando existe', () => {
    const sandbox = setup();
    sandbox.evaluate(`
        InventarioManager.adicionarAlmas(500);
        InventarioManager.uparCategoria("arma");
        InventarioManager.salvar();
    `);
    assert.equal(sandbox.evaluate('SaveManager.estadoAtual.weaponLevel'), 2);
    assert.equal(sandbox.evaluate('SaveManager.estadoAtual.weaponDamage'), 35);
});

test('Progressao: _tentarUpar aplica bonus e persiste a progressao no localStorage', () => {
    const sandbox = setup();
    sandbox.evaluate('InventarioManager.adicionarAlmas(200); _tentarUpar("arma")');

    const dados = JSON.parse(sandbox.localStorage.getItem('atf_save'));
    assert.equal(dados.progressao.arma.nivel, 2);
    assert.equal(sandbox.evaluate('weaponDamage'), 35);
    assert.equal(sandbox.evaluate('InventarioManager.almas'), 100);
});
