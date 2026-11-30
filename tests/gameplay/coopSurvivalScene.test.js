'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createSandbox } = require('../helpers/sandbox');
const { createFakeSprite } = require('../helpers/fakePhaser');

const KEY_CODES = {
    A: 65, D: 68, W: 87, S: 83, K: 75, Q: 81, E: 69, F: 70, L: 76,
    ONE: 49, TWO: 50, THREE: 51, SHIFT: 16, SPACE: 32, ENTER: 13, ESC: 27,
    LEFT: 37, RIGHT: 39, UP: 38, DOWN: 40,
    NUMPAD_ONE: 97, NUMPAD_TWO: 98, NUMPAD_THREE: 99, NUMPAD_FOUR: 100,
    NUMPAD_FIVE: 101, NUMPAD_SIX: 102, NUMPAD_SEVEN: 103, NUMPAD_EIGHT: 104,
    NUMPAD_ZERO: 96, NUMPAD_NINE: 105, NUMPAD_ENTER: 108,
    P: 80, R: 82, F1: 112, SLASH: 191
};

function criarTexto(x, y, texto, estilo = {}) {
    const sprite = createFakeSprite({ x, y, text: texto, estilo });
    sprite.setText = function (valor) { this.text = valor; return this; };
    sprite.setColor = function (valor) { this.color = valor; return this; };
    sprite.setFill = sprite.setColor;
    sprite.setStroke = function (cor, espessura) { this.stroke = { cor, espessura }; return this; };
    sprite.setFontStyle = function (estilo) { this.fontStyle = estilo; return this; };
    sprite.setFontSize = function (tamanho) { this.fontSize = tamanho; return this; };
    sprite.setAlpha = function (valor) { this.alpha = valor; return this; };
    sprite.setScale = function (valor) { this.scale = valor; return this; };
    sprite.setVisible = function (valor) { this.visible = valor; return this; };
    sprite.setOrigin = function () { return this; };
    sprite.setDepth = function () { return this; };
    sprite.setScrollFactor = function (x, y = x, atualizarFilhos = false) {
        this.scrollFactor = { x, y };
        if (atualizarFilhos && this.list) {
            this.list.forEach(filho => filho.setScrollFactor && filho.setScrollFactor(x, y, true));
        }
        return this;
    };
    sprite.setInteractive = function () { return this; };
    sprite.destroy = function () { this.active = false; return this; };
    sprite.eventos = {};
    sprite.on = function (nome, callback) {
        this.eventos[nome] = this.eventos[nome] || [];
        this.eventos[nome].push(callback);
        return this;
    };
    sprite.emitir = function (nome, ...args) {
        (this.eventos[nome] || []).forEach(callback => callback(...args));
        return this;
    };
    sprite.off = function (nome, callback) {
        if (!this.eventos[nome]) return this;
        this.eventos[nome] = this.eventos[nome].filter(item => item !== callback);
        return this;
    };
    return sprite;
}

function criarGrafico() {
    const chamadas = [];
    const grafico = {
        chamadas,
        clear() { chamadas.push(['clear']); return this; },
        fillStyle(cor, alpha) { chamadas.push(['fillStyle', cor, alpha]); return this; },
        lineStyle(espessura, cor, alpha) { chamadas.push(['lineStyle', espessura, cor, alpha]); return this; },
        fillRoundedRect(...args) { chamadas.push(['fillRoundedRect', ...args]); return this; },
        strokeRoundedRect(...args) { chamadas.push(['strokeRoundedRect', ...args]); return this; },
        fillRect(...args) { chamadas.push(['fillRect', ...args]); return this; },
        fillCircle(...args) { chamadas.push(['fillCircle', ...args]); return this; },
        beginPath() { return this; },
        moveTo() { return this; },
        lineTo() { return this; },
        closePath() { return this; },
        arc() { return this; },
        strokePath() { return this; },
        fillPath() { return this; },
        setDepth() { return this; },
        setPosition() { return this; },
        setScrollFactor() { return this; },
        setAlpha() { return this; },
        destroy() { this.destruido = true; return this; }
    };
    return grafico;
}

function encontrarContainerComTexto(container, texto) {
    for (const filho of container.list || []) {
        if (filho.list && filho.list.some(item => item.text === texto)) return filho;
        const encontrado = encontrarContainerComTexto(filho, texto);
        if (encontrado) return encontrado;
    }
    return null;
}

