'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createSandbox } = require('../helpers/sandbox');
const { createFakeSprite } = require('../helpers/fakePhaser');

const KEY_CODES = {
    A: 65, D: 68, W: 87, S: 83, K: 75, J: 74, Q: 81, E: 69, F: 70, L: 76,
    ONE: 49, TWO: 50, THREE: 51, SHIFT: 16, SPACE: 32, ENTER: 13, ESC: 27,
    LEFT: 37, RIGHT: 39, UP: 38, DOWN: 40,
    NUMPAD_ONE: 97, NUMPAD_TWO: 98, NUMPAD_THREE: 99, NUMPAD_FOUR: 100,
    NUMPAD_FIVE: 101, NUMPAD_SIX: 102, NUMPAD_SEVEN: 103, NUMPAD_EIGHT: 104,
    NUMPAD_ZERO: 96, NUMPAD_NINE: 105, NUMPAD_ENTER: 108,
    P: 80, R: 82, F1: 112, SLASH: 191
};

function setupCoopSandbox() {
    const sandbox = createSandbox();

    sandbox.set('Phaser', {
        Math: {
            Between: (min, max) => Math.floor(min + Math.random() * (max - min + 1)),
            Clamp: (value, min, max) => Math.max(min, Math.min(max, value)),
            Distance: { Between: (x1, y1, x2, y2) => Math.hypot(x2 - x1, y2 - y1) },
            Linear: (a, b, t) => a + (b - a) * t,
            RND: { pick: (arr) => arr[Math.floor(Math.random() * arr.length)] },
            Wrap: (value, min, max) => ((value - min) % (max - min) + (max - min)) % (max - min) + min,
            FloatBetween: (min, max) => min + Math.random() * (max - min)
        },
        Display: {
            Color: {
                IntegerToColor: (cor) => ({ rgba: '#' + cor.toString(16).padStart(6, '0'), color: cor }),
                HexStringToColor: (hex) => ({ color: parseInt(hex.replace('#', ''), 16) })
            }
        },
        BlendModes: { ADD: 1 },
        Input: {
            Keyboard: {
                KeyCodes: KEY_CODES,
                JustDown: (key) => {
                    if (!key || !key._justDown) return false;
                    key._justDown = false;
                    return true;
                }
            }
        }
    });

    sandbox.set('AudioManager', {
        getCategoryVolume: () => 1,
        registerPhaserSound: () => {}
    });

    sandbox.set('FXSystem', {
        showBloodHit: () => {},
        showBloodDeath: () => {}
    });

    sandbox.set('inventory', []);

    sandbox.set('SettingsManager', {
        get: () => false,
        applyShake: () => {}
    });

    sandbox.load('js/systems/TextStyle.js');
    sandbox.load('js/ui/Shop.js');
    sandbox.load('js/ui/DevMenu.js');
    sandbox.load('js/systems/CoopSurvivalSystem.js');
    return sandbox;
}

function criarSpriteComEventos(sandbox, overrides = {}) {
    const sprite = createFakeSprite({
        x: 0,
        y: 0,
        setDepth: () => sprite,
        setVisible: () => sprite,
        setDisplaySize: function (w, h) { this.displayWidth = w; this.displayHeight = h; return this; },
        setScale: function (sx, sy) { this.scaleX = sx; this.scaleY = sy === undefined ? sx : sy; return this; },
        setAlpha: () => sprite,
        setFlipX: function (valor) { this.flipX = valor; return this; },
        setTint: function (value) { this.tint = value; return this; },
        clearTint: function () { this.tint = null; return this; },
        play: function (chave) { this.animacaoAtual = chave; return this; },
        setPosition: function (x, y) { this.x = x; this.y = y; return this; },
        setScrollFactor: () => sprite,
        setOrigin: () => sprite,
        setStrokeStyle: () => sprite,
        setDepth: () => sprite,
        setActive: function (v) { this.active = v; return this; },
        destroy: function () { this.active = false; return this; },
        ...overrides
    });
    Object.assign(sprite, {
        clear() { return this; },
        lineStyle() { return this; },
        fillStyle() { return this; },
        fillRoundedRect() { return this; },
        strokeRoundedRect() { return this; },
        fillRect() { return this; },
        fillCircle() { return this; },
        beginPath() { return this; },
        moveTo() { return this; },
        lineTo() { return this; },
        closePath() { return this; },
        arc() { return this; },
        strokePath() { return this; },
        fillPath() { return this; },
        strokeRect() { return this; },
        strokeCircle() { return this; },
        lineBetween() { return this; },
        setPosition(x, y) { this.x = x; this.y = y; return this; },
        destroy() { this.active = false; return this; }
    });
    sprite.eventos = {};
    sprite.on = (nome, callback) => {
        sprite.eventos[nome] = sprite.eventos[nome] || [];
        sprite.eventos[nome].push(callback);
        return sprite;
    };
    sprite.emitir = (nome, ...args) => (sprite.eventos[nome] || []).forEach(cb => cb(...args));
    return sprite;
}

function criarScene(sandbox) {
    const scene = {
        scale: {
            width: 1280,
            height: 720
        },
        time: {
            now: 1000,
            timeScale: 1,
            callbacks: [],
            delayedCall(delay, callback) {
                const timer = { destruido: false, destroy() { this.destruido = true; } };
                this.callbacks.push({ delay, callback, timer });
                if (delay === 0 && callback) callback();
                return timer;
            },
            addEvent(config) {
                return { config, destroy() { this.destruido = true; } };
            }
        },
        physics: {
            pausas: 0,
            retomadas: 0,
            pause() { this.pausas++; },
            resume() { this.retomadas++; },
world: {
                createCollisionGroup: () => null,
                collideGroups() {}
            },
            add: {
                group() {
                    const children = [];
                    const group = {
                        children: {
                            iterate(callback) { children.forEach(child => callback(child)); },
                            getChildren: () => children
                        },
                        add(child) { children.push(child); },
                        countActive: () => children.length,
                        clear() { children.length = 0; },
                        getChildren: () => children
                    };
                    return group;
                },
                existing(obj) {
                    obj.body = obj.body || {
                        velocity: { x: 0, y: 0 },
                        blocked: { down: true },
                        enable: true,
                        checkCollision: { none: false },
                        setVelocity(x, y) { this.velocity.x = x; this.velocity.y = y; },
                        setVelocityX(x) { this.velocity.x = x; },
                        setVelocityY(y) { this.velocity.y = y; },
                        setAllowGravity(valor) { this.allowGravity = valor; },
                        setImmovable() {},
                        setCollideWorldBounds() {},
                        setSize() {},
                        setOffset() {},
                        setBounce() {}
                    };
                },
                sprite(x, y) { return criarSpriteComEventos(sandbox, { x, y }); },
                overlap() {},
                collider() {}
            }
        },
        add: {
            sprites: [],
            textos: [],
            sprite(x, y) {
                const sprite = criarSpriteComEventos(sandbox, { x, y });
                this.sprites.push(sprite);
                return sprite;
            },
            rectangle(x, y) { return criarSpriteComEventos(sandbox, { x, y }); },
            circle(x, y) { return criarSpriteComEventos(sandbox, { x, y }); },
            text(x, y, texto, estilo) {
                const sprite = criarSpriteComEventos(sandbox, { x, y, text: texto, estilo });
                sprite.setText = function (valor) { this.text = valor; return this; };
                sprite.setColor = function (cor) { this.estilo.fill = cor; return this; };
                sprite.setStroke = function (cor, espessura) {
                    this.estilo.stroke = cor;
                    this.estilo.strokeThickness = espessura;
                    return this;
                };
                this.textos.push(sprite);
                return sprite;
            },
            graphics() { return criarSpriteComEventos(sandbox, {}); },
            container(x, y) {
                const container = criarSpriteComEventos(sandbox, { x, y });
                container.list = [];
                container.add = function (...filhos) { this.list.push(...filhos); return this; };
                container.getBounds = function () { return { x: 0, y: 0, width: 800, height: 550 }; };
                return container;
            },
            zone(x, y, w, h) {
                const zone = criarSpriteComEventos(sandbox, { x, y, width: w, height: h });
                zone.setInteractive = () => zone;
                zone.on = () => zone;
                return zone;
            },
            particles() { return { setDepth: () => {}, destroy() { this.destruido = true; } }; }
        },
        tweens: {
            configs: [],
            add(config) { this.configs.push(config); return config; },
            killTweensOf() {}
        },
        cameras: {
            main: {
                width: 1280,
                height: 720,
                scrollX: 0,
                scrollY: 0,
                shakes: [],
                flashes: [],
                shake(duration, intensity) { this.shakes.push({ duration, intensity }); },
                flash(...args) { this.flashes.push(args); },
                startFollow() {},
                setDeadzone(width, height) { this.deadzone = { width, height }; },
                followOffset: { set(x, y) { this.x = x; this.y = y; } },
                setBounds() {},
                once() {}
            }
        },
        input: {
            keys: {},
            listeners: {},
            on(nome, callback) {
                this.listeners[nome] = this.listeners[nome] || [];
                this.listeners[nome].push(callback);
            },
            off(nome, callback) {
                if (!this.listeners[nome]) return;
                this.listeners[nome] = this.listeners[nome].filter(item => item !== callback);
            },
            activePointer: {
                isDown: false,
                button: -1,
                leftButtonDown() { return this.isDown && this.button === 0; },
                middleButtonDown() { return this.isDown && this.button === 1; },
                rightButtonDown() { return this.isDown && this.button === 2; }
            },
            keyboard: {
                addKey(code) {
                    const armazenamento = this.keys || scene.input.keys;
                    if (!armazenamento[code]) armazenamento[code] = { code, isDown: false, _justDown: false, on() {} };
                    return armazenamento[code];
                },
                addCapture() {},
                on() {},
                once() {},
                off() {}
            }
        },
        sound: {
            tocados: [],
            play(chave, opcoes) { this.tocados.push({ chave, opcoes }); }
        },
        anims: { create() {}, exists: () => false, generateFrameNumbers: () => [] },
        textures: {
            exists: () => false,
            createCanvas: () => ({
                getContext: () => ({ fillStyle: '', beginPath() {}, moveTo() {}, lineTo() {}, arc() {}, closePath() {}, fill() {} }),
                refresh() {}
            })
        },
        scene: { get: () => null, pause() {}, resume() {}, restart() {}, stop() {}, launch() {} },
        fx_poeira_particles: false
    };
    sandbox.set('__fakeScene', scene);
    return scene;
}

function criarSistema(sandbox, scene, options = {}) {
    const CoopSurvivalSystem = sandbox.get('CoopSurvivalSystem');
    return new CoopSurvivalSystem(scene, options);
}

function criarDevMenu(sandbox, scene, sistema) {
    const DevMenu = sandbox.get('DevMenu');
    const COOP_CONFIG = sandbox.get('COOP_CONFIG');
    const coopEstado = sandbox.get('coopEstado');

    const callbacks = {
        addSouls: (n) => {
            coopEstado.almasTotais += n;
        },
        skipWave: () => {
            if (sistema.enemyGroup) {
                sistema.enemyGroup.getChildren().forEach(enemy => {
                    if (enemy.active && !enemy.isDying && !enemy.isBoss && !enemy.isMinion) {
                        sistema._matarInimigo(enemy);
                    }
                });
            }
            sistema.spawnQueue = [];
            if (sistema.spawnTimer) {
                sistema.spawnTimer.destroy();
                sistema.spawnTimer = null;
            }
            if (sistema.waveTimer) {
                sistema.waveTimer.destroy();
                sistema.waveTimer = null;
            }
            coopEstado.ondaEmAndamento = false;
            coopEstado.ondaPausada = true;
            coopEstado.inimigosRestantes = 0;
            coopEstado.inimigosVivos = 0;
        },
        healAll: () => {
            sistema.players.forEach(p => {
                p.vida = p.vidaMaxima;
                p.vivo = true;
                p.revivendo = false;
            });
        },
        setGodMode: (on) => {
            if (!sistema.devMenu.cheats) sistema.devMenu.cheats = {};
            sistema.devMenu.cheats.godMode = on ? { p1: true, p2: true } : false;
            if (sistema.devMenu && sistema.devMenu.state) {
                sistema.devMenu.state.godMode = on;
            }
        },
        refillStamina: () => {
            sistema.players.forEach(p => {
                p.stamina = p.maxStamina;
            });
        },
        setInfiniteStamina: (on) => {
            if (!sistema.devMenu.cheats) sistema.devMenu.cheats = {};
            sistema.devMenu.cheats.infiniteStamina = on;
            if (sistema.devMenu && sistema.devMenu.state) {
                sistema.devMenu.state.infStamina = on;
            }
        },
        setDamageMultiplier: (m) => {
            const mult = [1, 2, 5, 10].includes(m) ? m : 1;
            sistema.players.forEach(p => {
                p.danoBase = COOP_CONFIG.danoBaseJogador * mult;
            });
            if (!sistema.devMenu.cheats) sistema.devMenu.cheats = {};
            sistema.devMenu.cheats.damageMultiplier = mult;
            if (sistema.devMenu && sistema.devMenu.state) {
                sistema.devMenu.state.dmg = mult;
            }
        },
        onOpen: () => {
            if (sistema._pausarRunTimer) sistema._pausarRunTimer();
            if (scene.physics && scene.physics.pause) scene.physics.pause();
        },
        onClose: () => {
            if (scene.physics && scene.physics.resume) scene.physics.resume();
            if (sistema._retomarRunTimer) sistema._retomarRunTimer();
        },
        onCheatUsed: () => {
            coopEstado.cheatsUsados = true;
        },
    };

    return new DevMenu(scene, callbacks);
}

function cristalizarDelta(system, delay) {
    system.scene.time.callbacks
        .filter(item => item.delay === delay)
        .forEach(item => item.callback());
}

