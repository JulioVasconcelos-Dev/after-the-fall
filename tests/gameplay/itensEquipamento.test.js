'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createGameSandbox } = require('../helpers/gameSandbox');
const { createFakeSprite } = require('../helpers/fakePhaser');

function setup() {
    const sandbox = createGameSandbox();
    sandbox.setMany({
        inventory: [],
        selectedHandItem: 'espada',
        playerHealth: 100,
        playerMaxHealth: 100,
        handHudContainer: null
    });
    return sandbox;
}

test('Itens: ITEM_DATA define espada, agua benta e cruz', () => {
    const sandbox = setup();
    assert.deepEqual(sandbox.evaluate('Object.keys(ITEM_DATA)'), ['espada', 'agua_benta', 'cruz']);
});

test('Itens: espada e equipamento permanente', () => {
    const sandbox = setup();
    assert.equal(sandbox.evaluate('ITEM_DATA.espada.name'), 'A Palavra de Deus');
    assert.equal(sandbox.evaluate('ITEM_DATA.espada.consumable'), false);
});

test('Itens: cruz e consumivel e cura a vida toda', () => {
    const sandbox = setup();
    assert.equal(sandbox.evaluate('ITEM_DATA.cruz.consumable'), true);
    assert.equal(sandbox.evaluate('ITEM_DATA.cruz.curaTotal'), true);
});

test('Itens: agua benta e consumivel', () => {
    const sandbox = setup();
    assert.equal(sandbox.evaluate('ITEM_DATA.agua_benta.consumable'), true);
    assert.equal(sandbox.evaluate('ITEM_DATA.agua_benta.name'), 'Água Benta');
});

test('Itens: getInventoryCount conta apenas a chave pedida', () => {
    const sandbox = setup();
    sandbox.set('inventory', ['cruz', 'agua_benta', 'cruz']);
    assert.equal(sandbox.evaluate('getInventoryCount("cruz")'), 2);
    assert.equal(sandbox.evaluate('getInventoryCount("agua_benta")'), 1);
    assert.equal(sandbox.evaluate('getInventoryCount("espada")'), 0);
});

test('Itens: collectItem adiciona ao inventario e destroi item', () => {
    const sandbox = setup();
    const item = Object.assign(createFakeSprite(), { itemKey: 'cruz' });
    sandbox.set('__item', item);
    sandbox.evaluate('collectItem(__item)');
    assert.deepEqual(sandbox.evaluate('inventory'), ['cruz']);
    assert.equal(item.active, false);
});

test('Itens: collectItem ignora item com chave invalida', () => {
    const sandbox = setup();
    const item = Object.assign(createFakeSprite(), { itemKey: 'invalido' });
    sandbox.set('__item', item);
    sandbox.set('console', { log() {}, warn() {}, error() {} });
    sandbox.evaluate('collectItem(__item)');
    assert.deepEqual(sandbox.evaluate('inventory'), []);
    assert.equal(item.active, true);
});

test('Itens: selectHandItem sempre permite espada', () => {
    const sandbox = setup();
    sandbox.evaluate('selectHandItem("espada")');
    assert.equal(sandbox.evaluate('selectedHandItem'), 'espada');
});

test('Itens: selectHandItem nao troca para item ausente', () => {
    const sandbox = setup();
    sandbox.evaluate('selectedHandItem = "espada"; selectHandItem("cruz")');
    assert.equal(sandbox.evaluate('selectedHandItem'), 'espada');
});

test('Itens: selectHandItem troca para item presente', () => {
    const sandbox = setup();
    sandbox.set('inventory', ['cruz']);
    sandbox.evaluate('selectHandItem("cruz")');
    assert.equal(sandbox.evaluate('selectedHandItem'), 'cruz');
});

test('Itens: cycleSelectedHandItem pula itens ausentes', () => {
    const sandbox = setup();
    sandbox.set('inventory', ['cruz']);
    sandbox.evaluate('selectedHandItem = "espada"; cycleSelectedHandItem(1)');
    assert.equal(sandbox.evaluate('selectedHandItem'), 'cruz');
});

test('Itens: cycleSelectedHandItem mantem espada quando nao ha itens', () => {
    const sandbox = setup();
    sandbox.evaluate('selectedHandItem = "cruz"; cycleSelectedHandItem(1)');
    assert.equal(sandbox.evaluate('selectedHandItem'), 'espada');
});

