'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createSandbox } = require('../helpers/sandbox');
const { createFakeScene, createFakeSprite } = require('../helpers/fakePhaser');

// Mock Phaser globals needed by the system
function setupCoopSandbox() {
    const sandbox = createSandbox();
    
    // Mock Phaser classes and constants
    sandbox.set('Phaser', {
        Math: {
            Between: (min, max) => Math.floor(min + Math.random() * (max - min + 1)),
            Clamp: (v, min, max) => Math.max(min, Math.min(max, v)),
            Distance: { Between: (x1, y1, x2, y2) => Math.hypot(x2 - x1, y2 - y1) },
            RND: { pick: (arr) => arr[Math.floor(Math.random() * arr.length)] },
            Wrap: (v, min, max) => ((v - min) % (max - min) + (max - min)) % (max - min) + min,
            FloatBetween: (min, max) => min + Math.random() * (max - min)
        },
        Display: {
            Color: {
                IntegerToColor: (c) => ({ rgba: '#' + c.toString(16).padStart(6, '0') }),
                HexStringToColor: (hex) => {
                    const h = hex.replace('#', '');
                    return { color: parseInt(h, 16) };
                }
            }
        },
        Input: {
            Keyboard: {
                KeyCodes: {
                    A: 65, D: 68, W: 87, S: 83, Q: 81, E: 69, F: 70,
                    ONE: 49, TWO: 50, THREE: 51, SHIFT: 16, SPACE: 32, L: 76,
                    LEFT: 37, RIGHT: 39, UP: 38, DOWN: 40,
                    NUMPAD_ONE: 97, NUMPAD_TWO: 98, NUMPAD_THREE: 99,
                    NUMPAD_FOUR: 100, NUMPAD_FIVE: 101, NUMPAD_SIX: 102,
                    NUMPAD_ZERO: 96, NUMPAD_NINE: 105,
                    ENTER: 13, ESC: 27, P: 80, R: 82
                },
                JustDown: (key) => !!(key && key._justDown)
            }
        }
    });
    
    // Load the system
    sandbox.load('js/systems/CoopSurvivalSystem.js');
    
    // Mock InventarioManager
    sandbox.set('InventarioManager', {
        adicionarItem: (item) => true,
        quantidade: () => 0
    });
    sandbox.set('inventory', []);
    
    // Mock FXSystem
    sandbox.set('FXSystem', {
        showBloodDeath: () => {}
    });
    
    // Mock AudioManager
    sandbox.set('AudioManager', {
        registerPhaserSound: () => {},
        getCategoryVolume: () => 1,
        getHtmlVolume: () => 1
    });
    
    return sandbox;
}