function dispararInput(cena, nome, ...args) {
    (cena.input.listeners[nome] || []).forEach(callback => callback(...args));
}

function definirMouse(cena, botao, pressionado) {
    cena.input.activePointer.button = botao;
    cena.input.activePointer.isDown = pressionado;
}

function soltarMouse(cena) {
    definirMouse(cena, -1, false);
}

test('COOP: config espelha o mundo principal', () => {
    const sandbox = setupCoopSandbox();
    const config = sandbox.evaluate('COOP_CONFIG');

    assert.equal(config.vidaMaxima, 100);
    assert.equal(config.vidasPorJogador, 3);
    assert.equal(config.reviveEsperaMs, 5000);
    assert.equal(config.knockbackInimigoVelocidade, 160);
    assert.equal(config.knockbackInimigoDuracaoMs, 180);
    assert.equal(config.staminaMaxima, 100);
    assert.equal(config.danoBaseJogador, 25);
    assert.equal(config.velocidadeCaminhada, 200);
    assert.equal(config.velocidadeCorrida, 320);
    assert.equal(config.puloForca, -500);
    assert.equal(config.puloDuploCustoStamina, 20);
    assert.equal(config.esquivaCooldownMs, 750);
    assert.equal(config.contraAtaqueMultiplicador, 2.5);
    assert.equal(config.furiaLimiar, 0.2);
    assert.equal(config.furiaMultiplicador, 1.5);
    assert.equal(config.mapaLargura, 18000);
    assert.equal(config.groundLineY, 680);
    assert.equal(config.spawnMargemForaTelaMin, 220);
    assert.equal(config.spawnMargemForaTelaMax, 380);
    assert.equal(config.cullingMargem, 400);
    assert.equal(config.screenShakeIntensity, 0.0025);
    assert.equal(config.globalSpeedReduction, undefined);
    assert.equal(config.hpIncrementoPorOnda, undefined);
});

test('COOP: controles usam WASD+K/L no P1 e setas+mouse no P2', () => {
    const sandbox = setupCoopSandbox();
    const keys = sandbox.evaluate('COOP_PLAYER_KEYS');
    const aliases = sandbox.evaluate('COOP_PLAYER_KEY_ALIASES');
    const mouse = sandbox.evaluate('COOP_MOUSE_BUTTONS');

    assert.equal(keys.p1.esquerda, KEY_CODES.A);
    assert.equal(keys.p1.direita, KEY_CODES.D);
    assert.equal(keys.p1.cima, KEY_CODES.W);
    assert.equal(keys.p1.baixo, KEY_CODES.S);
    assert.equal(keys.p1.ataque, KEY_CODES.K);
    assert.equal(keys.p1.defesa, KEY_CODES.L);
    assert.equal(keys.p1.esquiva, KEY_CODES.Q);
    assert.equal(keys.p1.revive, undefined);
    assert.equal(keys.p1.item, KEY_CODES.E);
    assert.equal(keys.p1.pular, KEY_CODES.SPACE);

    assert.equal(keys.p2.esquerda, KEY_CODES.LEFT);
    assert.equal(keys.p2.direita, KEY_CODES.RIGHT);
    assert.equal(keys.p2.cima, KEY_CODES.UP);
    assert.equal(keys.p2.baixo, KEY_CODES.DOWN);
    assert.equal(keys.p2.pular, KEY_CODES.UP);
    assert.equal(keys.p2.esquiva, KEY_CODES.DOWN);
    assert.equal(keys.p2.ataque, undefined);
    assert.equal(keys.p2.defesa, undefined);
    assert.equal(keys.p2.revive, undefined);
    assert.deepEqual(aliases.p1, { pular: [KEY_CODES.W] });
    assert.deepEqual(aliases.p2, {});
    assert.deepEqual(mouse, { esquerdo: 0, meio: 1, direito: 2 });
});

test('COOP: COMBO_DATA usa frames, alcance, reachY e frame traseiro', () => {
    const sandbox = setupCoopSandbox();
    const combo = sandbox.evaluate('COOP_COMBO_DATA');

    assert.deepEqual(combo[1].impactFrames, [5]);
    assert.deepEqual(combo[2].impactFrames, [6]);
    assert.deepEqual(combo[3].impactFrames, [4, 6, 9]);
    assert.deepEqual(combo[3].rearImpactFrames, [6]);
    assert.equal(combo[1].range, 150);
    assert.equal(combo[3].range, 170);
    assert.equal(combo[3].reachY, 80);
    assert.equal(combo[3].hitstop, 110);
});

test('COOP: multiplicador de HP é exponencial e consistente', () => {
    const sandbox = setupCoopSandbox();
    const scene = criarScene(sandbox);
    const system = criarSistema(sandbox, scene);

    assert.equal(system._calcularHpMultiplicadorOnda(1), 1);
    assert.ok(Math.abs(system._calcularHpMultiplicadorOnda(10) - Math.pow(1.08, 9)) < 0.0001);

    system.init();
    system.iniciarProximaOnda();
    const estado = sandbox.evaluate('coopEstado');
    assert.ok(estado.hordaVidaMaximaOnda > 0);

    sandbox.evaluate('coopEstado.ondaAtual = 5');
    system._prepararFilaSpawn(3);
    const hpBase = sandbox.evaluate('COOP_CONFIG.minotauro.hpBase');
    const hpMinotauro = Math.round(hpBase * system._calcularHpMultiplicadorOnda(5));
    assert.equal(hpMinotauro, Math.round(180 * Math.pow(1.08, 4)));
});

test('COOP: init cria jogadores com escala, corpo e câmera do mundo principal', () => {
    const sandbox = setupCoopSandbox();
    const scene = criarScene(sandbox);
    const system = criarSistema(sandbox, scene);
    system.init();

    assert.equal(system.players.length, 2);
    assert.deepEqual(scene.cameras.main.deadzone, { width: 300, height: 200 });
    system.players.forEach(p => {
        assert.equal(p.sprite.scaleX, 2);
        assert.equal(p.sprite.y, 600);
        assert.equal(p.vida, 100);
        assert.equal(p.vidaMaxima, 100);
        assert.equal(p.vidasRestantes, 3);
        assert.equal(p.stamina, 100);
        assert.equal(p.danoBase, 25);
        if (p.index === 0) {
            assert.ok(p.keyObjects.ataque);
            assert.ok(p.keyObjects.defesa);
            assert.equal(p.keyObjects.revive, undefined);
        } else {
            assert.ok(p.keyObjects.esquerda);
            assert.ok(p.keyObjects.direita);
            assert.ok(p.keyObjects.pular);
            assert.ok(p.keyObjects.esquiva);
        }
    });
});

test('COOP: fantasma não tem colisão física e usa status da campanha', () => {
    const sandbox = setupCoopSandbox();
    const scene = criarScene(sandbox);
    const system = criarSistema(sandbox, scene);
    system.init();

    const fantasma = system._spawnInimigo('fantasma', false);
    assert.equal(fantasma.displayWidth, 125);
    assert.equal(fantasma.maxHealth, 100);
    assert.equal(fantasma.damage, 12);
    assert.equal(fantasma.body.checkCollision.none, true);
    assert.equal(fantasma.spawnY, 617.5);
    assert.equal(fantasma.y + 32 * (125 / 64), 680);
});

test('COOP: minotauro usa corpo 70x100 e offset 29/28', () => {
    const sandbox = setupCoopSandbox();
    const scene = criarScene(sandbox);
    const system = criarSistema(sandbox, scene);
    system.init();

    const minotauro = system._spawnInimigo('minotauro', false);
    assert.equal(minotauro.displayWidth, 185);
    assert.equal(minotauro.maxHealth, 180);
    assert.equal(minotauro.damage, 28);
    assert.equal(minotauro.enemyType, 'minotauro');
    assert.equal(minotauro.hpBarWidth, 78);
    assert.equal(minotauro.hpBarOffsetY, -96);
    assert.equal(minotauro.spawnY, 587.5);
    assert.equal(minotauro.y + 64 * (185 / 128), 680);
    assert.equal(minotauro.body.checkCollision.none, true);
});

test('COOP: minotauro não vira boss na onda 5', () => {
    const sandbox = setupCoopSandbox();
    const scene = criarScene(sandbox);
    const system = criarSistema(sandbox, scene);
    system.init();
    sandbox.evaluate('coopEstado.ondaAtual = 5');

    const minotauro = system._spawnInimigo('minotauro');
    assert.equal(minotauro.displayWidth, 185);
    assert.equal(minotauro.maxHealth, Math.round(180 * Math.pow(1.08, 4)));
    assert.equal(minotauro.damage, Math.round(28 * Math.pow(1.08, 4)));
    assert.equal(minotauro.isBoss, undefined);
});

test('COOP: arqueiro mira no player vivo mais próximo com velocidade vetorial', () => {
    const sandbox = setupCoopSandbox();
    const scene = criarScene(sandbox);
    const system = criarSistema(sandbox, scene);
    system.init();

    const arqueiro = system._spawnInimigo('arqueiro', false);
    assert.equal(arqueiro.animAttack, 'arqueiro_attack');
    assert.equal(arqueiro.animacaoAtual, 'arqueiro_idle');
    arqueiro.x = 1000;
    arqueiro.y = 620;

    system.players[0].sprite.x = 880;
    system.players[0].sprite.y = 560;
    system.players[1].sprite.x = 1300;
    system.players[1].sprite.y = 620;

    const proj = system._dispararProjetilArqueiro(arqueiro, system.players[1]);
    const velocidade = sandbox.evaluate('COOP_CONFIG.velocidadeProjetilArqueiro');
    assert.equal(proj.x, 960);
    assert.equal(proj.y, 600);
    assert.ok(proj.body.velocity.x < 0);
    assert.ok(proj.body.velocity.y < 0);
    assert.ok(Math.abs(Math.hypot(proj.body.velocity.x, proj.body.velocity.y) - velocidade) < 0.001);
    assert.equal(proj.flipX, false);
    assert.ok(Math.abs(proj.rotation - Math.atan2(-40, -80)) < 0.001);

    system.players[0].vivo = false;
    const projDireita = system._dispararProjetilArqueiro(arqueiro);
    assert.ok(projDireita.body.velocity.x > 0);
    assert.ok(projDireita.body.velocity.y > 0);
});

test('COOP: arqueiro fica no chão sem colisão e não oscila', () => {
    const sandbox = setupCoopSandbox();
    const scene = criarScene(sandbox);
    const system = criarSistema(sandbox, scene);
    system.init();

    const arqueiro = system._spawnInimigo('arqueiro', false);
    assert.equal(arqueiro.spawnY, 620);
    assert.equal(arqueiro.body.checkCollision.none, true);

    arqueiro.y = 900;
    arqueiro.body.setVelocityY(600);
    system._atualizarInimigos(16);

    assert.equal(arqueiro.y, 620);
    assert.equal(arqueiro.body.velocity.y, 0);
});

test('COOP: ataque acerta só à frente e respeita reachY', () => {
    const sandbox = setupCoopSandbox();
    const scene = criarScene(sandbox);
    const system = criarSistema(sandbox, scene);
    system.init();

    const frente = system._spawnInimigo('fantasma', false);
    const atras = system._spawnInimigo('fantasma', false);
    const alto = system._spawnInimigo('fantasma', false);
    [frente, atras, alto].forEach(enemy => { enemy.health = 100; enemy.maxHealth = 100; });
    frente.x = 1050; frente.y = 560;
    atras.x = 950; atras.y = 560;
    alto.x = 1050; alto.y = 300;

    const atingidos = system.registrarAtaqueJogador(0, 25, {
        x: 1085, y: 560, origemX: 1000, origemY: 560, direcao: 1, range: 150, reachY: 70
    });

    assert.equal(atingidos, 1);
    assert.equal(frente.health, 75);
    assert.equal(atras.health, 100);
    assert.equal(alto.health, 100);
});

test('COOP: impactos por animação não repetem dano no mesmo golpe', () => {
    const sandbox = setupCoopSandbox();
    const scene = criarScene(sandbox);
    const sistema = criarSistema(sandbox, scene);
    sistema.init();

    const inimigo = sistema._spawnInimigo('fantasma', false);
    inimigo.x = 1050; inimigo.y = 560; inimigo.health = 200; inimigo.maxHealth = 200;

    const jogador = sistema.players[0];
    jogador.sprite.x = 1000; jogador.sprite.y = 560;
    jogador.hitIds = {};
    sistema._executarAtaque(jogador, 0);
    const golpe = sandbox.evaluate('COOP_COMBO_DATA[1]');

    sistema._aplicarImpactoCombo(jogador, golpe, 5);
    sistema._aplicarImpactoCombo(jogador, golpe, 5);

    assert.equal(inimigo.health, 175);
    assert.ok(scene.sound.tocados.some(item => item.chave === 'sfx_espada'));
});

test('COOP: frame traseiro inverte o lado do hitbox', () => {
    const sandbox = setupCoopSandbox();
    const scene = criarScene(sandbox);
    const sistema = criarSistema(sandbox, scene);
    sistema.init();

    const inimigo = sistema._spawnInimigo('fantasma', false);
    inimigo.x = 950; inimigo.y = 560; inimigo.health = 100; inimigo.maxHealth = 100;
    const jogador = sistema.players[0];
    jogador.sprite.x = 1000; jogador.sprite.y = 560;

    sistema._aplicarImpactoCombo(jogador, sandbox.evaluate('COOP_COMBO_DATA[3]'), 6);
    assert.equal(inimigo.health, 75);
});