function setupSandbox() {
    const sandbox = createSandbox();

    sandbox.set('Phaser', {
        Scene: class FakeScene {
            constructor() {
                const cena = sandbox.run('__fakeScene');
                Object.assign(this, {
                    scene: cena.scene,
                    cameras: cena.cameras,
                    add: cena.add,
                    physics: cena.physics,
                    tweens: cena.tweens,
                    time: cena.time,
                    input: cena.input,
                    sound: cena.sound,
                    anims: cena.anims,
                    textures: cena.textures,
                    cache: cena.cache,
                    scale: cena.scale,
                    load: cena.load,
                    game: cena.game,
                    events: cena.events
                });
            }
        },
        Math: {
            Between: (min, max) => Math.floor(min + Math.random() * (max - min + 1)),
            Clamp: (valor, min, max) => Math.max(min, Math.min(max, valor)),
            Distance: { Between: (x1, y1, x2, y2) => Math.hypot(x2 - x1, y2 - y1) },
            Linear: (a, b, t) => a + (b - a) * t,
            RND: { pick: (arr) => arr[0] },
            Wrap: (valor, min, max) => ((valor - min) % (max - min) + (max - min)) % (max - min) + min,
            FloatBetween: (min, max) => min + Math.random() * (max - min)
        },
        Display: {
            Color: {
                IntegerToColor: (cor) => ({ rgba: '#' + cor.toString(16).padStart(6, '0'), color: cor })
            }
        },
        Input: {
            Keyboard: {
                KeyCodes: KEY_CODES,
                JustDown: (key) => !!(key && key._justDown)
            }
        },
        Scale: { FIT: 'FIT', CENTER_BOTH: 'CENTER_BOTH' },
        BlendModes: { ADD: 1 },
        Geom: {
            Rectangle: class Rectangle {},
            RectangleContains: () => true
        }
    });

    sandbox.set('GroundBackgroundSystem', {
        createGroundBackground: () => ({
            elements: { groundBody: criarTexto(0, 0, '') },
            drawProceduralFog() {},
            updateEntityDepths() {},
            updateAllShadows() {},
            destruir() { this.destruido = true; }
        }),
        setupResponsiveScale() {}
    });
    sandbox.window.GroundBackgroundSystem = sandbox.get('GroundBackgroundSystem');

    sandbox.set('AudioManager', {
        registerPhaserSound() {},
        getCategoryVolume: () => 1
    });
    sandbox.set('SettingsManager', {
        get: () => false,
        applyShake() {}
    });
    sandbox.set('FXSystem', { showBloodHit() {}, showBloodDeath() {} });
    sandbox.set('InventarioManager', { adicionarItem() {} });
    sandbox.set('inventory', []);

    sandbox.load('js/systems/TextStyle.js');
    sandbox.load('js/systems/CoopSurvivalSystem.js');
    sandbox.load('js/scenes/CoopSurvivalScene.js');
    sandbox.load('js/scenes/CoopPauseScene.js');
    return sandbox;
}

