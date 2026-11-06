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

test('Novo jogo preserva configuracoes, progresso e checkpoints e limpa autosave', () => {
    const sandbox = createGameSandbox({ localStorage: seedSaves() });

    const destino = iniciarCarregamento(sandbox, '');

    assert.equal(destino, 'CenaCutscene');
    assert.equal(sandbox.localStorage.getItem('atf_settings'), '{"volume":0.4}');
    assert.equal(sandbox.localStorage.getItem('atf_autosave'), null);
    assert.equal(sandbox.localStorage.getItem('atf_save'), '{"itens":["cruz"]}');
    assert.equal(sandbox.localStorage.getItem('atf_checkpoint_slot_1'), '{"scene":"CenaJogo"}');
    assert.equal(sandbox.localStorage.getItem('atf_checkpoint_slot_2'), '{"scene":"Fase2Scene"}');
    assert.equal(sandbox.localStorage.getItem('atf_checkpoint_slot_3'), '{"scene":"CenaJogo"}');
});

test('Novo jogo preserva progresso e almas do InventarioManager', () => {
    const sandbox = createGameSandbox({ localStorage: seedSaves() });
    sandbox.setMany({ player: { x: 0, y: 0 }, playerHealth: 90, souls: 999 });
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

    assert.equal(sandbox.evaluate('InventarioManager.almas'), 500);
    assert.equal(sandbox.evaluate('InventarioManager.getProgressaoInfo().arma.nivelAtual'), 4);
    assert.equal(sandbox.evaluate('InventarioManager.getProgressaoInfo().vida.nivelAtual'), 3);
    assert.equal(sandbox.evaluate('InventarioManager.getProgressaoInfo().stamina.nivelAtual'), 2);
    assert.notEqual(sandbox.localStorage.getItem('atf_save'), null);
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