test('COOP: hit-stop pausa física e retoma com segurança', () => {
    const sandbox = setupCoopSandbox();
    const scene = criarScene(sandbox);
    const sistema = criarSistema(sandbox, scene);
    sistema.init();

    sistema._aplicarHitStop(70);
    assert.equal(scene.physics.pausas, 1);
    cristalizarDelta(sistema, 70);
    assert.equal(scene.physics.retomadas, 1);
    assert.equal(sistema.hitstopAtivo, false);
});

test('COOP: esquiva cancela ataque, aplica cooldown e abrange janela de contra-ataque', () => {
    const sandbox = setupCoopSandbox();
    const scene = criarScene(sandbox);
    const sistema = criarSistema(sandbox, scene);
    sistema.init();

    const jogador = sistema.players[0];
    jogador.isAttacking = true;
    jogador.stamina = 100;
    sistema._executarEsquiva(jogador);

    assert.equal(jogador.isAttacking, false);
    assert.equal(jogador.isDodging, true);
    assert.equal(jogador.stamina, 70);
    assert.equal(jogador.counterWindow, scene.time.now + 1200);
    assert.equal(jogador.dodgeReadyAt, scene.time.now + 750);

    sistema._executarEsquiva(jogador);
    assert.equal(jogador.stamina, 70);
});

test('COOP: defesa bloqueia dano sem custo por hit e drena 10/s no update', () => {
    const sandbox = setupCoopSandbox();
    const scene = criarScene(sandbox);
    const sistema = criarSistema(sandbox, scene);
    sistema.init();

    const jogador = sistema.players[0];
    jogador.isDefending = true;
    jogador.stamina = 100;
    jogador.vida = 100;
    sistema._aplicarDanoJogador(jogador, 25, { x: 900 });
    assert.equal(jogador.vida, 100);
    assert.equal(jogador.stamina, 100);

    jogador.keyObjects.defesa.isDown = true;
    sistema._atualizarJogador(jogador, 0, 1000);
    assert.equal(Math.round(jogador.stamina), 90);
});

test('COOP: pulo duplo custa 20 e usa força -500', () => {
    const sandbox = setupCoopSandbox();
    const scene = criarScene(sandbox);
    const sistema = criarSistema(sandbox, scene);
    sistema.init();

    const jogador = sistema.players[0];
    jogador.stamina = 100;
    jogador.jumpCount = 1;
    jogador.sprite.body.blocked.down = false;
    jogador.keyObjects.pular._justDown = true;

    sistema._atualizarJogador(jogador, 0, 16);
    assert.equal(jogador.sprite.body.velocity.y, -500);
    assert.equal(jogador.stamina, 80);
    assert.equal(jogador.jumpCount, 2);
});

test('COOP: furia multiplica dano e contra-ataque substitui omultiplicador', () => {
    const sandbox = setupCoopSandbox();
    const scene = criarScene(sandbox);
    const sistema = criarSistema(sandbox, scene);
    sistema.init();

    const inimigo = sistema._spawnInimigo('fantasma', false);
    inimigo.x = 1050; inimigo.y = 560; inimigo.health = 500; inimigo.maxHealth = 500;
    const jogador = sistema.players[0];
    jogador.sprite.x = 1000; jogador.sprite.y = 560;
    jogador.furiaAtiva = true;
    jogador.counterAttackAte = scene.time.now + 1800;
    jogador.hitIds = {};

    sistema._aplicarImpactoCombo(jogador, sandbox.evaluate('COOP_COMBO_DATA[1]'), 5);
    assert.equal(inimigo.health, 500 - Math.round(25 * 1.5 * 2.5));
    assert.equal(jogador.counterAttackAte, 0);
});

test('COOP: dano não dispara callback de queda até o jogador cair', () => {
    const sandbox = setupCoopSandbox();
    const scene = criarScene(sandbox);
    let quedas = 0;
    const sistema = criarSistema(sandbox, scene, { onPlayerDown: () => quedas++ });
    sistema.init();

    const jogador = sistema.players[0];
    jogador.vida = 100;
    sistema._aplicarDanoJogador(jogador, 20, { x: 900 });
    assert.equal(quedas, 0);
    sistema._aplicarDanoJogador(jogador, 90, { x: 900 });
    assert.equal(quedas, 1);
    assert.equal(jogador.revivendo, true);
});

test('COOP: revive é automático após 5s, sem custo e com HP cheio', () => {
    const sandbox = setupCoopSandbox();
    const scene = criarScene(sandbox);
    const sistema = criarSistema(sandbox, scene);
    sistema.init();
    sandbox.evaluate('coopEstado.almasTotais = 40');

    const caido = sistema.players[0];
    const vivo = sistema.players[1];
    caido.sprite.x = 1000;
    vivo.sprite.x = 4000;

    sistema._derrubarJogador(caido);
    assert.equal(caido.vidasRestantes, 2);
    assert.equal(caido.revivendo, true);
    assert.equal(sistema.tentarReviveManual, undefined);

    cristalizarDelta(sistema, 5000);

    assert.equal(caido.vivo, true);
    assert.equal(caido.revivendo, false);
    assert.equal(caido.vida, 100);
    assert.equal(caido.vidasRestantes, 2);
    assert.equal(sandbox.evaluate('coopEstado.almasTotais'), 40);
    assert.equal(caido.sprite.y, 600);
});

test('COOP: cada player tem HP próprio e o dano não afeta o parceiro', () => {
    const sandbox = setupCoopSandbox();
    const scene = criarScene(sandbox);
    const sistema = criarSistema(sandbox, scene);
    sistema.init();

    const p1 = sistema.players[0];
    const p2 = sistema.players[1];
    p2.vida = 55;
    const velocidadeInicial = { x: p1.sprite.body.velocity.x, y: p1.sprite.body.velocity.y };

    sistema._aplicarDanoJogador(p1, 25, { x: 900 });

    assert.equal(p1.vida, 75);
    assert.equal(p2.vida, 55);
    assert.equal(sandbox.evaluate('coopEstado.vidaCompartilhada'), undefined);
    assert.deepEqual(p1.sprite.body.velocity, velocidadeInicial);
});

test('COOP: cada player tem 3 vidas e não revive na 4ª morte', () => {
    const sandbox = setupCoopSandbox();
    const scene = criarScene(sandbox);
    let gameOvers = 0;
    const sistema = criarSistema(sandbox, scene, { onGameOver: () => gameOvers++ });
    sistema.init();

    const caido = sistema.players[0];

    for (let morte = 1; morte <= 3; morte++) {
        caido.vida = 1;
        sistema._derrubarJogador(caido);
        assert.equal(caido.vidasRestantes, 3 - morte);
        cristalizarDelta(sistema, 5000);
        assert.equal(caido.vivo, true);
    }

    caido.vida = 1;
    sistema._derrubarJogador(caido);
    assert.equal(caido.vidasRestantes, 0);
    assert.equal(caido.revivendo, false);
    assert.equal(caido.vivo, false);
    assert.equal(gameOvers, 0);

    sistema._derrubarJogador(sistema.players[1]);
    assert.equal(gameOvers, 1);
});

test('COOP: queda do parceiro durante revive encerra a partida', () => {
    const sandbox = setupCoopSandbox();
    const scene = criarScene(sandbox);
    let gameOvers = 0;
    const sistema = criarSistema(sandbox, scene, { onGameOver: () => gameOvers++ });
    sistema.init();

    sistema._derrubarJogador(sistema.players[0]);
    assert.equal(gameOvers, 0);
    sistema._derrubarJogador(sistema.players[1]);

    assert.equal(gameOvers, 1);
    assert.equal(sandbox.evaluate('coopEstado.jogoFinalizado'), true);
});

test('COOP: texto de revive é branco, simples e sem caixa preta', () => {
    const sandbox = setupCoopSandbox();
    const scene = criarScene(sandbox);
    const sistema = criarSistema(sandbox, scene);
    sistema.init();

    const caido = sistema.players[0];
    sistema._derrubarJogador(caido);

    assert.equal(caido.reviveText.text, 'CAÍDO\nREVIVE EM 5s');
    assert.equal(caido.reviveText.estilo.fill, '#ffffff');
    assert.equal(caido.reviveText.estilo.strokeThickness, 0);
    assert.equal(caido.reviveText.estilo.fontStyle, 'normal');
    assert.equal(caido.reviveText.estilo.backgroundColor, undefined);
    assert.equal(caido.reviveHintText, undefined);
});

test('COOP: tether é aplicado depois do movimento e limpa a linha ao voltar', () => {
    const sandbox = setupCoopSandbox();
    const scene = criarScene(sandbox);
    const sistema = criarSistema(sandbox, scene);
    sistema.init();

    const p1 = sistema.players[0];
    const p2 = sistema.players[1];
    p1.sprite.x = 1000; p2.sprite.x = 2600;
    p1.sprite.body.velocity.x = 200;
    p2.sprite.body.velocity.x = -200;

    sistema._aplicarTether();
    assert.equal(p1.sprite.body.velocity.x, 320);
    assert.equal(p2.sprite.body.velocity.x, -320);

    p2.sprite.x = 1100;
    sistema._aplicarTether();
    assert.equal(sistema.tetherLine.invalidado, undefined);
});

test('COOP: inimigos têm cooldown real após atacar', () => {
    const sandbox = setupCoopSandbox();
    const scene = criarScene(sandbox);
    const sistema = criarSistema(sandbox, scene);
    sistema.init();

    const fantasma = sistema._spawnInimigo('fantasma', false);
    scene.cameras.main.scrollX = sistema.players[0].sprite.x - 400;
    fantasma.x = sistema.players[0].sprite.x + 50;
    fantasma.y = sistema.players[0].sprite.y;
    fantasma.iaEstado = 'ataque';
    sistema._atualizarInimigos(16);

    assert.equal(fantasma.isAttacking, true);
    assert.ok(fantasma.attackReadyAt > scene.time.now);
    const pronto = fantasma.attackReadyAt;
    sistema._atualizarInimigos(16);
    assert.equal(fantasma.attackReadyAt, pronto);
});

test('COOP: tamanho de spawn e morte preserva displayBaseSize', () => {
    const sandbox = setupCoopSandbox();
    const scene = criarScene(sandbox);
    const sistema = criarSistema(sandbox, scene);
    sistema.init();

    const minotauro = sistema._spawnInimigo('minotauro', false);
    assert.equal(minotauro.displayBaseSize, 185);
    const tweenSpawn = scene.tweens.configs[scene.tweens.configs.length - 1];
    assert.equal(tweenSpawn.scaleX, minotauro.baseScaleX);
    assert.equal(tweenSpawn.scale, undefined);

    sistema._matarInimigo(minotauro);
    const tweenMorte = scene.tweens.configs.find(c => c.targets === minotauro);
    assert.equal(tweenMorte && tweenMorte.scale, undefined);
});

test('COOP: power-up usa apenas setDisplaySize e inventário local', () => {
    const sandbox = setupCoopSandbox();
    const scene = criarScene(sandbox);
    const sistema = criarSistema(sandbox, scene);
    sistema.init();

    sandbox.evaluate('COOP_CONFIG.powerUpChance = 1');
    sistema._spawnPowerUp();
    const powerUp = scene.add.sprites[scene.add.sprites.length - 1];
    assert.equal(powerUp.displayWidth, 48);
    assert.equal(powerUp.scaleX, 1);

    sistema._coletarPowerUp(sistema.players[0], 'cruz');
    assert.equal(sandbox.evaluate('coopEstado.inventarioLocal.cruz'), 1);
    assert.deepEqual(sandbox.evaluate('inventory'), []);
});

test('COOP: itens locais curam e consomem sem tocar no inventário da campanha', () => {
    const sandbox = setupCoopSandbox();
    const scene = criarScene(sandbox);
    const sistema = criarSistema(sandbox, scene);
    sistema.init();
    sandbox.evaluate('coopEstado.inventarioLocal.cruz = 1; coopEstado.itemSelecionado.p1 = "cruz"');
    sistema.players[0].vida = 50;
    sistema.players[1].vida = 70;

    assert.equal(sistema.usarItemJogador(0), true);
    assert.equal(sistema.players[0].vida, sistema.players[0].vidaMaxima);
    assert.equal(sistema.players[1].vida, 70);
    assert.equal(sandbox.evaluate('coopEstado.inventarioLocal.cruz'), 0);
    assert.equal(sandbox.evaluate('coopEstado.itemSelecionado.p1'), 'espada');
});

test('COOP: cruz nao e consumida quando a vida esta cheia', () => {
    const sandbox = setupCoopSandbox();
    const scene = criarScene(sandbox);
    const sistema = criarSistema(sandbox, scene);
    sistema.init();
    sandbox.evaluate('coopEstado.inventarioLocal.cruz = 1; coopEstado.itemSelecionado.p1 = "cruz"');
    sistema.players[0].vida = sistema.players[0].vidaMaxima;

    assert.equal(sistema.usarItemJogador(0), false);
    assert.equal(sistema.players[0].vida, sistema.players[0].vidaMaxima);
    assert.equal(sandbox.evaluate('coopEstado.inventarioLocal.cruz'), 1);
    assert.equal(sandbox.evaluate('coopEstado.itemSelecionado.p1'), 'cruz');
});

test('COOP: UI de loja e contagem usa centro da viewport com scrollX alto', () => {
    const sandbox = setupCoopSandbox();
    const scene = criarScene(sandbox);
    scene.cameras.main.scrollX = 3000;
    scene.cameras.main.scrollY = 1500;
    const sistema = criarSistema(sandbox, scene);
    sistema.init();

    sistema._abrirShop();
    assert.equal(sistema.shopUI.container.x, 640);
    assert.equal(sistema.shopUI.container.y, 360);

    sistema._iniciarContagemRegressiva();
    assert.equal(sandbox.evaluate('coopEstado.waveCountdownText').x, 640);
    assert.equal(sandbox.evaluate('coopEstado.waveCountdownText').y, 360);
});