function criarCenaFalsa(sandbox) {
    const keyboardListeners = {};
    const cameraListeners = {};
    const scaleListeners = {};
    const sceneEvents = {};
    const keys = {};
    const cena = {
        time: {
            now: 1000,
            delayedCall(delay, callback) {
                if (delay === 0 && callback) callback();
                return { destroy() { this.destruido = true; } };
            },
            addEvent(config) { return { config, callback: config.callback, destroy() { this.destruido = true; } }; }
        },
        physics: {
            pausas: 0,
            retomadas: 0,
            pause() { this.pausas++; },
            resume() { this.retomadas++; },
            world: {
                setBounds() {},
                createCollisionGroup: () => null,
                collideGroups() {}
            },
            add: {
                existing(obj) {
                    obj.body = obj.body || {
                        velocity: { x: 0, y: 0 },
                        blocked: { down: true },
                        enable: true,
                        checkCollision: { none: false },
                        setVelocity() {}, setVelocityX() {}, setVelocityY() {},
                        setAllowGravity() {}, setImmovable() {}, setCollideWorldBounds() {},
                        setSize() {}, setOffset() {}, setBounce() {}
                    };
                },
                sprite(x, y) { return criarTexto(x, y, ''); },
                group: () => ({
                    children: { iterate() {}, getChildren: () => [] },
                    add() {}, countActive: () => 0, clear() {}
                }),
                collider() {}, overlap() {}
            }
        },
        add: {
            textos: [],
            sprite(x, y) { return criarTexto(x, y, ''); },
            rectangle(x, y) { return criarTexto(x, y, ''); },
            circle(x, y) { return criarTexto(x, y, ''); },
            text(x, y, texto, estilo) {
                const objeto = criarTexto(x, y, texto, estilo);
                this.textos.push(objeto);
                return objeto;
            },
            graphics() { return criarGrafico(); },
            container(x, y) {
                const container = criarTexto(x, y, '');
                container.list = [];
                container.add = function (...filhos) {
                    filhos.forEach(filho => {
                        if (Array.isArray(filho)) this.list.push(...filho);
                        else this.list.push(filho);
                    });
                    return this;
                };
                container.getAt = function (indice) { return this.list[indice]; };
                return container;
            },
            particles() {
                return {
                    setDepth() { return this; },
                    setScrollFactor() { return this; },
                    destroy() { this.destruido = true; }
                };
            },
            tileSprite(x, y) { return criarTexto(x, y, ''); }
        },
        tweens: {
            chamadas: [],
            add(config) { this.chamadas.push(config); return config; },
            killTweensOf() {}
        },
        cameras: {
            main: {
                width: 1280,
                height: 720,
                scrollX: 0,
                scrollY: 0,
                deadzone: null,
                followOffset: { set(x, y) { this.x = x; this.y = y; } },
                fadeOut() {}, fadeIn() {}, flash() {}, shake() {},
                startFollow() {}, setBounds() {}, setDeadzone(w, h) { this.deadzone = { width: w, height: h }; },
                once() {},
                on(nome, callback) { cameraListeners[nome] = callback; },
                off(nome) { delete cameraListeners[nome]; }
            }
        },
        input: {
            keyboard: {
                keys,
                addKey(code) { return keys[code] || (keys[code] = { code, isDown: false, _justDown: false, on() {} }); },
                addKeys(map) { return Object.fromEntries(Object.entries(map).map(([nome, code]) => [nome, this.addKey(code)])); },
                addCapture() {},
                on(nome, callback) { keyboardListeners[nome] = callback; },
                once(nome, callback) { keyboardListeners[`once:${nome}`] = callback; },
                off(nome) { delete keyboardListeners[nome]; }
            },
            gamepad: { gamepads: [], on() {}, once() {}, off() {} },
            mouse: { disableContextMenu() {} },
            on() {}
        },
        sound: {
            add() { return { play() {}, stop() {}, destroy() {}, on() {} }; },
            get() { return null; },
            play() {}
        },
        anims: {
            criadas: [],
            create(config) { this.criadas.push(config); },
            exists(chave) { return this.criadas.some(item => item.key === chave); },
            generateFrameNumbers(textura, config) {
                return Array.from({ length: config.end - config.start + 1 }, (_, i) => ({ key: textura, index: config.start + i }));
            }
        },
        textures: { exists: () => true },
        cache: { audio: { exists: () => true } },
        scale: {
            on(nome, callback) { scaleListeners[nome] = callback; },
            off(nome) { delete scaleListeners[nome]; }
        },
        load: {
            imagens: {},
            on() {},
            image(chave, caminho) { this.imagens[chave] = caminho; },
            audio() {},
            spritesheet() {}
        },
        game: { loop: { delta: 16 } },
        scene: {
            started: [],
            paused: 0,
            resumed: 0,
            get(chave) { return chave === 'CoopSurvivalScene' ? this.cena : null; },
            pause() { this.paused++; },
            resume() { this.resumed++; },
            restart() { this.restarted = true; },
            stop() { this.stopped = true; },
            launch(chave) { this.started.push(chave); },
            start(chave) { this.started.push(chave); }
        },
        events: {
            once(nome, callback) { sceneEvents[nome] = callback; },
            off(nome) { delete sceneEvents[nome]; }
        },
        listeners: { keyboardListeners, cameraListeners, scaleListeners, sceneEvents }
    };
    cena.scene.cena = cena;
    sandbox.set('__fakeScene', cena);
    return cena;
}

function novaCena(sandbox, Classe) {
    return new Classe();
}

