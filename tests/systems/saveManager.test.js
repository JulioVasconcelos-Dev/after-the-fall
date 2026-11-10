'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createSandbox } = require('../helpers/sandbox');
const { createFakeSprite } = require('../helpers/fakePhaser');

function setup(seed = {}) {
    const sandbox = createSandbox({ localStorage: seed });
    sandbox.load('js/systems/SaveManager.js');
    return sandbox;
}

test('SaveManager: estado base usa valores padrao sem jogador', () => {
    const sandbox = setup();
    const state = sandbox.evaluate('SaveManager.criarEstadoBase()');
    assert.equal(state.scene, 'CenaJogo');
    assert.deepEqual(state.player, { x: 1000, y: 560 });
    assert.equal(state.playerHealth, 100);
    assert.equal(state.stamina, 100);
    assert.equal(state.maxStamina, 100);
    assert.equal(state.selectedHandItem, 'espada');
    assert.equal(state.souls, 0);
});

test('SaveManager: estado base le posicao, vida e inventario globais', () => {
    const sandbox = setup();
    sandbox.setMany({
        player: Object.assign(createFakeSprite(), { x: 321, y: 654 }),
        playerHealth: 77,
        stamina: 44,
        playerMaxHealth: 120,
        inventory: ['cruz', 'agua_benta'],
        souls: 90,
        vidaLevel: 2,
        danoLevel: 3,
        staminaLevel: 4,
        selectedHandItem: 'cruz'
    });
    const state = sandbox.evaluate('SaveManager.criarEstadoBase()');
    assert.deepEqual(state.player, { x: 321, y: 654 });
    assert.equal(state.playerHealth, 77);
    assert.equal(state.stamina, 44);
    assert.deepEqual(state.inventory, ['cruz', 'agua_benta']);
    assert.equal(state.souls, 90);
    assert.equal(state.vidaLevel, 2);
    assert.equal(state.danoLevel, 3);
    assert.equal(state.selectedHandItem, 'cruz');
});

test('SaveManager: detecta Fase2Scene ativa no estado base', () => {
    const sandbox = setup();
    const fase2 = { sys: { isActive: () => true } };
    sandbox.set('game', {
        scene: {
            getScene(key) {
                return key === 'Fase2Scene' ? fase2 : null;
            }
        }
    });
    assert.equal(sandbox.evaluate('SaveManager.criarEstadoBase().scene'), 'Fase2Scene');
});

test('SaveManager: salvarAuto nao grava sem jogador', () => {
    const sandbox = setup();
    sandbox.evaluate('SaveManager.salvarAuto()');
    assert.equal(sandbox.localStorage.getItem('atf_autosave'), null);
});

test('SaveManager: salvarAuto grava estado e atualiza estadoAtual', () => {
    const sandbox = setup();
    sandbox.set('player', Object.assign(createFakeSprite(), { x: 10, y: 20 }));
    sandbox.set('playerHealth', 61);
    sandbox.evaluate('SaveManager.salvarAuto()');
    const saved = JSON.parse(sandbox.localStorage.getItem('atf_autosave'));
    assert.equal(saved.player.x, 10);
    assert.equal(saved.playerHealth, 61);
    assert.equal(sandbox.evaluate('SaveManager.estadoAtual.playerHealth'), 61);
});

test('SaveManager: carregarAuto retorna false sem autosave', () => {
    const sandbox = setup();
    assert.equal(sandbox.evaluate('SaveManager.carregarAuto()'), false);
});

test('SaveManager: carregarAuto restaura estado e estadoPendente', () => {
    const sandbox = setup();
    const payload = { playerHealth: 15, scene: 'CenaJogo', inventory: ['cruz'] };
    sandbox.localStorage.setItem('atf_autosave', JSON.stringify(payload));
    assert.equal(sandbox.evaluate('SaveManager.carregarAuto()'), true);
    assert.equal(sandbox.evaluate('SaveManager.estadoAtual.playerHealth'), 15);
    assert.equal(sandbox.evaluate('SaveManager.estadoPendente.playerHealth'), 15);
});