function createMockScene(sandbox) {
    const scene = createFakeScene();
    scene.time.now = Date.now();
    scene.cameras.main.width = 1280;
    scene.cameras.main.height = 720;
    scene.cameras.main.scrollX = 0;
    scene.cameras.main.scrollY = 0;
    
    // Mock physics add
    scene.physics.add.existing = (obj) => {
        obj.body = sandbox.get('__fakeBody') || {
            velocity: { x: 0, y: 0 },
            setVelocity: function(x, y) { this.velocity.x = x; this.velocity.y = y; },
            setVelocityX: function(x) { this.velocity.x = x; },
            setVelocityY: function(y) { this.velocity.y = y; },
            setAllowGravity: () => {},
            setImmovable: () => {},
            setCollideWorldBounds: () => {},
            setSize: () => {},
            setOffset: () => {},
            setBounce: () => {},
            blocked: { down: true },
            enable: true,
            checkCollision: { none: false },
            allowGravity: true
        };
    };
    scene.physics.add.collider = () => {};
    scene.physics.add.overlap = () => {};
    scene.physics.add.sprite = (x, y, key) => createFakeSprite({ x, y });
    const enemyGroupChildren = [];
    scene.physics.add.group = () => ({
        children: { 
            iterate: (cb) => {
                enemyGroupChildren.forEach(child => cb(child));
            }
        },
        add: (obj) => {
            enemyGroupChildren.push(obj);
        },
        countActive: () => enemyGroupChildren.length,
        clear: () => { enemyGroupChildren.length = 0; }
    });
    
    scene.add.sprite = (x, y, key) => createFakeSprite({ x, y });
    scene.add.rectangle = (x, y, w, h, c, a) => createFakeSprite({ x, y });
    scene.add.circle = (x, y, r, c) => createFakeSprite({ x, y });
    scene.add.text = (x, y, t, s) => createFakeSprite({ x, y });
    scene.add.graphics = () => ({ 
        fillStyle: () => ({}), 
        lineStyle: () => ({}), 
        fillRoundedRect: () => ({}), 
        strokeRoundedRect: () => ({}), 
        fillRect: () => ({}), 
        strokeRect: () => ({}), 
        clear: () => ({}), 
        beginPath: () => ({}), 
        moveTo: () => ({}), 
        lineTo: () => ({}), 
        strokePath: () => ({}), 
        arc: () => ({}), 
        fillPath: () => ({}), 
        fillCircle: () => ({}), 
        closePath: () => ({}), 
        setDepth: () => ({}), 
        setPosition: () => ({}), 
        destroy: () => ({}) 
    });
    scene.add.container = () => createFakeSprite();
    scene.add.particles = () => ({ setDepth: () => {} });
    
    scene.tweens.add = (config) => {
        if (config.onComplete) config.onComplete();
        return config;
    };
    
    scene.time.delayedCall = (delay, callback) => {
        const timer = { destroyed: false, remove: () => { timer.destroyed = true; }, destroy: () => { timer.destroyed = true; } };
        // Simula execução imediata para testes
        if (delay === 0) callback();
        return timer;
    };
    scene.time.addEvent = (config) => ({
        destroy: () => {},
        callback: config.callback
    });
    
    scene.cameras.main.shake = () => {};
    scene.cameras.main.flash = () => {};
    scene.cameras.main.fadeOut = () => {};
    scene.cameras.main.startFollow = () => {};
    scene.cameras.main.setDeadzone = () => {};
    scene.cameras.main.setBounds = () => {};
    scene.cameras.main.once = () => {};
    
    scene.input.keyboard.addKey = (code) => ({ 
        isDown: false, 
        _justDown: false,
        on: () => {}
    });
    scene.input.keyboard.on = () => {};
    scene.input.keyboard.once = () => {};
    scene.input.keyboard.removeCapture = () => {};
    scene.input.on = () => {};
    scene.input.mouse = { disableContextMenu: () => {} };
    scene.input.gamepad = {
        gamepads: [],
        on: () => {},
        once: () => {}
    };
    
    scene.sound = {
        add: () => ({ play: () => {}, stop: () => {}, on: () => {} }),
        get: () => null,
        play: () => {}
    };
    
    scene.anims = {
        create: () => {},
        exists: () => false,
        generateFrameNumbers: () => []
    };
    
    // Textures mock with createCanvas
    scene.textures = { 
        exists: () => false,
        createCanvas: (key, w, h) => ({
            getContext: () => ({
                fillStyle: '',
                beginPath: () => {},
                moveTo: () => {},
                lineTo: () => {},
                arc: () => {},
                closePath: () => {},
                fill: () => {},
                fillRect: () => {},
                createRadialGradient: () => ({
                    addColorStop: () => {}
                })
            }),
            refresh: () => {}
        })
    };
    
    scene.scale = { width: 1280, height: 720 };
    scene.scene = { start: () => {}, stop: () => {}, restart: () => {}, pause: () => {}, resume: () => {}, launch: () => {}, get: () => null };
    scene.game = { loop: { delta: 16 } };
    
    sandbox.set('__fakeScene', scene);
    return scene;
}

