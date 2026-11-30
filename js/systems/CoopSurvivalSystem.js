// ============================================================
// COOP SURVIVAL SYSTEM — Modo cooperativo de sobrevivência
// Dois jogadores, ondas infinitas com spawn escalonado,
// inimigos variados e HUD de ondas com contagem regressiva
// ============================================================

// ============================================================
// CONSTANTES DE CONFIGURAÇÃO — TUDO AJUSTÁVEL AQUI
// ============================================================
const COOP_CONFIG = {
    // ── Mundo ──────────────────────────────────────────────
    mapaLargura: 18000,
    groundLineY: 680,

    // ── Jogadores ──────────────────────────────────────────
    vidaMaxima: 100,
    vidasPorJogador: 3,
    staminaMaxima: 100,
    danoBaseJogador: 25,
    velocidadeCaminhada: 200,
    velocidadeCorrida: 320,
    drenoStaminaCorrida: 25,
    regeneracaoStamina: 10,
    puloForca: -500,
    puloDuploCustoStamina: 20,
    esquivaVelocidade: 500,
    esquivaDuracaoMs: 280,
    esquivaCooldownMs: 750,
    esquivaCustoStamina: 30,
    esquivaJanelaPerfeitaMs: 1200,
    contraAtaqueDuracaoMs: 1800,
    contraAtaqueMultiplicador: 2.5,
    defesaCustoStaminaPorSegundo: 10,
    furiaLimiar: 0.2,
    furiaMultiplicador: 1.5,
    maxDistanciaTela: 1.0,
    tetherFolga: 50,
    tetherForca: 120,

    jogador: {
        frameAltura: 80,
        displaySize: 160,
        corpoOffsetY: 8,
        corpoHeight: 72,
    },

    // ── Ondas ──────────────────────────────────────────────
    ondaInicial: 1,
    inimigosBasePorOnda: 5,
    inimigosIncrementoPorOnda: 2,
    multiplicadorDoisJogadores: 1.5,
    maxInimigosVivos: 12,
    hpMultiplicadorPorOnda: 1.10,
    speedMultiplicadorPorOnda: 1.03,
    speedMultiplicadorTeto: 1.8,
    pauseEntreOndasMs: 8000,

    // ── Spawn ──────────────────────────────────────────────
    spawnMargemForaTelaMin: 220,
    spawnMargemForaTelaMax: 380,
    cullingMargem: 400,
    spawnGruposMin: 1,
    spawnGruposMax: 3,
    spawnIntervaloMinMs: 2000,
    spawnIntervaloMaxMs: 4000,
    tiposPrimeiraOnda: ['fantasma'],

    // ── Tipos de inimigos (pesos para sorteio) ─────────────
    tipoPesos: { fantasma: 55, minotauro: 30, arqueiro: 15 },
    fantasma: {
        hpBase: 100,
        danoBase: 12,
        speedBase: 90,
        displaySize: 125,
        frameAltura: 64,
        hpBarWidth: 54,
        hpBarOffsetY: -70,
        corpoWidth: 0,
        corpoHeight: 0,
        corpoOffsetX: 0,
        corpoOffsetY: 0,
        detectRange: 360,
        attackRange: 120,
        attackRangeY: 100,
        attackDelayMin: 1200,
        attackDelayMax: 2400,
        attackAnimDuration: 500,
        animIdle: 'fantasma_andar',
        animWalk: 'fantasma_andar',
        animAttack: 'fantasma_ataque',
        animDead: null,
        gravity: false,
        ignoreKnockback: false,
        soulsValue: 20,
        color: 0x66aaff,
        flipXWhenFacingRight: true,
    },
    minotauro: {
        hpBase: 620,
        danoBase: 35,
        speedBase: 48,
        displaySize: 185,
        frameAltura: 128,
        hpBarWidth: 78,
        hpBarOffsetY: -96,
        corpoWidth: 70,
        corpoHeight: 100,
        corpoOffsetX: 29,
        corpoOffsetY: 28,
        detectRange: 430,
        attackRange: 125,
        attackRangeY: 125,
        attackDelayMin: 2000,
        attackDelayMax: 4000,
        attackAnimDuration: 1250,
        animIdle: 'minotauro_idle_anim',
        animWalk: 'minotauro_walk_anim',
        animAttack: 'minotauro_attack_anim',
        animDead: 'minotauro_dead_anim',
        gravity: false,
        ignoreKnockback: true,
        visualOnlyHitFreeze: true,
        soulsValue: 150,
        color: 0xff6644,
        flipXWhenFacingRight: false,
        attackImpactFrame: 4,
        attackShakeDuration: 120,
        attackShakeIntensity: 0.0045,
    },
    arqueiro: {
        hpBase: 110,
        danoBase: 18,
        speedBase: 70,
        displaySize: 120,
        frameAltura: 64,
        hpBarWidth: 70,
        hpBarOffsetY: -95,
        corpoWidth: 50,
        corpoHeight: 80,
        corpoOffsetX: 25,
        corpoOffsetY: 20,
        detectRange: 480,
        attackRange: 350,
        attackRangeY: 80,
        attackDelayMin: 2500,
        attackDelayMax: 4000,
        attackAnimDuration: 600,
        animIdle: 'arqueiro_idle',
        animWalk: 'arqueiro_walk',
        animAttack: 'arqueiro_attack',
        animDead: 'arqueiro_dead',
        gravity: false,
        ignoreKnockback: false,
        soulsValue: 35,
        color: 0xffaa44,
        projectileKey: 'proj_arqueiro',
        projectileScale: 1.2,
        flipXWhenFacingRight: true,
    },

    // ── Revive ─────────────────────────────────────────────
    reviveEsperaMs: 5000,

    // ── Knockback ──────────────────────────────────────────
    knockbackInimigoVelocidade: 160,
    knockbackInimigoDuracaoMs: 180,

    // ── Recompensas ────────────────────────────────────────
    almasBonusOnda: 50,
    recordeKey: 'atf_coop_recorde',

    // ── Power-ups ──────────────────────────────────────────
    powerUpChance: 0.15,
    powerUpTipos: ['cruz', 'agua_benta'],
    powerUpTamanho: 48,

    // ── Combat ─────────────────────────────────────────────
    hitStopDuration: 50,
    screenShakeIntensity: 0.0025,
    particleIntensity: 1.5,
    damageNumberDuration: 800,
    deathSoulsFlyDuration: 1200,
    comboJanelaMs: 700,
    velocidadeProjetilArqueiro: 400,
    projUtilMargemCulling: 200,

    // ── Loja entre ondas ───────────────────────────────────
    shopItens: {
        vidaMaxima: { baseCost: 50, costScale: 1.5, maxLevel: 10, bonusPerLevel: 20 },
        dano: { baseCost: 75, costScale: 1.6, maxLevel: 10, bonusPerLevel: 5 },
        velocidade: { baseCost: 60, costScale: 1.5, maxLevel: 10, bonusPerLevel: 8 },
        stamina: { baseCost: 40, costScale: 1.4, maxLevel: 10, bonusPerLevel: 10 },
        curarEquipe: { baseCost: 60, costScale: 1.4, maxLevel: 3, bonusPerLevel: 0, tipo: 'consumivel' },
    },
    shopLayout: { yInicial: -145, espaco: 62, meiaAltura: 28, xMin: -400, xMax: 400, feedbackY: 178 },
};

const COOP_COMBO_DATA = [
    null,
    { animKey: 'ataque1', frameRate: 14, impactFrames: [5], range: 150, reachY: 70, hitstop: 70, corte: 'vertical', rearImpactFrames: [] },
    { animKey: 'ataque2', frameRate: 18, impactFrames: [6], range: 150, reachY: 70, hitstop: 70, corte: 'horizontal', rearImpactFrames: [] },
    { animKey: 'ataque3', frameRate: 12, impactFrames: [4, 6, 9], range: 170, reachY: 80, hitstop: 110, corte: 'vertical', rearImpactFrames: [6] },
];

// Estado do modo coop
let coopEstado = {
    ativo: false,
    ondaAtual: 1,
    inimigosParaSpawnar: 0,
    inimigosRestantes: 0,
    inimigosVivos: 0,
    ondaEmAndamento: false,
    ondaPausada: false,
    pausaTimer: null,
    jogadores: [],
    almasTotais: 0,
    ondaIniciadaEm: 0,
    melhorOnda: 0,
    recordeOnda: 0,
    powerUpsAtivos: {},
    jogoFinalizado: false,
    vitoria: false,
    waveCountdownText: null,
    hordaVidaAtual: 0,
    hordaVidaMaxima: 0,
    hordaVidaMaximaOnda: 0,
    shopAtivo: false,
    shopSelecao: { p1: 0, p2: 0 },
    shopNiveis: { vidaMaxima: 0, dano: 0, velocidade: 0, stamina: 0, curarEquipe: 0 },
    inventarioLocal: { espada: 1, agua_benta: 0, cruz: 0 },
    itemSelecionado: { p1: 'espada', p2: 'espada' },
    tetherAtivo: true,
};

const COOP_PLAYER_KEYS = {
    p1: {
        esquerda: Phaser.Input.Keyboard.KeyCodes.A,
        direita: Phaser.Input.Keyboard.KeyCodes.D,
        cima: Phaser.Input.Keyboard.KeyCodes.W,
        baixo: Phaser.Input.Keyboard.KeyCodes.S,
        ataque: Phaser.Input.Keyboard.KeyCodes.K,
        esquiva: Phaser.Input.Keyboard.KeyCodes.Q,
        pular: Phaser.Input.Keyboard.KeyCodes.SPACE,
        corrida: Phaser.Input.Keyboard.KeyCodes.SHIFT,
        defesa: Phaser.Input.Keyboard.KeyCodes.L,
        item: Phaser.Input.Keyboard.KeyCodes.E,
        slot1: Phaser.Input.Keyboard.KeyCodes.ONE,
        slot2: Phaser.Input.Keyboard.KeyCodes.TWO,
        slot3: Phaser.Input.Keyboard.KeyCodes.THREE,
    },
    p2: {
        esquerda: Phaser.Input.Keyboard.KeyCodes.LEFT,
        direita: Phaser.Input.Keyboard.KeyCodes.RIGHT,
        cima: Phaser.Input.Keyboard.KeyCodes.UP,
        baixo: Phaser.Input.Keyboard.KeyCodes.DOWN,
        esquiva: Phaser.Input.Keyboard.KeyCodes.DOWN,
        pular: Phaser.Input.Keyboard.KeyCodes.UP,
        comprar: Phaser.Input.Keyboard.KeyCodes.ENTER,
    }
};

const COOP_PLAYER_KEY_ALIASES = {
    p1: {
        pular: [Phaser.Input.Keyboard.KeyCodes.W]
    },
    p2: {}
};

const COOP_MOUSE_BUTTONS = {
    esquerdo: 0,
    meio: 1,
    direito: 2
};

const COOP_ITEM_SLOTS = ['espada', 'agua_benta', 'cruz'];

class CoopSurvivalSystem {
    constructor(scene, options = {}) {
        this.scene = scene;
        this.opts = Object.assign({
            maxPlayers: 2,
            hud: null,
            onWaveComplete: null,
            onGameOver: null,
            onPlayerDown: null,
            onPlayerRevive: null,
        }, options);

        this.players = [];
        this.enemyGroup = null;
        this.projectileGroup = null;
        this.spawnQueue = [];
        this._initialSpawnQueue = [];
        this.spawnTimer = null;
        this.waveTimer = null;
        this.reviveTimers = {};
        this.isInitialized = false;
        this.cameraTarget = null;
        this.estadoMouse = {
            ataquePendente: false,
            itemPendente: false,
            defesa: false,
            slotDelta: 0
        };
        this._mouseAnterior = { ataque: false, item: false };
        this._mouseHandlers = [];
        this._processingSpawnQueue = false; // Guarda contra recursão
        this._checkingWaveEnd = false; // Guarda contra recursão
        // Novos sistemas
        this.damageNumbers = [];      // números de dano flutuantes
        this.deathSoulParticles = []; // almas voando ao morrer
        this.shopUI = null;           // UI da loja
        this.shopInputCooldown = { p1: 0, p2: 0 };
        this.keyObjects = {};
        this.hitstopAtivo = false;
        this.counterTimers = {};

        // Assign callbacks
        this._onWaveComplete = this.opts.onWaveComplete;
        this._onGameOver = this.opts.onGameOver;
        this._onPlayerDown = this.opts.onPlayerDown;
        this._onPlayerRevive = this.opts.onPlayerRevive;
    }

    // =========================
    // INICIALIZAÇÃO
    // =========================
    init() {
        if (this.isInitialized) return;

        // Grupos de física
        this.enemyGroup = this.scene.physics.add.group();
        this.projectileGroup = this.scene.physics.add.group();

        // Criar textura de projétil do arqueiro se não existir
        this._criarTexturaProjetilArqueiro();

        // Reset estado
        this._resetEstado();
        this.isInitialized = true;

        // Cria jogadores
        this._criarJogadores();

        const teclado = this.scene.input.keyboard;
        if (!this.keyObjects.sairShop && teclado && teclado.addKey) {
            this.keyObjects.sairShop = teclado.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);
        }
        this._configurarMouse();

        // Inicia primeira onda após delay curto
        this.scene.time.delayedCall(1500, () => this.iniciarProximaOnda());