test('SaveManager: carregarAuto ignora autosave corrompido', () => {
    const sandbox = setup();
    sandbox.localStorage.setItem('atf_autosave', '{invalido');
    assert.equal(sandbox.evaluate('SaveManager.carregarAuto()'), false);
    assert.equal(sandbox.evaluate('SaveManager.estadoPendente'), null);
});

test('SaveManager: salvarCheckpoint grava slot e autosave com coordenadas', () => {
    const sandbox = setup();
    sandbox.set('player', Object.assign(createFakeSprite(), { x: 500, y: 560 }));
    sandbox.evaluate('SaveManager.salvarCheckpoint(2, "igreja")');
    const slot = JSON.parse(sandbox.localStorage.getItem('atf_checkpoint_slot_2'));
    const auto = JSON.parse(sandbox.localStorage.getItem('atf_autosave'));
    assert.equal(slot.checkpoint.id, 'igreja');
    assert.equal(slot.checkpoint.x, 500);
    assert.equal(slot.checkpoint.y, 560);
    assert.equal(auto.checkpoint.id, 'igreja');
});

test('SaveManager: carregarCheckpoint retorna false para slot inexistente', () => {
    const sandbox = setup();
    assert.equal(sandbox.evaluate('SaveManager.carregarCheckpoint(3)'), false);
});

test('SaveManager: carregarCheckpoint restaura slot correto', () => {
    const sandbox = setup();
    sandbox.localStorage.setItem('atf_checkpoint_slot_1', JSON.stringify({ playerHealth: 33, scene: 'CenaJogo' }));
    assert.equal(sandbox.evaluate('SaveManager.carregarCheckpoint(1)'), true);
    assert.equal(sandbox.evaluate('SaveManager.estadoAtual.playerHealth'), 33);
});

test('SaveManager: carregarCheckpoint ignora slot corrompido', () => {
    const sandbox = setup();
    sandbox.localStorage.setItem('atf_checkpoint_slot_1', '{invalido');
    assert.equal(sandbox.evaluate('SaveManager.carregarCheckpoint(1)'), false);
    assert.equal(sandbox.evaluate('SaveManager.estadoPendente'), null);
});

test('SaveManager: slotExiste diferencia vazio e preenchido', () => {
    const sandbox = setup();
    assert.equal(sandbox.evaluate('SaveManager.slotExiste(1)'), false);
    sandbox.localStorage.setItem('atf_checkpoint_slot_1', '{}');
    assert.equal(sandbox.evaluate('SaveManager.slotExiste(1)'), true);
});

test('SaveManager: marca e consulta bau aberto por id', () => {
    const sandbox = setup();
    sandbox.evaluate('SaveManager.marcarBauAberto("bau_1")');
    assert.equal(sandbox.evaluate('SaveManager.bauAberto("bau_1")'), true);
    assert.equal(sandbox.evaluate('SaveManager.bauAberto("bau_2")'), false);
});

test('SaveManager: ignora id vazio ao marcar bau', () => {
    const sandbox = setup();
    sandbox.evaluate('SaveManager.marcarBauAberto("")');
    assert.deepEqual(sandbox.evaluate('SaveManager.estadoAtual.openedChests'), {});
});

test('SaveManager: marca e consulta inimigo morto por id', () => {
    const sandbox = setup();
    sandbox.evaluate('SaveManager.marcarInimigoMorto("horda_1")');
    assert.equal(sandbox.evaluate('SaveManager.inimigoMorto("horda_1")'), true);
    assert.equal(sandbox.evaluate('SaveManager.inimigoMorto("horda_2")'), false);
});

test('SaveManager: getRespawnPoint usa checkpoint quando existe', () => {
    const sandbox = setup();
    sandbox.evaluate('SaveManager.estadoAtual.checkpoint = { x: 444, y: 555 }');
    assert.deepEqual(sandbox.evaluate('SaveManager.getRespawnPoint()'), { x: 444, y: 555 });
});