test('COOP: COOP_CONFIG tem valores padrão sensatos', () => {
    const sandbox = setupCoopSandbox();
    const config = sandbox.evaluate('COOP_CONFIG');
    
    assert.equal(config.ondaInicial, 1);
    assert.equal(config.inimigosBasePorOnda, 5);
    assert.equal(config.inimigosIncrementoPorOnda, 2);
    assert.equal(config.vidaMaxima, 200);
    assert.equal(config.reviveTempo, 3000);
    assert.equal(config.reviveCustoAlmas, 0);
    assert.equal(config.reviveDistancia, 80);
    assert.equal(config.maxDistanciaTela, 1.0);
    assert.equal(config.tetherForca, 120);
    assert.ok(config.shopItens);
    assert.ok(config.shopItens.vidaMaxima);
    assert.ok(config.shopItens.dano);
    assert.ok(config.shopItens.velocidade);
    assert.ok(config.shopItens.stamina);
    assert.ok(Array.isArray(config.powerUpTipos));
    assert.ok(config.powerUpTipos.includes('cruz'));
    assert.ok(config.powerUpTipos.includes('agua_benta'));
    assert.equal(config.maxInimigosVivos, 12);
    assert.equal(config.hpMultiplicadorPorOnda, 1.10);
    assert.equal(config.speedMultiplicadorPorOnda, 1.03);
    assert.equal(config.spawnMargemForaTelaMin, 600);
    assert.equal(config.spawnMargemForaTelaMax, 900);
    assert.equal(config.spawnIntervaloMinMs, 2000);
    assert.equal(config.spawnIntervaloMaxMs, 4000);
    assert.ok(config.tipoPesos.fantasma);
    assert.ok(config.tipoPesos.minotauro);
    assert.ok(config.tipoPesos.arqueiro);
    assert.equal(config.bossWaveInterval, 5);
    assert.equal(config.globalSpeedReduction, 0.5);
});

test('COOP: COOP_PLAYER_KEYS define controles para dois jogadores', () => {
    const sandbox = setupCoopSandbox();
    const keys = sandbox.evaluate('COOP_PLAYER_KEYS');
    
    assert.ok(keys.p1);
    assert.ok(keys.p2);
    
    // Verifica teclas essenciais do P1 (WASD)
    assert.equal(keys.p1.esquerda, 65); // A
    assert.equal(keys.p1.direita, 68);  // D
    assert.equal(keys.p1.cima, 87);     // W
    assert.equal(keys.p1.baixo, 83);    // S
    assert.equal(keys.p1.ataque, 81);   // Q
    assert.equal(keys.p1.esquiva, 69);  // E
    assert.equal(keys.p1.pular, 32);    // SPACE
    assert.equal(keys.p1.corrida, 16);  // SHIFT
    assert.equal(keys.p1.defesa, 76);   // L
    
    // Verifica teclas essenciais do P2 (Setas + Numpad)
    assert.equal(keys.p2.esquerda, 37);    // LEFT
    assert.equal(keys.p2.direita, 39);     // RIGHT
    assert.equal(keys.p2.cima, 38);        // UP
    assert.equal(keys.p2.baixo, 40);       // DOWN
    assert.equal(keys.p2.ataque, 97);      // NUMPAD_1
    assert.equal(keys.p2.esquiva, 98);     // NUMPAD_2
    assert.equal(keys.p2.pular, 13);       // ENTER
    assert.equal(keys.p2.corrida, 96);     // NUMPAD_0
    assert.equal(keys.p2.defesa, 105);     // NUMPAD_9
});

test('COOP: CoopSurvivalSystem inicializa estado corretamente', () => {
    const sandbox = setupCoopSandbox();
    const scene = createMockScene(sandbox);
    sandbox.set('__fakeScene', scene);
    
    const CoopSurvivalSystem = sandbox.get('CoopSurvivalSystem');
    const system = new CoopSurvivalSystem(scene);
    
    // Não deve inicializar automaticamente
    assert.equal(system.isInitialized, false);
    assert.equal(system.players.length, 0);
});

test('COOP: init() cria jogadores e grupo de inimigos', () => {
    const sandbox = setupCoopSandbox();
    const scene = createMockScene(sandbox);
    sandbox.set('__fakeScene', scene);
    
    const CoopSurvivalSystem = sandbox.get('CoopSurvivalSystem');
    const system = new CoopSurvivalSystem(scene);
    system.init();
    
    assert.equal(system.isInitialized, true);
    assert.equal(system.players.length, 2);
    assert.ok(system.enemyGroup);
    assert.ok(system.cameraTarget);
    
    // Verifica jogadores
    assert.ok(system.players[0].sprite);
    assert.ok(system.players[1].sprite);
    assert.equal(system.players[0].index, 0);
    assert.equal(system.players[1].index, 1);
    
    // Verifica estado global
    const estado = sandbox.evaluate('coopEstado');
    assert.equal(estado.ativo, true);
    assert.equal(estado.ondaAtual, 1);
    assert.equal(estado.vidaCompartilhada, 200);
});

