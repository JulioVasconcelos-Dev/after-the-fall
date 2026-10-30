'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createGameSandbox } = require('../helpers/gameSandbox');
const { createSandbox } = require('../helpers/sandbox');
const { createFakeScene, createFakeSprite } = require('../helpers/fakePhaser');

function setupMain() {
    const sandbox = createGameSandbox();
    sandbox.setMany({
        player: createFakeSprite(),
        enemies: { children: { iterate() {} } },
        gamePaused: false,
        playerIsAttacking: false,
        comboStep: 0,
        comboQueued: false,
        playerDirection: 1,
        stamina: 100,
        maxStamina: 100,
        isExhausted: false,
        furyAtiva: false,
        loucuraBlockAttackAt: 0,
        counterAttackPronto: false,
        _counterAttackNextHit: false,
        counterAttackTargetEnemy: null
    });
    return sandbox;
}

function setupEnemies() {
    const sandbox = createSandbox();
    sandbox.load('js/entities/Enemy.js');
    sandbox.setMany({
        weaponDamage: 25,
        furyAtiva: false,
        _counterAttackNextHit: false,
        playerDirection: 1,
        isDodging: false,
        isDefending: false,
        perfectDodgeWindowAtiva: false,
        playerCanTakeDamage: true,
        playerHealth: 100,
        FURY_DANO_MULTIPLICADOR: 1.5,
        COUNTER_ATTACK_MULTIPLICADOR: 2.5,
        counterAttackPronto: false,
        counterAttackExpiryTimer: null,
        counterAttackTargetEnemy: null
    });
    return sandbox;
}

test('Combate: COMBO_DATA define tres golpes com impactos', () => {
    const sandbox = setupMain();
    assert.equal(sandbox.evaluate('COMBO_DATA.length'), 4);
    assert.deepEqual(sandbox.evaluate('COMBO_DATA[1].impactFrames'), [5]);
    assert.deepEqual(sandbox.evaluate('COMBO_DATA[3].impactFrames'), [4, 6, 9]);
});

test('Combate: playerAttack inicia combo no primeiro golpe', () => {
    const sandbox = setupMain();
    sandbox.evaluate('playerAttack({})');
    assert.equal(sandbox.evaluate('comboStep'), 1);
    assert.equal(sandbox.evaluate('playerIsAttacking'), true);
});

test('Combate: playerAttack enfileira segundo golpe durante animacao', () => {
    const sandbox = setupMain();
    sandbox.evaluate('playerIsAttacking = true; comboStep = 1; playerAttack({})');
    assert.equal(sandbox.evaluate('comboQueued'), true);
});

test('Combate: playerAttack volta ao golpe um apos o terceiro', () => {
    const sandbox = setupMain();
    sandbox.evaluate('comboStep = 3; playerIsAttacking = false; playerAttack({})');
    assert.equal(sandbox.evaluate('comboStep'), 1);
});

test('Combate: playerAttack e bloqueado pela loucura', () => {
    const sandbox = setupMain();
    sandbox.evaluate('loucuraBlockAttackAt = Date.now() + 5000; playerAttack({})');
    assert.equal(sandbox.evaluate('comboStep'), 0);
    assert.equal(sandbox.evaluate('playerIsAttacking'), false);
});

test('Combate: furia acelera animacao de ataque', () => {
    const sandbox = setupMain();
    sandbox.evaluate('furyAtiva = true; playerAttack({})');
    assert.equal(sandbox.evaluate('player.anims.timeScale'), 1.5);
});

test('Combate: helpers de bloqueio da loucura respeitam tempo', () => {
    const sandbox = setupMain();
    assert.equal(sandbox.evaluate('loucuraIsAttackBlocked()'), false);
    sandbox.evaluate('loucuraBlockAttackAt = Date.now() + 1000');
    assert.equal(sandbox.evaluate('loucuraIsAttackBlocked()'), true);
});

test('Combate: esquiva reduz stamina e aplica velocidade oposta', () => {
    const sandbox = setupMain();
    const scene = createFakeScene();
    sandbox.set('__scene', scene);
    sandbox.evaluate('player.body.blocked.down = true; playerDirection = 1; executarEsquiva(__scene)');
    assert.equal(sandbox.evaluate('isDodging'), true);
    assert.equal(sandbox.evaluate('dodgeCooldown'), true);
    assert.equal(sandbox.evaluate('stamina'), 70);
    assert.equal(sandbox.evaluate('player.body.velocity.x'), -500);
});

test('Combate: esquiva nao inicia sem stamina suficiente', () => {
    const sandbox = setupMain();
    const scene = createFakeScene();
    sandbox.set('__scene', scene);
    sandbox.evaluate('stamina = 20; player.body.blocked.down = true; executarEsquiva(__scene)');
    assert.equal(sandbox.evaluate('isDodging'), false);
    assert.equal(sandbox.evaluate('stamina'), 20);
});