test('SaveManager: getRespawnPoint usa padrao sem checkpoint', () => {
    const sandbox = setup();
    assert.deepEqual(sandbox.evaluate('SaveManager.getRespawnPoint()'), { x: 1000, y: 300 });
});

test('SaveManager: deletarAutosave preserva slots de checkpoint', () => {
    const sandbox = setup();
    sandbox.localStorage.setItem('atf_autosave', '{}');
    sandbox.localStorage.setItem('atf_checkpoint_slot_1', '{}');
    sandbox.evaluate('SaveManager.deletarAutosave()');
    assert.equal(sandbox.localStorage.getItem('atf_autosave'), null);
    assert.equal(sandbox.localStorage.getItem('atf_checkpoint_slot_1'), '{}');
});

test('SaveManager: deletarSlot remove apenas o slot informado', () => {
    const sandbox = setup();
    sandbox.localStorage.setItem('atf_checkpoint_slot_1', '{}');
    sandbox.localStorage.setItem('atf_checkpoint_slot_2', '{}');
    sandbox.evaluate('SaveManager.deletarSlot(1)');
    assert.equal(sandbox.localStorage.getItem('atf_checkpoint_slot_1'), null);
    assert.equal(sandbox.localStorage.getItem('atf_checkpoint_slot_2'), '{}');
});

test('SaveManager: deletarTudo remove autosave e os tres slots', () => {
    const sandbox = setup();
    sandbox.localStorage.setItem('atf_autosave', '{}');
    [1, 2, 3].forEach((slot) => sandbox.localStorage.setItem(`atf_checkpoint_slot_${slot}`, '{}'));
    sandbox.evaluate('SaveManager.deletarTudo()');
    assert.equal(sandbox.localStorage.getItem('atf_autosave'), null);
    [1, 2, 3].forEach((slot) => assert.equal(sandbox.localStorage.getItem(`atf_checkpoint_slot_${slot}`), null));
});

test('SaveManager: snapshot do boss salva e restaura inventario', () => {
    const sandbox = setup();
    sandbox.set('inventory', ['cruz', 'agua_benta']);
    sandbox.evaluate('SaveManager.salvarSnapshotBoss("fase2")');
    sandbox.set('inventory', []);
    assert.equal(sandbox.evaluate('SaveManager.restaurarSnapshotBoss("fase2")'), true);
    assert.deepEqual(sandbox.evaluate('inventory'), ['cruz', 'agua_benta']);
});

test('SaveManager: restaurarSnapshotBoss retorna false sem snapshot', () => {
    const sandbox = setup();
    sandbox.set('inventory', []);
    assert.equal(sandbox.evaluate('SaveManager.restaurarSnapshotBoss("inexistente")'), false);
});

test('SaveManager: aplicarEstadoPendente restaura jogador, vida e inventario', () => {
    const sandbox = setup();
    const player = createFakeSprite();
    sandbox.set('player', player);
    sandbox.set('inventory', ['velho']);
    sandbox.setMany({ staminaRegen: 10, attackCooldown: 450 });
    sandbox.evaluate(`
        SaveManager.estadoPendente = {
            player: { x: 700, y: 500 },
            playerHealth: 42,
            playerMaxHealth: 140,
            stamina: 55,
            maxStamina: 120,
            inventory: ['cruz', 'agua_benta'],
            souls: 12,
            selectedHandItem: 'cruz'
        };
        SaveManager.aplicarEstadoPendente();
    `);
    assert.equal(player.x, 700);
    assert.equal(player.y, 500);
    assert.equal(player.body.velocity.x, 0);
    assert.equal(sandbox.evaluate('playerHealth'), 42);
    assert.equal(sandbox.evaluate('playerMaxHealth'), 140);
    assert.deepEqual(sandbox.evaluate('inventory'), ['cruz', 'agua_benta']);
    assert.equal(sandbox.evaluate('souls'), 12);
    assert.equal(sandbox.evaluate('selectedHandItem'), 'cruz');
    assert.equal(sandbox.evaluate('SaveManager.estadoPendente'), null);
});