test('COOP: iniciarProximaOnda configura inimigos e incrementa onda', () => {
    const sandbox = setupCoopSandbox();
    const scene = createMockScene(sandbox);
    sandbox.set('__fakeScene', scene);
    
    const CoopSurvivalSystem = sandbox.get('CoopSurvivalSystem');
    const system = new CoopSurvivalSystem(scene);
    system.init();
    
    sandbox.set('__fakeBody', {
        velocity: { x: 0, y: 0 },
        setVelocity: () => {},
        setVelocityX: () => {},
        setVelocityY: () => {},
        setAllowGravity: () => {},
        setImmovable: () => {},
        setCollideWorldBounds: () => {},
        setSize: () => {},
        setOffset: () => {},
        setBounce: () => {},
        blocked: { down: true },
        enable: true,
        checkCollision: { none: false },
        allowGravity: true
    });
    
    const ondaInicial = sandbox.evaluate('coopEstado.ondaAtual');
    system.iniciarProximaOnda();
    
    const estado = sandbox.evaluate('coopEstado');
    assert.equal(estado.ondaEmAndamento, true);
    assert.equal(estado.ondaAtual, ondaInicial); // Ainda não incrementou
    assert.ok(estado.inimigosParaSpawnar > 0);
    assert.ok(estado.inimigosRestantes > 0);
    assert.ok(estado.ondaIniciadaEm > 0);
});

test('COOP: _spawnInimigo cria fantasma com stats escalados', () => {
    const sandbox = setupCoopSandbox();
    const scene = createMockScene(sandbox);
    sandbox.set('__fakeScene', scene);
    
    const CoopSurvivalSystem = sandbox.get('CoopSurvivalSystem');
    const system = new CoopSurvivalSystem(scene);
    system.init();
    
    // Força onda 1
    sandbox.evaluate('coopEstado.ondaAtual = 1; coopEstado.faseDificuldade = 1');
    
    sandbox.set('__fakeBody', {
        velocity: { x: 0, y: 0 },
        setVelocity: () => {},
        setVelocityX: () => {},
        setVelocityY: () => {},
        setAllowGravity: () => {},
        setImmovable: () => {},
        setCollideWorldBounds: () => {},
        setSize: () => {},
        setOffset: () => {},
        setBounce: () => {},
        blocked: { down: true },
        enable: true,
        checkCollision: { none: false },
        allowGravity: true
    });
    
    const fantasma = system._spawnInimigo('fantasma', false);
    
    assert.ok(fantasma);
    assert.equal(fantasma.enemyType, 'fantasma');
    assert.equal(fantasma.maxHealth, 20); // Base HP na onda 1
    assert.equal(fantasma.damage, 8); // Base damage
    assert.equal(fantasma.soulsValue, 20);
    assert.equal(fantasma.iaEstado, 'perseguicao');
    assert.ok(fantasma.hpBar);
    assert.ok(fantasma.hpBarBg);
});

test('COOP: _spawnInimigo escala stats do fantasma nas ondas maiores', () => {
    const sandbox = setupCoopSandbox();
    const scene = createMockScene(sandbox);
    sandbox.set('__fakeScene', scene);
    
    const CoopSurvivalSystem = sandbox.get('CoopSurvivalSystem');
    const system = new CoopSurvivalSystem(scene);
    system.init();
    
    sandbox.set('__fakeBody', {
        velocity: { x: 0, y: 0 },
        setVelocity: () => {},
        setVelocityX: () => {},
        setVelocityY: () => {},
        setAllowGravity: () => {},
        setImmovable: () => {},
        setCollideWorldBounds: () => {},
        setSize: () => {},
        setOffset: () => {},
        setBounce: () => {},
        blocked: { down: true },
        enable: true,
        checkCollision: { none: false },
        allowGravity: true
    });
    
    // Força onda 5
    sandbox.evaluate('coopEstado.ondaAtual = 5; coopEstado.faseDificuldade = 1');
    
    const fantasma = system._spawnInimigo('fantasma', false);
    
    // HP deve ser maior: 20 * 1.10^4 ≈ 29
    assert.ok(fantasma.maxHealth > 20);
    assert.ok(fantasma.damage > 8);
    // Speed escala com onda mas tem redução global de 50%
    // speedBase=140 * 1.03^4 * 0.5 ≈ 79
    assert.ok(fantasma.speed !== 140); // Deve ser diferente do base (escalado)
});