test('CoopSurvivalScene: create inicializa sistemas sem erros', () => {
    const sandbox = setupSandbox();
    const cena = criarCenaFalsa(sandbox);
    const CoopSurvivalScene = sandbox.get('CoopSurvivalScene');
    const instancia = novaCena(sandbox, CoopSurvivalScene);

    instancia.create();

    assert.ok(instancia.coopSystem);
    assert.ok(instancia.hudContainer);
    assert.equal(typeof instancia.atualizarVidaP1, 'function');
    assert.equal(typeof instancia.atualizarVidaP2, 'function');
    assert.equal(typeof instancia.atualizarVidasRestantes, 'function');
    assert.equal(typeof instancia.atualizarHordaVida, 'function');
    assert.equal(typeof instancia.atualizarStaminaP1, 'function');
    assert.equal(typeof instancia.atualizarAlmas, 'function');
    assert.equal(typeof instancia.atualizarOnda, 'function');
    assert.equal(instancia.atualizarVida, undefined);
    assert.equal(instancia.atualizarVidaMaxima, undefined);
    assert.equal(typeof cena.listeners.sceneEvents.shutdown, 'function');
});

test('TextStyle: estilo coop não permite negrito nem contorno', () => {
    const sandbox = setupSandbox();

    assert.equal(sandbox.evaluate('TEXT_STYLE.COOP.fontStyle'), 'normal');
    assert.equal(sandbox.evaluate('estiloTextoCoop({ fontStyle: "bold", fill: "#ff0000" }).fontStyle'), 'normal');
    assert.equal(sandbox.evaluate('estiloTextoCoop({ strokeThickness: 3 }).strokeThickness'), 0);
    assert.equal(sandbox.evaluate('estiloTextoCoop({ fill: "#ff0000" }).fill'), '#ffffff');
    assert.equal(sandbox.get('CoopSurvivalScene').HUD_TEXT_FONT_STYLE, 'normal');
});

test('CoopSurvivalScene: animações de ataque e minotauro seguem o mundo principal', () => {
    const sandbox = setupSandbox();
    const cena = criarCenaFalsa(sandbox);
    const CoopSurvivalScene = sandbox.get('CoopSurvivalScene');
    const instancia = novaCena(sandbox, CoopSurvivalScene);

    instancia._criarAnimacoes();
    const criadas = Object.fromEntries(cena.anims.criadas.map(config => [config.key, config]));
    assert.equal(criadas.ataque1.frameRate, 14);
    assert.equal(criadas.ataque1.frames.length, 11);
    assert.equal(criadas.ataque2.frameRate, 18);
    assert.equal(criadas.ataque2.frames.length, 9);
    assert.equal(criadas.ataque3.frameRate, 12);
    assert.equal(criadas.ataque3.frames.length, 13);
    assert.equal(criadas.minotauro_attack_anim.frameRate, 4);

    const total = cena.anims.criadas.length;
    instancia._criarAnimacoes();
    assert.equal(cena.anims.criadas.length, total);
});

test('CoopSurvivalScene: HUD mostra ORDA sem barra de vida compartilhada', () => {
    const sandbox = setupSandbox();
    const cena = criarCenaFalsa(sandbox);
    const CoopSurvivalScene = sandbox.get('CoopSurvivalScene');
    const instancia = novaCena(sandbox, CoopSurvivalScene);
    instancia.cameras = cena.cameras;
    instancia.tweens = cena.tweens;
    instancia.add = cena.add;

    instancia._criarHUDCoop();
    instancia.atualizarHordaVida(250, 500);

    assert.equal(instancia.hudElements.hordaText.text, 'ORDA 250 / 500');
    assert.equal(instancia.hudElements.vidaText, undefined);
    assert.equal(instancia.hudElements.vidaBar, undefined);
    assert.equal(instancia.hudElements.vidaBg, undefined);
    assert.equal(instancia.hudElements.vidaBarGlow, undefined);
    assert.equal(instancia.hudElements.vidaBorder, undefined);
    assert.equal(instancia.hudElements.faixaTopo, undefined);
});

