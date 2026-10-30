'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createSandbox } = require('../helpers/sandbox');
const { createFakeScene, createFakeSprite } = require('../helpers/fakePhaser');

function setup() {
    const sandbox = createSandbox();
    sandbox.loadMany(['js/systems/SaveManager.js', 'js/systems/InventarioManager.js', 'js/entities/Enemy.js']);
    sandbox.setMany({
        enemySpawnPoolRemaining: 0,
        REFORCO_CHANCE: 0.5,
        REFORCO_DISTANCIA_MIN: 220,
        REFORCO_DISTANCIA_MAX: 380,
        REFORCO_Y: 560,
        REFORCO_LIMITE_MAPA_MIN: 90,
        REFORCO_LIMITE_MAPA_MAX: 8150,
        inventory: [],
        inventoryOpen: false
    });
    return sandbox;
}

function createGroup(list) {
    return {
        countActive() {
            return list.filter((item) => item.active).length;
        },
        children: {
            iterate(callback) {
                list.forEach(callback);
            }
        },
        add(item) {
            list.push(item);
        }
    };
}

test('Inimigos: configuracao do minotauro tem vida, dano e almas', () => {
    const sandbox = setup();
    assert.equal(sandbox.evaluate('MINOTAURO_CONFIG.maxHealth'), 620);
    assert.equal(sandbox.evaluate('MINOTAURO_CONFIG.damage'), 35);
    assert.equal(sandbox.evaluate('MINOTAURO_CONFIG.soulsMin'), 150);
    assert.equal(sandbox.evaluate('MINOTAURO_CONFIG.soulsMax'), 150);
});

test('Inimigos: createEnemyHorde pula inimigos ja mortos', () => {
    const sandbox = setup();
    const criados = [];
    sandbox.set('createEnemy', (scene, x, y, min, max, damage) => {
        const enemy = { x, y, min, max, damage, saveId: null };
        criados.push(enemy);
        return enemy;
    });
    sandbox.evaluate('SaveManager.estadoAtual.deadEnemies = { horda_100_1: true }');
    sandbox.evaluate('createEnemyHorde({}, 100, 560, 3, 120)');
    assert.equal(criados.length, 2);
    assert.deepEqual(criados.map((e) => e.saveId), ['horda_100_0', 'horda_100_2']);
    assert.deepEqual(criados.map((e) => e.x), [-20, 220]);
});

test('Inimigos: spawnReforco nao age sem pool restante', () => {
    const sandbox = setup();
    let chamou = false;
    sandbox.set('player', Object.assign(createFakeSprite(), { x: 1000 }));
    sandbox.set('createEnemy', () => {
        chamou = true;
    });
    sandbox.evaluate('enemySpawnPoolRemaining = 0; spawnReforcoProximoAoPlayer({})');
    assert.equal(chamou, false);
});

test('Inimigos: spawnReforco nao age com jogador inativo', () => {
    const sandbox = setup();
    let chamou = false;
    sandbox.set('player', Object.assign(createFakeSprite({ active: false }), { x: 1000 }));
    sandbox.set('createEnemy', () => {
        chamou = true;
    });
    sandbox.evaluate('enemySpawnPoolRemaining = 3; spawnReforcoProximoAoPlayer({})');
    assert.equal(chamou, false);
});

test('Inimigos: spawnReforco respeita chance de cinquenta por cento', () => {
    const sandbox = setup();
    let chamou = false;
    sandbox.set('player', Object.assign(createFakeSprite(), { x: 1000 }));
    sandbox.set('createEnemy', () => {
        chamou = true;
    });
    sandbox.evaluate('Math.random = () => 0.9; enemySpawnPoolRemaining = 3; spawnReforcoProximoAoPlayer({})');
    assert.equal(chamou, false);
});

