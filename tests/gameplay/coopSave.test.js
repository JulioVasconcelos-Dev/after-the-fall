'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createSandbox } = require('../helpers/sandbox');

function setup() {
    const sandbox = createSandbox();
    sandbox.set('player', { x: 100, y: 200, body: { setVelocity() {} } });
    sandbox.set('playerHealth', 100);
    sandbox.set('inventory', []);
    sandbox.load('js/systems/SaveManager.js');
    return sandbox;
}

test('COOP: SaveManager não grava autosave, slots ou snapshots com coop ativo', () => {
    const sandbox = setup();
    sandbox.set('coopEstado', { ativo: true });
    const SaveManager = sandbox.get('SaveManager');

    SaveManager.salvarAuto();
    SaveManager.salvarCheckpoint(1, 'checkpoint');
    SaveManager.marcarBauAberto('bau');
    SaveManager.marcarInimigoMorto('inimigo');
    SaveManager.salvarSnapshotBoss('fase2');
    SaveManager.deletarAutosave();
    SaveManager.deletarTudo();

    assert.equal(sandbox.evaluate('localStorage.getItem("atf_autosave")'), null);
    assert.equal(sandbox.evaluate('localStorage.getItem("atf_checkpoint_slot_1")'), null);
    assert.equal(sandbox.evaluate('localStorage.getItem("atf_save")'), null);
    assert.equal(SaveManager.bauAberto('bau'), false);
    assert.equal(SaveManager.inimigoMorto('inimigo'), false);
});

test('COOP: SaveManager continua gravando fora do modo cooperativo', () => {
    const sandbox = setup();
    sandbox.set('coopEstado', { ativo: false });
    const SaveManager = sandbox.get('SaveManager');

    SaveManager.salvarAuto();
    assert.ok(sandbox.evaluate('localStorage.getItem("atf_autosave")'));
});

test('COOP: SaveManager não carrega autosave ou checkpoint durante a partida', () => {
    const sandbox = setup();
    sandbox.set('coopEstado', { ativo: true });
    sandbox.evaluate(`
        localStorage.setItem('atf_autosave', JSON.stringify({ playerHealth: 12 }));
        localStorage.setItem('atf_checkpoint_slot_1', JSON.stringify({ playerHealth: 34 }));
        SaveManager.estadoPendente = { playerHealth: 56 };
    `);
    const SaveManager = sandbox.get('SaveManager');

    assert.equal(SaveManager.carregarAuto(), false);
    assert.equal(SaveManager.carregarCheckpoint(1), false);
    SaveManager.aplicarEstadoPendente();

    assert.equal(sandbox.evaluate('playerHealth'), 100);
    assert.equal(sandbox.evaluate('SaveManager.estadoPendente'), null);
});

test('COOP: recorde usa chave própria e não toca nos saves da campanha', () => {
    const sandbox = setup();
    sandbox.set('coopEstado', { ativo: true });
    sandbox.evaluate('localStorage.setItem("atf_coop_recorde", "12")');

    assert.equal(sandbox.evaluate('localStorage.getItem("atf_coop_recorde")'), '12');
    assert.equal(sandbox.evaluate('localStorage.getItem("atf_autosave")'), null);
});