test('CoopSurvivalScene: HUD minimalista, sem badges, contornos ou fundos escuros', () => {
    const sandbox = setupSandbox();
    const cena = criarCenaFalsa(sandbox);
    const CoopSurvivalScene = sandbox.get('CoopSurvivalScene');
    const instancia = novaCena(sandbox, CoopSurvivalScene);
    instancia.cameras = cena.cameras;
    instancia.tweens = cena.tweens;
    instancia.add = cena.add;

    instancia._criarHUDCoop();

    assert.equal(CoopSurvivalScene.HUD_TEXT_COLOR, '#ffffff');
    assert.equal(CoopSurvivalScene.HUD_TEXT_STROKE, '#ffffff');
    assert.equal(CoopSurvivalScene.HUD_TEXT_STROKE_THICKNESS, 0);
    assert.deepEqual(instancia.hudContainer.scrollFactor, { x: 0, y: 0 });

    [
        'ondaBadge', 'ondaBadgeBg', 'ondaIcon', 'almasBadge', 'almasBadgeBg', 'almasIcon',
        'vidaText', 'vidaBar', 'vidaBg', 'vidaBarGlow', 'vidaBorder', 'faixaTopo'
    ].forEach(chave => assert.equal(instancia.hudElements[chave], undefined, `chave ${chave} removida`));

    const textos = cena.add.textos;
    assert.ok(textos.length >= 10);
    textos.forEach(texto => {
        assert.equal(texto.estilo.fill, '#ffffff');
        assert.equal(texto.estilo.stroke, '#ffffff');
        assert.equal(texto.estilo.strokeThickness, 0);
        assert.notEqual(texto.estilo.fontStyle, 'bold');
        assert.notEqual(texto.estilo.backgroundColor, '#000000');
        assert.notEqual(texto.estilo.backgroundColor, '#000');
    });

    assert.equal(instancia.hudElements.p1.armaText.text, 'ESPADA');
    assert.equal(instancia.hudElements.p1.vidasText.text, 'VIDAS 3');
    instancia.atualizarInventarioLocal(
        { espada: 1, agua_benta: 1, cruz: 0 },
        { p1: 'agua_benta', p2: 'espada' }
    );
    assert.equal(instancia.hudElements.p1.armaText.text, 'AGUA BENTA');
    assert.equal(instancia.hudElements.p2.armaText.text, 'ESPADA');
});

test('CoopSurvivalScene: preload do arqueiro não usa arte de boss', () => {
    const sandbox = setupSandbox();
    const cena = criarCenaFalsa(sandbox);
    cena.textures.exists = () => false;
    const CoopSurvivalScene = sandbox.get('CoopSurvivalScene');
    const instancia = novaCena(sandbox, CoopSurvivalScene);

    instancia.preload();

    assert.equal(cena.load.imagens.arqueiro_idle, '../assets/sprites/fantasma3.png');
    assert.equal(cena.load.imagens.arqueiro_attack, '../assets/sprites/fantasma4.png');
    assert.ok(!Object.values(cena.load.imagens).some(caminho => caminho.includes('primeiroboss')));
});

test('CoopSurvivalScene: todos os textos da cena são brancos, simples e sem contorno', () => {
    const sandbox = setupSandbox();
    const cena = criarCenaFalsa(sandbox);
    const CoopSurvivalScene = sandbox.get('CoopSurvivalScene');
    const instancia = novaCena(sandbox, CoopSurvivalScene);

    instancia.create();
    instancia.mostrarMensagemOnda(2);
    instancia._mostrarMensagemSecundaria('ONDA CONCLUÍDA', 100);
    instancia._mostrarTelaGameOver(3, 120);

    const textos = cena.add.textos.filter(texto => texto.text || texto.estilo.fill);
    assert.ok(textos.length >= 10);
    textos.forEach(texto => {
        assert.equal(texto.estilo.fill, '#ffffff');
        assert.equal(texto.estilo.stroke, '#ffffff');
        assert.equal(texto.estilo.strokeThickness, 0);
        assert.notEqual(texto.estilo.fontStyle, 'bold');
        assert.notEqual(texto.estilo.backgroundColor, '#000000');
        assert.notEqual(texto.estilo.backgroundColor, '#000');
    });
});

test('CoopSurvivalScene: HUD usa máximos por player e status CAÍDO continua branco', () => {
    const sandbox = setupSandbox();
    const cena = criarCenaFalsa(sandbox);
    const CoopSurvivalScene = sandbox.get('CoopSurvivalScene');
    const instancia = novaCena(sandbox, CoopSurvivalScene);

    instancia.hudElements = {
        p1: {
            altura: 116,
            hpBar: criarGrafico(), hpText: criarTexto(0, 0, ''),
            hpX: 0, hpY: 0, hpW: 180, hpH: 14,
            staminaBar: criarGrafico(), staminaText: criarTexto(0, 0, ''),
            spX: 0, spY: 0, spW: 180, spH: 14,
            statusText: criarTexto(0, 0, 'VIVO'), nome: criarTexto(0, 0, ''),
            vidasText: criarTexto(0, 0, 'VIDAS 3')
        }
    };

    instancia.atualizarVidaP1(160, 200);
    instancia.atualizarStaminaP1(120, 150);
    assert.equal(instancia.hudElements.p1.hpText.text, '160 / 200');
    assert.equal(instancia.hudElements.p1.staminaText.text, '120 / 150');

    instancia._onPlayerDown(0);
    assert.equal(instancia.hudElements.p1.statusText.text, 'CAÍDO');
    assert.equal(instancia.hudElements.p1.statusText.color, '#ffffff');
    assert.equal(instancia.hudElements.p1.statusBg, undefined);
});