test('COOP: _spawnInimigo cria minotauro com stats corretos', () => {
    const sandbox = setupCoopSandbox();
    const scene = createMockScene(sandbox);
    sandbox.set('__fakeScene', scene);
    
    const CoopSurvivalSystem = sandbox.get('CoopSurvivalSystem');
    const system = new CoopSurvivalSystem(scene);
    system.init();
    
    sandbox.set('__fakeBody', {
        velocity: { x: 0, y: 0 },
        setVelocity: () => {},
        setVelocityX: () => {},
        setVelocityY: () => {},
        setAllowGravity: () => {},
        setImmovable: () => {},
        setCollideWorldBounds: () => {},
        setSize: () => {},
        setOffset: () => {},
        setBounce: () => {},
        blocked: { down: true },
        enable: true,
        checkCollision: { none: false },
        allowGravity: true
    });
    
    // Força onda 1
    sandbox.evaluate('coopEstado.ondaAtual = 1; coopEstado.faseDificuldade = 1');
    
    const minotauro = system._spawnInimigo('minotauro', false);
    
    assert.ok(minotauro);
    assert.equal(minotauro.enemyType, 'minotauro');
    assert.equal(minotauro.maxHealth, 50); // Base HP
    assert.equal(minotauro.damage, 25);
    assert.equal(minotauro.soulsValue, 100);
    assert.equal(minotauro.iaEstado, 'perseguicao');
    assert.ok(minotauro.hpBar);
    assert.ok(minotauro.hpBarBg);
    assert.ok(minotauro.animIdle);
    assert.ok(minotauro.animAttack);
});

test('COOP: registrarAtaqueJogador aplica dano em inimigos no alcance', () => {
    const sandbox = setupCoopSandbox();
    const scene = createMockScene(sandbox);
    sandbox.set('__fakeScene', scene);
    
    const CoopSurvivalSystem = sandbox.get('CoopSurvivalSystem');
    const system = new CoopSurvivalSystem(scene);
    system.init();
    
    sandbox.set('__fakeBody', {
        velocity: { x: 0, y: 0 },
        setVelocity: () => {},
        setVelocityX: () => {},
        setVelocityY: () => {},
        setAllowGravity: () => {},
        setImmovable: () => {},
        setCollideWorldBounds: () => {},
        setSize: () => {},
        setOffset: () => {},
        setBounce: () => {},
        blocked: { down: true },
        enable: true,
        checkCollision: { none: false },
        allowGravity: true
    });
    
    // Spawna um inimigo fantasma próximo
    const inimigo = system._spawnInimigo('fantasma', false);
    // Move inimigo para posição do jogador (spawn padrão é fora da tela)
    inimigo.x = 1000;
    inimigo.y = 560;
    inimigo.health = 100;
    inimigo.maxHealth = 100;
    const mockBody = {
        velocity: { x: 0, y: 0 },
        setVelocityX: function(v) { this.velocity.x = v; },
        setVelocityY: function(v) { this.velocity.y = v; },
        setVelocity: function(x, y) { this.velocity.x = x; this.velocity.y = y; }
    };
    inimigo.body = mockBody;
    inimigo.active = true;
    inimigo.isDying = false;
    
    // Posiciona jogador próximo
    system.players[0].sprite.x = 1000;
    system.players[0].sprite.y = 560;
    system.players[0].sprite.active = true;
    
    // Registra ataque no alcance
    system.registrarAtaqueJogador(0, 50, { x: 1000, y: 560, width: 200, height: 100 });
    
    assert.ok(inimigo.health < 100);
});

test('COOP: _aplicarDanoJogador reduz vida e aplica knockback', () => {
    const sandbox = setupCoopSandbox();
    const scene = createMockScene(sandbox);
    sandbox.set('__fakeScene', scene);
    
    const CoopSurvivalSystem = sandbox.get('CoopSurvivalSystem');
    const system = new CoopSurvivalSystem(scene);
    system.init();
    
    const player = system.players[0];
    player.vida = 200;
    const mockBody = { 
        velocity: { x: 0, y: 0 }, 
        setVelocityX: function(v) { this.velocity.x = v; }, 
        setVelocityY: function(v) { this.velocity.y = v; } 
    };
    player.sprite.body = mockBody;
    
    const inimigo = { x: 900, y: 560, damage: 20 };
    
    system._aplicarDanoJogador(player, 20, inimigo);
    
    assert.equal(player.vida, 180);
    assert.ok(player.sprite.body.velocity.x !== 0);
});

