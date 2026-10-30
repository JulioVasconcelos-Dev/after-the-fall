'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createSandbox } = require('../helpers/sandbox');
const { createFakeSprite } = require('../helpers/fakePhaser');

function setup() {
    const sandbox = createSandbox();
    sandbox.loadMany(['js/systems/SaveManager.js', 'js/systems/inventario.js']);
    sandbox.setMany({
        souls: 0,
        weaponLevel: 1,
        weaponDamage: 25,
        weaponUpgradeCost: 100,
        attackCooldown: 450,
        hpLevel: 1,
        hpMax: 100,
        hpUpgradeCost: 80,
        spLevel: 1,
        spMax: 100,
        spUpgradeCost: 60,
        playerHealth: 50,
        playerMaxHealth: 100,
        stamina: 90,
        maxStamina: 100,
        staminaRegen: 10,
        inventory: [],
        inventoryOpen: false
    });
    sandbox.set('updateSelectedItemText', () => {});
    sandbox.run('setTimeout = () => 0; clearTimeout = () => {};');
    return sandbox;
}

test('Progressao: uparArma aumenta dano, nivel e custo', () => {
    const sandbox = setup();
    sandbox.evaluate('souls = 200; uparArma()');
    assert.equal(sandbox.evaluate('weaponLevel'), 2);
    assert.equal(sandbox.evaluate('weaponDamage'), 35);
    assert.equal(sandbox.evaluate('weaponUpgradeCost'), 160);
    assert.equal(sandbox.evaluate('souls'), 100);
    assert.equal(sandbox.evaluate('attackCooldown'), 430);
});

test('Progressao: uparArma bloqueia sem almas suficientes', () => {
    const sandbox = setup();
    sandbox.evaluate('souls = 50; uparArma()');
    assert.equal(sandbox.evaluate('weaponLevel'), 1);
    assert.equal(sandbox.evaluate('weaponDamage'), 25);
    assert.equal(sandbox.evaluate('souls'), 50);
});

test('Progressao: uparArma respeita nivel maximo cinco', () => {
    const sandbox = setup();
    sandbox.evaluate('souls = 9999; weaponLevel = 5; uparArma()');
    assert.equal(sandbox.evaluate('weaponLevel'), 5);
    assert.equal(sandbox.evaluate('souls'), 9999);
});

test('Progressao: uparVida aumenta vida maxima e custo', () => {
    const sandbox = setup();
    sandbox.evaluate('souls = 100; uparVida()');
    assert.equal(sandbox.evaluate('hpLevel'), 2);
    assert.equal(sandbox.evaluate('hpMax'), 125);
    assert.equal(sandbox.evaluate('playerMaxHealth'), 125);
    assert.equal(sandbox.evaluate('hpUpgradeCost'), 120);
    assert.equal(sandbox.evaluate('souls'), 20);
});

test('Progressao: uparVida bloqueia no nivel maximo', () => {
    const sandbox = setup();
    sandbox.evaluate('souls = 9999; hpLevel = 5; uparVida()');
    assert.equal(sandbox.evaluate('hpLevel'), 5);
    assert.equal(sandbox.evaluate('hpMax'), 100);
    assert.equal(sandbox.evaluate('souls'), 9999);
});

test('Progressao: uparStamina aumenta stamina e regeneracao', () => {
    const sandbox = setup();
    sandbox.evaluate('souls = 100; uparStamina()');
    assert.equal(sandbox.evaluate('spLevel'), 2);
    assert.equal(sandbox.evaluate('spMax'), 125);
    assert.equal(sandbox.evaluate('maxStamina'), 125);
    assert.equal(sandbox.evaluate('staminaRegen'), 13);
    assert.equal(sandbox.evaluate('souls'), 40);
});

test('Progressao: uparStamina bloqueia no nivel maximo', () => {
    const sandbox = setup();
    sandbox.evaluate('souls = 9999; spLevel = 5; uparStamina()');
    assert.equal(sandbox.evaluate('spLevel'), 5);
    assert.equal(sandbox.evaluate('spMax'), 100);
    assert.equal(sandbox.evaluate('souls'), 9999);
});

test('Progressao: descontarAlmas nunca deixa valor negativo', () => {
    const sandbox = setup();
    sandbox.evaluate('souls = 10; descontarAlmas(50)');
    assert.equal(sandbox.evaluate('souls'), 0);
});

test('Progressao: adicionarAlmas soma e nao deixa negativo', () => {
    const sandbox = setup();
    sandbox.evaluate('souls = 10; adicionarAlmas(5); adicionarAlmas(-50)');
    assert.equal(sandbox.evaluate('souls'), 0);
});

test('Progressao: collectItem adiciona item e destroi sprite', () => {
    const sandbox = setup();
    const item = Object.assign(createFakeSprite(), { itemKey: 'cruz' });
    sandbox.set('__item', item);
    sandbox.set('itemPromptText', { setVisible() {} });
    sandbox.evaluate('collectItem(__item)');
    assert.deepEqual(sandbox.evaluate('inventory'), ['cruz']);
    assert.equal(item.active, false);
});

test('Progressao: salvarEstadoInventario sincroniza SaveManager', () => {
    const sandbox = setup();
    sandbox.evaluate(`
        souls = 77;
        weaponLevel = 3;
        weaponDamage = 45;
        hpLevel = 2;
        hpMax = 125;
        spLevel = 2;
        spMax = 125;
        salvarEstadoInventario();
    `);
    assert.equal(sandbox.evaluate('SaveManager.estadoAtual.souls'), 77);
    assert.equal(sandbox.evaluate('SaveManager.estadoAtual.weaponLevel'), 3);
    assert.equal(sandbox.evaluate('SaveManager.estadoAtual.weaponDamage'), 45);
    assert.equal(sandbox.evaluate('SaveManager.estadoAtual.hpMax'), 125);
    assert.equal(sandbox.evaluate('SaveManager.estadoAtual.spMax'), 125);
});