test('SaveManager: aplicarEstadoPendente sem pendencia nao altera jogador', () => {
    const sandbox = setup();
    const player = Object.assign(createFakeSprite(), { x: 1, y: 2 });
    sandbox.set('player', player);
    sandbox.evaluate('SaveManager.aplicarEstadoPendente()');
    assert.equal(player.x, 1);
    assert.equal(player.y, 2);
});

function setupComInventario() {
    const sandbox = createSandbox();
    sandbox.load('js/systems/InventarioManager.js');
    sandbox.load('js/systems/SaveManager.js');
    return sandbox;
}

test('SaveManager: estado base exporta a progressao do InventarioManager', () => {
    const sandbox = setupComInventario();
    sandbox.evaluate(`
        InventarioManager.restaurarProgressao({
            arma: { nivel: 2, nodosDesbloqueados: [1, 2] },
            vida: { nivel: 3, nodosDesbloqueados: [1, 2, 3] },
            stamina: { nivel: 4, nodosDesbloqueados: [1, 2, 3, 4] }
        });
    `);

    const estado = sandbox.evaluate('SaveManager.criarEstadoBase()');
    assert.equal(estado.progressao.arma.nivel, 2);
    assert.equal(estado.progressao.vida.nivel, 3);
    assert.equal(estado.progressao.stamina.nivel, 4);
});

test('SaveManager: aplicarEstadoPendente restaura progressao do checkpoint', () => {
    const sandbox = setupComInventario();
    const player = createFakeSprite();
    sandbox.set('player', player);
    sandbox.setMany({ playerHealth: 40, playerMaxHealth: 100, stamina: 40, maxStamina: 100 });

    sandbox.evaluate(`
        SaveManager.estadoPendente = {
            player: { x: 10, y: 20 },
            playerHealth: 40,
            playerMaxHealth: 100,
            stamina: 40,
            maxStamina: 100,
            inventory: ["cruz"],
            souls: 5,
            progressao: {
                arma: { nivel: 3, nodosDesbloqueados: [1, 2, 3] },
                vida: { nivel: 2, nodosDesbloqueados: [1, 2] },
                stamina: { nivel: 4, nodosDesbloqueados: [1, 2, 3, 4] }
            }
        };
        SaveManager.aplicarEstadoPendente();
    `);

    const info = sandbox.evaluate('InventarioManager.getProgressaoInfo()');
    assert.equal(info.arma.nivelAtual, 3);
    assert.equal(info.vida.nivelAtual, 2);
    assert.equal(info.stamina.nivelAtual, 4);
    assert.deepEqual(info.arma.nodos.map((nodo) => nodo.desbloqueado), [true, true, true, false, false]);
});

test('SaveManager: aplicarEstadoPendente deriva progressao de saves antigos', () => {
    const sandbox = setupComInventario();
    const player = createFakeSprite();
    sandbox.set('player', player);
    sandbox.setMany({ playerHealth: 40, playerMaxHealth: 100, stamina: 40, maxStamina: 100 });

    sandbox.evaluate(`
        SaveManager.estadoPendente = {
            player: { x: 10, y: 20 },
            playerHealth: 40,
            playerMaxHealth: 100,
            stamina: 40,
            maxStamina: 100,
            inventory: [],
            souls: 0,
            weaponLevel: 2,
            hpLevel: 3,
            spLevel: 4
        };
        SaveManager.aplicarEstadoPendente();
    `);

    const info = sandbox.evaluate('InventarioManager.getProgressaoInfo()');
    assert.equal(info.arma.nivelAtual, 2);
    assert.equal(info.vida.nivelAtual, 3);
    assert.equal(info.stamina.nivelAtual, 4);
});