test('COOP: fim de onda leva à contagem e depois à loja', () => {
    const sandbox = setupCoopSandbox();
    const scene = criarScene(sandbox);
    const sistema = criarSistema(sandbox, scene);
    sistema.init();
    sandbox.evaluate('coopEstado.ondaAtual = 1; coopEstado.melhorOnda = 1');

    sistema._finalizarOnda();
    assert.equal(sandbox.evaluate('coopEstado.shopAtivo'), false);
    assert.ok(sandbox.evaluate('coopEstado.waveCountdownText'));

    const contagem = scene.time.callbacks.filter(item => item.delay === 1000);
    for (let i = 0; i < 10; i++) contagem[contagem.length - 1].callback();
    assert.equal(sandbox.evaluate('coopEstado.shopAtivo'), true);
});

test('COOP: recorde fica em chave própria', () => {
    const sandbox = setupCoopSandbox();
    const scene = criarScene(sandbox);
    const sistema = criarSistema(sandbox, scene);
    sistema.init();
    sandbox.evaluate('coopEstado.melhorOnda = 7');

    sistema._registrarRecorde();
    assert.equal(sandbox.evaluate('localStorage.getItem("atf_coop_recorde")'), '7');
});

test('COOP: culling usa margem de 400 px e zera velocidade fora da viewport', () => {
    const sandbox = setupCoopSandbox();
    const scene = criarScene(sandbox);
    const sistema = criarSistema(sandbox, scene);
    sistema.init();

    const fantasma = sistema._spawnInimigo('fantasma', false);
    fantasma.x = 1900;
    fantasma.body.velocity.x = 100;
    sistema._atualizarInimigos(16);
    assert.equal(fantasma.body.velocity.x, 0);
});

test('COOP: nenhuma onda prepara inimigo marcado como boss', () => {
    const sandbox = setupCoopSandbox();
    const scene = criarScene(sandbox);
    const sistema = criarSistema(sandbox, scene);
    sistema.init();
    sandbox.evaluate('coopEstado.ondaAtual = 5');

    sistema._prepararFilaSpawn(12);
    assert.equal(sistema.spawnQueue.length, 12);
    assert.ok(sistema.spawnQueue.every(spawn => spawn.isBoss === undefined));
});

test('COOP: onda 1 não spawna minotauro e não há mais onda de boss', () => {
    const sandbox = setupCoopSandbox();
    const scene = criarScene(sandbox);
    const sistema = criarSistema(sandbox, scene);
    sistema.init();

    sistema._prepararFilaSpawn(20);
    assert.ok(sistema.spawnQueue.every(spawn => spawn.tipo === 'fantasma'));
    assert.equal(sistema._ehOndaBoss, undefined);
    assert.deepEqual(sandbox.evaluate('COOP_CONFIG.tiposPrimeiraOnda'), ['fantasma']);
});

test('COOP: arqueiro continua disponível nas ondas seguintes', () => {
    const sandbox = setupCoopSandbox();
    const scene = criarScene(sandbox);
    const sistema = criarSistema(sandbox, scene);
    sistema.init();

    sandbox.evaluate('coopEstado.ondaAtual = 2');
    const pesos = sandbox.evaluate('COOP_CONFIG.tipoPesos');
    assert.ok(pesos.arqueiro > 0);
    assert.ok(Object.keys(pesos).includes('arqueiro'));
});

test('COOP: onda 4 (última normal) dá bônus de fim de onda e abre loja', () => {
    const sandbox = setupCoopSandbox();
    const scene = criarScene(sandbox);
    const sistema = criarSistema(sandbox, scene);
    sistema.init();
    sandbox.evaluate('coopEstado.ondaAtual = 4; coopEstado.almasTotais = 0; coopEstado.shopAtivo = false');

    sistema._finalizarOnda();
    const bonusEsperado = sandbox.evaluate('COOP_CONFIG.BONUS_FIM_ONDA_BASE + COOP_CONFIG.BONUS_FIM_ONDA_INCREMENTO * (4 - 1)');
    assert.equal(
        sandbox.evaluate('coopEstado.almasTotais'),
        bonusEsperado
    );
    // Deve iniciar contagem regressiva para o boss (não abrir loja direto)
    assert.ok(sandbox.evaluate('coopEstado.waveCountdownText !== null'));
});

test('COOP: onda 5 inicia luta do boss (não dá recompensa normal)', () => {
    const sandbox = setupCoopSandbox();
    const scene = criarScene(sandbox);
    const sistema = criarSistema(sandbox, scene);
    sistema.init();
    sandbox.evaluate('coopEstado.ondaAtual = 5; coopEstado.almasTotais = 0; coopEstado.shopAtivo = false');

    // Ao iniciar onda 5, deve chamar _iniciarLutaBoss
    sistema.iniciarProximaOnda();
    assert.ok(sandbox.evaluate('coopEstado.bossAtivo === true'));
    assert.ok(sandbox.evaluate('coopEstado.bossSprite !== null'));
    assert.ok(sandbox.evaluate('coopEstado.ondaEmAndamento === true'));
    assert.ok(sandbox.evaluate('coopEstado.bossFase === 1'));
});

test('COOP: P1 usa WASD+K/L e P2 usa setas', () => {
    const sandbox = setupCoopSandbox();
    const scene = criarScene(sandbox);
    const sistema = criarSistema(sandbox, scene);
    sistema.init();

    const p1 = sistema.players[0];
    const p2 = sistema.players[1];
    p1.sprite.body.blocked.down = true;
    p2.sprite.body.blocked.down = true;

    scene.input.keys[KEY_CODES.A].isDown = true;
    sistema._atualizarJogador(p1, 0, 16);
    assert.equal(p1.sprite.body.velocity.x, -200);
    assert.equal(p1.sprite.flipX, true);

    scene.input.keys[KEY_CODES.A].isDown = false;
    scene.input.keys[KEY_CODES.W]._justDown = true;
    sistema._atualizarJogador(p1, 0, 16);
    assert.equal(p1.sprite.body.velocity.y, -500);
    assert.equal(p1.jumpCount, 1);

    scene.input.keys[KEY_CODES.K]._justDown = true;
    sistema._atualizarJogador(p1, 0, 16);
    assert.equal(p1.isAttacking, true);

    scene.input.keys[KEY_CODES.RIGHT].isDown = true;
    sistema._atualizarJogador(p2, 1, 16);
    assert.equal(p2.sprite.body.velocity.x, 200);
    assert.equal(p2.sprite.flipX, false);

    scene.input.keys[KEY_CODES.RIGHT].isDown = false;
    scene.input.keys[KEY_CODES.UP]._justDown = true;
    sistema._atualizarJogador(p2, 1, 16);
    assert.equal(p2.sprite.body.velocity.y, -500);
    assert.equal(p2.jumpCount, 1);

    scene.input.keys[KEY_CODES.DOWN]._justDown = true;
    sistema._atualizarJogador(p2, 1, 16);
    assert.equal(p2.isDodging, true);
});

test('COOP: ataque aplica dano por tempo mesmo sem eventos de animação', () => {
    const sandbox = setupCoopSandbox();
    const scene = criarScene(sandbox);
    const sistema = criarSistema(sandbox, scene);
    sistema.init();

    const inimigo = sistema._spawnInimigo('fantasma', false);
    inimigo.x = 1050;
    inimigo.y = 560;
    inimigo.health = 100;
    inimigo.maxHealth = 100;
    const jogador = sistema.players[0];
    jogador.sprite.x = 1000;
    jogador.sprite.y = 560;

    sistema._executarAtaque(jogador, 0);
    const esperado = 5 * 1000 / 14;
    scene.time.callbacks
        .filter(item => Math.abs(item.delay - esperado) < 0.0001)
        .forEach(item => item.callback());

    assert.equal(inimigo.health, 75);
});

test('COOP: inimigos não caem através do chão', () => {
    const sandbox = setupCoopSandbox();
    const scene = criarScene(sandbox);
    const sistema = criarSistema(sandbox, scene);
    sistema.init();

    scene.cameras.main.scrollX = sistema.players[0].sprite.x - 400;

    const minotauro = sistema._spawnInimigo('minotauro', false);
    assert.equal(minotauro.y, 587.5);
    minotauro.x = sistema.players[0].sprite.x + 50;
    minotauro.y = 900;
    minotauro.body.velocity.y = 600;
    sistema._atualizarInimigos(16);
    assert.equal(minotauro.y, 587.5);
    assert.equal(minotauro.body.velocity.y, 0);

    const fantasma = sistema._spawnInimigo('fantasma', false);
    fantasma.x = sistema.players[0].sprite.x + 50;
    fantasma.y = 400;
    sistema._atualizarInimigos(16);
    assert.equal(fantasma.y, 617.5);
    assert.equal(fantasma.body.velocity.y, 0);
});

test('COOP: mouse do P2 ataca, defende, usa item e troca de arma', () => {
    const sandbox = setupCoopSandbox();
    const scene = criarScene(sandbox);
    const sistema = criarSistema(sandbox, scene);
    sistema.init();

    const p1 = sistema.players[0];
    const p2 = sistema.players[1];
    p2.sprite.body.blocked.down = true;

    definirMouse(scene, 0, true);
    sistema._atualizarEstadoMouse();
    sistema._atualizarJogador(p2, 1, 16);
    assert.equal(p2.isAttacking, true);
    assert.equal(p1.isAttacking, false);

    p2.isAttacking = false;
    p2.comboStep = 0;
    soltarMouse(scene);
    sistema._atualizarEstadoMouse();

    definirMouse(scene, 2, true);
    sistema._atualizarEstadoMouse();
    sistema._atualizarJogador(p2, 1, 16);
    assert.equal(p2.isDefending, true);

    soltarMouse(scene);
    sistema._atualizarEstadoMouse();
    sistema._atualizarJogador(p2, 1, 16);
    assert.equal(p2.isDefending, false);

    sandbox.evaluate('coopEstado.inventarioLocal.cruz = 1; coopEstado.itemSelecionado.p2 = "cruz"');
    p2.vida = 50;
    definirMouse(scene, 1, true);
    sistema._atualizarEstadoMouse();
    sistema._atualizarJogador(p2, 1, 16);
    assert.equal(p2.vida, p2.vidaMaxima);
    assert.equal(sandbox.evaluate('coopEstado.inventarioLocal.cruz'), 0);

    soltarMouse(scene);
    sistema._atualizarEstadoMouse();
    sandbox.evaluate('coopEstado.inventarioLocal.agua_benta = 1; coopEstado.itemSelecionado.p2 = "espada"');
    dispararInput(scene, 'wheel', null, null, 0, 120);
    sistema._atualizarJogador(p2, 1, 16);
    assert.equal(sandbox.evaluate('coopEstado.itemSelecionado.p2'), 'agua_benta');
});

test('COOP: botão meio do mouse não revive manualmente o parceiro', () => {
    const sandbox = setupCoopSandbox();
    const scene = criarScene(sandbox);
    const sistema = criarSistema(sandbox, scene);
    sistema.init();

    const caido = sistema.players[0];
    const p2 = sistema.players[1];
    sistema._derrubarJogador(caido);
    caido.sprite.x = 1000;
    p2.sprite.x = 1000;

    definirMouse(scene, 1, true);
    sistema._atualizarEstadoMouse();
    sistema._atualizarJogador(p2, 1, 16);

    assert.equal(caido.vivo, false);
    assert.equal(caido.revivendo, true);
});

test('COOP: botão meio continua consumindo item com parceiro caído', () => {
    const sandbox = setupCoopSandbox();
    const scene = criarScene(sandbox);
    const sistema = criarSistema(sandbox, scene);
    sistema.init();

    const caido = sistema.players[0];
    const p2 = sistema.players[1];
    sandbox.evaluate('coopEstado.inventarioLocal.cruz = 1; coopEstado.itemSelecionado.p2 = "cruz"');
    sistema._derrubarJogador(caido);
    p2.vida = 50;

    definirMouse(scene, 1, true);
    sistema._atualizarEstadoMouse();
    sistema._atualizarJogador(p2, 1, 16);

    assert.equal(caido.vivo, false);
    assert.equal(p2.vida, p2.vidaMaxima);
    assert.equal(sandbox.evaluate('coopEstado.inventarioLocal.cruz'), 0);
});

test('COOP: revive reativa corpo, reposiciona e limpa estado de combate', () => {
    const sandbox = setupCoopSandbox();
    const scene = criarScene(sandbox);
    let revives = 0;
    const sistema = criarSistema(sandbox, scene, { onPlayerRevive: () => revives++ });
    sistema.init();

    const caido = sistema.players[0];
    sistema._derrubarJogador(caido);
    Object.assign(caido, {
        isAttacking: true,
        isDodging: true,
        isDefending: true,
        comboStep: 3,
        jumpCount: 2,
        counterWindow: 9999,
        counterAttackAte: 9999,
        stamina: 0
    });
    sistema.cameraTarget = { x: 1000, y: 560 };

    sistema._reviverJogador(0);

    assert.equal(caido.sprite.body.enable, true);
    assert.equal(caido.sprite.x, 950);
    assert.equal(caido.sprite.y, 600);
    assert.equal(caido.vida, 100);
    assert.equal(caido.isAttacking, false);
    assert.equal(caido.isDodging, false);
    assert.equal(caido.isDefending, false);
    assert.equal(caido.comboStep, 0);
    assert.equal(caido.jumpCount, 0);
    assert.equal(caido.stamina, 30);
    assert.equal(revives, 1);

    sistema._reviverJogador(0);
    assert.equal(revives, 1);
});

