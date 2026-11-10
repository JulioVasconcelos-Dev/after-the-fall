'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createGameSandbox } = require('../helpers/gameSandbox');

function seedSaves() {
    return {
        atf_settings: '{"volume":0.4}',
        atf_save: '{"itens":["cruz"]}',
        atf_autosave: '{"scene":"CenaJogo"}',
        atf_checkpoint_slot_1: '{"scene":"CenaJogo"}',
        atf_checkpoint_slot_2: '{"scene":"Fase2Scene"}',
        atf_checkpoint_slot_3: '{"scene":"CenaJogo"}'
    };
}

function iniciarCarregamento(sandbox, search) {
    sandbox.run(`
        __destino = null;
        __fakeThis = {
            scene: {
                stop: function() {},
                start: function(key) { __destino = key; }
            }
        };
        window.location.search = ${JSON.stringify(search)};
        irParaProximaCena.call(__fakeThis);
    `);
    return sandbox.evaluate('__destino');
}

test('Novo jogo limpa autosave e progresso e preserva configuracoes e checkpoints', () => {
    const sandbox = createGameSandbox({ localStorage: seedSaves() });

    const destino = iniciarCarregamento(sandbox, '');

    assert.equal(destino, 'CenaCutscene');
    assert.equal(sandbox.localStorage.getItem('atf_settings'), '{"volume":0.4}');
    assert.equal(sandbox.localStorage.getItem('atf_autosave'), null);
    assert.equal(sandbox.localStorage.getItem('atf_save'), null);
    assert.equal(sandbox.localStorage.getItem('atf_checkpoint_slot_1'), '{"scene":"CenaJogo"}');
    assert.equal(sandbox.localStorage.getItem('atf_checkpoint_slot_2'), '{"scene":"Fase2Scene"}');
    assert.equal(sandbox.localStorage.getItem('atf_checkpoint_slot_3'), '{"scene":"CenaJogo"}');
});

test('Novo jogo reseta atributos, almas e progressao do InventarioManager', () => {
    const sandbox = createGameSandbox({ localStorage: seedSaves() });
    sandbox.setMany({
        player: { x: 0, y: 0 },
        playerHealth: 90,
        playerMaxHealth: 180,
        stamina: 80,
        maxStamina: 170,
        souls: 999,
        inventory: ['cruz', 'agua_benta'],
        selectedHandItem: 'cruz',
        weaponDamage: 95,
        weaponLevel: 5,
        hpLevel: 5,
        spLevel: 5
    });
    sandbox.evaluate(`
        InventarioManager.carregar();
        InventarioManager.adicionarItem("cruz", 2);
        InventarioManager.adicionarAlmas(500);
        InventarioManager.restaurarProgressao({
            arma: { nivel: 4 },
            vida: { nivel: 3 },
            stamina: { nivel: 2 }
        });
        InventarioManager.salvar();
    `);

    iniciarCarregamento(sandbox, '');

    assert.equal(sandbox.evaluate('InventarioManager.almas'), 0);
    assert.equal(sandbox.evaluate('InventarioManager.getProgressaoInfo().arma.nivelAtual'), 1);
    assert.equal(sandbox.evaluate('InventarioManager.getProgressaoInfo().vida.nivelAtual'), 1);
    assert.equal(sandbox.evaluate('InventarioManager.getProgressaoInfo().stamina.nivelAtual'), 1);
    assert.equal(sandbox.localStorage.getItem('atf_save'), null);

    assert.equal(sandbox.evaluate('playerHealth'), 100);
    assert.equal(sandbox.evaluate('playerMaxHealth'), 100);
    assert.equal(sandbox.evaluate('stamina'), 100);
    assert.equal(sandbox.evaluate('maxStamina'), 100);
    assert.equal(sandbox.evaluate('weaponDamage'), 25);
    assert.equal(sandbox.evaluate('weaponLevel'), 1);
    assert.equal(sandbox.evaluate('hpLevel'), 1);
    assert.equal(sandbox.evaluate('spLevel'), 1);
    assert.equal(sandbox.evaluate('souls'), 0);
    assert.equal(sandbox.evaluate('selectedHandItem'), 'espada');
    assert.deepEqual(sandbox.evaluate('inventory'), []);
});

test('Carregar checkpoint preserva autosave, configuracoes e slots', () => {
    const sandbox = createGameSandbox({ localStorage: seedSaves() });

    const destino = iniciarCarregamento(sandbox, '?slot=1');

    assert.equal(destino, 'CenaJogo');
    assert.equal(sandbox.localStorage.getItem('atf_settings'), '{"volume":0.4}');
    assert.equal(sandbox.localStorage.getItem('atf_autosave'), '{"scene":"CenaJogo"}');
    assert.equal(sandbox.localStorage.getItem('atf_save'), '{"itens":["cruz"]}');
    assert.equal(sandbox.localStorage.getItem('atf_checkpoint_slot_2'), '{"scene":"Fase2Scene"}');
});