test('CoopSurvivalScene: vidas restantes aparecem nos dois painéis', () => {
    const sandbox = setupSandbox();
    const cena = criarCenaFalsa(sandbox);
    const CoopSurvivalScene = sandbox.get('CoopSurvivalScene');
    const instancia = novaCena(sandbox, CoopSurvivalScene);
    instancia.cameras = cena.cameras;
    instancia.add = cena.add;

    instancia._criarHUDCoop();
    instancia.atualizarVidasRestantes(3, 2);

    assert.equal(instancia.hudElements.p1.vidasText.text, 'VIDAS 3');
    assert.equal(instancia.hudElements.p2.vidasText.text, 'VIDAS 2');
});

test('CoopSurvivalScene: atualizações de texto não criam tweens nem badges', () => {
    const sandbox = setupSandbox();
    const cena = criarCenaFalsa(sandbox);
    const CoopSurvivalScene = sandbox.get('CoopSurvivalScene');
    const instancia = novaCena(sandbox, CoopSurvivalScene);
    instancia.tweens = cena.tweens;
    instancia.hudElements = {
        almasText: criarTexto(0, 0, ''),
        ondaText: criarTexto(0, 0, ''),
        inimigosText: criarTexto(0, 0, '')
    };

    instancia.atualizarAlmas(10);
    instancia.atualizarAlmas(10);
    instancia.atualizarOnda(2, 3);
    instancia.atualizarOnda(2, 4);

    assert.equal(instancia.hudElements.almasText.text, 'ALMAS: 10');
    assert.equal(instancia.hudElements.ondaText.text, 'ONDA 2');
    assert.equal(instancia.hudElements.inimigosText.text, 'INIMIGOS: 4');
    assert.equal(cena.tweens.chamadas.length, 0);
});

test('CoopPauseScene: seleção mantém texto branco sem contorno', () => {
    const sandbox = setupSandbox();
    const cena = criarCenaFalsa(sandbox);
    const CoopPauseScene = sandbox.get('CoopPauseScene');
    const pausa = novaCena(sandbox, CoopPauseScene);

    const textos = [criarTexto(0, 0, ''), criarTexto(0, 0, '')];
    pausa.elementosUI = {
        opcoes: textos.map(texto => ({
            bg: { setFillStyle() {}, setStrokeStyle() {} },
            text: texto
        }))
    };

    pausa._selecionarOpcao(1);

    assert.equal(pausa.selecionado, 1);
    assert.equal(textos[1].color, '#ffffff');
    assert.deepEqual(textos[1].stroke, { cor: '#ffffff', espessura: 0 });
    assert.equal(textos[1].fontStyle, 'normal');
});

test('CoopPauseScene: stats usa vida e vidas de cada player', () => {
    const sandbox = setupSandbox();
    const cena = criarCenaFalsa(sandbox);
    const CoopPauseScene = sandbox.get('CoopPauseScene');
    const pausa = novaCena(sandbox, CoopPauseScene);

    sandbox.evaluate('coopEstado.ondaAtual = 2; coopEstado.inimigosRestantes = 4; coopEstado.almasTotais = 7');
    cena.coopSystem = {
        players: [
            { vivo: true, vida: 80, vidaMaxima: 120, vidasRestantes: 2, stamina: 50 },
            { vivo: false, vida: 0, vidaMaxima: 100, vidasRestantes: 1, stamina: 0 }
        ]
    };
    pausa.statsText = criarTexto(0, 0, '');

    pausa._atualizarStats();

    assert.ok(pausa.statsText.text.includes('VIDA 80/120'));
    assert.ok(pausa.statsText.text.includes('VIDAS 2'));
    assert.ok(pausa.statsText.text.includes('CAÍDO | VIDAS 1'));
    assert.ok(!pausa.statsText.text.includes('Vida:'));
    const fonte = sandbox.evaluate('CoopPauseScene.prototype._atualizarStats.toString()');
    assert.ok(!fonte.includes('vidaCompartilhada'));
});

test('CoopPauseScene: create não pausa duas vezes', () => {
    const sandbox = setupSandbox();
    const cena = criarCenaFalsa(sandbox);
    const CoopPauseScene = sandbox.get('CoopPauseScene');
    const pausa = novaCena(sandbox, CoopPauseScene);

    pausa.create();

    assert.equal(cena.scene.paused, 0);
    assert.equal(cena.listeners.keyboardListeners['keydown'] !== undefined, true);
});