test('Itens: cycleSelectedHandItem funciona para tras', () => {
    const sandbox = setup();
    sandbox.set('inventory', ['agua_benta']);
    sandbox.evaluate('selectedHandItem = "espada"; cycleSelectedHandItem(-1)');
    assert.equal(sandbox.evaluate('selectedHandItem'), 'agua_benta');
});

test('Itens: removeInventoryItem remove uma ocorrencia', () => {
    const sandbox = setup();
    sandbox.set('inventory', ['cruz', 'cruz']);
    assert.equal(sandbox.evaluate('removeInventoryItem("cruz")'), true);
    assert.deepEqual(sandbox.evaluate('inventory'), ['cruz']);
});

test('Itens: removeInventoryItem retorna false quando ausente', () => {
    const sandbox = setup();
    assert.equal(sandbox.evaluate('removeInventoryItem("cruz")'), false);
});

test('Itens: removeInventoryItem volta para espada se item equipado acabar', () => {
    const sandbox = setup();
    sandbox.set('inventory', ['cruz']);
    sandbox.set('selectedHandItem', 'cruz');
    sandbox.evaluate('removeInventoryItem("cruz")');
    assert.equal(sandbox.evaluate('selectedHandItem'), 'espada');
});

test('Itens: useCruz cura a vida toda e consome unidade', () => {
    const sandbox = setup();
    sandbox.set('inventory', ['cruz']);
    sandbox.set('playerHealth', 30);
    sandbox.evaluate('useCruz()');
    assert.equal(sandbox.evaluate('playerHealth'), 100);
    assert.deepEqual(sandbox.evaluate('inventory'), []);
});

test('Itens: useCruz cura ate o maximo quando a vida maxima foi upgradada', () => {
    const sandbox = setup();
    sandbox.set('inventory', ['cruz']);
    sandbox.set('playerHealth', 10);
    sandbox.set('playerMaxHealth', 140);
    sandbox.evaluate('useCruz()');
    assert.equal(sandbox.evaluate('playerHealth'), 140);
    assert.deepEqual(sandbox.evaluate('inventory'), []);
});

test('Itens: useCruz nao cura alem do maximo', () => {
    const sandbox = setup();
    sandbox.set('inventory', ['cruz']);
    sandbox.set('playerHealth', 90);
    sandbox.evaluate('useCruz()');
    assert.equal(sandbox.evaluate('playerHealth'), 100);
});

test('Itens: useCruz nao consome quando vida esta cheia', () => {
    const sandbox = setup();
    sandbox.set('inventory', ['cruz']);
    sandbox.evaluate('useCruz()');
    assert.equal(sandbox.evaluate('playerHealth'), 100);
    assert.deepEqual(sandbox.evaluate('inventory'), ['cruz']);
});

test('Itens: useSelectedHandItem com espada chama ataque', () => {
    const sandbox = setup();
    let atacou = false;
    sandbox.set('playerAttack', () => {
        atacou = true;
    });
    sandbox.evaluate('useSelectedHandItem({})');
    assert.equal(atacou, true);
});

test('Itens: useSelectedHandItem com agua benta chama arremesso', () => {
    const sandbox = setup();
    let arremessou = false;
    sandbox.set('inventory', ['agua_benta']);
    sandbox.set('selectedHandItem', 'agua_benta');
    sandbox.set('useAguaBenta', () => {
        arremessou = true;
    });
    sandbox.evaluate('useSelectedHandItem({})');
    assert.equal(arremessou, true);
});

test('Itens: useSelectedHandItem volta para espada se item sumiu', () => {
    const sandbox = setup();
    sandbox.set('selectedHandItem', 'cruz');
    sandbox.evaluate('useSelectedHandItem({})');
    assert.equal(sandbox.evaluate('selectedHandItem'), 'espada');
});

test('Itens: useSelectedHandItem bloqueado durante defesa', () => {
    const sandbox = setup();
    let atacou = false;
    sandbox.set('isDefending', true);
    sandbox.set('playerAttack', () => {
        atacou = true;
    });
    sandbox.evaluate('useSelectedHandItem({})');
    assert.equal(atacou, false);
});