test('Inimigos: spawnReforco cria inimigo perseguindo e consome pool', () => {
    const sandbox = setup();
    let criado = null;
    sandbox.set('player', Object.assign(createFakeSprite(), { x: 1000 }));
    sandbox.set('createEnemy', (scene, x, y) => {
        criado = { x, y, iaEstado: 'patrulha' };
        return criado;
    });
    sandbox.evaluate('Math.random = () => 0.1; enemySpawnPoolRemaining = 3; spawnReforcoProximoAoPlayer({})');
    assert.equal(sandbox.evaluate('enemySpawnPoolRemaining'), 2);
    assert.equal(criado.iaEstado, 'perseguicao');
    assert.equal(criado.y, 560);
    assert.ok(criado.x < 1000);
});

test('Inimigos: spawnReforco limita posicao ao maximo do mapa', () => {
    const sandbox = setup();
    let criado = null;
    sandbox.set('player', Object.assign(createFakeSprite(), { x: 8150 }));
    sandbox.set('createEnemy', (scene, x, y) => {
        criado = { x, y };
        return criado;
    });
    sandbox.evaluate(`
        let __roll = 0;
        Math.random = () => [0.1, 0.9, 0.9][__roll++] ?? 0.9;
        enemySpawnPoolRemaining = 1;
        spawnReforcoProximoAoPlayer({});
    `);
    assert.equal(criado.x, 8150);
});

test('Inimigos: sorteio de drop retorna agua benta no inicio da faixa', () => {
    const sandbox = setup();
    sandbox.evaluate('Math.random = () => 0.0');
    assert.equal(sandbox.evaluate('sortearDropInimigo()'), 'agua_benta');
});

test('Inimigos: sorteio de drop retorna cruz na faixa correta', () => {
    const sandbox = setup();
    sandbox.evaluate('Math.random = () => 0.25');
    assert.equal(sandbox.evaluate('sortearDropInimigo()'), 'cruz');
});

test('Inimigos: sorteio de drop retorna nulo acima das chances', () => {
    const sandbox = setup();
    sandbox.evaluate('Math.random = () => 0.35');
    assert.equal(sandbox.evaluate('sortearDropInimigo()'), null);
});

test('Inimigos: aplicarDropInimigo adiciona item ao inventario', () => {
    const sandbox = setup();
    sandbox.evaluate('Math.random = () => 0.0; aplicarDropInimigo()');
    assert.deepEqual(sandbox.evaluate('inventory'), ['agua_benta']);
    assert.equal(sandbox.evaluate('InventarioManager.quantidade("agua_benta")'), 1);
});

test('Inimigos: setEnemyFacing inverte sprite conforme direcao', () => {
    const sandbox = setup();
    const enemy = createFakeSprite();
    sandbox.set('__enemy', enemy);
    sandbox.evaluate('setEnemyFacing(__enemy, 1)');
    assert.equal(enemy.direction, 1);
    assert.equal(enemy.flipX, true);
    sandbox.evaluate('setEnemyFacing(__enemy, -1)');
    assert.equal(enemy.direction, -1);
    assert.equal(enemy.flipX, false);
});

test('Inimigos: setEnemyFacing respeita flipXWhenFacingRight desativado', () => {
    const sandbox = setup();
    const enemy = Object.assign(createFakeSprite(), { flipXWhenFacingRight: false });
    sandbox.set('__enemy', enemy);
    sandbox.evaluate('setEnemyFacing(__enemy, 1)');
    assert.equal(enemy.flipX, false);
    sandbox.evaluate('setEnemyFacing(__enemy, -1)');
    assert.equal(enemy.flipX, true);
});

test('Inimigos: getEnemyAttackWait retorna zero sem configuracao', () => {
    const sandbox = setup();
    sandbox.set('__enemy', {});
    assert.equal(sandbox.evaluate('getEnemyAttackWait(__enemy)'), 0);
});

test('Inimigos: getEnemyAttackWait respeita min e max', () => {
    const sandbox = setup();
    sandbox.set('__enemy', { attackDelayMin: 2000, attackDelayMax: 2000 });
    assert.equal(sandbox.evaluate('getEnemyAttackWait(__enemy)'), 2000);
});

