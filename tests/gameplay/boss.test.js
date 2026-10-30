'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createSandbox } = require('../helpers/sandbox');
const { createFakeScene, createFakeSprite, createFakeTimer } = require('../helpers/fakePhaser');

function setup() {
    const sandbox = createSandbox();
    sandbox.load('js/entities/Boss.js');
    sandbox.setMany({ weaponDamage: 25, player: createFakeSprite() });
    return sandbox;
}

function makeBoss(overrides = {}) {
    const calls = [];
    const boss = {
        sprite: Object.assign(createFakeSprite(), { x: 100, y: 500 }),
        scene: createFakeScene(),
        maxHealth: 1000,
        health: 1000,
        phase: 1,
        isDead: false,
        direction: 1,
        _fallbackY: 680,
        _immunityActive: false,
        _immunityPhaseTriggered: false,
        _immunityPhaseCompleted: false,
        _immunityEnemiesDead: 0,
        _cinematicActive: false,
        _isStunned: false,
        state: 'IDLE',
        knockbackForce: 300,
        stunDuration: 200,
        _applyKnockback(dir) {
            calls.push(['knockback', dir]);
        },
        applyFreeze() {
            calls.push(['freeze']);
        },
        _updateHealthBar() {
            calls.push(['hp']);
        },
        _animateHealthBar() {
            calls.push(['animateHp']);
        },
        _iniciarTransformacao() {
            calls.push(['transform']);
        },
        _cinematicGolpeFinal(dano) {
            calls.push(['cinematic', dano]);
        },
        die() {
            calls.push(['die']);
        },
        _triggerImmunityPhase() {
            calls.push(['immunity']);
        },
        _cleanupImmunityEnemies() {
            calls.push(['cleanupImmunity']);
            this._immunityActive = false;
        },
        _destroyPurpleBall() {
            calls.push(['destroyBall']);
        },
        _showHealthBar() {
            calls.push(['showHp']);
        },
        calls,
        ...overrides
    };
    return boss;
}

test('Boss: construtor aplica vida, dano, alcance e velocidade padrao', () => {
    const sandbox = setup();
    const scene = createFakeScene();
    sandbox.set('__scene', scene);
    sandbox.set('enemies', { add() {} });
    const boss = sandbox.evaluate('new Boss(__scene, 100, 500)');
    assert.equal(boss.maxHealth, 2800);
    assert.equal(boss.health, 2800);
    assert.equal(boss.damage, 20);
    assert.equal(boss.attackRange, 120);
    assert.equal(boss.speed, 90);
    assert.equal(boss.state, 'IDLE');
});

test('Boss: construtor aceita configuracao personalizada', () => {
    const sandbox = setup();
    const scene = createFakeScene();
    sandbox.set('__scene', scene);
    sandbox.set('enemies', { add() {} });
    sandbox.set('__config', { name: 'Anticristo', maxHealth: 5000, damage: 50, attackRange: 200, speed: 40 });
    const boss = sandbox.evaluate('new Boss(__scene, 10, 20, __config)');
    assert.equal(boss.name, 'Anticristo');
    assert.equal(boss.maxHealth, 5000);
    assert.equal(boss.damage, 50);
    assert.equal(boss.attackRange, 200);
    assert.equal(boss.speed, 40);
});

test('Boss: takeDamage ignora boss morto', () => {
    const sandbox = setup();
    const boss = makeBoss({ isDead: true });
    sandbox.set('__boss', boss);
    sandbox.evaluate('Boss.prototype.takeDamage.call(__boss, 100, null, false)');
    assert.equal(boss.health, 1000);
    assert.equal(boss.calls.length, 0);
});

test('Boss: takeDamage ignora durante fase de imunidade', () => {
    const sandbox = setup();
    const boss = makeBoss({ _immunityActive: true });
    sandbox.set('__boss', boss);
    sandbox.evaluate('Boss.prototype.takeDamage.call(__boss, 100, null, false)');
    assert.equal(boss.health, 1000);
    assert.equal(boss.calls.length, 0);
});

test('Boss: takeDamage reduz vida e aplica knockback', () => {
    const sandbox = setup();
    const boss = makeBoss();
    sandbox.set('__boss', boss);
    sandbox.evaluate('Boss.prototype.takeDamage.call(__boss, 100, -1, false)');
    assert.equal(boss.health, 900);
    assert.deepEqual(boss.calls, [['knockback', -1], ['hp'], ['animateHp']]);
    assert.equal(boss.sprite.tint, 0xffffff);
});

test('Boss: agua benta congela em vez de aplicar knockback', () => {
    const sandbox = setup();
    const boss = makeBoss();
    sandbox.set('__boss', boss);
    sandbox.evaluate('Boss.prototype.takeDamage.call(__boss, 20, 1, true)');
    assert.equal(boss.health, 980);
    assert.equal(boss.calls.some((call) => call[0] === 'knockback'), false);
    assert.equal(boss.calls.some((call) => call[0] === 'freeze'), true);
});