test('COOP: _aplicarDanoJogador não dano se esquivando', () => {
    const sandbox = setupCoopSandbox();
    const scene = createMockScene(sandbox);
    sandbox.set('__fakeScene', scene);
    
    const CoopSurvivalSystem = sandbox.get('CoopSurvivalSystem');
    const system = new CoopSurvivalSystem(scene);
    system.init();
    
    const player = system.players[0];
    player.vida = 200;
    player.isDodging = true;
    player.sprite.body = { velocity: { x: 0, y: 0 }, setVelocityX: () => {}, setVelocityY: () => {} };
    
    const inimigo = { x: 900, y: 560, damage: 20 };
    
    system._aplicarDanoJogador(player, 20, inimigo);
    
    assert.equal(player.vida, 200); // Sem dano
});

test('COOP: _aplicarDanoJogador bloqueia dano se defendendo', () => {
    const sandbox = setupCoopSandbox();
    const scene = createMockScene(sandbox);
    sandbox.set('__fakeScene', scene);
    
    const CoopSurvivalSystem = sandbox.get('CoopSurvivalSystem');
    const system = new CoopSurvivalSystem(scene);
    system.init();
    
    const player = system.players[0];
    player.vida = 200;
    player.stamina = 100;
    player.isDefending = true;
    player.sprite.body = { velocity: { x: 0, y: 0 }, setVelocityX: () => {}, setVelocityY: () => {} };
    
    const inimigo = { x: 900, y: 560, damage: 20 };
    
    system._aplicarDanoJogador(player, 20, inimigo);
    
    assert.equal(player.vida, 200); // Sem dano
    assert.ok(player.stamina < 100); // Gastou stamina
});

test('COOP: _derrubarJogador marca como morto e inicia revive', () => {
    const sandbox = setupCoopSandbox();
    const scene = createMockScene(sandbox);
    sandbox.set('__fakeScene', scene);
    
    const CoopSurvivalSystem = sandbox.get('CoopSurvivalSystem');
    const system = new CoopSurvivalSystem(scene);
    system.init();
    
    const player = system.players[0];
    player.vida = 10;
    player.sprite.body = { velocity: { x: 0, y: 0 }, setVelocityX: () => {}, setVelocityY: () => {}, setVelocity: () => {}, enable: true };
    player.sprite.active = true;
    
    const inimigo = { x: 900, y: 560, damage: 20 };
    
    system._aplicarDanoJogador(player, 20, inimigo);
    
    assert.equal(player.vivo, false);
    assert.equal(player.vida, 0);
    assert.equal(player.revivendo, true);
    assert.ok(player.reviveText);
});

test('COOP: _reviverJogador restaura vida e posição', () => {
    const sandbox = setupCoopSandbox();
    const scene = createMockScene(sandbox);
    sandbox.set('__fakeScene', scene);
    
    const CoopSurvivalSystem = sandbox.get('CoopSurvivalSystem');
    const system = new CoopSurvivalSystem(scene);
    system.init();
    
    const player = system.players[0];
    player.vivo = false;
    player.vida = 0;
    player.revivendo = true;
    player.reviveText = { destroy: () => {} };
    player.reviveUpdateTimer = { destroy: () => {} };
    player.sprite.active = true;
    player.sprite.body = { enable: false };
    
    system._reviverJogador(0, false);
    
    assert.equal(player.vivo, true);
    assert.ok(player.vida > 0);
    assert.equal(player.revivendo, false);
    assert.equal(player.sprite.body.enable, true);
});

test('COOP: tentarReviveManual revive jogador caído sem custo de almas', () => {
    const sandbox = setupCoopSandbox();
    const scene = createMockScene(sandbox);
    sandbox.set('__fakeScene', scene);
    
    const CoopSurvivalSystem = sandbox.get('CoopSurvivalSystem');
    const system = new CoopSurvivalSystem(scene);
    system.init();
    
    // Derrota player 1
    const p1 = system.players[0];
    p1.vivo = false;
    p1.vida = 0;
    p1.revivendo = true;
    p1.reviveText = { destroy: () => {} };
    p1.reviveUpdateTimer = { destroy: () => {} };
    p1.sprite.active = true;
    p1.sprite.body = { enable: false };
    
    // Player 2 tenta reviver
    const almasAntes = sandbox.evaluate('coopEstado.almasTotais');
    system.tentarReviveManual(1);
    
    assert.equal(p1.vivo, true);
    assert.equal(sandbox.evaluate('coopEstado.almasTotais'), almasAntes); // Sem custo
});