test('Inimigos: playEnemyAnimation nao toca inimigo inativo', () => {
    const sandbox = setup();
    const enemy = createFakeSprite({ active: false });
    sandbox.set('__enemy', enemy);
    sandbox.evaluate('playEnemyAnimation(__enemy, "fantasma_andar")');
    assert.equal(enemy.anims.currentAnim, null);
});

test('Inimigos: playEnemyAnimation evita reiniciar animacao igual', () => {
    const sandbox = setup();
    const enemy = createFakeSprite();
    sandbox.set('__enemy', enemy);
    sandbox.evaluate('playEnemyAnimation(__enemy, "fantasma_andar")');
    const primeira = enemy.anims.currentAnim;
    sandbox.evaluate('playEnemyAnimation(__enemy, "fantasma_andar")');
    assert.equal(enemy.anims.currentAnim, primeira);
});

test('Inimigos: updateEnemies nao processa sem jogador', () => {
    const sandbox = setup();
    let iterou = false;
    sandbox.set('player', null);
    sandbox.set('enemies', {
        countActive: () => 1,
        children: {
            iterate() {
                iterou = true;
            }
        }
    });
    sandbox.evaluate('updateEnemies()');
    assert.equal(iterou, false);
});

test('Inimigos: updateEnemies esconde barra de inimigo fora da camera', () => {
    const sandbox = setup();
    const enemy = Object.assign(createFakeSprite(), {
        x: 5000,
        y: 560,
        spawnY: 560,
        useGravity: false,
        iaEstado: 'patrulha',
        hpBar: Object.assign(createFakeSprite(), { setVisible(value) { this.visible = value; } }),
        hpBarBg: Object.assign(createFakeSprite(), { setVisible(value) { this.visible = value; } })
    });
    const player = Object.assign(createFakeSprite(), {
        x: 0,
        y: 560,
        scene: createFakeScene()
    });
    sandbox.set('player', player);
    sandbox.set('enemies', createGroup([enemy]));
    sandbox.evaluate('updateEnemies()');
    assert.equal(enemy.hpBar.visible, false);
    assert.equal(enemy.hpBarBg.visible, false);
});

test('Inimigos: updateEnemies faz patrulha inverter no limite direito', () => {
    const sandbox = setup();
    const enemy = Object.assign(createFakeSprite(), {
        x: 200,
        y: 560,
        spawnY: 560,
        useGravity: false,
        iaEstado: 'patrulha',
        patrolMinX: 100,
        patrolMaxX: 200,
        speed: 90,
        direction: 1,
        detectRange: 360,
        attackRange: 120,
        hpBarWidth: 54,
        hpBarOffsetY: -70
    });
    const player = Object.assign(createFakeSprite(), {
        x: 1000,
        y: 560,
        scene: createFakeScene()
    });
    sandbox.set('player', player);
    sandbox.set('enemies', createGroup([enemy]));
    sandbox.evaluate('updateEnemies()');
    assert.equal(enemy.direction, -1);
    assert.equal(enemy.body.velocity.x, -90);
});

test('Inimigos: updateEnemies inicia perseguicao ao detectar jogador', () => {
    const sandbox = setup();
    const enemy = Object.assign(createFakeSprite(), {
        x: 100,
        y: 560,
        spawnY: 560,
        useGravity: false,
        iaEstado: 'patrulha',
        patrolMinX: 50,
        patrolMaxX: 300,
        speed: 90,
        direction: 1,
        detectRange: 360,
        attackRange: 120,
        hpBarWidth: 54,
        hpBarOffsetY: -70
    });
    const player = Object.assign(createFakeSprite(), {
        x: 300,
        y: 560,
        scene: createFakeScene()
    });
    sandbox.set('player', player);
    sandbox.set('enemies', createGroup([enemy]));
    sandbox.evaluate('updateEnemies(); updateEnemies()');
    assert.equal(enemy.iaEstado, 'perseguicao');
    assert.equal(Math.round(enemy.body.velocity.x), 126);
});
