'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createSandbox } = require('../helpers/sandbox');

function setup() {
    const sandbox = createSandbox();
    sandbox.loadMany([
        'js/systems/InventarioManager.js',
        'js/systems/inventario.js',
        'js/scenes/Fase2Scene.js'
    ]);
    sandbox.setMany({
        gamePaused: false,
        inventoryOpen: false,
        player: null
    });
    sandbox.run('setTimeout = () => 0; clearTimeout = () => {};');
    return sandbox;
}

function createScene() {
    return {
        _inventarioPausouFisica: false,
        time: { paused: false },
        physics: {
            paused: false,
            pause() {
                this.paused = true;
            },
            resume() {
                this.paused = false;
            }
        }
    };
}

test('Fase2: E abre inventario e pausa a fisica da cena', () => {
    const sandbox = setup();
    const scene = createScene();
    sandbox.set('__scene', scene);
    sandbox.run('Object.setPrototypeOf(__scene, Fase2Scene.prototype)');
    sandbox.set('inventoryKey', { _justDown: true });

    sandbox.run('Fase2Scene.prototype.update.call(__scene)');

    assert.equal(sandbox.evaluate('inventoryOpen'), true);
    assert.equal(scene.physics.paused, true);
    assert.equal(scene._inventarioPausouFisica, true);
});

test('Fase2: inventario aberto trava o jogador e mantem a fisica pausada', () => {
    const sandbox = setup();
    const scene = createScene();
    const player = {
        body: {
            velocity: { x: 120, y: 0 },
            setVelocityX(value) {
                this.velocity.x = value;
            }
        }
    };
    sandbox.set('__scene', scene);
    sandbox.set('player', player);
    sandbox.run('inventoryOpen = true');

    const pausado = sandbox.run('Fase2Scene.prototype._atualizarPausaInventario.call(__scene)');

    assert.equal(pausado, true);
    assert.equal(scene.physics.paused, true);
    assert.equal(player.body.velocity.x, 0);
});

test('Fase2: fechar inventario retoma a fisica da cena', () => {
    const sandbox = setup();
    const scene = createScene();
    scene.physics.paused = true;
    scene._inventarioPausouFisica = true;
    sandbox.set('__scene', scene);
    sandbox.run('inventoryOpen = false');

    const pausado = sandbox.run('Fase2Scene.prototype._atualizarPausaInventario.call(__scene)');

    assert.equal(pausado, false);
    assert.equal(scene.physics.paused, false);
    assert.equal(scene._inventarioPausouFisica, false);
});

test('Fase2: fechar inventario nao retoma fisica se o jogo estiver pausado', () => {
    const sandbox = setup();
    const scene = createScene();
    scene.physics.paused = true;
    scene._inventarioPausouFisica = true;
    sandbox.set('__scene', scene);
    sandbox.run('inventoryOpen = false; gamePaused = true');

    sandbox.run('Fase2Scene.prototype._atualizarPausaInventario.call(__scene)');

    assert.equal(scene.physics.paused, true);
    assert.equal(scene._inventarioPausouFisica, false);
});

test('Fase2: abrir inventario sincroniza itens e bonus da progressao', () => {
    const sandbox = setup();
    sandbox.run(`
        inventory = ["cruz"];
        souls = 150;
        sincronizarInventarioManager();
        InventarioManager.uparCategoria("arma");
        atualizarHUDProgressao();
    `);

    assert.equal(sandbox.evaluate('InventarioManager.quantidade("cruz")'), 1);
    assert.equal(sandbox.evaluate('InventarioManager.almas'), 50);
    assert.equal(sandbox.evaluate('weaponDamage'), 35);
});