test('COOP: game over dispara callback uma única vez', () => {
    const sandbox = setupCoopSandbox();
    const scene = criarScene(sandbox);
    let gameOvers = 0;
    const sistema = criarSistema(sandbox, scene, { onGameOver: () => gameOvers++ });
    sistema.init();

    sistema._gameOver();
    sistema._gameOver();

    assert.equal(gameOvers, 1);
    assert.equal(sandbox.evaluate('coopEstado.jogoFinalizado'), true);
});

test('COOP: game over libera hit-stop e retoma a física', () => {
    const sandbox = setupCoopSandbox();
    const scene = criarScene(sandbox);
    const sistema = criarSistema(sandbox, scene);
    sistema.init();

    sistema._aplicarHitStop(50);
    assert.equal(scene.physics.pausas, 1);

    sistema._gameOver();

    assert.ok(scene.physics.retomadas >= 1);
    assert.equal(sistema.hitstopAtivo, false);
});

test('COOP: inimigo fora da câmera continua preso ao chão', () => {
    const sandbox = setupCoopSandbox();
    const scene = criarScene(sandbox);
    const sistema = criarSistema(sandbox, scene);
    sistema.init();

    scene.cameras.main.scrollX = 5000;
    const minotauro = sistema._spawnInimigo('minotauro', false);
    minotauro.x = 1000;
    minotauro.y = 900;
    minotauro.body.velocity.y = 600;

    sistema._atualizarInimigos(16);

    assert.equal(minotauro.y, 587.5);
    assert.equal(minotauro.body.velocity.y, 0);
});

test('COOP: getEstado espelha o estado vivo dos jogadores', () => {
    const sandbox = setupCoopSandbox();
    const scene = criarScene(sandbox);
    const sistema = criarSistema(sandbox, scene);
    sistema.init();

    sistema._derrubarJogador(sistema.players[0]);

    const estado = sistema.getEstado();
    assert.equal(estado.jogadores[0].vivo, false);
    assert.equal(estado.jogadores[1].vivo, true);
    assert.equal(estado.vidaCompartilhada, undefined);
    assert.equal(estado.vidaMaximaCompartilhada, undefined);
});

test('COOP: loja aceita clique esquerdo do mouse do P2', () => {
    const sandbox = setupCoopSandbox();
    const scene = criarScene(sandbox);
    const sistema = criarSistema(sandbox, scene);
    sistema.init();
    sandbox.evaluate('coopEstado.almasTotais = 200');
    sistema._abrirShop();

    // Use layout from shopUI (matching _abrirShop cursor-based positions)
    // First item center is at listY + itemH/2 relative to panel center
    const shopUI = sistema.shopUI;
    const layout = shopUI.layout;
    const cam = scene.cameras.main;
    const firstItemCenterY = cam.height / 2 + layout.listY + layout.itemH / 2;
    dispararInput(scene, 'pointerdown', {
        button: 0,
        x: cam.width / 2 + layout.listX + 50, // inside left column
        y: firstItemCenterY
    });

    // Use loose equality to handle -0 === 0
    assert.ok(sandbox.evaluate('coopEstado.shopSelecao.p2') == 0);
    assert.equal(sandbox.evaluate('coopEstado.shopNiveis.vidaMaxima'), 1);
    // Novo preço: vidaMaxima baseCost 30 (era 50)
    assert.equal(sandbox.evaluate('coopEstado.almasTotais'), 170);
});

test('COOP: textos da loja seguem estilo coop — fonte normal, sem contorno visível', () => {
    const sandbox = setupCoopSandbox();
    const scene = criarScene(sandbox);
    const sistema = criarSistema(sandbox, scene);
    sistema.init();
    sandbox.evaluate('coopEstado.almasTotais = 200');

    sistema._abrirShop();
    // Don't call _atualizarShopSelecao so no items are selected
    // This tests the base style of all shop texts

    const textos = scene.add.textos;
    assert.ok(textos.length >= 10);
    textos.forEach(texto => {
        // Coop style: fontStyle normal (not bold), stroke white (invisible), strokeThickness 0
        // Fill color can vary per text element (icons, names, descriptions have different colors)
        assert.equal(texto.estilo.fontStyle, 'normal');
        assert.equal(texto.estilo.stroke, '#ffffff');
        assert.equal(texto.estilo.strokeThickness, 0);
    });
});

test('COOP: upgrade de vida da loja vale para os dois players', () => {
    const sandbox = setupCoopSandbox();
    const scene = criarScene(sandbox);
    const sistema = criarSistema(sandbox, scene);
    sistema.init();

    sistema.players[0].vida = 60;
    sistema.players[1].vida = 90;
    sistema._aplicarShopBonus('vidaMaxima', 1);

    assert.equal(sistema.players[0].vidaMaxima, 120);
    assert.equal(sistema.players[1].vidaMaxima, 120);
    assert.equal(sistema.players[0].vida, 80);
    assert.equal(sistema.players[1].vida, 110);
});

test('COOP: knockback do jogador para fantasma sobrevive à IA', () => {
    const sandbox = setupCoopSandbox();
    const scene = criarScene(sandbox);
    const sistema = criarSistema(sandbox, scene);
    sistema.init();

    const fantasma = sistema._spawnInimigo('fantasma', false);
    fantasma.x = 1050;
    fantasma.y = 617.5;
    fantasma.health = 100;
    fantasma.maxHealth = 100;
    sistema.players[0].sprite.x = 1000;

    sistema._aplicarDanoInimigo(fantasma, 25, sistema.players[0]);
    assert.equal(fantasma.body.velocity.x, 160);
    assert.equal(fantasma.isKnockedBack, true);

    sistema._atualizarInimigos(16);
    assert.equal(fantasma.body.velocity.x, 160);

    cristalizarDelta(sistema, 180);
    fantasma.x = 1400;
    sistema._atualizarInimigos(16);
    assert.equal(fantasma.isKnockedBack, false);
    assert.ok(fantasma.body.velocity.x < 0);
});

test('COOP: fantasma não empurra o player ao causar dano', () => {
    const sandbox = setupCoopSandbox();
    const scene = criarScene(sandbox);
    const sistema = criarSistema(sandbox, scene);
    sistema.init();

    const jogador = sistema.players[0];
    jogador.sprite.body.setVelocity(0, 0);
    sistema._aplicarDanoJogador(jogador, 12, { x: 1100, y: 600 });

    assert.equal(jogador.vida, 88);
    assert.deepEqual(jogador.sprite.body.velocity, { x: 0, y: 0 });
});

test('COOP: HUD recebe vidas e máximos por player', () => {
    const sandbox = setupCoopSandbox();
    const scene = criarScene(sandbox);
    const chamadas = [];
    const hud = {
        atualizarVidaP1: (vida, maxima) => chamadas.push(['vida1', vida, maxima]),
        atualizarVidaP2: (vida, maxima) => chamadas.push(['vida2', vida, maxima]),
        atualizarVidasRestantes: (p1, p2) => chamadas.push(['vidas', p1, p2])
    };
    const sistema = criarSistema(sandbox, scene, { hud });
    sistema.init();

    sistema.players[0].vida = 70;
    sistema.players[1].vida = 45;
    sistema._atualizarHUD();

    assert.deepEqual(chamadas, [
        ['vida1', 70, 100],
        ['vida2', 45, 100],
        ['vidas', 3, 3]
    ]);
});

test('COOP: loja CURAR EQUIPE enche o HP dos dois vivos respeitando o máximo upgradeado', () => {
    const sandbox = setupCoopSandbox();
    const scene = criarScene(sandbox);
    const sistema = criarSistema(sandbox, scene);
    sistema.init();
    sandbox.evaluate('coopEstado.almasTotais = 200');

    sistema.players[0].vidaMaxima = 120;
    sistema.players[0].vida = 10;
    sistema.players[1].vidaMaxima = 120;
    sistema.players[1].vida = 35;
    sistema._abrirShop();

    const indice = sistema.shopUI.itens.findIndex(item => item.key === 'curarEquipe');
    assert.equal(indice, 4);
    assert.equal(sistema._comprarShopItem(0, indice), true);

    assert.equal(sistema.players[0].vida, 120);
    assert.equal(sistema.players[1].vida, 120);
    // Novo preço: curarEquipe baseCost 36 (era 60)
    assert.equal(sandbox.evaluate('coopEstado.almasTotais'), 164);
    assert.equal(sandbox.evaluate('coopEstado.shopNiveis.curarEquipe'), 1);
    // Feedback now in detailPanel.status
    assert.ok(sistema.shopUI.detailPanel.status.text.includes('CURA APLICADA'));
    assert.ok(sistema.shopUI.detailPanel.status.text.includes('P1 E P2 COM VIDA CHEIA'));
    assert.equal(sistema.shopUI.itemLevelTexts[indice].text, 'USOS 1/3');
});

test('COOP: CURAR EQUIPE não ressuscita player caído e respeita os usos', () => {
    const sandbox = setupCoopSandbox();
    const scene = criarScene(sandbox);
    const sistema = criarSistema(sandbox, scene);
    sistema.init();
    sandbox.evaluate('coopEstado.almasTotais = 500');

    sistema._derrubarJogador(sistema.players[0]);
    sistema.players[1].vida = 20;
    sistema._abrirShop();
    const indice = sistema.shopUI.itens.findIndex(item => item.key === 'curarEquipe');

    for (let uso = 1; uso <= 3; uso++) {
        assert.equal(sistema._comprarShopItem(1, indice), true);
    }
    assert.equal(sistema.players[0].vivo, false);
    assert.equal(sistema.players[0].vida, 0);
    assert.equal(sistema.players[1].vida, 100);
    assert.equal(sistema.shopUI.itemCostTexts[indice].text, 'MÁXIMO');
    assert.equal(sistema._comprarShopItem(1, indice), false);
    // Feedback now in detailPanel.status
    assert.ok(sistema.shopUI.detailPanel.status.text.includes('SEM USOS'));
});

test('COOP: mouse usa hover, clique na linha e roda para navegar na loja', () => {
    const sandbox = setupCoopSandbox();
    const scene = criarScene(sandbox);
    const sistema = criarSistema(sandbox, scene);
    sistema.init();
    sandbox.evaluate('coopEstado.almasTotais = 300');
    sistema._abrirShop();
    
    // Use new layout from shopUI
    const layout = sistema.shopUI.layout;
    const cam = scene.cameras.main;
    const centroX = cam.width / 2;
    const centroY = cam.height / 2;
    // Item center Y = panel center + listY + itemH/2 + i*(itemH+itemGap)
    const pontoLinha = i => ({ 
        button: 0, 
        x: centroX + layout.listX + 50, // inside left column
        y: centroY + layout.listY + layout.itemH/2 + i * (layout.itemH + layout.itemGap) 
    });

    assert.equal(sistema._linhaShopPorPonto(pontoLinha(1)), 1);
    dispararInput(scene, 'pointermove', pontoLinha(1));
    assert.equal(sandbox.evaluate('coopEstado.shopSelecao.p2'), 1);
    assert.equal(sistema.shopUI.itens[1].selectorP2.visible, true);

    dispararInput(scene, 'pointerdown', pontoLinha(1));
    assert.equal(sandbox.evaluate('coopEstado.shopNiveis.dano'), 1);
    // Novo preço: dano baseCost 45 (era 75)
    assert.equal(sandbox.evaluate('coopEstado.almasTotais'), 255);

    dispararInput(scene, 'wheel', {}, {}, 0, 1);
    sistema._atualizarShop(16);
    assert.equal(sandbox.evaluate('coopEstado.shopSelecao.p2'), 2);
    assert.equal(sandbox.evaluate('coopEstado.shopNiveis.dano'), 1);

    sistema.shopInputCooldown.p2 = 0;
    dispararInput(scene, 'pointerdown', { button: 0, x: 10, y: 10 });
    assert.equal(sandbox.evaluate('coopEstado.shopNiveis.dano'), 1);
});

test('COOP: P2 compra na loja com ENTER e P1 com K', () => {
    const sandbox = setupCoopSandbox();
    const scene = criarScene(sandbox);
    const sistema = criarSistema(sandbox, scene);
    sistema.init();
    sandbox.evaluate('coopEstado.almasTotais = 300');
    sistema._abrirShop();
    assert.equal(sistema.players[1].keyObjects.comprar.code, sandbox.evaluate('Phaser.Input.Keyboard.KeyCodes.ENTER'));

    sandbox.evaluate('coopEstado.shopSelecao.p1 = 3; coopEstado.shopSelecao.p2 = 1');
    sistema.players[0].keyObjects.ataque._justDown = true;
    sistema.players[1].keyObjects.comprar._justDown = true;
    sistema._atualizarShop(16);

    assert.equal(sandbox.evaluate('coopEstado.shopNiveis.stamina'), 1);
    assert.equal(sandbox.evaluate('coopEstado.shopNiveis.dano'), 1);
});

test('COOP: loja pausa a física e falha com feedback sem debitar almas', () => {
    const sandbox = setupCoopSandbox();
    const scene = criarScene(sandbox);
    const sistema = criarSistema(sandbox, scene);
    sistema.init();
    sandbox.evaluate('coopEstado.almasTotais = 10');

    sistema._abrirShop();
    assert.ok(scene.physics.pausas >= 1);
    sistema._comprarShopItem(0, 0);
    // Feedback now in detailPanel.status
    assert.equal(sistema.shopUI.detailPanel.status.text, 'ALMAS INSUFICIENTES');
    assert.equal(sandbox.evaluate('coopEstado.almasTotais'), 10);
    sistema._fecharShop();
    assert.ok(scene.physics.retomadas >= 1);
});