test('CoopPauseScene: areas de opcao ignoram o scroll da camera', () => {
    const sandbox = setupSandbox();
    criarCenaFalsa(sandbox);
    const CoopPauseScene = sandbox.get('CoopPauseScene');
    const pausa = novaCena(sandbox, CoopPauseScene);

    pausa.create();

    assert.equal(pausa.elementosUI.opcoes.length, 3);
    pausa.elementosUI.opcoes.forEach(({ bg }) => {
        assert.deepEqual(bg.scrollFactor, { x: 0, y: 0 });
    });
});

test('CoopPauseScene: shutdown remove o listener de teclado', () => {
    const sandbox = setupSandbox();
    const cena = criarCenaFalsa(sandbox);
    const CoopPauseScene = sandbox.get('CoopPauseScene');
    const pausa = novaCena(sandbox, CoopPauseScene);

    pausa.create();
    assert.ok(cena.listeners.keyboardListeners['keydown']);

    pausa.shutdown();
    assert.equal(cena.listeners.keyboardListeners['keydown'], undefined);
});

test('CoopPauseScene: reiniciar usa o respawn robusto da cena de jogo', () => {
    const sandbox = setupSandbox();
    const cena = criarCenaFalsa(sandbox);
    const CoopPauseScene = sandbox.get('CoopPauseScene');
    const pausa = novaCena(sandbox, CoopPauseScene);
    let resumiu = false;
    let reinicios = 0;
    const jogo = {
        scene: { resume() { resumiu = true; } },
        _reiniciarPartida() { reinicios++; }
    };
    pausa.scene = cena.scene;
    cena.scene.get = () => jogo;

    pausa._reiniciar();

    assert.equal(resumiu, true);
    assert.equal(reinicios, 1);
});

test('CoopSurvivalScene: pause abre scene uma vez e game over não duplica handlers', () => {
    const sandbox = setupSandbox();
    const cena = criarCenaFalsa(sandbox);
    const CoopSurvivalScene = sandbox.get('CoopSurvivalScene');
    const instancia = novaCena(sandbox, CoopSurvivalScene);
    instancia.scene = cena.scene;
    instancia.input = cena.input;
    instancia.physics = cena.physics;
    instancia.time = cena.time;
    instancia._coopSystem = { destruir() {} };

    instancia._togglePause();
    assert.equal(cena.scene.paused, 1);
    assert.deepEqual(cena.scene.started, ['CoopPauseScene']);

    sandbox.evaluate('coopEstado.jogoFinalizado = true');
    instancia._setupGameOverInput();
    instancia._reiniciarPartida();
    assert.equal(cena.scene.restarted, true);
    assert.ok(cena.physics.retomadas >= 1);
    assert.equal(sandbox.evaluate('coopEstado.ativo'), true);
    assert.equal(sandbox.evaluate('coopEstado.jogoFinalizado'), false);
    assert.equal(cena.listeners.keyboardListeners['once:keydown-ESC'], undefined);

    const fonte = sandbox.evaluate('CoopSurvivalScene.prototype._voltarAoMenu.toString()');
    assert.equal((fonte.match(/_voltarAoMenu/g) || []).length, 1);
});

test('CoopSurvivalScene: botão RESPAWN chama a reinicialização da partida', () => {
    const sandbox = setupSandbox();
    const cena = criarCenaFalsa(sandbox);
    const CoopSurvivalScene = sandbox.get('CoopSurvivalScene');
    const instancia = novaCena(sandbox, CoopSurvivalScene);
    let reinicios = 0;
    instancia.cameras = cena.cameras;
    instancia.input = cena.input;
    instancia.tweens = cena.tweens;
    instancia.add = cena.add;
    instancia.scene = cena.scene;
    instancia.time = cena.time;
    instancia.physics = cena.physics;
    instancia.sound = cena.sound;
    instancia._reiniciarPartida = () => reinicios++;

    instancia._mostrarTelaGameOver(3, 120);
    const botao = encontrarContainerComTexto(instancia.gameOverContainer, 'RESPAWN (R)');
    assert.ok(botao);
    botao.emitir('pointerdown');

    assert.equal(reinicios, 1);
});