test('Combate: esquiva nao inicia no ar', () => {
    const sandbox = setupMain();
    const scene = createFakeScene();
    sandbox.set('__scene', scene);
    sandbox.evaluate('player.body.blocked.down = false; executarEsquiva(__scene)');
    assert.equal(sandbox.evaluate('isDodging'), false);
});

test('Combate: esquiva cancela ataque em andamento', () => {
    const sandbox = setupMain();
    const scene = createFakeScene();
    sandbox.set('__scene', scene);
    sandbox.evaluate('player.body.blocked.down = true; playerIsAttacking = true; comboStep = 2; executarEsquiva(__scene)');
    assert.equal(sandbox.evaluate('playerIsAttacking'), false);
    assert.equal(sandbox.evaluate('comboStep'), 0);
});

test('Combate: esquiva perfeita recupera stamina e libera contra-ataque', () => {
    const sandbox = setupMain();
    const scene = createFakeScene();
    sandbox.set('__scene', scene);
    sandbox.evaluate('stamina = 50; triggerPerfectDodge(__scene); clearTimeout(counterAttackExpiryTimer)');
    assert.equal(sandbox.evaluate('stamina'), 85);
    assert.equal(sandbox.evaluate('counterAttackPronto'), true);
    assert.equal(sandbox.evaluate('_counterAttackNextHit'), true);
    assert.equal(sandbox.evaluate('perfectDodgeWindowAtiva'), false);
});

test('Combate: ataque acerta somente inimigo na frente e no alcance', () => {
    const sandbox = setupMain();
    const scene = createFakeScene();
    const alvos = [
        Object.assign(createFakeSprite(), { x: 200, y: 100 }),
        Object.assign(createFakeSprite(), { x: 50, y: 100 }),
        Object.assign(createFakeSprite(), { x: 100, y: 250 })
    ];
    let atingidos = 0;
    sandbox.set('__scene', scene);
    sandbox.set('enemies', {
        children: {
            iterate(callback) {
                alvos.forEach(callback);
            }
        }
    });
    sandbox.set('criarEfeitoCorte', () => {});
    sandbox.set('aplicarHitStop', (s, lista) => {
        atingidos = lista.length;
    });
    sandbox.evaluate('player.x = 100; player.y = 100; player.flipX = false; aplicarDanoCombo(__scene, COMBO_DATA[1], 5)');
    assert.equal(atingidos, 1);
});

test('Combate: golpe traseiro acerta inimigo atras do jogador', () => {
    const sandbox = setupMain();
    const scene = createFakeScene();
    const alvos = [
        Object.assign(createFakeSprite(), { x: 50, y: 100 }),
        Object.assign(createFakeSprite(), { x: 200, y: 100 })
    ];
    let atingidos = 0;
    sandbox.set('__scene', scene);
    sandbox.set('enemies', {
        children: {
            iterate(callback) {
                alvos.forEach(callback);
            }
        }
    });
    sandbox.set('criarEfeitoCorte', () => {});
    sandbox.set('aplicarHitStop', (s, lista) => {
        atingidos = lista.length;
    });
    sandbox.evaluate('player.x = 100; player.y = 100; player.flipX = false; aplicarDanoCombo(__scene, COMBO_DATA[3], 6)');
    assert.equal(atingidos, 1);
});

test('Combate: contra-ataque teleporta o jogador para o alvo', () => {
    const sandbox = setupMain();
    const scene = createFakeScene();
    const alvo = Object.assign(createFakeSprite(), { x: 300, y: 100 });
    sandbox.set('__scene', scene);
    sandbox.set('counterAttackTargetEnemy', alvo);
    sandbox.set('_counterAttackNextHit', true);
    sandbox.set('enemies', {
        children: {
            iterate(callback) {
                callback(alvo);
            }
        }
    });
    sandbox.set('criarEfeitoCorte', () => {});
    sandbox.set('aplicarHitStop', () => {});
    sandbox.evaluate('player.x = 100; player.y = 100; player.flipX = false; aplicarDanoCombo(__scene, COMBO_DATA[1], 5)');
    assert.equal(sandbox.evaluate('player.x'), 245);
    assert.equal(sandbox.evaluate('player.flipX'), false);
});

test('Combate: dano direto reduz vida do inimigo', () => {
    const sandbox = setupEnemies();
    const enemy = Object.assign(createFakeSprite(), { health: 100, maxHealth: 100, scene: createFakeScene() });
    sandbox.set('__enemy', enemy);
    sandbox.evaluate('damageEnemy(__enemy, 25, false)');
    assert.equal(enemy.health, 75);
});

test('Combate: furia multiplica dano de ataque direto', () => {
    const sandbox = setupEnemies();
    const enemy = Object.assign(createFakeSprite(), { health: 100, maxHealth: 100, scene: createFakeScene() });
    sandbox.set('__enemy', enemy);
    sandbox.evaluate('furyAtiva = true; damageEnemy(__enemy, null, false)');
    assert.equal(enemy.health, 62);
});