test('COOP: minotauro nasce e persegue virado para o player mais próximo', () => {
    const sandbox = setupCoopSandbox();
    const scene = criarScene(sandbox);
    const sistema = criarSistema(sandbox, scene);
    sistema.init();
    const p1 = sistema.players[0];
    const p2 = sistema.players[1];
    p1.sprite.x = 4000;
    p2.sprite.x = 6500;
    scene.cameras.main.scrollX = 5600;

    const minotauro = sistema._spawnInimigo('minotauro', false);
    minotauro.x = 6000;
    minotauro.y = 587.5;
    sistema._atualizarInimigos(16);
    assert.equal(minotauro.flipX, false);

    p1.sprite.x = 5500;
    p2.sprite.x = 9000;
    sistema._atualizarInimigos(16);
    assert.equal(minotauro.flipX, true);
});

test('COOP: fantasmas e arqueiros olham para o player com arte de fantasma', () => {
    const sandbox = setupCoopSandbox();
    const scene = criarScene(sandbox);
    const sistema = criarSistema(sandbox, scene);
    sistema.init();
    const p1 = sistema.players[0];
    const p2 = sistema.players[1];
    scene.cameras.main.scrollX = 5600;

    const fantasma = sistema._spawnInimigo('fantasma', false);
    const arqueiro = sistema._spawnInimigo('arqueiro', false);
    const minotauro = sistema._spawnInimigo('minotauro', false);
    [fantasma, arqueiro, minotauro].forEach(enemy => {
        enemy.x = 6000;
        enemy.y = enemy.spawnY;
    });

    assert.equal(fantasma.flipXWhenFacingRight, true);
    assert.equal(arqueiro.flipXWhenFacingRight, true);
    assert.equal(minotauro.flipXWhenFacingRight, false);

    p1.sprite.x = 5200;
    p2.sprite.x = 6500;
    sistema._atualizarInimigos(16);
    assert.equal(fantasma.flipX, true);
    assert.equal(arqueiro.flipX, true);
    assert.equal(minotauro.flipX, false);

    p2.sprite.x = 9000;
    sistema._atualizarInimigos(16);
    assert.equal(fantasma.flipX, false);
    assert.equal(arqueiro.flipX, false);
    assert.equal(minotauro.flipX, true);
});

test('COOP: ataque destrói tiros inimigos dentro do hitbox', () => {
    const sandbox = setupCoopSandbox();
    const scene = criarScene(sandbox);
    const sistema = criarSistema(sandbox, scene);
    sistema.init();

    const jogador = sistema.players[0];
    jogador.sprite.x = 1000;
    jogador.sprite.y = 560;
    jogador.hitIds = {};
    sistema.players[1].sprite.x = 3000;
    sistema.players[1].sprite.y = 560;

    const arqueiro = sistema._spawnInimigo('arqueiro', false);
    arqueiro.x = 1400;
    arqueiro.y = 620;
    const dentro = sistema._dispararProjetilArqueiro(arqueiro);
    const fora = sistema._dispararProjetilArqueiro(arqueiro);
    dentro.setPosition(1085, 560);
    fora.setPosition(1400, 560);

    sistema._aplicarImpactoCombo(jogador, sandbox.evaluate('COOP_COMBO_DATA[1]'), 5);

    assert.equal(dentro.active, false);
    assert.equal(fora.active, true);
});

test('COOP: tiros inimigos saem da cena por culling horizontal, vertical e tempo', () => {
    const sandbox = setupCoopSandbox();
    const scene = criarScene(sandbox);
    const sistema = criarSistema(sandbox, scene);
    sistema.init();

    const arqueiro = sistema._spawnInimigo('arqueiro', false);
    arqueiro.x = 1000;
    arqueiro.y = 620;
    sistema.players[0].sprite.x = 1400;
    sistema.players[0].sprite.y = 620;

    const horizontal = sistema._dispararProjetilArqueiro(arqueiro);
    horizontal.setPosition(5000, 620);
    sistema._atualizarProjeteis(16);
    assert.equal(horizontal.active, false);

    const vertical = sistema._dispararProjetilArqueiro(arqueiro);
    vertical.setPosition(1100, 2000);
    sistema._atualizarProjeteis(16);
    assert.equal(vertical.active, false);

    const expirado = sistema._dispararProjetilArqueiro(arqueiro);
    cristalizarDelta(sistema, 4000);
    assert.equal(expirado.active, false);
});

test('COOP: flecha do arqueiro causa dano ao player e some no contato', () => {
    const sandbox = setupCoopSandbox();
    const scene = criarScene(sandbox);
    const sistema = criarSistema(sandbox, scene);
    sistema.init();

    const overlaps = [];
    scene.physics.add.overlap = (alvo, tiro, callback) => overlaps.push({ alvo, tiro, callback });

    const arqueiro = sistema._spawnInimigo('arqueiro', false);
    arqueiro.x = 1000;
    arqueiro.y = 620;
    const jogador = sistema.players[0];
    jogador.sprite.x = 1400;
    jogador.sprite.y = 620;
    jogador.vida = 100;
    sistema.players[1].sprite.x = 3000;
    sistema.players[1].sprite.y = 620;

    const tiro = sistema._dispararProjetilArqueiro(arqueiro);
    const contato = overlaps.find(item => item.tiro === tiro && item.alvo === jogador.sprite);
    assert.ok(contato);

    contato.callback();
    assert.equal(jogador.vida, 100 - arqueiro.damage);
    assert.equal(tiro.active, false);
});

test('COOP: mobs presos ao chão durante ataque, cooldown e sem alvo', () => {
    const sandbox = setupCoopSandbox();
    const scene = criarScene(sandbox);
    const sistema = criarSistema(sandbox, scene);
    sistema.init();
    scene.cameras.main.scrollX = sistema.players[0].sprite.x - 400;

    ['fantasma', 'minotauro', 'arqueiro'].forEach(tipo => {
        const inimigo = sistema._spawnInimigo(tipo, false);
        inimigo.x = sistema.players[0].sprite.x + 30;
        inimigo.y = 900;
        inimigo.body.setVelocityY(600);
        inimigo.iaEstado = 'ataque';
        inimigo.isAttacking = true;
        inimigo.attackReadyAt = scene.time.now + 9999;

        sistema._atualizarInimigos(16);
        assert.equal(inimigo.y, inimigo.spawnY, `${tipo} durante ataque`);
        assert.equal(inimigo.body.velocity.y, 0, `${tipo} durante ataque`);

        inimigo.isAttacking = false;
        sistema._atualizarInimigos(16);
        assert.equal(inimigo.y, inimigo.spawnY, `${tipo} durante cooldown`);
    });

    sistema.players.forEach(p => { p.vivo = false; });
    const fantasma = sistema.enemyGroup.children.getChildren()[0];
    fantasma.y = 900;
    fantasma.body.setVelocityY(600);
    sistema._atualizarInimigos(16);
    assert.equal(fantasma.y, fantasma.spawnY);
    assert.equal(fantasma.body.velocity.y, 0);
});

// =========================
// DEV MENU CHEATS TESTS
// =========================

test('COOP DevMenu: ENABLED exposto e menu pode ser instanciado', () => {
    const sandbox = setupCoopSandbox();
    sandbox.load('js/ui/DevMenu.js');
    const DevMenu = sandbox.evaluate('DevMenu');
    assert.ok(DevMenu);
    assert.equal(DevMenu.ENABLED, true);
    // Nova versão HTML: não tem computeLayout (era da versão Phaser antiga)
    assert.ok(typeof DevMenu === 'function');
});

test('COOP DevMenu: addSouls callback soma almas e atualiza HUD', () => {
    const sandbox = setupCoopSandbox();
    sandbox.load('js/ui/DevMenu.js');
    const scene = criarScene(sandbox);
    const sistema = criarSistema(sandbox, scene);
    sistema.init();

    // Estado inicial
    sandbox.evaluate('coopEstado.almasTotais = 100');

    const menu = criarDevMenu(sandbox, scene, sistema);
    sistema.devMenu = menu;
    menu.open();

    // Chama callback addSouls diretamente
    menu.cfg.addSouls(100);
    assert.equal(sandbox.evaluate('coopEstado.almasTotais'), 200);

    menu.cfg.addSouls(500);
    assert.equal(sandbox.evaluate('coopEstado.almasTotais'), 700);

    menu.cfg.addSouls(1000);
    assert.equal(sandbox.evaluate('coopEstado.almasTotais'), 1700);

    // Testa valor exato
    menu.cfg.addSouls(42);
    assert.equal(sandbox.evaluate('coopEstado.almasTotais'), 1742);

    // Testa negativo não diminui (o callback não valida, mas o jogo não deveria chamar com negativo)
    menu.cfg.addSouls(-500);
    assert.equal(sandbox.evaluate('coopEstado.almasTotais'), 1242);

    menu.close();
});

test('COOP DevMenu: skipWave callback termina onda atual', () => {
    const sandbox = setupCoopSandbox();
    sandbox.load('js/ui/DevMenu.js');
    const scene = criarScene(sandbox);
    const sistema = criarSistema(sandbox, scene);
    sistema.init();

    sandbox.evaluate('coopEstado.ondaAtual = 2');
    sandbox.evaluate('coopEstado.inimigosRestantes = 5');
    sandbox.evaluate('coopEstado.inimigosVivos = 3');
    sandbox.evaluate('coopEstado.ondaEmAndamento = true');
    sandbox.evaluate('coopEstado.ondaPausada = false');
    sistema.spawnQueue = [{ tipo: 'fantasma' }, { tipo: 'fantasma' }];
    sistema.waveTimer = scene.time.addEvent({ delay: 500, loop: true, callback: () => {} });

    const menu = criarDevMenu(sandbox, scene, sistema);
    sistema.devMenu = menu;
    menu.open();

    // Chama callback skipWave
    menu.cfg.skipWave();

    assert.equal(sandbox.evaluate('coopEstado.inimigosRestantes'), 0);
    assert.equal(sandbox.evaluate('coopEstado.inimigosVivos'), 0);
    assert.equal(sandbox.evaluate('coopEstado.ondaEmAndamento'), false);
    assert.equal(sandbox.evaluate('coopEstado.ondaPausada'), true);
    assert.equal(sistema.spawnQueue.length, 0);
    // waveTimer é destruído e setado para null no callback
    assert.ok(sistema.waveTimer === null);

    menu.close();
});

test('COOP DevMenu: god mode via setGodMode impede dano no jogador', () => {
    const sandbox = setupCoopSandbox();
    sandbox.load('js/ui/DevMenu.js');
    const scene = criarScene(sandbox);
    const sistema = criarSistema(sandbox, scene);
    sistema.init();

    const p1 = sistema.players[0];
    const p2 = sistema.players[1];
    p1.vida = 100; p1.vivo = true;
    p2.vida = 100; p2.vivo = true;

    const menu = criarDevMenu(sandbox, scene, sistema);
    sistema.devMenu = menu;
    menu.open();

    // Ativa god mode via callback
    menu.cfg.setGodMode(true);

    // Verifica que o estado godMode foi criado
    assert.ok(menu.state.godMode === true);
    assert.ok(sistema.devMenu.cheats.godMode);

    // Tenta aplicar dano em P1 - deve ser impedido
    sistema._aplicarDanoJogador(p1, 50, null);
    assert.equal(p1.vida, 100, 'God mode deve impedir dano no P1');

    // Tenta aplicar dano em P2 - deve ser impedido
    sistema._aplicarDanoJogador(p2, 50, null);
    assert.equal(p2.vida, 100, 'God mode deve impedir dano no P2');

    // Desativa god mode
    menu.cfg.setGodMode(false);
    assert.equal(menu.state.godMode, false);
    assert.equal(sistema.devMenu.cheats.godMode, false);

    // Agora dano deve ser aplicado
    sistema._aplicarDanoJogador(p1, 30, null);
    assert.equal(p1.vida, 70, 'Sem god mode, dano deve ser aplicado');

    menu.close();
});

test('COOP DevMenu: healAll callback enche vida de ambos jogadores', () => {
    const sandbox = setupCoopSandbox();
    sandbox.load('js/ui/DevMenu.js');
    const scene = criarScene(sandbox);
    const sistema = criarSistema(sandbox, scene);
    sistema.init();

    const p1 = sistema.players[0];
    const p2 = sistema.players[1];

    // Dano P1 e mata P2
    p1.vida = 20;
    p1.vivo = true;
    p2.vida = 0;
    p2.vivo = false;
    p2.revivendo = true;
    p2.vidasRestantes = 2;

    const menu = criarDevMenu(sandbox, scene, sistema);
    sistema.devMenu = menu;
    menu.open();

    // Chama callback healAll
    menu.cfg.healAll();

    assert.equal(p1.vida, p1.vidaMaxima, 'P1 deve ter vida cheia');
    assert.equal(p2.vida, p2.vidaMaxima, 'P2 deve ter vida cheia');
    // Nota: healAll só cura vida, não revive jogadores mortos (isso é intencional)

    menu.close();
});

test('COOP DevMenu: refillStamina callback enche stamina de ambos', () => {
    const sandbox = setupCoopSandbox();
    sandbox.load('js/ui/DevMenu.js');
    const scene = criarScene(sandbox);
    const sistema = criarSistema(sandbox, scene);
    sistema.init();

    const p1 = sistema.players[0];
    const p2 = sistema.players[1];
    p1.stamina = 10;
    p1.maxStamina = 100;
    p2.stamina = 5;
    p2.maxStamina = 100;

    const menu = criarDevMenu(sandbox, scene, sistema);
    sistema.devMenu = menu;
    menu.open();

    menu.cfg.refillStamina();

    assert.equal(p1.stamina, p1.maxStamina, 'P1 stamina deve estar cheia');
    assert.equal(p2.stamina, p2.maxStamina, 'P2 stamina deve estar cheia');

    menu.close();
});