test('COOP: _gameOver finaliza jogo e chama callback', () => {
    const sandbox = setupCoopSandbox();
    const scene = createMockScene(sandbox);
    sandbox.set('__fakeScene', scene);
    
    let gameOverCalled = false;
    const CoopSurvivalSystem = sandbox.get('CoopSurvivalSystem');
    const system = new CoopSurvivalSystem(scene, {
        onGameOver: (ondas, almas) => { gameOverCalled = true; }
    });
    system.init();
    
    // Primeiro jogador cai
    system._derrubarJogador(system.players[0]);
    
    // Segundo jogador cai - deve disparar game over imediato
    system._derrubarJogador(system.players[1]);
    
    const estado = sandbox.evaluate('coopEstado');
    assert.equal(estado.jogoFinalizado, true);
    assert.equal(estado.vitoria, false);
    assert.ok(gameOverCalled);
});

test('COOP: _atualizarCameraTarget posiciona no centro dos jogadores vivos', () => {
    const sandbox = setupCoopSandbox();
    const scene = createMockScene(sandbox);
    sandbox.set('__fakeScene', scene);
    
    const CoopSurvivalSystem = sandbox.get('CoopSurvivalSystem');
    const system = new CoopSurvivalSystem(scene);
    system.init();
    
    system.players[0].sprite.x = 1000;
    system.players[0].sprite.y = 500;
    system.players[0].vivo = true;
    system.players[0].sprite.active = true;
    
    system.players[1].sprite.x = 2000;
    system.players[1].sprite.y = 600;
    system.players[1].vivo = true;
    system.players[1].sprite.active = true;
    
    system._atualizarCameraTarget();
    
    assert.equal(system.cameraTarget.x, 1500);
    assert.equal(system.cameraTarget.y, 550);
});

test('COOP: _atualizarCameraTarget segue jogador único se só um vivo', () => {
    const sandbox = setupCoopSandbox();
    const scene = createMockScene(sandbox);
    sandbox.set('__fakeScene', scene);
    
    const CoopSurvivalSystem = sandbox.get('CoopSurvivalSystem');
    const system = new CoopSurvivalSystem(scene);
    system.init();
    
    system.players[0].sprite.x = 1000;
    system.players[0].sprite.y = 500;
    system.players[0].vivo = true;
    system.players[0].sprite.active = true;
    
    system.players[1].vivo = false;
    
    system._atualizarCameraTarget();
    
    assert.equal(system.cameraTarget.x, 1000);
    assert.equal(system.cameraTarget.y, 500);
});

test('COOP: destruir() limpa recursos corretamente', () => {
    const sandbox = setupCoopSandbox();
    const scene = createMockScene(sandbox);
    sandbox.set('__fakeScene', scene);
    
    const CoopSurvivalSystem = sandbox.get('CoopSurvivalSystem');
    const system = new CoopSurvivalSystem(scene);
    system.init();
    
    system.destruir();
    
    const estado = sandbox.evaluate('coopEstado');
    assert.equal(estado.ativo, false);
    assert.equal(system.isInitialized, false);
    assert.equal(system.players.length, 2); // Array mantido mas limpo
});

test('COOP: Power-up de dano aumenta dano temporariamente', () => {
    const sandbox = setupCoopSandbox();
    const scene = createMockScene(sandbox);
    sandbox.set('__fakeScene', scene);
    
    const CoopSurvivalSystem = sandbox.get('CoopSurvivalSystem');
    const system = new CoopSurvivalSystem(scene);
    system.init();
    
    const player = system.players[0];
    const danoBase = player.danoBase;
    
    system._coletarPowerUp(player, 'damage_boost');
    
    assert.ok(player.danoBase > danoBase);
});