test('CoopSurvivalScene: shutdown remove listeners, emissores e HUD iframe permanece oculto', () => {
    const sandbox = setupSandbox();
    const cena = criarCenaFalsa(sandbox);
    const CoopSurvivalScene = sandbox.get('CoopSurvivalScene');
    const instancia = novaCena(sandbox, CoopSurvivalScene);
    const emitters = [0, 1, 2, 3].map(() => ({ destroy() { this.destruido = true; } }));

    instancia.scene = cena.scene;
    instancia.input = cena.input;
    instancia.cameras = cena.cameras;
    instancia.scale = cena.scale;
    instancia.nevoa = {};
    instancia._onCameraUpdate = () => {};
    instancia._onResize = () => {};
    instancia._restartHandler = () => {};
    instancia._gameOverMenuHandler = () => {};
    instancia.cinzasEmitter = emitters[0];
    instancia.cinzasEmitter2 = emitters[1];
    instancia.embersEmitter = emitters[2];
    instancia.goParticles = emitters[3];
    instancia.gameOverContainer = { destroy() { this.destruido = true; } };
    instancia.debugText = { destroy() { this.destruido = true; } };
    instancia.groundBgSystem = { destruir() { this.destruido = true; } };
    instancia.musicaCombate = { stop() { this.parada = true; }, destroy() { this.destruido = true; } };
    instancia.coopSystem = { destruir() { this.destruido = true; } };

    instancia.shutdown();

    assert.equal(cena.listeners.scaleListeners.resize, undefined);
    assert.equal(cena.listeners.cameraListeners.cameraupdate, undefined);
    assert.equal(cena.listeners.keyboardListeners['keydown-R'], undefined);
    assert.ok(emitters.every(emitter => emitter.destruido));
    assert.equal(instancia.gameOverContainer.destruido, true);
    assert.equal(instancia.groundBgSystem.destruido, true);
    assert.equal(instancia.coopSystem.destruido, true);
});

function criarCenaGameOver(sandbox) {
    const cena = criarCenaFalsa(sandbox);
    const CoopSurvivalScene = sandbox.get('CoopSurvivalScene');
    const instancia = novaCena(sandbox, CoopSurvivalScene);
    instancia.cameras = cena.cameras;
    instancia.input = cena.input;
    instancia.tweens = cena.tweens;
    instancia.add = cena.add;
    instancia.scene = cena.scene;
    instancia.time = cena.time;
    instancia.physics = cena.physics;
    instancia.sound = cena.sound;
    return { cena, instancia };
}

test('CoopSurvivalScene: botões de game over herdam scrollFactor 0 com câmera deslocada', () => {
    const sandbox = setupSandbox();
    const { cena, instancia } = criarCenaGameOver(sandbox);
    cena.cameras.main.scrollX = 8310;

    instancia._mostrarTelaGameOver(3, 120);

    const restart = encontrarContainerComTexto(instancia.gameOverContainer, 'RESPAWN (R)');
    const menu = encontrarContainerComTexto(instancia.gameOverContainer, 'MENU PRINCIPAL (ESC)');
    assert.ok(restart);
    assert.ok(menu);
    assert.deepEqual(instancia.gameOverContainer.scrollFactor, { x: 0, y: 0 });
    assert.deepEqual(restart.scrollFactor, { x: 0, y: 0 });
    assert.deepEqual(menu.scrollFactor, { x: 0, y: 0 });
});

test('CoopSurvivalScene: mouse clica e faz hover nos botões de game over', () => {
    const sandbox = setupSandbox();
    const { instancia } = criarCenaGameOver(sandbox);
    let reinicios = 0;
    let menus = 0;
    instancia._reiniciarPartida = () => { reinicios++; };
    instancia._voltarAoMenu = () => { menus++; };

    instancia._mostrarTelaGameOver(3, 120);
    const restart = encontrarContainerComTexto(instancia.gameOverContainer, 'RESPAWN (R)');
    const menu = encontrarContainerComTexto(instancia.gameOverContainer, 'MENU PRINCIPAL (ESC)');
    const textoRestart = restart.list.find(item => item.text === 'RESPAWN (R)');

    restart.emitir('pointerover');
    assert.equal(textoRestart.alpha, 1);
    restart.emitir('pointerout');
    assert.equal(textoRestart.alpha, 0.7);
    restart.emitir('pointerdown');
    menu.emitir('pointerdown');
    assert.equal(reinicios, 1);
    assert.equal(menus, 1);

    instancia._removerGameOverInput();
    restart.emitir('pointerdown');
    menu.emitir('pointerdown');
    assert.equal(reinicios, 1);
    assert.equal(menus, 1);
});