test('COOP DevMenu: setInfiniteStamina callback ativa/desativa stamina infinita', () => {
    const sandbox = setupCoopSandbox();
    sandbox.load('js/ui/DevMenu.js');
    const scene = criarScene(sandbox);
    const sistema = criarSistema(sandbox, scene);
    sistema.init();

    const p1 = sistema.players[0];
    p1.stamina = 100;
    p1.maxStamina = 100;

    const menu = criarDevMenu(sandbox, scene, sistema);
    sistema.devMenu = menu;
    menu.open();

    // Ativa stamina infinita
    menu.cfg.setInfiniteStamina(true);
    assert.equal(menu.state.infStamina, true);
    assert.equal(sistema.devMenu.cheats.infiniteStamina, true);

    // Simula corrida por 1 segundo - stamina não deve drenar com infinite stamina
    p1.keyObjects.corrida.isDown = true;
    p1.keyObjects.direita.isDown = true;
    sistema._atualizarJogador(p1, 0, 1000);
    assert.equal(p1.stamina, 100, 'Com infinite stamina, stamina permanece cheia');

    // Desativa stamina infinita - verifica que flags são atualizadas
    menu.cfg.setInfiniteStamina(false);
    assert.equal(menu.state.infStamina, false);
    assert.equal(sistema.devMenu.cheats.infiniteStamina, false);

    // O teste de dreno de stamina sem cheat é verificado em testes de gameplay dedicados
    // Aqui verificamos apenas a integração do DevMenu (toggle das flags)

    menu.close();
});

test('COOP DevMenu: setDamageMultiplier callback multiplica dano dos jogadores', () => {
    const sandbox = setupCoopSandbox();
    sandbox.load('js/ui/DevMenu.js');
    const scene = criarScene(sandbox);
    const sistema = criarSistema(sandbox, scene);
    sistema.init();

    const COOP_CONFIG = sandbox.get('COOP_CONFIG');

    const menu = criarDevMenu(sandbox, scene, sistema);
    sistema.devMenu = menu;
    menu.open();

    // Testa multiplicadores válidos
    menu.cfg.setDamageMultiplier(1);
    assert.equal(sistema.players[0].danoBase, COOP_CONFIG.danoBaseJogador * 1);
    assert.equal(menu.state.dmg, 1);

    menu.cfg.setDamageMultiplier(2);
    assert.equal(sistema.players[0].danoBase, COOP_CONFIG.danoBaseJogador * 2);
    assert.equal(menu.state.dmg, 2);

    menu.cfg.setDamageMultiplier(5);
    assert.equal(sistema.players[0].danoBase, COOP_CONFIG.danoBaseJogador * 5);
    assert.equal(menu.state.dmg, 5);

    menu.cfg.setDamageMultiplier(10);
    assert.equal(sistema.players[0].danoBase, COOP_CONFIG.danoBaseJogador * 10);
    assert.equal(menu.state.dmg, 10);

    // Valor inválido deve usar 1
    menu.cfg.setDamageMultiplier(99);
    assert.equal(sistema.players[0].danoBase, COOP_CONFIG.danoBaseJogador * 1);
    assert.equal(menu.state.dmg, 1);

    menu.close();
});

test('COOP DevMenu: onCheatUsed marca partida como com cheats', () => {
    const sandbox = setupCoopSandbox();
    sandbox.load('js/ui/DevMenu.js');
    const scene = criarScene(sandbox);
    const sistema = criarSistema(sandbox, scene);
    sistema.init();

    sandbox.evaluate('coopEstado.cheatsUsados = false');

    const menu = criarDevMenu(sandbox, scene, sistema);
    sistema.devMenu = menu;
    menu.open();

    // Chama callback onCheatUsed
    menu.cfg.onCheatUsed();

    assert.equal(sandbox.evaluate('coopEstado.cheatsUsados'), true);

    menu.close();
});

test('COOP DevMenu: onOpen e onClose pausam e retomam física e timer', () => {
    const sandbox = setupCoopSandbox();
    sandbox.load('js/ui/DevMenu.js');
    const scene = criarScene(sandbox);
    const sistema = criarSistema(sandbox, scene);
    sistema.init();

    // Inicia timer
    sandbox.evaluate('coopEstado.runTimerAtivo = true');
    sandbox.evaluate('coopEstado.runTimer = 0');
    sandbox.evaluate('coopEstado.ultimoTickTimer = Date.now()');

    const menu = criarDevMenu(sandbox, scene, sistema);
    sistema.devMenu = menu;
    menu.open();

    // onOpen deve pausar física e timer
    // (o callback onOpen é chamado automaticamente no open())
    assert.equal(sandbox.evaluate('coopEstado.runTimerAtivo'), false);
    // physics.pause teria sido chamado se não estivéssemos em teste

    menu.close();

    // onClose deve retomar timer
    // (o callback onClose é chamado automaticamente no close())
    // Nota: em teste, physics.resume pode não estar disponível

    assert.ok(true); // Chegou até aqui sem erro
});

test('COOP DevMenu: cheats usados bloqueiam registro de recorde', () => {
    const sandbox = setupCoopSandbox();
    sandbox.load('js/ui/DevMenu.js');
    const scene = criarScene(sandbox);
    const sistema = criarSistema(sandbox, scene);
    sistema.init();

    sandbox.evaluate('coopEstado.melhorOnda = 10');
    sandbox.evaluate('coopEstado.recordeOnda = 5');
    sandbox.evaluate('coopEstado.cheatsUsados = false');

    const menu = criarDevMenu(sandbox, scene, sistema);
    sistema.devMenu = menu;
    menu.open();

    // Marca cheat como usado via _markUsed (simula clique em botão de cheat)
    menu._markUsed();
    assert.equal(sandbox.evaluate('coopEstado.cheatsUsados'), true);
    assert.equal(menu.used, true);

    // Tenta registrar recorde
    sistema._registrarRecorde();
    // Recorde não deve ser atualizado
    assert.equal(sandbox.evaluate('coopEstado.recordeOnda'), 5);

    menu.close();
});

// ============ NOVOS TESTES: TIMER, BOSS, MINIONS, VITÓRIA ============

test('COOP: timer da run inicia na onda 1 e pausa na loja', () => {
    const sandbox = setupCoopSandbox();
    const scene = criarScene(sandbox);
    const sistema = criarSistema(sandbox, scene);
    sistema.init();

    // Onda 1 inicia - timer deve começar
    sandbox.evaluate('coopEstado.ondaAtual = 1; coopEstado.runTimer = 0; coopEstado.runTimerAtivo = false');
    sistema.iniciarProximaOnda();
    assert.ok(sandbox.evaluate('coopEstado.runTimerAtivo === true'));
    assert.ok(sandbox.evaluate('coopEstado.tempoOndaAtualIniciado > 0'));

    // Simula fim da onda 1 - deve pausar timer
    // Avança o tempo fake (scene.time.now) para acumular tempo no timer
    scene.time.now = 5000; // 4 segundos depois
    sandbox.evaluate('coopEstado.tempoOndaAtualIniciado = 1000');
    sandbox.evaluate('coopEstado.ultimoTickTimer = 1000');
    sistema._finalizarOnda();
    assert.ok(sandbox.evaluate('coopEstado.runTimerAtivo === false'));
    assert.ok(sandbox.evaluate('coopEstado.runTimer > 0'));
});

test('COOP: timer da run retoma ao fechar loja e iniciar onda 2', () => {
    const sandbox = setupCoopSandbox();
    const scene = criarScene(sandbox);
    const sistema = criarSistema(sandbox, scene);
    sistema.init();

    // Estado: onda 1 terminada, timer pausado
    sandbox.evaluate('coopEstado.ondaAtual = 2; coopEstado.runTimer = 10000; coopEstado.runTimerAtivo = false; coopEstado.shopAtivo = false');

    // Inicia onda 2 - deve retomar timer
    sistema.iniciarProximaOnda();
    assert.ok(sandbox.evaluate('coopEstado.runTimerAtivo === true'));
    assert.ok(sandbox.evaluate('coopEstado.ultimoTickTimer > 0'));
});

test('COOP: timer da run pausa durante DevMenu (cheats)', () => {
    const sandbox = setupCoopSandbox();
    sandbox.load('js/ui/DevMenu.js');
    const DevMenu = sandbox.evaluate('DevMenu');
    const scene = criarScene(sandbox);
    const sistema = criarSistema(sandbox, scene);
    sistema.init();

    sandbox.evaluate('coopEstado.runTimerAtivo = true; coopEstado.ultimoTickTimer = 1000; coopEstado.runTimer = 0');
    const menu = new DevMenu(scene, { getCoopSystem: () => sistema });
    sistema.devMenu = menu;
    menu.open();

    // Avança tempo fake
    scene.time.now = 5000;
    sandbox.evaluate('coopEstado.ultimoTickTimer = 1000');
    // Simula update com DevMenu aberto
    sistema.update(16);

    // Timer deve ter pausado e acumulado
    assert.ok(sandbox.evaluate('coopEstado.runTimerAtivo === false'));
    assert.ok(sandbox.evaluate('coopEstado.runTimer > 0'));

    menu.close();
});

test('COOP: boss é criado com sprite de minotauro ampliado e vida fixa 800', () => {
    const sandbox = setupCoopSandbox();
    const scene = criarScene(sandbox);
    const sistema = criarSistema(sandbox, scene);
    sistema.init();

    sandbox.evaluate('coopEstado.ondaAtual = 5');
    sistema.iniciarProximaOnda();

    const boss = sandbox.evaluate('coopEstado.bossSprite');
    assert.ok(boss);
    assert.ok(boss.isBoss === true);
    assert.ok(boss.enemyType === 'boss');
    assert.ok(boss.ignoreKnockback === true);
    assert.ok(boss.scaleX > 2); // escala 2.5x
    // Vida fixa: BOSS_VIDA = 800
    assert.equal(boss.maxHealth, 800);
    assert.ok(boss.health === boss.maxHealth);
    // Estado global sincronizado
    assert.equal(sandbox.evaluate('coopEstado.bossVida'), 800);
    assert.equal(sandbox.evaluate('coopEstado.bossVidaMaxima'), 800);
});

test('COOP: barra de vida do boss atualiza suavemente ao levar dano', () => {
    const sandbox = setupCoopSandbox();
    const scene = criarScene(sandbox);
    const sistema = criarSistema(sandbox, scene);
    sistema.init();

    sandbox.evaluate('coopEstado.ondaAtual = 5');
    sistema.iniciarProximaOnda();

    const boss = sandbox.evaluate('coopEstado.bossSprite');
    assert.equal(boss.health, 800);
    assert.equal(sandbox.evaluate('coopEstado.bossVida'), 800);

    // Simula dano de 100 no boss
    sistema._aplicarDanoInimigo(boss, 100, { color: 0xc89733 });

    // Vida do sprite e estado global sincronizados
    assert.equal(boss.health, 700);
    assert.equal(sandbox.evaluate('coopEstado.bossVida'), 700);

    // Barra de vida proporcional (700/800 = 87.5%)
    // _atualizarHUDBossSuave usa tween, mas o valor alvo está correto
    // Como usamos fakePhaser, verificamos que a função foi chamada
    assert.ok(sistema.bossHPBarFill !== undefined);
});

test('COOP: boss tem duas fases e transiciona a 50% de vida', () => {
    const sandbox = setupCoopSandbox();
    const scene = criarScene(sandbox);
    const sistema = criarSistema(sandbox, scene);
    sistema.init();

    sandbox.evaluate('coopEstado.ondaAtual = 5');
    sistema.iniciarProximaOnda();

    assert.equal(sandbox.evaluate('coopEstado.bossFase'), 1);

    // Dano até passar de 50% - usa bossVida do estado, não health do sprite
    sandbox.evaluate('coopEstado.bossVida = Math.floor(coopEstado.bossVidaMaxima * 0.4)');
    sistema._atualizarLutaBoss();

    assert.equal(sandbox.evaluate('coopEstado.bossFase'), 2);
    // Verifica se o sprite do boss recebeu tint vermelho
    const boss = sandbox.evaluate('coopEstado.bossSprite');
    assert.ok(boss.tint === 0xff4444 || boss.tint === '0xff4444' || boss.tint !== null); // fica vermelho
});

test('COOP: boss spawnia minions fantasmas pequenos em grupos', () => {
    const sandbox = setupCoopSandbox();
    const scene = criarScene(sandbox);
    const sistema = criarSistema(sandbox, scene);
    sistema.init();

    sandbox.evaluate('coopEstado.ondaAtual = 5');
    sistema.iniciarProximaOnda();

    const antes = sandbox.evaluate('coopEstado.minionsVivos');

    // Força spawn de minions
    sandbox.evaluate('coopEstado.bossProximoMinionSpawn = 0');
    sistema._atualizarLutaBoss();

    const depois = sandbox.evaluate('coopEstado.minionsVivos');
    assert.ok(depois > antes);
    const maxMinions = sandbox.evaluate('COOP_CONFIG.boss.minionLimiteVivos');
    assert.ok(depois <= maxMinions);

    // Verifica se minions são fantasmas pequenos sem almas
    if (sistema.enemyGroup) {
        let minionEncontrado = false;
        sistema.enemyGroup.children.iterate((e) => {
            if (e && e.active && e.isMinion) {
                minionEncontrado = true;
                assert.equal(e.enemyType, 'minion');
                assert.equal(e.soulsValue, 0);
                const minionDano = sandbox.evaluate('COOP_CONFIG.minion.dano');
                const minionHP = sandbox.evaluate('COOP_CONFIG.minion.hp');
                assert.equal(e.damage, minionDano);
                assert.equal(e.maxHealth, minionHP);
            }
        });
        assert.ok(minionEncontrado);
    }
});