test('COOP: Onda de boss a cada 5 ondas tem minotauro maior', () => {
    const sandbox = setupCoopSandbox();
    const scene = createMockScene(sandbox);
    sandbox.set('__fakeScene', scene);
    
    const CoopSurvivalSystem = sandbox.get('CoopSurvivalSystem');
    const system = new CoopSurvivalSystem(scene);
    system.init();
    
    sandbox.set('__fakeBody', {
        velocity: { x: 0, y: 0 },
        setVelocity: () => {},
        setVelocityX: () => {},
        setVelocityY: () => {},
        setAllowGravity: () => {},
        setImmovable: () => {},
        setCollideWorldBounds: () => {},
        setSize: () => {},
        setOffset: () => {},
        setBounce: () => {},
        blocked: { down: true },
        enable: true,
        checkCollision: { none: false },
        allowGravity: true
    });
    
    // Força onda 5 (boss wave)
    sandbox.evaluate('coopEstado.ondaAtual = 5; coopEstado.faseDificuldade = 1');
    
    system.iniciarProximaOnda();
    
    const estado = sandbox.evaluate('coopEstado');
    assert.equal(estado.ondaAtual, 5);
    assert.ok(estado.inimigosParaSpawnar > 0);
    // Primeiro da fila inicial deve ser boss minotauro (verifica _initialSpawnQueue pois _processarFilaSpawn consome a fila)
    assert.equal(system._initialSpawnQueue[0].tipo, 'minotauro');
    assert.equal(system._initialSpawnQueue[0].isBoss, true);
});

test('COOP: Spawn de inimigos respeita limite de vivos simultâneos', () => {
    const sandbox = setupCoopSandbox();
    const scene = createMockScene(sandbox);
    sandbox.set('__fakeScene', scene);
    
    const CoopSurvivalSystem = sandbox.get('CoopSurvivalSystem');
    const system = new CoopSurvivalSystem(scene);
    system.init();
    
    sandbox.set('__fakeBody', {
        velocity: { x: 0, y: 0 },
        setVelocity: () => {},
        setVelocityX: () => {},
        setVelocityY: () => {},
        setAllowGravity: () => {},
        setImmovable: () => {},
        setCollideWorldBounds: () => {},
        setSize: () => {},
        setOffset: () => {},
        setBounce: () => {},
        blocked: { down: true },
        enable: true,
        checkCollision: { none: false },
        allowGravity: true
    });
    
    sandbox.evaluate('coopEstado.ondaAtual = 1; coopEstado.faseDificuldade = 1');
    system.iniciarProximaOnda();
    
    const estado = sandbox.evaluate('coopEstado');
    assert.ok(estado.inimigosParaSpawnar > 0);
    // Verifica que a configuração de limite existe
    const config = sandbox.evaluate('COOP_CONFIG');
    assert.equal(config.maxInimigosVivos, 12);
});

test('COOP: Velocidade global reduzida em 50%', () => {
    const sandbox = setupCoopSandbox();
    const config = sandbox.evaluate('COOP_CONFIG');
    
    assert.equal(config.globalSpeedReduction, 0.5);
});

test('COOP: Arqueiro tem configuração de ataque à distância', () => {
    const sandbox = setupCoopSandbox();
    const config = sandbox.evaluate('COOP_CONFIG');
    
    assert.ok(config.arqueiro);
    assert.equal(config.arqueiro.attackRange, 350);
    assert.ok(config.arqueiro.projectileKey);
    assert.ok(config.arqueiro.projectileSpeed);
});

test('COOP: Configuração de spawn fora da tela', () => {
    const sandbox = setupCoopSandbox();
    const config = sandbox.evaluate('COOP_CONFIG');
    
    assert.equal(config.spawnMargemForaTelaMin, 600);
    assert.equal(config.spawnMargemForaTelaMax, 900);
});

test('COOP: Contagem regressiva entre ondas configurada', () => {
    const sandbox = setupCoopSandbox();
    const config = sandbox.evaluate('COOP_CONFIG');
    
    assert.equal(config.pauseEntreOndasMs, 8000);
});

test('COOP: Tipos de inimigos com pesos configurados', () => {
    const sandbox = setupCoopSandbox();
    const config = sandbox.evaluate('COOP_CONFIG');
    
    assert.ok(config.tipoPesos.fantasma > 0);
    assert.ok(config.tipoPesos.minotauro > 0);
    assert.ok(config.tipoPesos.arqueiro > 0);
    assert.equal(config.tipoPesos.fantasma + config.tipoPesos.minotauro + config.tipoPesos.arqueiro, 100);
});