        return this;
    }

    _carregarRecorde() {
        try {
            const valor = Number(localStorage.getItem(COOP_CONFIG.recordeKey));
            return Number.isFinite(valor) && valor > 0 ? Math.floor(valor) : 0;
        } catch (e) {
            return 0;
        }
    }

    _registrarRecorde() {
        if (coopEstado.melhorOnda <= coopEstado.recordeOnda) return;
        coopEstado.recordeOnda = coopEstado.melhorOnda;
        try {
            localStorage.setItem(COOP_CONFIG.recordeKey, String(coopEstado.recordeOnda));
        } catch (e) {}
    }

    _criarObjetosTecla(playerIndex) {
        const prefixo = playerIndex === 0 ? 'p1' : 'p2';
        const origem = playerIndex === 0 ? COOP_PLAYER_KEYS.p1 : COOP_PLAYER_KEYS.p2;
        const aliasOrigem = playerIndex === 0 ? COOP_PLAYER_KEY_ALIASES.p1 : COOP_PLAYER_KEY_ALIASES.p2;
        const objetos = {};
        const teclado = this.scene.input.keyboard;

        Object.keys(origem).forEach(nome => {
            const chave = `${prefixo}_${nome}`;
            if (!this.keyObjects[chave]) {
                const codigos = [origem[nome], ...(aliasOrigem[nome] || [])].filter(codigo => codigo !== undefined);
                const teclas = codigos.map(codigo => teclado && teclado.addKey ? teclado.addKey(codigo) : { code: codigo, isDown: false, _justDown: false });
                const objeto = {
                    code: origem[nome],
                    codigos,
                    keys: teclas,
                    _justDown: false,
                    _manualDown: undefined,
                    get isDown() {
                        if (this._manualDown !== undefined) return this._manualDown;
                        return this.keys.some(tecla => tecla && tecla.isDown);
                    },
                    set isDown(valor) {
                        this._manualDown = valor;
                    }
                };
                this.keyObjects[chave] = objeto;
            }
            objetos[nome] = this.keyObjects[chave];
        });

        return objetos;
    }

    _configurarMouse() {
        const input = this.scene.input;
        if (!input) return;
        if (input.mouse && typeof input.mouse.disableContextMenu === 'function') {
            input.mouse.disableContextMenu();
        }
        if (typeof input.on !== 'function') return;

        const registrar = (evento, callback) => {
            input.on(evento, callback);
            this._mouseHandlers.push({ evento, callback });
        };

        registrar('pointerdown', (pointer) => {
            if (!pointer) return;
            if (coopEstado.shopAtivo) {
                if (pointer.button === COOP_MOUSE_BUTTONS.esquerdo) this._processarCliqueShop(pointer);
                return;
            }
            if (pointer.button === COOP_MOUSE_BUTTONS.esquerdo) {
                this.estadoMouse.ataquePendente = true;
            } else if (pointer.button === COOP_MOUSE_BUTTONS.meio) {
                this.estadoMouse.itemPendente = true;
            }
        });
        registrar('pointermove', (pointer) => {
            if (coopEstado.shopAtivo && pointer) this._processarHoverShop(pointer);
        });
        registrar('wheel', (pointer, gameObjects, deltaX, deltaY) => {
            if (deltaY > 0) this.estadoMouse.slotDelta = 1;
            else if (deltaY < 0) this.estadoMouse.slotDelta = -1;
        });
    }

    _atualizarEstadoMouse() {
        const ponteiro = this.scene.input && this.scene.input.activePointer;
        if (!ponteiro) return;

        const esquerdo = typeof ponteiro.leftButtonDown === 'function'
            ? ponteiro.leftButtonDown()
            : !!ponteiro.isDown && ponteiro.button === COOP_MOUSE_BUTTONS.esquerdo;
        const meio = typeof ponteiro.middleButtonDown === 'function'
            ? ponteiro.middleButtonDown()
            : !!ponteiro.isDown && ponteiro.button === COOP_MOUSE_BUTTONS.meio;
        const direito = typeof ponteiro.rightButtonDown === 'function'
            ? ponteiro.rightButtonDown()
            : !!ponteiro.isDown && ponteiro.button === COOP_MOUSE_BUTTONS.direito;

        if (esquerdo && !this._mouseAnterior.ataque) this.estadoMouse.ataquePendente = true;
        if (meio && !this._mouseAnterior.item) {
            this.estadoMouse.itemPendente = true;
        }
        this.estadoMouse.defesa = direito;
        this._mouseAnterior.ataque = esquerdo;
        this._mouseAnterior.item = meio;
    }

    _consumirAtaqueMouse() {
        const pendente = this.estadoMouse.ataquePendente;
        this.estadoMouse.ataquePendente = false;
        return pendente;
    }

    _consumirAcaoMouse() {
        const item = this.estadoMouse.itemPendente;
        const slotDelta = this.estadoMouse.slotDelta;
        this.estadoMouse.itemPendente = false;
        this.estadoMouse.slotDelta = 0;
        return { item, slotDelta };
    }

    ciclarItemJogador(playerIndex, direcao) {
        const dono = playerIndex === 0 ? 'p1' : 'p2';
        const atual = coopEstado.itemSelecionado[dono] || 'espada';
        const indiceAtual = Math.max(0, COOP_ITEM_SLOTS.indexOf(atual));
        const total = COOP_ITEM_SLOTS.length;

        for (let passo = 1; passo <= total; passo++) {
            const indice = (indiceAtual + direcao * passo + total * total) % total;
            const chave = COOP_ITEM_SLOTS[indice];
            if (chave === 'espada' || (coopEstado.inventarioLocal[chave] || 0) > 0) {
                this.selecionarItemJogador(playerIndex, indice + 1);
                return chave;
            }
        }
        return atual;
    }

    _criarTexturaProjetilArqueiro() {
        if (this.scene.textures.exists('proj_arqueiro')) return;
        if (typeof this.scene.textures.createCanvas !== 'function') return;

        const size = 32;
        const canvas = this.scene.textures.createCanvas('proj_arqueiro', size, size);
        const ctx = canvas.getContext();
        const cx = size / 2;
        const cy = size / 2;

        // Flecha simples
        ctx.fillStyle = '#ff8800';
        ctx.beginPath();
        ctx.moveTo(cx + 12, cy);
        ctx.lineTo(cx - 8, cy - 5);
        ctx.lineTo(cx - 4, cy - 2);
        ctx.lineTo(cx - 8, cy + 5);
        ctx.closePath();
        ctx.fill();

        // Brilho
        ctx.fillStyle = '#ffcc00';
        ctx.beginPath();
        ctx.arc(cx + 6, cy, 3, 0, Math.PI * 2);
        ctx.fill();

        canvas.refresh();
    }

    _resetEstado() {
        coopEstado.ativo = true;
        coopEstado.ondaAtual = COOP_CONFIG.ondaInicial;
        coopEstado.inimigosParaSpawnar = 0;
        coopEstado.inimigosRestantes = 0;
        coopEstado.inimigosVivos = 0;
        coopEstado.ondaEmAndamento = false;
        coopEstado.ondaPausada = false;
        coopEstado.almasTotais = 0;
        coopEstado.ondaIniciadaEm = 0;
        coopEstado.melhorOnda = 0;
        coopEstado.recordeOnda = this._carregarRecorde();
        coopEstado.powerUpsAtivos = {};
        coopEstado.jogoFinalizado = false;
        coopEstado.vitoria = false;
        coopEstado.jogadores = [];
        coopEstado.waveCountdownText = null;
        coopEstado.hordaVidaAtual = 0;
        coopEstado.hordaVidaMaxima = 0;
        coopEstado.hordaVidaMaximaOnda = 0;
        coopEstado.shopAtivo = false;
        coopEstado.shopSelecao = { p1: 0, p2: 0 };
        coopEstado.shopNiveis = { vidaMaxima: 0, dano: 0, velocidade: 0, stamina: 0, curarEquipe: 0 };
        coopEstado.inventarioLocal = { espada: 1, agua_benta: 0, cruz: 0 };
        coopEstado.itemSelecionado = { p1: 'espada', p2: 'espada' };
        coopEstado.tetherAtivo = true;
        this.reviveTimers = {};
        this.spawnQueue = [];
        this._initialSpawnQueue = [];
        this.damageNumbers = [];
        this.deathSoulParticles = [];
        this.shopUI = null;
        this.shopInputCooldown = { p1: 0, p2: 0 };
    }

    _criarJogadores() {
        const spawnX = COOP_CONFIG.mapaLargura / 2;
        const spawnY = this._centroNoChao(COOP_CONFIG.jogador);

        const jogadores = [
            { indice: 0, x: spawnX - 50, texture: 'player1', cor: 0xc89733 },
            { indice: 1, x: spawnX + 50, texture: 'player2', cor: 0x8b1a50 },
        ];

        jogadores.forEach(dados => {
            const criado = this._criarPlayer(dados.indice, dados.x, spawnY, dados.texture);
            this.players[dados.indice] = {
                sprite: criado.sprite,
                index: dados.indice,
                vivo: true,
                vida: COOP_CONFIG.vidaMaxima,
                vidaMaxima: COOP_CONFIG.vidaMaxima,
                vidasRestantes: COOP_CONFIG.vidasPorJogador,
                podeReviver: true,
                stamina: COOP_CONFIG.staminaMaxima,
                maxStamina: COOP_CONFIG.staminaMaxima,
                danoBase: COOP_CONFIG.danoBaseJogador,
                nivelArma: 1,
                comboStep: 0,
                comboQueued: false,
                comboResetTimer: null,
                swingId: 0,
                hitIds: {},
                isAttacking: false,
                isDodging: false,
                dodgeReadyAt: 0,
                counterWindow: 0,
                counterAttackAte: 0,
                isDefending: false,
                furiaAtiva: false,
                jumpCount: 0,
                maxJumps: 2,
                keys: this._getPlayerKeys(dados.indice),
                keyObjects: this._criarObjetosTecla(dados.indice),
                color: dados.cor,
                revivendo: false,
            };
            this._registrarListenersAtaque(this.players[dados.indice]);
        });

        // Camera target no centro
        this.cameraTarget = this.scene.add.sprite(spawnX, spawnY, null);
        this.cameraTarget.setVisible(false);
        this.cameraTarget.setDepth(-100);
        this.scene.cameras.main.startFollow(this.cameraTarget, true, 0.08, 0.08);
        this.scene.cameras.main.setDeadzone(300, 200);
        if (this.scene.cameras.main.followOffset) {
            this.scene.cameras.main.followOffset.set(-50, 30);
        }

        const teclado = this.scene.input.keyboard;
        if (teclado && teclado.addCapture) {
            const codigos = new Set();
            [COOP_PLAYER_KEYS.p1, COOP_PLAYER_KEYS.p2].forEach(origem => {
                Object.values(origem).forEach(codigo => codigos.add(codigo));
            });
            [COOP_PLAYER_KEY_ALIASES.p1, COOP_PLAYER_KEY_ALIASES.p2].forEach(origem => {
                Object.values(origem).forEach(lista => lista.forEach(codigo => codigos.add(codigo)));
            });
            codigos.add(Phaser.Input.Keyboard.KeyCodes.ESC);
            teclado.addCapture(Array.from(codigos).filter(codigo => codigo !== undefined));
        }
    }

    _adicionarDetalheVisual() {
        // HUD minimalista: sem contornos ou indicadores coloridos nos sprites.
    }

    _desenharDetalheVisual() {
        // HUD minimalista: sem contornos ou indicadores coloridos nos sprites.
    }

    _criarPlayer(index, x, y, texture) {
        const sprite = this.scene.physics.add.sprite(x, y, 'player_idle', 0);
        sprite.setDepth(10);
        sprite.setScale(2);
        sprite.setSize(40, 72);
        sprite.setOffset(20, 8);
        sprite.body.setAllowGravity(true);
        sprite.body.setCollideWorldBounds(true);
        sprite.playerIndex = index;
        sprite.play('idle');

        this.scene.physics.add.overlap(sprite, this.enemyGroup, () => {});

        return { sprite, index };
    }

    _getPlayerKeys(playerIndex) {
        return playerIndex === 0 ? COOP_PLAYER_KEYS.p1 : COOP_PLAYER_KEYS.p2;
    }

    _registrarListenersAtaque(playerData) {
        const sprite = playerData.sprite;

        sprite.on('animationupdate', (anim, frame) => {
            if (!playerData.isAttacking || !anim || !frame) return;
            const golpe = COOP_COMBO_DATA[playerData.comboStep];
            if (!golpe || anim.key !== golpe.animKey) return;
            if (!golpe.impactFrames.includes(frame.index)) return;
            this._aplicarImpactoCombo(playerData, golpe, frame.index);
        });

        sprite.on('animationcomplete', (anim) => {
            if (!playerData.isAttacking || !anim) return;
            const golpe = COOP_COMBO_DATA[playerData.comboStep];
            if (!golpe || anim.key !== golpe.animKey) return;
            this._finalizarGolpeCombo(playerData);
        });
    }

    // =========================
    // SISTEMA DE ONDAS REFORMULADO
    // =========================
    iniciarProximaOnda() {
        if (coopEstado.jogoFinalizado) return;

        // Limpa timer de pausa anterior
        if (coopEstado.pausaTimer) {
            coopEstado.pausaTimer.destroy();
            coopEstado.pausaTimer = null;
        }

        // Calcula total de inimigos desta onda
        let numInimigos = COOP_CONFIG.inimigosBasePorOnda + (coopEstado.ondaAtual - 1) * COOP_CONFIG.inimigosIncrementoPorOnda;
        
        // Multiplicador para 2 jogadores vivos
        const jogadoresVivos = this.players.filter(p => p.vivo).length;
        if (jogadoresVivos >= 2) {
            numInimigos = Math.ceil(numInimigos * COOP_CONFIG.multiplicadorDoisJogadores);
        }

        coopEstado.inimigosParaSpawnar = numInimigos;
        coopEstado.inimigosRestantes = numInimigos;
        coopEstado.inimigosVivos = 0;
        coopEstado.ondaEmAndamento = true;
        coopEstado.ondaPausada = false;
        coopEstado.ondaIniciadaEm = this.scene.time.now;

        // Prepara fila de spawn
        this._prepararFilaSpawn(numInimigos);

        // Calcula vida máxima fixa da onda (soma do maxHealth de todos os inimigos que vão spawnear)
        let vidaMaximaOnda = 0;
        const hpMult = this._calcularHpMultiplicadorOnda(coopEstado.ondaAtual);
        this.spawnQueue.forEach(spawnInfo => {
            const cfg = COOP_CONFIG[spawnInfo.tipo];
            if (cfg) {
                let hpBase = cfg.hpBase;
                vidaMaximaOnda += Math.round(hpBase * hpMult);
            }
        });
        coopEstado.hordaVidaMaximaOnda = vidaMaximaOnda;

        // Guarda cópia da fila original para testes/inspeção
        this._initialSpawnQueue = [...this.spawnQueue];

        // Inicia processo de spawn escalonado no próximo tick
        this.scene.time.delayedCall(0, () => this._processarFilaSpawn());

        // Timer para verificar fim da onda
        this.waveTimer = this.scene.time.addEvent({
            delay: 500,
            loop: true,
            callback: () => this._verificarFimOnda()
        });

        // HUD
        this._atualizarHUDOnda();

        // Mostra mensagem de início da onda no centro da tela
        if (this.opts.hud && typeof this.opts.hud.mostrarMensagemOnda === 'function') {
            this.opts.hud.mostrarMensagemOnda(coopEstado.ondaAtual);
        }
    }

    _calcularHpMultiplicadorOnda(onda) {
        return Math.pow(COOP_CONFIG.hpMultiplicadorPorOnda, onda - 1);
    }

    _prepararFilaSpawn(totalInimigos) {
        this.spawnQueue = [];
        
        const tiposDisponiveis = coopEstado.ondaAtual <= COOP_CONFIG.ondaInicial
            ? COOP_CONFIG.tiposPrimeiraOnda.slice()
            : Object.keys(COOP_CONFIG.tipoPesos);
        
        // Restante: sorteia pelos pesos
        let restantes = totalInimigos;
        while (restantes > 0) {
            const tipo = this._sortearTipoInimigo(tiposDisponiveis);
            this.spawnQueue.push({ tipo });
            restantes--;
        }

    }

    _sortearTipoInimigo(tipos) {
        let totalPeso = 0;
        tipos.forEach(t => totalPeso += COOP_CONFIG.tipoPesos[t] || 0);
        
        let r = Math.random() * totalPeso;
        for (const tipo of tipos) {
            r -= COOP_CONFIG.tipoPesos[tipo] || 0;
            if (r <= 0) return tipo;
        }
        return tipos[0];
    }

    _shuffleArray(arr) {
        for (let i = arr.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [arr[i], arr[j]] = [arr[j], arr[i]];
        }
    }

    _processarFilaSpawn() {
        // Guarda contra recursão infinita (pode acontecer se delayedCall(0) executar sincronamente)
        if (this._processingSpawnQueue) {
            this.scene.time.delayedCall(16, () => this._processarFilaSpawn());
            return;
        }
        this._processingSpawnQueue = true;

        try {
            if (this.spawnQueue.length === 0) {
                this._processingSpawnQueue = false;
                return;
            }
            if (coopEstado.inimigosVivos >= COOP_CONFIG.maxInimigosVivos) {
                // Tenta novamente em breve
                this._processingSpawnQueue = false;
                this.scene.time.delayedCall(500, () => this._processarFilaSpawn());
                return;
            }
            if (coopEstado.jogoFinalizado || !coopEstado.ondaEmAndamento) {
                this._processingSpawnQueue = false;
                return;
            }

            // Pega próximo grupo (1-3 inimigos)
            const grupoSize = Phaser.Math.Between(COOP_CONFIG.spawnGruposMin, COOP_CONFIG.spawnGruposMax);
            const grupo = this.spawnQueue.splice(0, Math.min(grupoSize, this.spawnQueue.length));

            // Spawna cada inimigo do grupo com pequeno offset
            grupo.forEach((spawnInfo, i) => {
                this.scene.time.delayedCall(i * 200, () => {
                    this._spawnInimigo(spawnInfo.tipo);
                });
            });

            // Agenda próximo grupo
            const proximoIntervalo = Phaser.Math.Between(COOP_CONFIG.spawnIntervaloMinMs, COOP_CONFIG.spawnIntervaloMaxMs);
            this.scene.time.delayedCall(proximoIntervalo, () => this._processarFilaSpawn());
        } finally {
            this._processingSpawnQueue = false;
        }
    }

    _spawnInimigo(tipo) {
        if (coopEstado.jogoFinalizado) return;

        const cfg = COOP_CONFIG[tipo];
        if (!cfg) return;

        // Posição de spawn: fora da tela, 600-900px além das bordas
        const cam = this.scene.cameras.main;
        const camLeft = cam.scrollX;
        const camRight = cam.scrollX + cam.width;
        const lado = Math.random() < 0.5 ? -1 : 1;
        const margem = Phaser.Math.Between(COOP_CONFIG.spawnMargemForaTelaMin, COOP_CONFIG.spawnMargemForaTelaMax);
        
        let spawnX;
        if (lado === -1) {
            spawnX = camLeft - margem;
        } else {
            spawnX = camRight + margem;
        }

        // Clamp para não sair dos limites do mundo
        spawnX = Phaser.Math.Clamp(spawnX, 100, COOP_CONFIG.mapaLargura - 100);
        const spawnY = this._centroNoChao(cfg);

        // Cria sprite baseado no tipo
        let enemy;
        if (tipo === 'fantasma') {
            enemy = this._criarFantasma(spawnX, spawnY, cfg);
        } else if (tipo === 'minotauro') {
            enemy = this._criarMinotauro(spawnX, spawnY, cfg);
        } else if (tipo === 'arqueiro') {
            enemy = this._criarArqueiro(spawnX, spawnY, cfg);
        }

        if (!enemy) return;

        // Aplica escalonamento de onda
        this._aplicarEscalonamentoOnda(enemy, cfg);

        // HP Bar acima da cabeça
        this._criarEnemyHPBar(enemy, cfg);

        // Overlap com jogadores
        this.players.forEach(p => {
            if (p.sprite.active) {
                this.scene.physics.add.overlap(p.sprite, enemy, () => {});
            }
        });

        // Adiciona ao grupo
        this.enemyGroup.add(enemy);
        coopEstado.inimigosVivos++;

        // Efeito de spawn
        this._efeitoSpawn(enemy, cfg.color);

        // Direção inicial: virado para o player vivo mais próximo, não para a câmera.
        const alvo = this._alvoMaisProximo(enemy.x);
        const referenciaX = alvo
            ? alvo.sprite.x
            : (this.cameraTarget ? this.cameraTarget.x : COOP_CONFIG.mapaLargura / 2);
        this._virarInimigoPara(enemy, referenciaX);

        return enemy;
    }

    _virarInimigoPara(enemy, alvoX) {
        if (!enemy || !Number.isFinite(alvoX)) return;
        const direcao = alvoX >= enemy.x ? 1 : -1;
        const flipAoOlharDireita = enemy.flipXWhenFacingRight !== false;
        enemy.setFlipX(direcao === 1 ? flipAoOlharDireita : !flipAoOlharDireita);
    }

    _alvoMaisProximo(x) {
        let alvo = null;
        let menorDist = Infinity;
        this.players.forEach(p => {
            if (!p.vivo || !p.sprite.active) return;
            const dist = Math.abs(p.sprite.x - x);
            if (dist < menorDist) {
                menorDist = dist;
                alvo = p;
            }
        });
        return alvo;
    }

    _centroNoChao(cfg) {
        if (!cfg) return COOP_CONFIG.groundLineY;
        const alturaFrame = cfg.frameAltura || cfg.displaySize || 64;
        const escala = (cfg.displaySize || alturaFrame) / alturaFrame;
        return COOP_CONFIG.groundLineY - (alturaFrame / 2) * escala;
    }

    _aplicarTamanho(sprite, displaySize, cfg) {
        sprite.displayBaseSize = displaySize;
        sprite.setDisplaySize(displaySize, displaySize);
        sprite.baseScaleX = sprite.scaleX;
        sprite.baseScaleY = sprite.scaleY;
        sprite.yNoChao = this._centroNoChao(cfg);
    }

    _aplicarShake(duracao, intensidade) {
        if (typeof SettingsManager !== 'undefined' && SettingsManager && typeof SettingsManager.applyShake === 'function') {
            SettingsManager.applyShake(this.scene.cameras.main, duracao, intensidade);
        } else if (this.scene.cameras.main.shake) {
            this.scene.cameras.main.shake(duracao, intensidade);
        }
    }

    _finalizarAtaqueInimigo(enemy) {
        if (!enemy || !enemy.active || enemy.isDying) return;
        enemy.isAttacking = false;
        enemy.attackCooldown = false;
        enemy.iaEstado = 'perseguicao';
        this._manterInimigoNaAltura(enemy);
    }

    _criarFantasma(x, y, cfg) {
        const enemy = this.scene.add.sprite(x, y, 'fantasma1');
        this._aplicarTamanho(enemy, cfg.displaySize, cfg);
        enemy.setDepth(9);
        enemy.enemyType = 'fantasma';
        enemy.flipXWhenFacingRight = cfg.flipXWhenFacingRight;
        enemy.spawnY = y;

        this.scene.physics.add.existing(enemy);
        enemy.body.setAllowGravity(cfg.gravity);
        enemy.body.setImmovable(false);
        enemy.body.setCollideWorldBounds(true);
        enemy.body.setSize(cfg.corpoWidth, cfg.corpoHeight);
        enemy.body.setOffset(cfg.corpoOffsetX, cfg.corpoOffsetY);
        if (enemy.body.checkCollision) enemy.body.checkCollision.none = true;
        enemy.body.setVelocityX(0);
        enemy.body.setVelocityY(0);

        // Variedade visual de fantasma
        const variante = Phaser.Math.Between(1, 4);
        enemy.setTexture(`fantasma${variante}`);

        enemy.iaEstado = 'perseguicao';
        enemy.detectRange = cfg.detectRange;
        enemy.attackRange = cfg.attackRange;
        enemy.attackRangeY = cfg.attackRangeY;
        enemy.attackCooldown = false;
        enemy.attackDelayMin = cfg.attackDelayMin;
        enemy.attackDelayMax = cfg.attackDelayMax;
        enemy.attackReadyAt = 0;
        enemy.isAttacking = false;
        enemy.attackHasHit = false;
        enemy.attackAnimDuration = cfg.attackAnimDuration;
        enemy.animIdle = cfg.animIdle;
        enemy.animWalk = cfg.animWalk;
        enemy.animAttack = cfg.animAttack;

        enemy.on('animationcomplete', (anim) => {
            if (!enemy.active || enemy.isDying || !anim || anim.key !== enemy.animAttack) return;
            this._finalizarAtaqueInimigo(enemy);
        });

        return enemy;
    }

    _criarMinotauro(x, y, cfg) {
        const enemy = this.scene.add.sprite(x, y, 'minotauro_idle', 0);
        
        this._aplicarTamanho(enemy, cfg.displaySize, cfg);
        enemy.setDepth(9);
        enemy.enemyType = 'minotauro';
        enemy.flipXWhenFacingRight = cfg.flipXWhenFacingRight;
        enemy.spawnY = y;

        this.scene.physics.add.existing(enemy);
        enemy.body.setAllowGravity(cfg.gravity);
        enemy.body.setImmovable(false);
        enemy.body.setCollideWorldBounds(true);
        
        enemy.body.setSize(cfg.corpoWidth, cfg.corpoHeight);
        enemy.body.setOffset(cfg.corpoOffsetX, cfg.corpoOffsetY);
        if (enemy.body.checkCollision) enemy.body.checkCollision.none = true;
        enemy.body.setVelocityX(0);
        enemy.body.setVelocityY(0);

        enemy.iaEstado = 'perseguicao';
        enemy.detectRange = cfg.detectRange;
        enemy.attackRange = cfg.attackRange;
        enemy.attackRangeY = cfg.attackRangeY;
        enemy.attackCooldown = false;
        enemy.attackDelayMin = cfg.attackDelayMin;
        enemy.attackDelayMax = cfg.attackDelayMax;
        enemy.attackReadyAt = 0;
        enemy.isAttacking = false;
        enemy.attackHasHit = false;
        enemy.attackImpactFrame = cfg.attackImpactFrame || 4;
        enemy.attackAnimDuration = cfg.attackAnimDuration;
        enemy.attackShakeDuration = cfg.attackShakeDuration;
        enemy.attackShakeIntensity = cfg.attackShakeIntensity;

        enemy.animIdle = cfg.animIdle;
        enemy.animWalk = cfg.animWalk;
        enemy.animAttack = cfg.animAttack;
        enemy.animDead = cfg.animDead;

        enemy.ignoreKnockback = cfg.ignoreKnockback;
        enemy.visualOnlyHitFreeze = cfg.visualOnlyHitFreeze;

        enemy.play(enemy.animIdle);

        // Eventos de animação
        enemy.on('animationupdate', (anim, frame) => {
            if (!enemy.active || enemy.isDying) return;
            if (!enemy.isAttacking || enemy.attackHasHit) return;
            if (anim.key !== enemy.animAttack) return;
            if (frame.index !== enemy.attackImpactFrame) return;

            enemy.attackHasHit = true;
            this._aplicarShake(enemy.attackShakeDuration, enemy.attackShakeIntensity);
            this._verificarAtaqueMinotauro(enemy);
        });

        enemy.on('animationcomplete', (anim) => {
            if (!enemy.active || enemy.isDying) return;
            if (anim.key === enemy.animDead) return;
            if (anim.key !== enemy.animAttack) return;
            this._finalizarAtaqueInimigo(enemy);
            if (enemy.animWalk) enemy.play(enemy.animWalk);
        });

        return enemy;
    }

    _criarArqueiro(x, y, cfg) {
        const textura = this.scene.textures.exists('arqueiro_idle') ? 'arqueiro_idle' : 'fantasma1';
        const enemy = this.scene.add.sprite(x, y, textura);
        this._aplicarTamanho(enemy, cfg.displaySize, cfg);
        enemy.setDepth(9);
        enemy.enemyType = 'arqueiro';
        enemy.flipXWhenFacingRight = cfg.flipXWhenFacingRight;
        enemy.spawnY = y;

        this.scene.physics.add.existing(enemy);
        enemy.body.setAllowGravity(cfg.gravity);
        enemy.body.setImmovable(false);
        enemy.body.setCollideWorldBounds(true);
        enemy.body.setSize(cfg.corpoWidth, cfg.corpoHeight);
        enemy.body.setOffset(cfg.corpoOffsetX, cfg.corpoOffsetY);
        if (enemy.body.checkCollision) enemy.body.checkCollision.none = true;
        enemy.body.setVelocityX(0);
        enemy.body.setVelocityY(0);

        enemy.iaEstado = 'perseguicao';
        enemy.detectRange = cfg.detectRange;
        enemy.attackRange = cfg.attackRange;
        enemy.attackRangeY = cfg.attackRangeY;
        enemy.attackCooldown = false;
        enemy.attackDelayMin = cfg.attackDelayMin;
        enemy.attackDelayMax = cfg.attackDelayMax;
        enemy.attackReadyAt = 0;
        enemy.isAttacking = false;
        enemy.attackHasHit = false;
        enemy.attackAnimDuration = cfg.attackAnimDuration;
        enemy.animIdle = cfg.animIdle;
        enemy.animWalk = cfg.animWalk;
        enemy.animAttack = cfg.animAttack;
        enemy.animDead = cfg.animDead;
        enemy.projectileKey = cfg.projectileKey;
        enemy.projectileSpeed = COOP_CONFIG.velocidadeProjetilArqueiro;
        enemy.projectileScale = cfg.projectileScale;

        enemy.on('animationcomplete', (anim) => {
            if (!enemy.active || enemy.isDying || !anim || anim.key !== enemy.animAttack) return;
            this._finalizarAtaqueInimigo(enemy);
        });

        enemy.play(enemy.animIdle);

        return enemy;
    }

    _aplicarEscalonamentoOnda(enemy, cfg) {
        const onda = coopEstado.ondaAtual;
        const hpMult = this._calcularHpMultiplicadorOnda(onda);
        let speedMult = Math.pow(COOP_CONFIG.speedMultiplicadorPorOnda, onda - 1);
        
        speedMult = Math.min(speedMult, COOP_CONFIG.speedMultiplicadorTeto);

        const hpBase = cfg.hpBase;
        const danoBase = cfg.danoBase;
        const speedBase = cfg.speedBase;
        const soulsBase = cfg.soulsValue;

        enemy.maxHealth = Math.round(hpBase * hpMult);
        enemy.health = enemy.maxHealth;
        enemy.damage = Math.round(danoBase * hpMult);
        enemy.speed = Math.round(speedBase * speedMult);
        enemy.chaseSpeedMultiplier = enemy.enemyType === 'minotauro' ? 1.15 : 1.3;
        enemy.soulsValue = Math.round(soulsBase * hpMult);
    }

    _criarEnemyHPBar(enemy, cfg) {
        const barWidth = cfg.hpBarWidth;
        const offsetY = cfg.hpBarOffsetY;

        enemy.hpBarWidth = barWidth;
        enemy.hpBarOffsetY = offsetY;

        // Barra fina, sem contorno nem glow.
        enemy.hpBarBg = this.scene.add.rectangle(enemy.x, enemy.y + offsetY, barWidth, 6, 0x222222, 0.7)
            .setDepth(20);

        enemy.hpBar = this.scene.add.rectangle(
            enemy.x - barWidth/2 + 1, enemy.y + offsetY, barWidth - 2, 4, 0xdddddd
        ).setDepth(21).setOrigin(0, 0.5);
    }

    _verificarAtaqueMinotauro(enemy) {
        this.players.forEach(p => {
            if (!p.sprite.active || p.revivendo) return;
            
            const distX = Math.abs(p.sprite.x - enemy.x);
            const distY = Math.abs(p.sprite.y - enemy.y);
            
            if (distX < enemy.attackRange && distY < enemy.attackRangeY) {
                this._aplicarDanoJogador(p, enemy.damage, enemy);
            }
        });
    }

    _verificarFimOnda() {
        // Guarda contra recursão
        if (this._checkingWaveEnd) return;
        this._checkingWaveEnd = true;

        try {
            if (coopEstado.inimigosRestantes <= 0 && 
                coopEstado.inimigosVivos <= 0 && 
                this.spawnQueue.length === 0 && 
                coopEstado.ondaEmAndamento && 
                !coopEstado.ondaPausada) {
                this._finalizarOnda();
            }
        } finally {
            this._checkingWaveEnd = false;
        }
    }

    _finalizarOnda() {
        coopEstado.ondaEmAndamento = false;
        coopEstado.ondaPausada = true;

        if (this.waveTimer) {
            this.waveTimer.destroy();
            this.waveTimer = null;
        }

        // Recompensas
        coopEstado.almasTotais += COOP_CONFIG.almasBonusOnda;
        coopEstado.melhorOnda = Math.max(coopEstado.melhorOnda, coopEstado.ondaAtual);
        this._registrarRecorde();

        if (Math.random() < COOP_CONFIG.powerUpChance) {
            this._spawnPowerUp();
        }

        if (this._onWaveComplete) {
            this._onWaveComplete(coopEstado.ondaAtual, coopEstado.almasTotais);
        }

        this._iniciarContagemRegressiva();
    }

    _linhaShopPorPonto(pointer) {
        if (!this.shopUI || !this.shopUI.itens || !pointer) return -1;
        if (!Number.isFinite(pointer.x) || !Number.isFinite(pointer.y)) return -1;

        const cam = this.scene.cameras.main;
        const layout = COOP_CONFIG.shopLayout;
        const xLocal = pointer.x - cam.width / 2;
        const yLocal = pointer.y - cam.height / 2;
        if (xLocal < layout.xMin || xLocal > layout.xMax) return -1;

        const indice = Math.round((yLocal - layout.yInicial) / layout.espaco);
        if (indice < 0 || indice >= this.shopUI.itens.length) return -1;
        const yLinha = layout.yInicial + indice * layout.espaco;
        if (Math.abs(yLocal - yLinha) > layout.meiaAltura) return -1;
        return indice;
    }

    _processarHoverShop(pointer) {
        const indice = this._linhaShopPorPonto(pointer);
        if (indice < 0 || coopEstado.shopSelecao.p2 === indice) return;
        coopEstado.shopSelecao.p2 = indice;
        this._atualizarShopSelecao();
    }

    _processarCliqueShop(pointer) {
        const indice = this._linhaShopPorPonto(pointer);
        if (indice < 0 || this.shopInputCooldown.p2 > 0) return false;
        coopEstado.shopSelecao.p2 = indice;
        this._atualizarShopSelecao();
        this.shopInputCooldown.p2 = 300;
        this._comprarShopItem(1, indice);
        return true;
    }

    _abrirShop() {
        coopEstado.shopAtivo = true;
        coopEstado.shopSelecao = { p1: 0, p2: 0 };
        this.shopInputCooldown = { p1: 0, p2: 0 };
        this.estadoMouse.ataquePendente = false;
        this.estadoMouse.itemPendente = false;
        this.estadoMouse.slotDelta = 0;
        if (!this.hitstopAtivo && this.scene.physics && this.scene.physics.pause) {
            this.scene.physics.pause();
        }

        const cam = this.scene.cameras.main;
        const centerX = cam.width / 2;
        const centerY = cam.height / 2;

        const container = this.scene.add.container(centerX, centerY);
        container.setDepth(6000).setScrollFactor(0);
        this.shopUI = { container, elements: [] };

        const bg = this.scene.add.rectangle(0, 0, 900, 550, 0x000000, 0.75);
        container.add(bg);

        // Título
        const title = this.scene.add.text(0, -240, `LOJA - ONDA ${coopEstado.ondaAtual + 1}`, estiloTextoCoop({
            fontSize: '36px',
            fontFamily: 'Courier New',
            fontStyle: 'bold'
        })).setOrigin(0.5);
        container.add(title);
        this.shopUI.elements.push(title);

        // Almas disponíveis
        const soulsText = this.scene.add.text(0, -190, `ALMAS: ${coopEstado.almasTotais}`, estiloTextoCoop({
            fontSize: '28px',
            fontFamily: 'Courier New',
            fontStyle: 'bold'
        })).setOrigin(0.5);
        container.add(soulsText);
        this.shopUI.soulsText = soulsText;
        this.shopUI.elements.push(soulsText);

        // Itens da loja
        const itens = [
            { key: 'vidaMaxima', nome: 'VIDA MÁXIMA', cor: '#c89733' },
            { key: 'dano', nome: 'DANO', cor: '#d4c4a0' },
            { key: 'velocidade', nome: 'VELOCIDADE', cor: '#d4c4a0' },
            { key: 'stamina', nome: 'STAMINA', cor: '#c89733' },
            { key: 'curarEquipe', nome: 'CURAR EQUIPE', cor: '#c89733' },
        ];

        this.shopUI.itemTexts = [];
        this.shopUI.itemCostTexts = [];
        this.shopUI.itemLevelTexts = [];
        this.shopUI.bonusTexts = [];

        itens.forEach((item, i) => {
            const y = COOP_CONFIG.shopLayout.yInicial + i * COOP_CONFIG.shopLayout.espaco;
            const nivel = coopEstado.shopNiveis[item.key] || 0;
            const config = COOP_CONFIG.shopItens[item.key];
            const custo = Math.round(config.baseCost * Math.pow(config.costScale, nivel));
            const podeComprar = nivel < config.maxLevel && coopEstado.almasTotais >= custo;
            const rotuloNivel = config.tipo === 'consumivel'
                ? `USOS ${nivel}/${config.maxLevel}`
                : `Nv. ${nivel}/${config.maxLevel}`;
            const rotuloBonus = config.tipo === 'consumivel'
                ? 'CURA TOTAL'
                : `+${nivel * config.bonusPerLevel}`;

            // Nome do item
            const nomeText = this.scene.add.text(-350, y, item.nome, estiloTextoCoop({
                fontSize: '22px',
                fontFamily: 'Courier New',
                fontStyle: 'bold'
            })).setOrigin(0, 0.5);
            container.add(nomeText);

            // Nível atual
            const nivelText = this.scene.add.text(-50, y, rotuloNivel, estiloTextoCoop({
                fontSize: '20px',
                fontFamily: 'Courier New'
            })).setOrigin(0, 0.5);
            container.add(nivelText);
            this.shopUI.itemLevelTexts.push(nivelText);

            // Bônus por nível
            const bonusText = this.scene.add.text(100, y, rotuloBonus, estiloTextoCoop({
                fontSize: '20px',
                fontFamily: 'Courier New'
            })).setOrigin(0, 0.5);
            container.add(bonusText);
            this.shopUI.bonusTexts.push(bonusText);

            // Custo
            const custoText = this.scene.add.text(250, y, 
                nivel >= config.maxLevel ? 'MAX' : `${custo} ALMAS`, estiloTextoCoop({
                fontSize: '20px',
                fontFamily: 'Courier New',
                fontStyle: 'bold'
            })).setOrigin(0, 0.5).setAlpha(podeComprar ? 1 : 0.55);
            container.add(custoText);
            this.shopUI.itemCostTexts.push(custoText);

            // Seletores: ▶ para P1 e ◆ para P2/mouse
            const selectorP1 = this.scene.add.text(-390, y, '▶', estiloTextoCoop({
                fontSize: '24px',
                fontFamily: 'Courier New'
            })).setOrigin(0.5).setVisible(false);
            const selectorP2 = this.scene.add.text(-368, y, '◆', estiloTextoCoop({
                fontSize: '22px',
                fontFamily: 'Courier New'
            })).setOrigin(0.5).setVisible(false);
            container.add([selectorP1, selectorP2]);
            item.selector = selectorP1;
            item.selectorP1 = selectorP1;
            item.selectorP2 = selectorP2;
            this.shopUI.elements.push(selectorP1, selectorP2);
        });

        this.shopUI.itens = itens;

        // Instruções
        const instText = this.scene.add.text(0, 220,
            'P1: W/S + K | P2: ↑/↓ + ENTER | MOUSE: passa/clica | ESC sai', estiloTextoCoop({
            fontSize: '16px',
            fontFamily: 'Courier New'
        })).setOrigin(0.5);
        container.add(instText);
        this.shopUI.elements.push(instText);

        const feedbackText = this.scene.add.text(0, COOP_CONFIG.shopLayout.feedbackY, '',
            estiloTextoCoop({ fontSize: '16px', fontFamily: 'Courier New' })
        ).setOrigin(0.5);
        container.add(feedbackText);
        this.shopUI.feedbackText = feedbackText;
        this.shopUI.elements.push(feedbackText);

        // Atualiza seleção inicial
        this._atualizarShopSelecao();
    }

    _atualizarShop(delta) {
        // Atualiza cooldowns de input
        this.shopInputCooldown.p1 = Math.max(0, this.shopInputCooldown.p1 - delta);
        this.shopInputCooldown.p2 = Math.max(0, this.shopInputCooldown.p2 - delta);

        const p1Keys = this.players[0] && this.players[0].keyObjects;
        const p2Keys = this.players[1] && this.players[1].keyObjects;

        if (this.shopInputCooldown.p1 <= 0 && p1Keys) {
            if (this._justDownTecla(p1Keys.cima)) {
                coopEstado.shopSelecao.p1 = (coopEstado.shopSelecao.p1 - 1 + this.shopUI.itens.length) % this.shopUI.itens.length;
                this._atualizarShopSelecao();
                this.shopInputCooldown.p1 = 200;
            } else if (this._justDownTecla(p1Keys.baixo)) {
                coopEstado.shopSelecao.p1 = (coopEstado.shopSelecao.p1 + 1) % this.shopUI.itens.length;
                this._atualizarShopSelecao();
                this.shopInputCooldown.p1 = 200;
            } else if (this._justDownTecla(p1Keys.ataque)) {
                this._comprarShopItem(0, coopEstado.shopSelecao.p1);
                this.shopInputCooldown.p1 = 300;
            }
        }

        if (this.shopInputCooldown.p2 <= 0 && p2Keys) {
            if (this._justDownTecla(p2Keys.cima)) {
                coopEstado.shopSelecao.p2 = (coopEstado.shopSelecao.p2 - 1 + this.shopUI.itens.length) % this.shopUI.itens.length;
                this._atualizarShopSelecao();
                this.shopInputCooldown.p2 = 200;
            } else if (this._justDownTecla(p2Keys.baixo)) {
                coopEstado.shopSelecao.p2 = (coopEstado.shopSelecao.p2 + 1) % this.shopUI.itens.length;
                this._atualizarShopSelecao();
                this.shopInputCooldown.p2 = 200;
            } else if (this._justDownTecla(p2Keys.comprar)) {
                this._comprarShopItem(1, coopEstado.shopSelecao.p2);
                this.shopInputCooldown.p2 = 300;
            }
        }

        const acaoMouse = this._consumirAcaoMouse();
        if (acaoMouse.slotDelta && this.shopUI) {
            const total = this.shopUI.itens.length;
            coopEstado.shopSelecao.p2 = (
                coopEstado.shopSelecao.p2 + acaoMouse.slotDelta + total
            ) % total;
            this._atualizarShopSelecao();
        }
        this.estadoMouse.ataquePendente = false;

        if (Phaser.Input.Keyboard.JustDown(this.keyObjects.sairShop || this.scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC))) {
            this._fecharShop();
        }
    }

    _atualizarShopSelecao() {
        if (!this.shopUI || !this.shopUI.itens) return;

        this.shopUI.itens.forEach((item, i) => {
            const selecionadoP1 = i === coopEstado.shopSelecao.p1;
            const selecionadoP2 = i === coopEstado.shopSelecao.p2;
            item.selectorP1.setVisible(selecionadoP1);
            item.selectorP2.setVisible(selecionadoP2);
            if (selecionadoP1) this._definirCorTexto(item.selectorP1);
            if (selecionadoP2) this._definirCorTexto(item.selectorP2);
        });
    }

    _definirFeedbackShop(mensagem) {
        if (!this.shopUI || !this.shopUI.feedbackText) return;
        this.shopUI.feedbackText.setText(mensagem);
        this._definirCorTexto(this.shopUI.feedbackText);
    }

    _comprarShopItem(playerIndex, itemIndex) {
        const item = this.shopUI && this.shopUI.itens[itemIndex];
        if (!item) return false;

        const nivel = coopEstado.shopNiveis[item.key] || 0;
        const config = COOP_CONFIG.shopItens[item.key];

        if (nivel >= config.maxLevel) {
            this._definirFeedbackShop(config.tipo === 'consumivel' ? 'SEM USOS' : 'NÍVEL MÁXIMO');
            return false;
        }

        const custo = Math.round(config.baseCost * Math.pow(config.costScale, nivel));
        if (coopEstado.almasTotais < custo) {
            this._definirFeedbackShop('ALMAS INSUFICIENTES');
            return false;
        }

        coopEstado.almasTotais -= custo;
        coopEstado.shopNiveis[item.key] = nivel + 1;
        this._aplicarShopBonus(item.key, nivel + 1);

        this.shopUI.soulsText.setText(`ALMAS: ${coopEstado.almasTotais}`);
        this._atualizarShopItemUI(itemIndex);
        this._definirFeedbackShop(
            config.tipo === 'consumivel'
                ? 'P1 E P2 COM VIDA CHEIA'
                : `COMPRADO POR P${playerIndex === 0 ? 1 : 2}`
        );
        return true;
    }

    _atualizarShopItemUI(itemIndex) {
        const item = this.shopUI.itens[itemIndex];
        const nivel = coopEstado.shopNiveis[item.key] || 0;
        const config = COOP_CONFIG.shopItens[item.key];
        const custo = Math.round(config.baseCost * Math.pow(config.costScale, nivel));
        const podeComprar = nivel < config.maxLevel && coopEstado.almasTotais >= custo;

        const nivelText = this.shopUI.itemLevelTexts[itemIndex];
        nivelText.setText(config.tipo === 'consumivel'
            ? `USOS ${nivel}/${config.maxLevel}`
            : `Nv. ${nivel}/${config.maxLevel}`);
        this._definirCorTexto(nivelText);

        const bonusText = this.shopUI.bonusTexts[itemIndex];
        if (bonusText) {
            bonusText.setText(config.tipo === 'consumivel'
                ? 'CURA TOTAL'
                : `+${nivel * config.bonusPerLevel}`);
            this._definirCorTexto(bonusText);
        }

        const custoText = this.shopUI.itemCostTexts[itemIndex];
        custoText.setText(nivel >= config.maxLevel ? 'MAX' : `${custo} ALMAS`);
        custoText.setAlpha(podeComprar ? 1 : 0.55);
        this._definirCorTexto(custoText);
    }

    _aplicarShopBonus(key, nivel) {
        const config = COOP_CONFIG.shopItens[key];
        const bonus = nivel * config.bonusPerLevel;

        switch (key) {
            case 'vidaMaxima':
                const novaVidaMaxima = COOP_CONFIG.vidaMaxima + bonus;
                this.players.forEach(p => {
                    const vidaMaximaAnterior = p.vidaMaxima || COOP_CONFIG.vidaMaxima + (nivel - 1) * config.bonusPerLevel;
                    const ganho = novaVidaMaxima - vidaMaximaAnterior;
                    p.vidaMaxima = novaVidaMaxima;
                    p.vida = Math.min(novaVidaMaxima, p.vida + ganho);
                });
                break;
            case 'dano':
                this.players.forEach(p => {
                    p.danoBase = COOP_CONFIG.danoBaseJogador + bonus;
                });
                break;
            case 'velocidade':
                // Bônus de velocidade aplicado no movimento do jogador
                this.players.forEach(p => {
                    p.speedBonus = bonus;
                });
                break;
            case 'stamina':
                this.players.forEach(p => {
                    p.maxStamina = COOP_CONFIG.staminaMaxima + bonus;
                    p.stamina = Math.min(p.stamina, p.maxStamina);
                });
                break;
            case 'curarEquipe':
                this.players.forEach(p => {
                    if (!p.vivo) return;
                    p.vida = p.vidaMaxima || COOP_CONFIG.vidaMaxima;
                });
                this._atualizarHUD();
                break;
        }
    }

    _fecharShop() {
        if (this.shopUI) {
            this.shopUI.container.destroy();
            this.shopUI = null;
        }
        coopEstado.shopAtivo = false;
        this.estadoMouse.ataquePendente = false;
        this.estadoMouse.itemPendente = false;
        this.estadoMouse.slotDelta = 0;
        if (!this.hitstopAtivo && this.scene.physics && this.scene.physics.resume) {
            this.scene.physics.resume();
        }

        // Inicia próxima onda após fechar loja
        this.scene.time.delayedCall(500, () => {
            coopEstado.ondaAtual++;
            this.iniciarProximaOnda();
        });
    }

    _iniciarContagemRegressiva() {
        const cam = this.scene.cameras.main;
        const centerX = cam.width / 2;
        const centerY = cam.height / 2;

        const countdownText = this.scene.add.text(centerX, centerY, '', estiloTextoCoop({
            fontSize: '32px',
            fontFamily: 'Courier New',
            align: 'center'
        })).setOrigin(0.5).setDepth(5000).setScrollFactor(0);

        coopEstado.waveCountdownText = countdownText;

        let segundos = COOP_CONFIG.pauseEntreOndasMs / 1000;

        const atualizarContagem = () => {
            if (coopEstado.jogoFinalizado) {
                if (countdownText.active) countdownText.destroy();
                return;
            }

            if (segundos > 0) {
                countdownText.setText(`PRÓXIMA ONDA EM ${segundos}`);
                segundos--;
                this.scene.time.delayedCall(1000, atualizarContagem);
            } else {
                if (countdownText.active) countdownText.destroy();
                coopEstado.waveCountdownText = null;
                if (!coopEstado.shopAtivo && !coopEstado.jogoFinalizado) this._abrirShop();
            }
        };

        atualizarContagem();
    }

    _spawnPowerUp() {
        const tipo = Phaser.Math.RND.pick(COOP_CONFIG.powerUpTipos);
        const centerX = this.cameraTarget ? this.cameraTarget.x : COOP_CONFIG.mapaLargura / 2;
        const x = centerX + Phaser.Math.Between(-200, 200);

        const powerUp = this.scene.add.sprite(
            x,
            this._centroNoChao({ frameAltura: COOP_CONFIG.powerUpTamanho, displaySize: COOP_CONFIG.powerUpTamanho }),
            tipo
        );
        powerUp.setDisplaySize(COOP_CONFIG.powerUpTamanho, COOP_CONFIG.powerUpTamanho);
        powerUp.setDepth(15);
        powerUp.powerUpType = tipo;

        this.scene.physics.add.existing(powerUp);
        powerUp.body.setAllowGravity(false);
        powerUp.body.setImmovable(true);

        this.scene.tweens.add({
            targets: powerUp,
            y: powerUp.y - 20,
            duration: 1000,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });

        this.players.forEach(p => {
            if (p.sprite.active) {
                this.scene.physics.add.overlap(p.sprite, powerUp, () => {
                    this._coletarPowerUp(p, tipo);
                    powerUp.destroy();
                });
            }
        });

        this.scene.time.delayedCall(30000, () => {
            if (powerUp.active) powerUp.destroy();
        });
    }

    _coletarPowerUp(playerData, tipo) {
        switch (tipo) {
            case 'cruz':
            case 'agua_benta':
                this._adicionarItemLocal(tipo);
                break;
            case 'stamina_boost':
                coopEstado.powerUpsAtivos.staminaBoost = this.scene.time.now + 30000;
                break;
            case 'damage_boost':
                coopEstado.powerUpsAtivos.damageBoost = this.scene.time.now + 30000;
                break;
            case 'speed_boost':
                coopEstado.powerUpsAtivos.speedBoost = this.scene.time.now + 20000;
                break;
        }

        if (this.opts.hud && typeof this.opts.hud.atualizarInventarioLocal === 'function') {
            this.opts.hud.atualizarInventarioLocal(coopEstado.inventarioLocal, coopEstado.itemSelecionado);
        }
    }

    _adicionarItemLocal(itemKey, quantidade = 1) {
        if (!Object.prototype.hasOwnProperty.call(coopEstado.inventarioLocal, itemKey)) return;
        coopEstado.inventarioLocal[itemKey] += quantidade;
    }

    selecionarItemJogador(playerIndex, slot) {
        const chave = slot === 1 ? 'espada' : slot === 2 ? 'agua_benta' : slot === 3 ? 'cruz' : null;
        if (!chave) return;
        if (chave !== 'espada' && (coopEstado.inventarioLocal[chave] || 0) <= 0) return;
        coopEstado.itemSelecionado[playerIndex === 0 ? 'p1' : 'p2'] = chave;
        if (this.opts.hud && typeof this.opts.hud.atualizarInventarioLocal === 'function') {
            this.opts.hud.atualizarInventarioLocal(coopEstado.inventarioLocal, coopEstado.itemSelecionado);
        }
    }

    usarItemJogador(playerIndex) {
        const dono = playerIndex === 0 ? 'p1' : 'p2';
        const itemKey = coopEstado.itemSelecionado[dono];
        const playerData = this.players[playerIndex];
        if (!playerData || !playerData.vivo || itemKey === 'espada') return false;
        if ((coopEstado.inventarioLocal[itemKey] || 0) <= 0) {
            coopEstado.itemSelecionado[dono] = 'espada';
            return false;
        }

        if (itemKey === 'cruz') {
            const cura = playerData.vidaMaxima || COOP_CONFIG.vidaMaxima;
            if (playerData.vida >= cura) return false;
            this.curarJogador(playerIndex, cura);
        } else if (itemKey === 'agua_benta') {
            const direcao = playerData.sprite.flipX ? -1 : 1;
            const centroX = playerData.sprite.x + direcao * 90;
            this.enemyGroup.children.iterate((enemy) => {
                if (!enemy || !enemy.active || enemy.isDying) return;
                const distX = Math.abs(enemy.x - centroX);
                const distY = Math.abs(enemy.y - playerData.sprite.y);
                if (distX <= 140 && distY <= 120) {
                    this._aplicarDanoInimigo(enemy, 45, playerData);
                }
            });
        }

        coopEstado.inventarioLocal[itemKey] -= 1;
        if (coopEstado.inventarioLocal[itemKey] <= 0) coopEstado.itemSelecionado[dono] = 'espada';
        if (this.opts.hud && typeof this.opts.hud.atualizarInventarioLocal === 'function') {
            this.opts.hud.atualizarInventarioLocal(coopEstado.inventarioLocal, coopEstado.itemSelecionado);
        }
        return true;
    }

    // =========================
    // COMBATE E DANO
    // =========================
    registrarAtaqueJogador(playerIndex, dano, hitbox, hitIds = null) {
        const playerData = this.players[playerIndex];
        if (!playerData || !playerData.sprite.active) return 0;

        let danoFinal = dano;
        const tempo = this.scene.time.now;
        if (coopEstado.powerUpsAtivos.damageBoost && coopEstado.powerUpsAtivos.damageBoost > tempo) {
            danoFinal = Math.round(danoFinal * COOP_CONFIG.furiaMultiplicador);
        }

        const origemX = hitbox.origemX !== undefined ? hitbox.origemX : hitbox.x - (hitbox.direcao || 1) * 85;
        const origemY = hitbox.origemY !== undefined ? hitbox.origemY : hitbox.y;
        const direcao = hitbox.direcao || 1;
        const alcanceX = hitbox.range || hitbox.width || 150;
        const alcanceY = hitbox.reachY || hitbox.height || 70;
        let atingidos = 0;
        let indiceInimigo = 0;

        this.enemyGroup.children.iterate((enemy) => {
            const indiceAtual = indiceInimigo++;
            if (!enemy || !enemy.active || enemy.isDying) return;

            const chave = enemy.name || enemy.id || String(indiceAtual);
            if (hitIds && hitIds[chave]) return;

            const distX = Math.abs(enemy.x - origemX);
            const distY = Math.abs(enemy.y - origemY);
            const naFrente = direcao === 1 ? enemy.x >= origemX : enemy.x <= origemX;

            if (naFrente && distX <= alcanceX && distY <= alcanceY) {
                if (hitIds) hitIds[chave] = true;
                this._aplicarDanoInimigo(enemy, danoFinal, playerData);
                atingidos++;
            }
        });

        return atingidos;
    }

    _aplicarDanoInimigo(enemy, dano, attacker) {
        if (enemy.isDying) return;

        enemy.health -= dano;

        const hitStop = COOP_CONFIG.hitStopDuration;
        this._aplicarHitStop(hitStop, [enemy]);

        const attackerColor = attacker.color || 0xc89733;
        enemy.setTint(0xffffff);
        this.scene.tweens.add({
            targets: enemy,
            tint: attackerColor,
            duration: hitStop,
            yoyo: true,
            onComplete: () => { if (enemy.active) enemy.clearTint(); }
        });

        this._criarParticulasHit(enemy.x, enemy.y, attackerColor);

        if (typeof FXSystem !== 'undefined' && FXSystem.showBloodHit) {
            FXSystem.showBloodHit(enemy, attacker.comboStep || 1);
        }

        // Knockback leve do jogador para o inimigo
        if (!enemy.ignoreKnockback) {
            const dir = enemy.x >= attacker.sprite.x ? 1 : -1;
            enemy.body.setVelocityX(dir * COOP_CONFIG.knockbackInimigoVelocidade);
            enemy.isKnockedBack = true;
            this.scene.time.delayedCall(COOP_CONFIG.knockbackInimigoDuracaoMs, () => {
                if (!enemy.active) return;
                enemy.isKnockedBack = false;
                this._manterInimigoNaAltura(enemy);
            });
        }

        this._aplicarShake(80, COOP_CONFIG.screenShakeIntensity);

        // Número de dano flutuante
        this._criarDamageNumber(enemy.x, enemy.y - 40, dano, attackerColor);

        this._atualizarEnemyHPBar(enemy);

        if (enemy.hpBarGlow) {
            enemy.hpBarGlow.setVisible(true);
            this.scene.tweens.add({
                targets: enemy.hpBarGlow,
                alpha: 0,
                duration: 300,
                ease: 'Power2'
            });
        }

        if (enemy.health <= 0) {
            this._matarInimigo(enemy);
        }
    }

    _aplicarHitStop(duration, inimigos = []) {
        if (this.hitstopAtivo) return;
        const apenasVisual = inimigos.length > 0 && inimigos.every(enemy => enemy && enemy.visualOnlyHitFreeze);
        this.hitstopAtivo = true;

        if (!apenasVisual && this.scene.physics.pause) this.scene.physics.pause();
        this.players.forEach(p => p.sprite.anims && p.sprite.anims.pause && p.sprite.anims.pause());
        inimigos.forEach(enemy => {
            if (enemy && enemy.active && enemy.anims && enemy.anims.pause) enemy.anims.pause();
        });

        this.scene.time.delayedCall(duration, () => {
            if (coopEstado.jogoFinalizado || coopEstado.shopAtivo) {
                this.hitstopAtivo = false;
                return;
            }
            if (!apenasVisual && this.scene.physics.resume) this.scene.physics.resume();
            this.players.forEach(p => p.sprite.anims && p.sprite.anims.resume && p.sprite.anims.resume());
            inimigos.forEach(enemy => {
                if (enemy && enemy.active && enemy.anims && enemy.anims.resume) enemy.anims.resume();
            });
            this.hitstopAtivo = false;
        });
    }

    _criarDamageNumber(x, y, dano, cor) {
        const text = this.scene.add.text(x, y, dano.toString(), estiloTextoCoop({
            fontSize: '18px',
            fontFamily: 'Courier New'
        })).setOrigin(0.5).setDepth(100);

        this.damageNumbers.push({
            text: text,
            elapsed: 0,
            startX: x,
            startY: y
        });
    }

    _criarParticulasHit(x, y, cor) {
        if (!this.scene.fx_poeira_particles) return;

        const emitter = this.scene.add.particles(x, y, 'fx_poeira', {
            x: { min: -20, max: 20 },
            y: { min: -30, max: 10 },
            lifespan: 400,
            speed: { min: 80, max: 200 },
            scale: { start: 0.6, end: 0 },
            alpha: { start: 0.9, end: 0 },
            quantity: 8,
            blendMode: 'ADD',
            tint: [cor, 0xffffff, cor]
        });
        this.scene.time.delayedCall(400, () => emitter.destroy());
    }

    _matarInimigo(enemy) {
        enemy.isDying = true;
        enemy.body.setVelocity(0, 0);
        enemy.body.enable = false;

        const soulsValue = enemy.soulsValue || 0;

        const corMorte = enemy.enemyType === 'minotauro' ? 0xff6644 : 
                         enemy.enemyType === 'arqueiro' ? 0xffaa44 : 0x66aaff;
        this._criarParticulasMorte(enemy.x, enemy.y, corMorte);

        // Almas voando até o contador HUD
        this._criarDeathSouls(enemy.x, enemy.y, soulsValue, corMorte);

        this._aplicarShake(enemy.enemyType === 'minotauro' ? 120 : 80,
            enemy.enemyType === 'minotauro' ? 0.0045 : COOP_CONFIG.screenShakeIntensity);

        if (enemy.enemyType === 'minotauro' && enemy.animDead) {
            enemy.play(enemy.animDead);
            enemy.once('animationcomplete', (anim) => {
                if (anim.key === enemy.animDead) {
                    this._limparInimigo(enemy);
                }
            });
        } else {
            this.scene.tweens.add({
                targets: enemy,
                alpha: 0,
                duration: 400,
                ease: 'Power2',
                onComplete: () => this._limparInimigo(enemy)
            });
        }

        if (typeof FXSystem !== 'undefined') {
            FXSystem.showBloodDeath(enemy);
        }

        // NÃO adiciona almas aqui - elas serão adicionadas quando as partículas chegarem ao HUD
        // coopEstado.almasTotais += soulsValue;  // feito em _atualizarDeathSouls

        this._mostrarAlmasGanhas(enemy.x, enemy.y, soulsValue);

        coopEstado.inimigosRestantes = Math.max(0, coopEstado.inimigosRestantes - 1);
        coopEstado.inimigosVivos = Math.max(0, coopEstado.inimigosVivos - 1);

        this._atualizarHUD();
        this._atualizarHUDOnda();
        this._verificarFimOnda();
    }

    _criarDeathSouls(x, y, qtd, cor) {
        // Cria múltiplas partículas de alma que voam para o HUD
        const numParticles = Math.min(qtd / 5 + 1, 8); // max 8 partículas
        for (let i = 0; i < numParticles; i++) {
            const soulSprite = this.scene.add.circle(x, y, 6, 0xffffff, 0.9);
            soulSprite.setDepth(100);
            
            // Brilho pulsante
            this.scene.tweens.add({
                targets: soulSprite,
                alpha: { from: 1, to: 0.3 },
                scale: { from: 1, to: 1.5 },
                duration: 400,
                yoyo: true,
                repeat: -1,
                ease: 'Sine.easeInOut'
            });

            this.deathSoulParticles.push({
                sprite: soulSprite,
                elapsed: 0,
                startX: x,
                startY: y,
                value: Math.ceil(qtd / numParticles)
            });
        }
    }

    _criarParticulasMorte(x, y, cor) {
        if (!this.scene.fx_poeira_particles) return;

        const emitter = this.scene.add.particles(x, y, 'fx_poeira', {
            x: { min: -80, max: 80 },
            y: { min: -80, max: 30 },
            lifespan: 800,
            speed: { min: 100, max: 300 },
            scale: { start: 1.0, end: 0 },
            alpha: { start: 1, end: 0 },
            quantity: 20,
            blendMode: 'ADD',
            tint: [cor, 0xffffff, 0x444444]
        });
        this.scene.time.delayedCall(800, () => emitter.destroy());
    }

    _mostrarAlmasGanhas(x, y, qtd) {
        if (!this.opts.hud) return;

        const text = this.scene.add.text(x, y - 50, `+${qtd} ALMAS`, estiloTextoCoop({
            fontSize: '16px',
            fontFamily: 'Courier New'
        })).setOrigin(0.5).setDepth(2000);

        this.scene.tweens.add({
            targets: text,
            y: y - 80,
            alpha: 0,
            duration: 900,
            ease: 'Power2',
            onComplete: () => text.destroy()
        });
    }

    _limparInimigo(enemy) {
        if (enemy.hpBar) { enemy.hpBar.destroy(); enemy.hpBar = null; }
        if (enemy.hpBarBg) { enemy.hpBarBg.destroy(); enemy.hpBarBg = null; }
        if (enemy.hpBarGlow) { enemy.hpBarGlow.destroy(); enemy.hpBarGlow = null; }
        enemy.destroy();
    }

    _atualizarEnemyHPBar(enemy) {
        if (!enemy.hpBar || !enemy.hpBarBg) return;

        const pct = Phaser.Math.Clamp(enemy.health / enemy.maxHealth, 0, 1);
        const barWidth = enemy.hpBarWidth || 54;
        const barX = enemy.x - barWidth / 2 + 1;

        enemy.hpBar.setSize((barWidth - 2) * pct, 4);
        enemy.hpBar.setPosition(barX, enemy.y + (enemy.hpBarOffsetY || -70));
        enemy.hpBarBg.setPosition(enemy.x, enemy.y + (enemy.hpBarOffsetY || -70));
        enemy.hpBar.setFillStyle(0xffffff, 0.85);

        enemy.hpBar.setVisible(true);
        enemy.hpBarBg.setVisible(true);
    }

    // =========================
    // DANO AO JOGADOR
    // =========================
    _aplicarDanoJogador(playerData, dano, source) {
        if (playerData.revivendo || playerData.vida <= 0) return;
        if (playerData.isDodging) return;

        if (playerData.isDefending) {
            if (playerData.stamina <= 0) this._desativarDefesa(playerData);
            return;
        }

        const agora = this.scene.time.now;
        if (playerData.counterWindow > agora) {
            playerData.counterWindow = 0;
            playerData.counterAttackAte = agora + COOP_CONFIG.contraAtaqueDuracaoMs;
            playerData.stamina = Math.min(playerData.maxStamina, playerData.stamina + 35);
            this._aplicarShake(120, COOP_CONFIG.screenShakeIntensity);
            this._atualizarHUD();
            return;
        }

        playerData.vida = Math.max(0, playerData.vida - dano);

        // Sem knockback de inimigo para jogador: o dano é apenas visual.
        playerData.sprite.setTint(0xff6666);
        this.scene.time.delayedCall(500, () => {
            if (playerData.sprite.active) playerData.sprite.clearTint();
        });

        if (playerData.vida <= 0) {
            this._derrubarJogador(playerData);
        }

        this._atualizarHUD();
    }

    _derrubarJogador(playerData) {
        if (!playerData.vivo || playerData.revivendo) return;

        const podeReviver = playerData.vidasRestantes > 0;
        if (podeReviver) playerData.vidasRestantes -= 1;
        playerData.podeReviver = podeReviver;

        playerData.vivo = false;
        playerData.vida = 0;
        playerData.isAttacking = false;
        playerData.isDodging = false;
        playerData.isDefending = false;
        playerData.comboQueued = false;
        playerData.jumpCount = 0;
        if (playerData.comboResetTimer) playerData.comboResetTimer.destroy();
        playerData.sprite.setTint(0x660000);
        if (playerData.sprite.anims.pause) playerData.sprite.anims.pause();
        if (playerData.sprite.body.setVelocity) playerData.sprite.body.setVelocity(0, 0);
        playerData.sprite.body.enable = false;

        if (playerData.index === 1) {
            this.estadoMouse.ataquePendente = false;
            this.estadoMouse.defesa = false;
            this._consumirAcaoMouse();
        }

        if (podeReviver) this._iniciarRevive(playerData.index);

        if (this._onPlayerDown) {
            this._onPlayerDown(playerData.index, 0);
        }

        // Se o parceiro está caído esperando revive, a derrota é imediata,
        // mesmo com vidas restantes.
        const todosCaidos = this.players.every(p => !p.vivo);
        if (todosCaidos) this._gameOver();
    }

    _iniciarRevive(playerIndex) {
        const playerData = this.players[playerIndex];
        if (!playerData || !playerData.podeReviver) return;

        playerData.revivendo = true;

        this._mostrarReviveUI(playerIndex);

        this.reviveTimers[playerIndex] = this.scene.time.delayedCall(
            COOP_CONFIG.reviveEsperaMs,
            () => {
                if (coopEstado.jogoFinalizado || !playerData.revivendo) return;
                const outroVivo = this.players.some((p, i) => i !== playerIndex && p.vivo);
                if (!outroVivo) {
                    this._gameOver();
                    return;
                }
                this._reviverJogador(playerIndex);
            }
        );
    }

    _mostrarReviveUI(playerIndex) {
        const playerData = this.players[playerIndex];
        if (!playerData) return;

        const reviveText = this.scene.add.text(
            playerData.sprite.x,
            playerData.sprite.y - 100,
            `CAÍDO\nREVIVE EM ${COOP_CONFIG.reviveEsperaMs / 1000}s`,
            estiloTextoCoop({
                fontSize: '16px',
                fontFamily: 'Courier New',
                align: 'center'
            })
        ).setOrigin(0.5).setDepth(100);

        playerData.reviveText = reviveText;
    }

    _reviverJogador(playerIndex) {
        const playerData = this.players[playerIndex];
        if (!playerData || playerData.vivo || !playerData.podeReviver) return;

        if (this.reviveTimers[playerIndex]) {
            this.reviveTimers[playerIndex].destroy();
            this.reviveTimers[playerIndex] = null;
        }
        if (playerData.reviveText) playerData.reviveText.destroy();
        playerData.reviveText = null;

        playerData.vivo = true;
        playerData.vida = playerData.vidaMaxima || COOP_CONFIG.vidaMaxima;
        playerData.revivendo = false;
        playerData.isAttacking = false;
        playerData.isDodging = false;
        playerData.isDefending = false;
        playerData.comboStep = 0;
        playerData.comboQueued = false;
        playerData.jumpCount = 0;
        playerData.counterWindow = 0;
        playerData.counterAttackAte = 0;
        playerData.stamina = Math.min(playerData.maxStamina, Math.max(playerData.stamina, 30));
        playerData.sprite.clearTint();
        if (playerData.sprite.anims.resume) playerData.sprite.anims.resume();
        playerData.sprite.body.enable = true;
        playerData.sprite.setPosition(
            (this.cameraTarget ? this.cameraTarget.x : COOP_CONFIG.mapaLargura / 2) + (playerIndex === 0 ? -50 : 50),
            this._centroNoChao(COOP_CONFIG.jogador)
        );
        playerData.sprite.play('idle');

        this._atualizarHUD();
        if (this._onPlayerRevive) {
            this._onPlayerRevive(playerIndex);
        }
    }

    _gameOver() {
        if (coopEstado.jogoFinalizado) return;
        coopEstado.jogoFinalizado = true;
        coopEstado.vitoria = false;

        this.hitstopAtivo = false;
        if (this.scene.physics && this.scene.physics.resume) this.scene.physics.resume();
        this.players.forEach(p => {
            if (p.sprite.anims && p.sprite.anims.resume) p.sprite.anims.resume();
        });

        if (this.waveTimer) this.waveTimer.destroy();
        Object.values(this.reviveTimers).forEach(t => t?.destroy());

        if (coopEstado.waveCountdownText) {
            coopEstado.waveCountdownText.destroy();
            coopEstado.waveCountdownText = null;
        }

        this._registrarRecorde();

        if (this._onGameOver) {
            this._onGameOver(coopEstado.melhorOnda, coopEstado.almasTotais);
        }
    }

    // =========================
    // UPDATE LOOP
    // =========================
    update(delta) {
        if (!coopEstado.ativo || coopEstado.jogoFinalizado) return;

        this._atualizarEstadoMouse();

        // Loja aberta: pausar gameplay, processar input da loja
        if (coopEstado.shopAtivo) {
            this._atualizarShop(delta);
            return;
        }

        this._atualizarCameraTarget();
        this._atualizarDetalhesVisuais();

        this.players.forEach((p, i) => {
            if (!p.sprite.active) return;
            this._atualizarJogador(p, i, delta);
        });

        this._aplicarTether();
        this._atualizarCameraTarget();

        this._atualizarInimigos(delta);
        this._atualizarProjeteis(delta);
        this._atualizarDamageNumbers(delta);
        this._atualizarDeathSouls(delta);
        this._atualizarHUD();
    }

    _aplicarTether() {
        if (!coopEstado.tetherAtivo) return;
        const p1 = this.players[0];
        const p2 = this.players[1];
        if (!p1.vivo || !p2.vivo || !p1.sprite.active || !p2.sprite.active) return;

        const distX = p2.sprite.x - p1.sprite.x;
        const distY = p2.sprite.y - p1.sprite.y;
        const dist = Math.sqrt(distX * distX + distY * distY);
        
        const maxDist = this.scene.cameras.main.width * COOP_CONFIG.maxDistanciaTela + COOP_CONFIG.tetherFolga;
        
        if (dist > maxDist) {
            const forca = COOP_CONFIG.tetherForca;
            const dirX = distX / dist;
            const dirY = distY / dist;

            p1.sprite.body.setVelocityX(p1.sprite.body.velocity.x + dirX * forca);
            if (dirY > 0) p1.sprite.body.setVelocityY(p1.sprite.body.velocity.y + dirY * forca);
            p2.sprite.body.setVelocityX(p2.sprite.body.velocity.x - dirX * forca);
            if (dirY < 0) p2.sprite.body.setVelocityY(p2.sprite.body.velocity.y - dirY * forca);

            this._mostrarTetherVisual(p1.sprite, p2.sprite, dist, maxDist);
        } else {
            if (this.tetherLine) this.tetherLine.clear();
        }
    }

    _atualizarDetalhesVisuais() {
        this.players.forEach(p => {
            if (p.sprite.active && p.sprite.detalheVisual) {
                this._desenharDetalheVisual(p.sprite);
            }
        });
    }

    _mostrarTetherVisual(sprite1, sprite2, dist, maxDist) {
        // Linha tracejada entre jogadores quando tether ativo
        if (!this.tetherLine) {
            this.tetherLine = this.scene.add.graphics();
            this.tetherLine.setDepth(5);
        }
        
        const pct = Math.min(dist / maxDist, 1);
        const alpha = Phaser.Math.Clamp((pct - 0.7) / 0.3, 0, 1);
        
        this.tetherLine.clear();
        if (alpha > 0) {
            this.tetherLine.lineStyle(2, 0xffcc00, alpha * 0.5);
            this.tetherLine.beginPath();
            this.tetherLine.moveTo(sprite1.x, sprite1.y);
            this.tetherLine.lineTo(sprite2.x, sprite2.y);
            this.tetherLine.strokePath();
        }
    }

    _atualizarDamageNumbers(delta) {
        for (let i = this.damageNumbers.length - 1; i >= 0; i--) {
            const dn = this.damageNumbers[i];
            dn.elapsed += delta;
            const pct = dn.elapsed / COOP_CONFIG.damageNumberDuration;
            
            if (pct >= 1) {
                dn.text.destroy();
                this.damageNumbers.splice(i, 1);
            } else {
                dn.text.y -= 0.5 * delta / 16; // sobe
                dn.text.setAlpha(1 - pct);
                dn.text.setScale(1 + pct * 0.5);
            }
        }
    }

    _atualizarDeathSouls(delta) {
        for (let i = this.deathSoulParticles.length - 1; i >= 0; i--) {
            const soul = this.deathSoulParticles[i];
            soul.elapsed += delta;
            const pct = soul.elapsed / COOP_CONFIG.deathSoulsFlyDuration;
            
            if (pct >= 1) {
                soul.sprite.destroy();
                this.deathSoulParticles.splice(i, 1);
                
                // Adiciona almas ao total quando chega no HUD
                coopEstado.almasTotais += soul.value;
                if (this.opts.hud && typeof this.opts.hud.atualizarAlmas === 'function') {
                    this.opts.hud.atualizarAlmas(coopEstado.almasTotais);
                }
            } else {
                // Voa em curva para o canto do HUD (topo direito)
                const cam = this.scene.cameras.main;
                const targetX = cam.scrollX + cam.width - 100;
                const targetY = cam.scrollY + 60;
                
                const ease = pct * pct; // ease in
                soul.sprite.x = Phaser.Math.Linear(soul.startX, targetX, ease);
                soul.sprite.y = Phaser.Math.Linear(soul.startY, targetY, ease) - Math.sin(pct * Math.PI) * 50;
                soul.sprite.setScale(1 - pct * 0.5);
                soul.sprite.setAlpha(1 - pct);
            }
        }
    }

    _atualizarCameraTarget() {
        const vivos = this.players.filter(p => p.vivo && p.sprite.active);
        if (vivos.length === 0) return;

        if (vivos.length === 1) {
            this.cameraTarget.setPosition(vivos[0].sprite.x, vivos[0].sprite.y);
        } else {
            const midX = (vivos[0].sprite.x + vivos[1].sprite.x) / 2;
            const midY = (vivos[0].sprite.y + vivos[1].sprite.y) / 2;
            this.cameraTarget.setPosition(midX, midY);
        }
    }

    _estaNoChao(sprite) {
        const corpo = sprite && sprite.body;
        if (!corpo) return false;
        if (corpo.blocked && corpo.blocked.down) return true;
        if (corpo.touching && corpo.touching.down) return true;
        if (typeof corpo.onFloor === 'function') return corpo.onFloor();
        return false;
    }

    _atualizarJogador(playerData, index, delta) {
        const sprite = playerData.sprite;
        const teclas = playerData.keyObjects;
        const usaMouse = index === 1;

        if (playerData.revivendo || playerData.vida <= 0) {
            if (usaMouse) {
                this.estadoMouse.ataquePendente = false;
                this._consumirAcaoMouse();
            }
            return;
        }

        const acaoMouse = usaMouse ? this._consumirAcaoMouse() : null;
        const noChao = this._estaNoChao(sprite);
        let moveX = 0;
        if (teclas.esquerda.isDown) moveX = -1;
        if (teclas.direita.isDown) moveX = 1;

        const correndo = !!teclas.corrida && teclas.corrida.isDown && playerData.stamina > 10 &&
                         !playerData.isAttacking && !playerData.isDodging && !playerData.isDefending;
        const baseSpeed = correndo ? COOP_CONFIG.velocidadeCorrida : COOP_CONFIG.velocidadeCaminhada;
        const speed = baseSpeed + (playerData.speedBonus || 0);

        if (moveX !== 0 && !playerData.isAttacking && !playerData.isDodging && !playerData.isDefending) {
            sprite.body.setVelocityX(moveX * speed);
            sprite.setFlipX(moveX < 0);
            if (noChao) sprite.play(correndo ? 'run' : 'walk', true);
        } else {
            sprite.body.setVelocityX(0);
            if (noChao && !playerData.isAttacking && !playerData.isDodging && !playerData.isDefending) {
                sprite.play('idle', true);
            }
        }

        if (correndo && moveX !== 0) {
            playerData.stamina = Math.max(0, playerData.stamina - COOP_CONFIG.drenoStaminaCorrida * delta / 1000);
            if (playerData.stamina <= 10) playerData.isExhausted = true;
        } else if (!playerData.isDefending) {
            playerData.stamina = Math.min(playerData.maxStamina, playerData.stamina + COOP_CONFIG.regeneracaoStamina * delta / 1000);
            if (playerData.isExhausted && playerData.stamina >= 20) playerData.isExhausted = false;
        }

        let pulou = false;
        if (this._justDownTecla(teclas.pular)) {
            const custo = playerData.jumpCount === 1 ? COOP_CONFIG.puloDuploCustoStamina : 0;
            const podePular = playerData.jumpCount < playerData.maxJumps &&
                              (noChao || playerData.jumpCount > 0) &&
                              playerData.stamina >= custo;
            if (podePular) {
                if (playerData.jumpCount === 1) playerData.stamina -= custo;
                sprite.body.setVelocityY(COOP_CONFIG.puloForca);
                playerData.jumpCount++;
                sprite.play(playerData.jumpCount === 2 ? 'jump2_subindo' : 'jump_subindo');
                pulou = true;
            }
        }

        if (!pulou && noChao) playerData.jumpCount = 0;

        if (!noChao && !playerData.isAttacking && !playerData.isDodging) {
            const velY = sprite.body.velocity.y;
            sprite.play(playerData.jumpCount === 2
                ? (velY < 0 ? 'jump2_subindo' : 'jump2_caindo')
                : (velY < 0 ? 'jump_subindo' : 'jump_caindo'));
        }

        if (this._justDownTecla(teclas.esquiva)) this._executarEsquiva(playerData);

        const defendendo = (!!teclas.defesa && teclas.defesa.isDown) || (usaMouse && this.estadoMouse.defesa);
        if (defendendo && playerData.stamina > 0) {
            this._ativarDefesa(playerData);
            playerData.stamina = Math.max(0, playerData.stamina - COOP_CONFIG.defesaCustoStaminaPorSegundo * delta / 1000);
        } else {
            this._desativarDefesa(playerData);
        }

        const ataquePressionado = this._justDownTecla(teclas.ataque) ||
            (usaMouse && this._consumirAtaqueMouse());
        if (ataquePressionado) {
            if (playerData.isAttacking) {
                playerData.comboQueued = true;
            } else {
                this._executarAtaque(playerData, index);
            }
        }

        if (this._justDownTecla(teclas.item) || (acaoMouse && acaoMouse.item)) {
            this.usarItemJogador(index);
        }
        if (this._justDownTecla(teclas.slot1)) this.selecionarItemJogador(index, 1);
        if (this._justDownTecla(teclas.slot2)) this.selecionarItemJogador(index, 2);
        if (this._justDownTecla(teclas.slot3)) this.selecionarItemJogador(index, 3);
        if (acaoMouse && acaoMouse.slotDelta) {
            this.ciclarItemJogador(index, acaoMouse.slotDelta > 0 ? 1 : -1);
        }

        this._atualizarFuria(playerData);
    }

    _atualizarFuria(playerData) {
        const maximo = playerData.vidaMaxima || COOP_CONFIG.vidaMaxima;
        const deveAtivar = playerData.vida > 0 && playerData.vida / maximo <= COOP_CONFIG.furiaLimiar;
        playerData.furiaAtiva = deveAtivar;
    }

    _executarEsquiva(playerData) {
        const agora = this.scene.time.now;
        if (playerData.isDodging || agora < playerData.dodgeReadyAt || playerData.stamina < COOP_CONFIG.esquivaCustoStamina) return;

        if (playerData.isAttacking) {
            playerData.isAttacking = false;
            playerData.comboQueued = false;
            playerData.comboStep = 0;
        }

        playerData.isDodging = true;
        playerData.dodgeReadyAt = agora + COOP_CONFIG.esquivaCooldownMs;
        playerData.stamina -= COOP_CONFIG.esquivaCustoStamina;
        playerData.counterWindow = agora + COOP_CONFIG.esquivaJanelaPerfeitaMs;

        const dir = playerData.sprite.flipX ? 1 : -1;
        playerData.sprite.body.setVelocityX(dir * COOP_CONFIG.esquivaVelocidade);
        playerData.sprite.setTint(0xffcc44);

        this.scene.time.delayedCall(COOP_CONFIG.esquivaDuracaoMs, () => {
            playerData.isDodging = false;
            playerData.sprite.clearTint();
            playerData.sprite.body.setVelocityX(0);
        });
    }

    _ativarDefesa(playerData) {
        if (playerData.isDefending || playerData.stamina <= 0 || playerData.isAttacking) return;

        playerData.isDefending = true;
        playerData.sprite.play('defesa_hold', true);
        playerData.sprite.body.setVelocityX(0);
    }

    _desativarDefesa(playerData) {
        if (!playerData.isDefending) return;

        playerData.isDefending = false;
        playerData.sprite.play('defesa_release');
        playerData.sprite.once('animationcomplete-defesa_release', () => {
            if (playerData.sprite.body.blocked.down) playerData.sprite.play('idle', true);
        });
    }

    _executarAtaque(playerData, index) {
        if (playerData.isAttacking || playerData.isDodging || playerData.isDefending) return;

        playerData.isAttacking = true;
        playerData.comboStep = (playerData.comboStep % 3) + 1;
        playerData.comboQueued = false;
        playerData.swingId++;
        playerData.hitIds = {};

        const golpe = COOP_COMBO_DATA[playerData.comboStep];
        const swingId = playerData.swingId;
        playerData.sprite.play(golpe.animKey, true);

        const msPorFrame = 1000 / (golpe.frameRate || 12);
        golpe.impactFrames.forEach(frame => {
            this.scene.time.delayedCall(frame * msPorFrame, () => {
                if (!playerData.isAttacking || playerData.swingId !== swingId) return;
                this._aplicarImpactoCombo(playerData, golpe, frame);
            });
        });

        const duracaoEstimada = golpe.impactFrames[golpe.impactFrames.length - 1] * msPorFrame + 120;
        this.scene.time.delayedCall(duracaoEstimada, () => this._finalizarGolpeCombo(playerData));
    }

    _aplicarImpactoCombo(playerData, golpe, frameIndex) {
        const agora = this.scene.time.now;
        let multiplicador = 1;
        if (playerData.furiaAtiva) multiplicador *= COOP_CONFIG.furiaMultiplicador;
        if (playerData.counterAttackAte > agora) {
            multiplicador *= COOP_CONFIG.contraAtaqueMultiplicador;
            playerData.counterAttackAte = 0;
        }
        const dano = Math.round(playerData.danoBase * multiplicador);

        const direcaoFrente = playerData.sprite.flipX ? -1 : 1;
        const traseiro = golpe.rearImpactFrames.includes(frameIndex);
        const direcao = traseiro ? -direcaoFrente : direcaoFrente;
        const hitbox = {
            x: playerData.sprite.x + direcao * 85,
            y: playerData.sprite.y,
            origemX: playerData.sprite.x,
            origemY: playerData.sprite.y,
            direcao,
            range: golpe.range,
            reachY: golpe.reachY
        };

        this._destruirProjeteisComHitbox(hitbox);
        const atingidos = this.registrarAtaqueJogador(playerData.index, dano, hitbox, playerData.hitIds);

        if (this.scene.sound && this.scene.sound.play) {
            const volume = 0.5 * (typeof AudioManager !== 'undefined' && AudioManager.getCategoryVolume
                ? AudioManager.getCategoryVolume('sfx') : 1);
            this.scene.sound.play('sfx_espada', { volume, rate: 0.95 + Math.random() * 0.08 });
        }

        this._criarEfeitoCorte(hitbox.x, hitbox.y, golpe.corte, direcao);

        if (atingidos > 0) {
            this._aplicarShake(80, COOP_CONFIG.screenShakeIntensity);
            this._aplicarHitStop(golpe.hitstop);
        }
    }

    _criarEfeitoCorte(x, y, tipo, direcao) {
        if (!this.scene.add || !this.scene.add.graphics) return;
        const g = this.scene.add.graphics();
        g.setDepth(50);
        g.lineStyle(3, 0xd4c4a0, 0.9);
        g.beginPath();
        if (tipo === 'horizontal') {
            g.moveTo(x - direcao * 40, y - 10);
            g.lineTo(x + direcao * 40, y + 10);
        } else {
            g.moveTo(x - 8, y - 45);
            g.lineTo(x + 8, y + 45);
        }
        g.strokePath();
        this.scene.time.delayedCall(120, () => g.destroy());
    }

    _finalizarGolpeCombo(playerData) {
        if (!playerData.isAttacking) return;

        if (playerData.comboQueued && playerData.comboStep < 3) {
            playerData.isAttacking = false;
            playerData.comboQueued = false;
            this._executarAtaque(playerData, playerData.index);
            return;
        }

        playerData.isAttacking = false;
        playerData.comboQueued = false;
        playerData.hitIds = {};
        if (playerData.comboResetTimer) playerData.comboResetTimer.destroy();
        playerData.comboResetTimer = this.scene.time.delayedCall(COOP_CONFIG.comboJanelaMs, () => {
            playerData.comboStep = 0;
        });
        if (playerData.sprite.body.blocked.down) playerData.sprite.play('idle', true);
    }

    _manterInimigoNaAltura(enemy) {
        if (!enemy || !enemy.body || !enemy.body.setVelocityY) return;
        const y = Number.isFinite(enemy.spawnY)
            ? enemy.spawnY
            : this._centroNoChao(COOP_CONFIG[enemy.enemyType]);
        if (enemy.body.setAllowGravity) enemy.body.setAllowGravity(false);
        enemy.body.setVelocityY(0);
        enemy.setPosition(enemy.x, y);
    }

    _atualizarInimigos(delta) {
        if (!this.enemyGroup) return;

        const cam = this.scene.cameras.main;
        const minX = cam.scrollX - COOP_CONFIG.cullingMargem;
        const maxX = cam.scrollX + cam.width + COOP_CONFIG.cullingMargem;

        this.enemyGroup.children.iterate((enemy) => {
            if (!enemy || !enemy.active || enemy.isDying) return;

            const visivel = enemy.x >= minX && enemy.x <= maxX;
            if (enemy.hpBar) enemy.hpBar.setVisible(visivel);
            if (enemy.hpBarBg) enemy.hpBarBg.setVisible(visivel);
            if (enemy.hpBarGlow) enemy.hpBarGlow.setVisible(visivel && enemy.health < enemy.maxHealth);

            if (!visivel) {
                if (!enemy.isKnockedBack) enemy.body.setVelocityX(0);
                this._manterInimigoNaAltura(enemy);
                this._atualizarEnemyHPBar(enemy);
                return;
            }

            // Knockback do jogador tem prioridade sobre a IA.
            if (enemy.isKnockedBack) {
                this._manterInimigoNaAltura(enemy);
                this._atualizarEnemyHPBar(enemy);
                return;
            }

            const alvo = this._alvoMaisProximo(enemy.x);

            try {
                if (!alvo) return;

            const distX = alvo.sprite.x - enemy.x;
            const distAbs = Math.abs(distX);
            const distY = Math.abs(alvo.sprite.y - enemy.y);
            const noAlcanceAtaque = distAbs < (enemy.attackRange || 120) && distY < (enemy.attackRangeY || 120);
            const agora = this.scene.time.now;

            if (enemy.iaEstado === 'perseguicao' || enemy.iaEstado === 'patrulha') {
                if (noAlcanceAtaque) {
                    enemy.iaEstado = 'ataque';
                } else {
                    const dir = distX > 0 ? 1 : -1;
                    const mult = enemy.chaseSpeedMultiplier || 1.3;
                    enemy.body.setVelocityX(enemy.speed * mult * dir);
                    this._virarInimigoPara(enemy, alvo.sprite.x);
                    if (enemy.animWalk) enemy.play(enemy.animWalk, true);
                }
            } else if (enemy.iaEstado === 'ataque') {
                enemy.body.setVelocityX(0);
                this._virarInimigoPara(enemy, alvo.sprite.x);

                if (!noAlcanceAtaque) {
                    enemy.iaEstado = 'perseguicao';
                    enemy.attackReadyAt = 0;
                    return;
                }

                if (enemy.isAttacking) return;

                if (agora < enemy.attackReadyAt) {
                    if (enemy.animIdle) enemy.play(enemy.animIdle, true);
                    return;
                }

                enemy.isAttacking = true;
                enemy.attackHasHit = false;
                enemy.attackReadyAt = agora + Phaser.Math.Between(
                    enemy.attackDelayMin || 1200,
                    enemy.attackDelayMax || 2400
                );

                if (enemy.enemyType === 'fantasma') {
                    enemy.play(enemy.animAttack);
                    this.scene.time.delayedCall(enemy.attackAnimDuration || 500, () => {
                        if (!enemy.active || enemy.isDying) return;
                        if (distAbs < enemy.attackRange && distY < enemy.attackRangeY) {
                            this._aplicarDanoJogador(alvo, enemy.damage, enemy);
                        }
                    });
                    this.scene.time.delayedCall(enemy.attackAnimDuration || 500, () => this._finalizarAtaqueInimigo(enemy));
                } else if (enemy.enemyType === 'arqueiro') {
                    enemy.play(enemy.animAttack);
                    this._dispararProjetilArqueiro(enemy);
                    this.scene.time.delayedCall(enemy.attackAnimDuration || 600, () => this._finalizarAtaqueInimigo(enemy));
                } else if (enemy.animAttack) {
                    enemy.play(enemy.animAttack);
                    this.scene.time.delayedCall(enemy.attackAnimDuration || 1250, () => this._finalizarAtaqueInimigo(enemy));
                }
            }
            } finally {
                // Clamp incondicional: cobre ataque, cooldown, sem alvo e knockback.
                this._manterInimigoNaAltura(enemy);
                this._atualizarEnemyHPBar(enemy);
            }
        });
    }

    _dispararProjetilArqueiro(enemy) {
        const alvoVivo = this._alvoMaisProximo(enemy.x);
        if (!alvoVivo) return null;

        const lado = alvoVivo.sprite.x < enemy.x ? -1 : 1;
        const origemX = enemy.x + lado * 40;
        const origemY = enemy.y - 20;
        const proj = this.scene.add.sprite(origemX, origemY, enemy.projectileKey);
        proj.setScale(enemy.projectileScale);
        proj.setDepth(12);
        proj.enemySource = enemy;
        proj.damage = enemy.damage;
        proj.setFlipX(false);

        const dx = alvoVivo.sprite.x - origemX;
        const dy = alvoVivo.sprite.y - origemY;
        const distancia = Math.hypot(dx, dy) || 1;
        const velocidade = enemy.projectileSpeed || COOP_CONFIG.velocidadeProjetilArqueiro;

        this.scene.physics.add.existing(proj);
        proj.body.setAllowGravity(false);
        proj.body.setImmovable(true);
        proj.body.setSize(24, 12);
        proj.body.setOffset(4, 4);
        proj.body.setVelocity((dx / distancia) * velocidade, (dy / distancia) * velocidade);
        if (proj.setRotation) proj.setRotation(Math.atan2(dy, dx));

        // Overlap com jogadores
        this.players.forEach(p => {
            if (p.sprite.active) {
                this.scene.physics.add.overlap(p.sprite, proj, () => {
                    if (p.vivo) {
                        this._aplicarDanoJogador(p, proj.damage, enemy);
                    }
                    proj.destroy();
                });
            }
        });

        // Auto-destrói após distância
        this.scene.time.delayedCall(4000, () => {
            if (proj.active) proj.destroy();
        });

        this.projectileGroup.add(proj);
        return proj;
    }

    _destruirProjeteisComHitbox(hitbox) {
        if (!this.projectileGroup || !hitbox) return 0;

        const origemX = hitbox.origemX !== undefined ? hitbox.origemX : hitbox.x - (hitbox.direcao || 1) * 85;
        const origemY = hitbox.origemY !== undefined ? hitbox.origemY : hitbox.y;
        const direcao = hitbox.direcao || 1;
        const alcanceX = hitbox.range || hitbox.width || 150;
        const alcanceY = hitbox.reachY || hitbox.height || 70;
        let destruidos = 0;

        this.projectileGroup.children.iterate((proj) => {
            if (!proj || !proj.active) return;
            const distX = Math.abs(proj.x - origemX);
            const distY = Math.abs(proj.y - origemY);
            const naFrente = direcao === 1 ? proj.x >= origemX : proj.x <= origemX;
            if (naFrente && distX <= alcanceX && distY <= alcanceY) {
                proj.destroy();
                destruidos++;
            }
        });

        return destruidos;
    }

    _atualizarProjeteis(delta) {
        if (!this.projectileGroup) return;

        const cam = this.scene.cameras.main;
        const margem = COOP_CONFIG.projUtilMargemCulling;
        this.projectileGroup.children.iterate((proj) => {
            if (!proj || !proj.active) return;

            // Culling horizontal e vertical: o tiro agora também tem velocidade Y.
            if (proj.x < cam.scrollX - margem || proj.x > cam.scrollX + cam.width + margem
                || proj.y < cam.scrollY - margem || proj.y > cam.scrollY + cam.height + margem) {
                proj.destroy();
            }
        });
    }

    // =========================
    // INPUT HELPERS
    // =========================
    _isKeyDown(keyCode) {
        if (!this.scene.input.keyboard) return false;
        const key = this.scene.input.keyboard.addKey(keyCode);
        return key && key.isDown;
    }

    _justDownTecla(tecla) {
        if (!tecla) return false;
        if (tecla._justDown) {
            tecla._justDown = false;
            return true;
        }
        const teclas = tecla.keys || [tecla];
        return teclas.some(key => key && key !== tecla && Phaser.Input.Keyboard.JustDown(key));
    }

    _definirCorTexto(texto) {
        if (!texto) return;
        const estilo = estiloTextoCoop();
        if (typeof texto.setColor === 'function') texto.setColor(estilo.fill);
        else if (typeof texto.setFill === 'function') texto.setFill(estilo.fill);
        if (typeof texto.setStroke === 'function') texto.setStroke(estilo.stroke, estilo.strokeThickness);
    }

    // =========================
    // HUD
    // =========================
    _calcularVidaHorda() {
        let vidaAtual = 0;
        let vidaMaxima = 0;
        if (this.enemyGroup) {
            this.enemyGroup.children.iterate((enemy) => {
                if (enemy && enemy.active && !enemy.isDying) {
                    vidaAtual += enemy.health || 0;
                    vidaMaxima += enemy.maxHealth || 0;
                }
            });
        }
        return { atual: vidaAtual, maxima: vidaMaxima };
    }

    _atualizarHUD() {
        if (!this.opts.hud) return;

        const hud = this.opts.hud;
        const hordaVida = this._calcularVidaHorda();
        coopEstado.hordaVidaAtual = hordaVida.atual;
        coopEstado.hordaVidaMaxima = hordaVida.maxima;

        const maxParaBarra = coopEstado.hordaVidaMaximaOnda || hordaVida.maxima;

        if (typeof hud.atualizarHordaVida === 'function') {
            hud.atualizarHordaVida(hordaVida.atual, maxParaBarra);
        }

        this.players.forEach((p, i) => {
            if (typeof hud[`atualizarStaminaP${i+1}`] === 'function') {
                hud[`atualizarStaminaP${i+1}`](p.stamina, p.maxStamina);
            }
            if (typeof hud[`atualizarVidaP${i+1}`] === 'function') {
                hud[`atualizarVidaP${i+1}`](p.vida, p.vidaMaxima);
            }
        });

        if (typeof hud.atualizarVidasRestantes === 'function') {
            hud.atualizarVidasRestantes(
                this.players[0]?.vidasRestantes ?? 0,
                this.players[1]?.vidasRestantes ?? 0
            );
        }

        if (typeof hud.atualizarAlmas === 'function') {
            hud.atualizarAlmas(coopEstado.almasTotais);
        }
    }

    _atualizarHUDOnda() {
        if (this.opts.hud && typeof this.opts.hud.atualizarOnda === 'function') {
            this.opts.hud.atualizarOnda(coopEstado.ondaAtual, coopEstado.inimigosRestantes);
        }
    }

    // =========================
    // EFEITOS
    // =========================
    _efeitoSpawn(enemy, cor) {
        const baseScaleX = enemy.baseScaleX !== undefined ? enemy.baseScaleX : enemy.scaleX;
        const baseScaleY = enemy.baseScaleY !== undefined ? enemy.baseScaleY : enemy.scaleY;
        enemy.setAlpha(0);
        enemy.setScale(baseScaleX * 0.5, baseScaleY * 0.5);

        this.scene.tweens.add({
            targets: enemy,
            alpha: 1,
            scaleX: baseScaleX,
            scaleY: baseScaleY,
            duration: 400,
            ease: 'Back.easeOut'
        });

        if (this.scene.fx_poeira_particles) {
            const emitter = this.scene.add.particles(enemy.x, enemy.y, 'fx_poeira', {
                x: { min: -30, max: 30 },
                y: { min: -30, max: 30 },
                lifespan: 600,
                speed: { min: 50, max: 150 },
                scale: { start: 0.8, end: 0 },
                alpha: { start: 0.8, end: 0 },
                quantity: 12,
                blendMode: 'ADD',
                tint: [cor]
            });
            this.scene.time.delayedCall(600, () => emitter.destroy());
        }
    }

    // =========================
    // API PÚBLICA
    // =========================
    getEstado() {
        return {
            ...coopEstado,
            jogadores: this.players.map(p => ({ ...p }))
        };
    }

    getPlayer(index) {
        return this.players[index] ? { ...this.players[index] } : null;
    }

    adicionarAlmas(qtd) {
        coopEstado.almasTotais += qtd;
        this._atualizarHUD();
    }

    curarJogador(index, qtd) {
        const p = this.players[index];
        if (!p || !p.vivo) return;

        const vidaMax = p.vidaMaxima || COOP_CONFIG.vidaMaxima;
        p.vida = Math.min(vidaMax, p.vida + qtd);
        this._atualizarHUD();
    }

    destruir() {
        if (!this.isInitialized) return;
        coopEstado.ativo = false;

        if (this.waveTimer) this.waveTimer.destroy();
        if (this.spawnTimer) this.spawnTimer.destroy();
        Object.values(this.reviveTimers).forEach(t => t?.destroy());

        if (coopEstado.waveCountdownText) {
            coopEstado.waveCountdownText.destroy();
            coopEstado.waveCountdownText = null;
        }

        // Limpar shop
        if (this.shopUI) {
            this.shopUI.container.destroy();
            this.shopUI = null;
        }

        // Limpar tether line
        if (this.tetherLine) {
            this.tetherLine.destroy();
            this.tetherLine = null;
        }

        // Limpar damage numbers
        this.damageNumbers.forEach(dn => dn.text.destroy());
        this.damageNumbers = [];

        // Limpar death souls
        this.deathSoulParticles.forEach(s => s.sprite.destroy());
        this.deathSoulParticles = [];

        this.players.forEach(p => {
            if (p.comboResetTimer) p.comboResetTimer.destroy();
            Object.values(this.counterTimers[p.index] || {}).forEach(t => t.destroy());
            if (p.sprite && p.sprite.active) p.sprite.destroy();
            if (p.reviveText) p.reviveText.destroy();
        });

        this._mouseHandlers.forEach(({ evento, callback }) => {
            if (this.scene.input && typeof this.scene.input.off === 'function') {
                this.scene.input.off(evento, callback);
            }
        });
        this._mouseHandlers = [];
        this.estadoMouse = {
            ataquePendente: false,
            itemPendente: false,
            defesa: false,
            slotDelta: 0
        };
        this._mouseAnterior = { ataque: false, item: false };
        this.keyObjects = {};
        this.counterTimers = {};
        this.hitstopAtivo = false;
        if (this.scene.physics && this.scene.physics.resume) this.scene.physics.resume();

        if (this.cameraTarget) this.cameraTarget.destroy();

        this.enemyGroup?.clear(true, true);
        this.projectileGroup?.clear(true, true);
        this.isInitialized = false;
    }
}

// Exporta para uso global
window.CoopSurvivalSystem = CoopSurvivalSystem;
window.COOP_CONFIG = COOP_CONFIG;
window.COOP_COMBO_DATA = COOP_COMBO_DATA;
window.COOP_PLAYER_KEYS = COOP_PLAYER_KEYS;
window.COOP_PLAYER_KEY_ALIASES = COOP_PLAYER_KEY_ALIASES;
window.COOP_MOUSE_BUTTONS = COOP_MOUSE_BUTTONS;
window.COOP_ITEM_SLOTS = COOP_ITEM_SLOTS;
window.coopEstado = coopEstado;