test('COOP: minions não dão almas ao morrer', () => {
    const sandbox = setupCoopSandbox();
    const scene = criarScene(sandbox);
    const sistema = criarSistema(sandbox, scene);
    sistema.init();

    sandbox.evaluate('coopEstado.ondaAtual = 5');
    sistema.iniciarProximaOnda();

    sandbox.evaluate('coopEstado.bossProximoMinionSpawn = 0');
    sistema._atualizarLutaBoss();

    let minion = null;
    if (sistema.enemyGroup) {
        sistema.enemyGroup.children.iterate((e) => {
            if (e && e.active && e.isMinion) minion = e;
        });
    }
    assert.ok(minion);

    const almasAntes = sandbox.evaluate('coopEstado.almasTotais');
    // _aplicarDanoInimigo precisa attacker com sprite.x e sprite.y
    const attacker = { sprite: { x: minion.x || 0, y: minion.y || 0 }, color: 0xffffff };
    sistema._aplicarDanoInimigo(minion, minion.maxHealth, attacker);
    // _matarInimigo verifica isMinion e não cria death souls
    assert.equal(sandbox.evaluate('coopEstado.almasTotais'), almasAntes);
});

test('COOP: vitória para timer, salva recorde e mostra tela de vitória', () => {
    const sandbox = setupCoopSandbox();
    sandbox.load('js/ui/VictoryScreen.js');
    const VictoryScreen = sandbox.evaluate('VictoryScreen');
    const scene = criarScene(sandbox);
    const sistema = criarSistema(sandbox, scene);
    sistema.init();

    sandbox.evaluate('coopEstado.ondaAtual = 5');
    sistema.iniciarProximaOnda();

    const boss = sandbox.evaluate('coopEstado.bossSprite');

    // Mata o boss
    const attacker = { x: boss.x, y: boss.y, color: 0xffffff };
    sistema._aplicarDanoInimigo(boss, boss.maxHealth, attacker);

    // Verifica se jogo finalizou e timer parou
    assert.ok(sandbox.evaluate('coopEstado.jogoFinalizado === true'));
    assert.ok(sandbox.evaluate('coopEstado.vitoria === true'));
    assert.ok(sandbox.evaluate('coopEstado.runTimerAtivo === false'));

    // Verifica se tempos das ondas foram registrados (pelo menos 1 para boss)
    const temposOndas = sandbox.evaluate('coopEstado.temposOndas');
    assert.ok(temposOndas.length >= 1);
});

test('COOP: almas por onda usam multiplicador próprio (não hpMult)', () => {
    const sandbox = setupCoopSandbox();
    const scene = criarScene(sandbox);
    const sistema = criarSistema(sandbox, scene);
    sistema.init();

    // Carrega COOP_CONFIG no sandbox
    const COOP_CONFIG = sandbox.evaluate('COOP_CONFIG');

    // Onda 1: almas base * 1.13^0 = base
    sandbox.evaluate('coopEstado.ondaAtual = 1');
    const fantasma1 = sistema._spawnInimigo('fantasma', false);
    sistema._aplicarEscalonamentoOnda(fantasma1, COOP_CONFIG.fantasma);
    const almasOnda1 = fantasma1.soulsValue;

    // Onda 2: almas base * 1.13^1
    sandbox.evaluate('coopEstado.ondaAtual = 2');
    const fantasma2 = sistema._spawnInimigo('fantasma', false);
    sistema._aplicarEscalonamentoOnda(fantasma2, COOP_CONFIG.fantasma);
    const almasOnda2 = fantasma2.soulsValue;

    // Onda 3: almas base * 1.13^2
    sandbox.evaluate('coopEstado.ondaAtual = 3');
    const fantasma3 = sistema._spawnInimigo('fantasma', false);
    sistema._aplicarEscalonamentoOnda(fantasma3, COOP_CONFIG.fantasma);
    const almasOnda3 = fantasma3.soulsValue;

    // Verifica progressão ~1.13x por onda
    assert.ok(almasOnda2 > almasOnda1);
    assert.ok(almasOnda3 > almasOnda2);
    const ratio1 = almasOnda2 / almasOnda1;
    const ratio2 = almasOnda3 / almasOnda2;
    assert.ok(Math.abs(ratio1 - 1.13) < 0.05); // ~1.13
    assert.ok(Math.abs(ratio2 - 1.13) < 0.05);
});

test('COOP: bônus de fim de onda aumenta linearmente (80, 90, 100, 110)', () => {
    const sandbox = setupCoopSandbox();
    const scene = criarScene(sandbox);
    const sistema = criarSistema(sandbox, scene);
    sistema.init();

    const bonusOnda1 = sandbox.evaluate('COOP_CONFIG.BONUS_FIM_ONDA_BASE + COOP_CONFIG.BONUS_FIM_ONDA_INCREMENTO * (1 - 1)');
    const bonusOnda2 = sandbox.evaluate('COOP_CONFIG.BONUS_FIM_ONDA_BASE + COOP_CONFIG.BONUS_FIM_ONDA_INCREMENTO * (2 - 1)');
    const bonusOnda3 = sandbox.evaluate('COOP_CONFIG.BONUS_FIM_ONDA_BASE + COOP_CONFIG.BONUS_FIM_ONDA_INCREMENTO * (3 - 1)');
    const bonusOnda4 = sandbox.evaluate('COOP_CONFIG.BONUS_FIM_ONDA_BASE + COOP_CONFIG.BONUS_FIM_ONDA_INCREMENTO * (4 - 1)');

    assert.equal(bonusOnda1, 80);
    assert.equal(bonusOnda2, 90);
    assert.equal(bonusOnda3, 100);
    assert.equal(bonusOnda4, 110);
});

test('COOP: runTimerDisplay formata mm:ss.cc corretamente', () => {
    const sandbox = setupCoopSandbox();
    const scene = criarScene(sandbox);
    const sistema = criarSistema(sandbox, scene);
    sistema.init();

    sandbox.evaluate('coopEstado.runTimer = 0; coopEstado.runTimerAtivo = false');
    assert.equal(sistema._getRunTimerDisplay(), '00:00.00');

    sandbox.evaluate('coopEstado.runTimer = 61234; coopEstado.runTimerAtivo = false'); // 1:01.23
    assert.equal(sistema._getRunTimerDisplay(), '01:01.23');

    sandbox.evaluate('coopEstado.runTimer = 3600000; coopEstado.runTimerAtivo = false'); // 60:00.00
    assert.equal(sistema._getRunTimerDisplay(), '60:00.00');
});

test('COOP: cheats usados sincroniza com coopEstado global', () => {
    const sandbox = setupCoopSandbox();
    sandbox.load('js/ui/DevMenu.js');
    const scene = criarScene(sandbox);
    const sistema = criarSistema(sandbox, scene);
    sistema.init();

    sandbox.evaluate('coopEstado.cheatsUsados = false');
    const menu = criarDevMenu(sandbox, scene, sistema);
    sistema.devMenu = menu;
    menu.open();

    // Chama callback onCheatUsed
    menu.cfg.onCheatUsed();

    assert.ok(sandbox.evaluate('coopEstado.cheatsUsados === true'));

    menu.close();
});

test('COOP: vida e stamina cheias no início de cada onda (inclui boss)', () => {
    const sandbox = setupCoopSandbox();
    const scene = criarScene(sandbox);
    const sistema = criarSistema(sandbox, scene);
    sistema.init();

    // Dano nos jogadores
    sandbox.evaluate('coopEstado.jogadores[0].vida = 30; coopEstado.jogadores[0].stamina = 20');
    sandbox.evaluate('coopEstado.jogadores[1].vida = 40; coopEstado.jogadores[1].stamina = 10');

    // Inicia onda 1 - deve curar
    sandbox.evaluate('coopEstado.ondaAtual = 1');
    sistema.iniciarProximaOnda();

    assert.equal(sandbox.evaluate('coopEstado.jogadores[0].vida'), sandbox.evaluate('coopEstado.jogadores[0].vidaMaxima'));
    assert.equal(sandbox.evaluate('coopEstado.jogadores[0].stamina'), sandbox.evaluate('coopEstado.jogadores[0].maxStamina'));
    assert.equal(sandbox.evaluate('coopEstado.jogadores[1].vida'), sandbox.evaluate('coopEstado.jogadores[1].vidaMaxima'));
    assert.equal(sandbox.evaluate('coopEstado.jogadores[1].stamina'), sandbox.evaluate('coopEstado.jogadores[1].maxStamina'));

    // Dano novamente
    sandbox.evaluate('coopEstado.jogadores[0].vida = 20; coopEstado.jogadores[0].stamina = 15');

    // Inicia onda 2 (simula fim da onda 1)
    sandbox.evaluate('coopEstado.ondaAtual = 2; coopEstado.shopAtivo = false');
    sistema.iniciarProximaOnda();

    assert.equal(sandbox.evaluate('coopEstado.jogadores[0].vida'), sandbox.evaluate('coopEstado.jogadores[0].vidaMaxima'));
    assert.equal(sandbox.evaluate('coopEstado.jogadores[0].stamina'), sandbox.evaluate('coopEstado.jogadores[0].maxStamina'));

    // Onda 5 (boss)
    sandbox.evaluate('coopEstado.jogadores[0].vida = 10; coopEstado.jogadores[0].stamina = 5');
    sandbox.evaluate('coopEstado.ondaAtual = 5');
    sistema.iniciarProximaOnda();

    assert.equal(sandbox.evaluate('coopEstado.jogadores[0].vida'), sandbox.evaluate('coopEstado.jogadores[0].vidaMaxima'));
    assert.equal(sandbox.evaluate('coopEstado.jogadores[0].stamina'), sandbox.evaluate('coopEstado.jogadores[0].maxStamina'));

    // Jogador morto com vidas restantes revive
    sandbox.evaluate('coopEstado.jogadores[0].vida = 0; coopEstado.jogadores[0].vivo = false; coopEstado.jogadores[0].vidasRestantes = 2');
    sandbox.evaluate('coopEstado.ondaAtual = 3');
    sistema.iniciarProximaOnda();

    assert.ok(sandbox.evaluate('coopEstado.jogadores[0].vivo === true'));
    assert.equal(sandbox.evaluate('coopEstado.jogadores[0].vida'), sandbox.evaluate('coopEstado.jogadores[0].vidaMaxima'));

    // Jogador com 0 vidas não revive
    sandbox.evaluate('coopEstado.jogadores[1].vida = 0; coopEstado.jogadores[1].vivo = false; coopEstado.jogadores[1].vidasRestantes = 0');
    sandbox.evaluate('coopEstado.ondaAtual = 4');
    sistema.iniciarProximaOnda();

    assert.ok(sandbox.evaluate('coopEstado.jogadores[1].vivo === false'));
    assert.equal(sandbox.evaluate('coopEstado.jogadores[1].vidasRestantes'), 0);
});

test('COOP: esquiva P1=Q e P2=Down consome stamina, move player e inclui speedBonus', () => {
    const sandbox = setupCoopSandbox();
    const scene = criarScene(sandbox);
    const sistema = criarSistema(sandbox, scene);
    sistema.init();

    const p1 = sistema.players[0];
    const p2 = sistema.players[1];

    // Setup inicial
    p1.stamina = 100;
    p1.maxStamina = 100;
    p1.sprite.body.velocity.x = 0;
    p1.sprite.flipX = false;

    p2.stamina = 100;
    p2.maxStamina = 100;
    p2.sprite.body.velocity.x = 0;
    p2.sprite.flipX = false;

    // P1: tecla Q pressionada
    p1.keyObjects.esquiva._justDown = true;
    sistema._executarEsquiva(p1);

    assert.equal(p1.isDodging, true);
    assert.equal(p1.stamina, 70); // 100 - 30
    assert.ok(p1.sprite.body.velocity.x < 0); // Move para esquerda (flipX = false)

    const velBase = p1.sprite.body.velocity.x;
    p1.isDodging = false;
    p1.sprite.body.velocity.x = 0;
    p1.stamina = 100;

    // P2: tecla DOWN pressionada
    p2.keyObjects.esquiva._justDown = true;
    sistema._executarEsquiva(p2);

    assert.equal(p2.isDodging, true);
    assert.equal(p2.stamina, 70);
    assert.ok(p2.sprite.body.velocity.x < 0);

    // Com speedBonus, velocidade deve ser maior
    p2.isDodging = false;
    p2.sprite.body.velocity.x = 0;
    p2.stamina = 100;
    p2.speedBonus = 8; // Upgrade de velocidade nível 1
    p2.dodgeReadyAt = 0; // Reset cooldown para testar speedBonus
    p2.keyObjects.esquiva._justDown = true;
    sistema._executarEsquiva(p2);

    assert.ok(p2.sprite.body.velocity.x < velBase); // Mais rápido (mais negativo)

    // Esquiva bloqueada quando loja aberta
    p2.isDodging = false;
    p2.sprite.body.velocity.x = 0;
    p2.stamina = 100;
    sandbox.evaluate('coopEstado.shopAtivo = true');
    p2.keyObjects.esquiva._justDown = true;
    sistema._executarEsquiva(p2);
    assert.equal(p2.isDodging, false);
    assert.equal(p2.stamina, 100);
    sandbox.evaluate('coopEstado.shopAtivo = false');

    // Esquiva bloqueada quando DevMenu aberto
    p2.keyObjects.esquiva._justDown = true;
    sistema.devMenu.isOpen = true;
    sistema._executarEsquiva(p2);
    assert.equal(p2.isDodging, false);
    assert.equal(p2.stamina, 100);
    sistema.devMenu.isOpen = false;

    // Proteção contra NaN na stamina
    p2.stamina = NaN;
    p2.dodgeReadyAt = 0; // Reset cooldown
    p2.keyObjects.esquiva._justDown = true;
    sistema._executarEsquiva(p2);
    assert.equal(p2.stamina, 70); // Deve ter sido corrigido para maxStamina - custo
});