test('Combate: contra-ataque multiplica dano e consome janela', () => {
    const sandbox = setupEnemies();
    const enemy = Object.assign(createFakeSprite(), { health: 100, maxHealth: 100, scene: createFakeScene() });
    sandbox.set('__enemy', enemy);
    sandbox.set('player', Object.assign(createFakeSprite(), { scene: createFakeScene() }));
    sandbox.evaluate('weaponDamage = 20; _counterAttackNextHit = true; counterAttackPronto = true; damageEnemy(__enemy, null, false)');
    assert.equal(enemy.health, 50);
    assert.equal(sandbox.evaluate('_counterAttackNextHit'), false);
    assert.equal(sandbox.evaluate('counterAttackPronto'), false);
});

test('Combate: dano letal delega para morte do inimigo', () => {
    const sandbox = setupEnemies();
    const enemy = Object.assign(createFakeSprite(), { health: 10, maxHealth: 100 });
    let morreu = false;
    sandbox.set('__enemy', enemy);
    sandbox.set('iniciarMorteInimigo', () => {
        morreu = true;
    });
    sandbox.evaluate('damageEnemy(__enemy, 50, false)');
    assert.equal(morreu, true);
});

test('Combate: dano em boss delega para takeDamage da instancia', () => {
    const sandbox = setupEnemies();
    let chamada = null;
    const boss = {
        takeDamage(dano, direcao, agua) {
            chamada = [dano, direcao, agua];
        }
    };
    const enemy = Object.assign(createFakeSprite(), { health: 100, bossInstance: boss });
    sandbox.set('__enemy', enemy);
    sandbox.evaluate('damageEnemy(__enemy, 30, false, true)');
    assert.deepEqual(chamada, [30, 1, true]);
});

test('Combate: hitPlayer aplica dano e invulnerabilidade temporaria', () => {
    const sandbox = setupEnemies();
    const player = Object.assign(createFakeSprite(), { scene: createFakeScene() });
    sandbox.set('player', player);
    sandbox.set('__enemy', Object.assign(createFakeSprite(), { damage: 25 }));
    sandbox.evaluate('hitPlayer(player, __enemy)');
    assert.equal(sandbox.evaluate('playerHealth'), 75);
    assert.equal(sandbox.evaluate('playerCanTakeDamage'), false);
    assert.equal(player.tint, 0xff7777);
});

test('Combate: hitPlayer ignora durante esquiva', () => {
    const sandbox = setupEnemies();
    sandbox.set('player', Object.assign(createFakeSprite(), { scene: createFakeScene() }));
    sandbox.set('__enemy', Object.assign(createFakeSprite(), { damage: 25 }));
    sandbox.evaluate('isDodging = true; hitPlayer(player, __enemy)');
    assert.equal(sandbox.evaluate('playerHealth'), 100);
});

test('Combate: esquiva perfeita durante hit salva alvo de contra-ataque', () => {
    const sandbox = setupEnemies();
    const enemy = Object.assign(createFakeSprite(), { damage: 25 });
    let chamou = false;
    sandbox.set('player', Object.assign(createFakeSprite(), { scene: createFakeScene() }));
    sandbox.set('__enemy', enemy);
    sandbox.set('triggerPerfectDodge', () => {
        chamou = true;
    });
    sandbox.evaluate('isDodging = true; perfectDodgeWindowAtiva = true; hitPlayer(player, __enemy)');
    assert.equal(chamou, true);
    assert.equal(sandbox.get('counterAttackTargetEnemy'), enemy);
});

test('Combate: hitPlayer ignora durante defesa', () => {
    const sandbox = setupEnemies();
    sandbox.set('player', Object.assign(createFakeSprite(), { scene: createFakeScene() }));
    sandbox.set('__enemy', Object.assign(createFakeSprite(), { damage: 25 }));
    sandbox.evaluate('isDefending = true; hitPlayer(player, __enemy)');
    assert.equal(sandbox.evaluate('playerHealth'), 100);
});

test('Combate: hitPlayer respeita invulnerabilidade ativa', () => {
    const sandbox = setupEnemies();
    sandbox.set('player', Object.assign(createFakeSprite(), { scene: createFakeScene() }));
    sandbox.set('__enemy', Object.assign(createFakeSprite(), { damage: 25 }));
    sandbox.evaluate('playerCanTakeDamage = false; hitPlayer(player, __enemy)');
    assert.equal(sandbox.evaluate('playerHealth'), 100);
});

test('Combate: dano fatal chama respawn do jogador', () => {
    const sandbox = setupEnemies();
    let respawnou = false;
    sandbox.set('player', Object.assign(createFakeSprite(), { scene: createFakeScene() }));
    sandbox.set('__enemy', Object.assign(createFakeSprite(), { damage: 150 }));
    sandbox.set('respawnPlayer', () => {
        respawnou = true;
    });
    sandbox.evaluate('playerHealth = 50; hitPlayer(player, __enemy)');
    assert.equal(respawnou, true);
    assert.equal(sandbox.evaluate('playerHealth'), 0);
});