test('Boss: morte na fase 1 dispara transformacao', () => {
    const sandbox = setup();
    const boss = makeBoss({ health: 50 });
    sandbox.set('__boss', boss);
    sandbox.evaluate('Boss.prototype.takeDamage.call(__boss, 100, null, false)');
    assert.equal(boss.health, -50);
    assert.equal(boss.calls.some((call) => call[0] === 'transform'), true);
    assert.equal(boss.calls.some((call) => call[0] === 'die'), false);
});

test('Boss: morte na fase 2 dispara golpe cinematografico', () => {
    const sandbox = setup();
    const boss = makeBoss({ phase: 2, health: 50, _immunityPhaseTriggered: true });
    sandbox.set('__boss', boss);
    sandbox.evaluate('Boss.prototype.takeDamage.call(__boss, 100, null, false)');
    assert.equal(boss.calls.some((call) => call[0] === 'cinematic' && call[1] === 100), true);
    assert.equal(boss.health, 50);
});

test('Boss: fase 2 no limite de 50% ativa imunidade e trava vida', () => {
    const sandbox = setup();
    const boss = makeBoss({ phase: 2, health: 600 });
    sandbox.set('__boss', boss);
    sandbox.evaluate('Boss.prototype.takeDamage.call(__boss, 200, null, false)');
    assert.equal(boss.health, 500);
    assert.equal(boss.calls.some((call) => call[0] === 'immunity'), true);
});

test('Boss: imunidade ja disparada nao trava vida novamente', () => {
    const sandbox = setup();
    const boss = makeBoss({ phase: 2, health: 600, _immunityPhaseTriggered: true });
    sandbox.set('__boss', boss);
    sandbox.evaluate('Boss.prototype.takeDamage.call(__boss, 100, null, false)');
    assert.equal(boss.health, 500);
    assert.equal(boss.calls.some((call) => call[0] === 'immunity'), false);
});

test('Boss: applyFreeze marca congelado e agenda descongelamento', () => {
    const sandbox = setup();
    const timer = createFakeTimer();
    const boss = makeBoss({
        scene: { time: timer },
        _freezeTimer: null
    });
    sandbox.set('__boss', boss);
    sandbox.evaluate('Boss.prototype.applyFreeze.call(__boss, 1000)');
    assert.equal(boss.frozen, true);
    assert.equal(boss.sprite.tint, 0x66ccff);
    assert.equal(timer.timers.length, 1);
    timer.runAll();
    assert.equal(boss.frozen, false);
    assert.equal(boss.sprite.tint, null);
});

test('Boss: applyFreeze ignora boss morto', () => {
    const sandbox = setup();
    const boss = makeBoss({ isDead: true });
    sandbox.set('__boss', boss);
    sandbox.evaluate('Boss.prototype.applyFreeze.call(__boss, 1000)');
    assert.equal(boss.frozen, undefined);
});

test('Boss: resetToSpawn retorna false se sprite foi destruido', () => {
    const sandbox = setup();
    const boss = makeBoss({ sprite: Object.assign(createFakeSprite({ active: false })) });
    sandbox.set('__boss', boss);
    assert.equal(sandbox.evaluate('Boss.prototype.resetToSpawn.call(__boss, 1, 2)'), false);
});

test('Boss: resetToSpawn restaura vida cheia antes da imunidade', () => {
    const sandbox = setup();
    const boss = makeBoss({ health: 10, _bossPoisonPlayerToken: 0, _immunityPhaseCompleted: false });
    sandbox.set('__boss', boss);
    const result = sandbox.evaluate('Boss.prototype.resetToSpawn.call(__boss, 300, 500)');
    assert.equal(result, true);
    assert.equal(boss.health, 1000);
    assert.equal(boss.isDead, false);
    assert.equal(boss.state, 'IDLE');
    assert.equal(boss.sprite.x, 300);
    assert.equal(boss.sprite.y, 500);
});

test('Boss: resetToSpawn com imunidade concluida restaura 50 por cento', () => {
    const sandbox = setup();
    const boss = makeBoss({ health: 1, _bossPoisonPlayerToken: 0, _immunityPhaseCompleted: true });
    sandbox.set('__boss', boss);
    sandbox.evaluate('Boss.prototype.resetToSpawn.call(__boss)');
    assert.equal(boss.health, 500);
});

test('Boss: resetToSpawn durante imunidade limpa servos e volta vida cheia', () => {
    const sandbox = setup();
    const boss = makeBoss({ health: 200, _bossPoisonPlayerToken: 0, _immunityActive: true });
    sandbox.set('__boss', boss);
    sandbox.evaluate('Boss.prototype.resetToSpawn.call(__boss)');
    assert.equal(boss.health, 1000);
    assert.equal(boss._immunityPhaseTriggered, false);
    assert.equal(boss._immunityEnemiesDead, 0);
    assert.equal(boss.calls.some((call) => call[0] === 'cleanupImmunity'), true);
});
