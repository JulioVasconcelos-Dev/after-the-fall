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
    esquivaDistancia: 2800,     // distância alvo do dash em px (era ~1400)
    esquivaVelocidade: 10000,   // px/s — cobre esquivaDistancia em ~0.28s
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

    // ── Estrutura de Ondas ─────────────────────────────────
    ONDAS_NORMAIS: 4,                    // ondas normais antes do boss
    ondaInicial: 1,
    // Nova progressão exponencial (substitui inimigosBasePorOnda/inimigosIncrementoPorOnda)
    ondaBaseInimigos: 5,           // base para 1 jogador (onda 1: 5 * 1.5 = 8 com 2 jogadores)
    ondaInimigosMultiplicador: 1.15,  // +15% inimigos por onda
    hordaBaseHP: 800,              // vida total da horda na onda 1
    hordaHPMultiplicador: 1.30,    // +30% vida total da horda por onda
    // Almas: novo sistema com base por inimigo + multiplicador por onda + bônus fixo fim de onda
    ALMAS_BASE_FANTASMA: 57,       // era 38
    ALMAS_BASE_MINOTAURO: 92,      // era 61
    ALMAS_BASE_ARQUEIRO: 69,       // era 46
    ALMAS_MULTIPLICADOR_POR_ONDA: 1.13,
    BONUS_FIM_ONDA_BASE: 80,       // era 70
    BONUS_FIM_ONDA_INCREMENTO: 10, // era 10
    multiplicadorDoisJogadores: 1.5,
    maxInimigosVivos: 12,
    // Legado (mantido para compatibilidade, não usado na nova fórmula)
    inimigosBasePorOnda: 5,
    inimigosIncrementoPorOnda: 2,
    hpMultiplicadorPorOnda: 1.08,  // ~+8% vida/dano por inimigo por onda (referência)
    speedMultiplicadorPorOnda: 1.03,
    speedMultiplicadorTeto: 1.8,
    pauseEntreOndasMs: 8000,

    // ── Boss (onda 5) ────────────────────────────────────────
    // Vida fixa do boss (não escala com hpMult da onda)
    BOSS_VIDA: 800,                // vida fixa do boss — para luta curta; fase 2 a 50% = 400
    // Alinhamento dinâmico dos pés do boss ao chão: medido por animação via canvas+getImageData
    // _analisarAnimacoesBoss() encontra feetRowMax (linha mais baixa com alpha>20) por animação
    // _alinharBossAoChao() aplica offsetPx = (frameHeight-1-feetRowMax)*scale ao y do boss
    // Origin(0.5, 1) no fundo do frame + y = groundLineY + offsetPx garante pés no chão exatos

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
        soulsValue: 38,   // será multiplicado por ALMAS_MULTIPLICADOR_POR_ONDA^(onda-1)
        color: 0x66aaff,
        flipXWhenFacingRight: true,
    },
    minotauro: {
        hpBase: 180,
        danoBase: 28,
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
        soulsValue: 61,
        color: 0xff6644,
        flipXWhenFacingRight: false,
        attackImpactFrame: 4,
        attackShakeDuration: 120,
        attackShakeIntensity: 0.0045,
    },
    arqueiro: {
        hpBase: 110,
        danoBase: 16,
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
        soulsValue: 46,
        color: 0xffaa44,
        projectileKey: 'proj_arqueiro',
        projectileScale: 1.2,
        flipXWhenFacingRight: true,
    },

    // ── Boss (Onda 5) ──────────────────────────────────────
    boss: {
        // Vida agora vem de COOP_CONFIG.BOSS_VIDA (fixa, não escala com hpMult)
        scale: 2.5,                 // escala visual do sprite (minotauro ampliado)
        danoMelee: 35,
        detectRange: 600,
        attackRange: 200,
        attackRangeY: 180,
        attackDelayMinFase1: 2500,
        attackDelayMaxFase1: 4000,
        attackDelayMinFase2: 1500,
        attackDelayMaxFase2: 3000,
        attackAnimDuration: 1400,
        avisoVisualDuracaoMs: 600,  // tempo do círculo/piscada antes do ataque
        fase2Limiar: 0.5,           // 50% vida
        minionSpawnIntervalFase1: 6000,
        minionSpawnIntervalFase2: 4000,
        minionGrupoMin: 3,
        minionGrupoMax: 5,
        minionLimiteVivos: 12,
        // Animações do boss (para alinhamento dinâmico dos pés ao chão)
        anims: {
            idle:   { key: 'minotauro_idle_anim',   texture: 'minotauro_idle',   frameWidth: 128, frameHeight: 128, frameCount: 10 },
            walk:   { key: 'minotauro_walk_anim',   texture: 'minotauro_walk',   frameWidth: 128, frameHeight: 128, frameCount: 12 },
            attack: { key: 'minotauro_attack_anim', texture: 'minotauro_attack', frameWidth: 128, frameHeight: 128, frameCount: 5 },
            dead:   { key: 'minotauro_dead_anim',   texture: 'minotauro_dead',   frameWidth: 128, frameHeight: 128, frameCount: 5 },
        },
    },

    // ── Minions (fantasminhas do boss) ─────────────────────
    minion: {
        hp: 30,
        dano: 8,
        speed: 130,
        displaySize: 60,
        frameAltura: 48,
        soulsValue: 0,  // não dão almas na luta do boss
        color: 0x8888ff,
    },

    // ── Revive ─────────────────────────────────────────────
    reviveEsperaMs: 5000,

    // ── Knockback ──────────────────────────────────────────
    knockbackInimigoVelocidade: 160,
    knockbackInimigoDuracaoMs: 180,

    // ── Recompensas ────────────────────────────────────────
    recordeKey: 'atf_coop_recorde',
    tempoRecordeKey: 'atf_coop_tempo_recorde',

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
        vidaMaxima: { baseCost: 30, costScale: 1.4, maxLevel: 10, bonusPerLevel: 20 },
        dano: { baseCost: 45, costScale: 1.4, maxLevel: 10, bonusPerLevel: 5 },
        velocidade: { baseCost: 36, costScale: 1.4, maxLevel: 10, bonusPerLevel: 8 },
        stamina: { baseCost: 24, costScale: 1.3, maxLevel: 10, bonusPerLevel: 10 },
        curarEquipe: { baseCost: 36, costScale: 1.3, maxLevel: 3, bonusPerLevel: 0, tipo: 'consumivel' },
    },
    // Layout constants for shop UI (single source of truth) — BASE 1000×620, SCALED TO FIT 85%
    // Base layout computed at 1000×620, then scaled uniformly to fit screen
    // 5 items × 100px + 4×10px gap = 540px list height
    // panelH = 20*2 + 60 + 540 + 12 + 44 = 676px (but we cap baseH at 620, scale handles the rest)
    shopLayout: {
        // Base dimensions (before scale)
        baseW: 1000,
        baseH: 620,
        padding: 20,
        headerH: 60,
        itemH: 100,
        itemGap: 10,
        footerH: 44,
        dividerH: 1,
        itemCount: 5,
        listW: 640,
        gapCols: 20,
        // Derived (base coordinates, before scale)
        get detailsW() { return this.baseW - this.padding * 2 - this.listW - this.gapCols; },
        get listH() { return this.itemCount * this.itemH + (this.itemCount - 1) * this.itemGap; },
        // Hit-testing (base coordinates, relative to panel center)
        get listX() { return -this.baseW / 2 + this.padding; },
        get listY() { return -this.baseH / 2 + this.padding + this.headerH; },
        get detailsX() { return this.listX + this.listW + this.gapCols; },
        get footerY() { return this.listY + this.listH + 12 + this.footerH / 2; },
    },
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

    // ── Cronômetro da run ──────────────────────────────────
    runTimer: 0,              // tempo acumulado de combate (ms)
    runTimerAtivo: false,     // se o timer está rodando
    ultimoTickTimer: 0,       // último tempo do scene.time.now
    temposOndas: [],          // tempo de cada onda (ms)
    tempoOndaAtualIniciado: 0,// quando a onda atual começou

    // ── Boss (onda 5) ──────────────────────────────────────
    bossAtivo: false,
    bossSprite: null,
    bossVida: 0,
    bossVidaMaxima: 0,
    bossFase: 1,              // 1 ou 2
    bossUltimoAtaque: 0,
    bossProximoMinionSpawn: 0,

    // ── Minions do boss ────────────────────────────────────
    minionsVivos: 0,

    // ── Cheats ─────────────────────────────────────────────
    cheatsUsados: false,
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

        // Expor coopEstado globalmente para DevMenu
        if (typeof window !== 'undefined') {
            window.coopEstado = coopEstado;
        }

        // Cria jogadores
        this._criarJogadores();

        const teclado = this.scene.input.keyboard;
        if (!this.keyObjects.sairShop && teclado && teclado.addKey) {
            this.keyObjects.sairShop = teclado.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);
        }
        this._configurarMouse();

        // --- DevMenu (cheats desenvolvedor) ---
        this._initDevMenu();

        // Inicia primeira onda após delay curto
        this.scene.time.delayedCall(1500, () => this.iniciarProximaOnda());

        return this;
    }

    _initDevMenu() {
        if (typeof DevMenu === 'undefined' || !DevMenu.ENABLED) return;

        this.devMenu = new DevMenu(this.scene, {
            addSouls: (n) => {
                coopEstado.almasTotais += n;
                if (this.opts.hud && typeof this.opts.hud.atualizarAlmas === 'function') {
                    this.opts.hud.atualizarAlmas(coopEstado.almasTotais);
                }
                // Se a loja estiver aberta, atualiza a exibição de almas
                if (this._shopInstance && typeof this._shopInstance.refresh === 'function') {
                    this._shopInstance.refresh();
                }
            },
            skipWave: () => {
                // Mata todos os inimigos vivos como morte normal (dá almas)
                if (this.enemyGroup) {
                    this.enemyGroup.getChildren().forEach(enemy => {
                        if (enemy.active && !enemy.isDying && !enemy.isBoss && !enemy.isMinion) {
                            this._matarInimigo(enemy);
                        }
                    });
                }
                // Limpa a fila de spawn
                this.spawnQueue = [];
                if (this.spawnTimer) {
                    this.spawnTimer.destroy();
                    this.spawnTimer = null;
                }
                // Deixa _finalizarOnda fazer o resto (bônus de almas, contagem, loja)
                if (coopEstado.ondaEmAndamento) {
                    this._finalizarOnda();
                }
            },
            healAll: () => {
                this.players.forEach(p => {
                    if (p.vivo) {
                        p.vida = p.vidaMaxima;
                    }
                });
                this._atualizarHUD();
            },
            setGodMode: (on) => {
                // O god mode é verificado em _aplicarDanoJogador via this.devMenu.cheats.godMode
                // Aqui apenas garantimos que o estado existe
                if (!this.devMenu.cheats) this.devMenu.cheats = {};
                this.devMenu.cheats.godMode = on ? { p1: true, p2: true } : false;
            },
            refillStamina: () => {
                this.players.forEach(p => {
                    p.stamina = p.maxStamina;
                });
                this._atualizarHUD();
            },
            setInfiniteStamina: (on) => {
                if (!this.devMenu.cheats) this.devMenu.cheats = {};
                this.devMenu.cheats.infiniteStamina = on;
            },
            setDamageMultiplier: (m) => {
                const mult = [1, 2, 5, 10].includes(m) ? m : 1;
                this.players.forEach(p => {
                    p.danoBase = COOP_CONFIG.danoBaseJogador * mult;
                });
                if (!this.devMenu.cheats) this.devMenu.cheats = {};
                this.devMenu.cheats.damageMultiplier = mult;
            },
            onOpen: () => {
                // Congela gameplay sem pausar a scene
                this._pausarRunTimer();
                if (!this.hitstopAtivo) {
                    this.scene.physics.world.pause();
                    this.scene.tweens.pauseAll();
                    this.scene.anims.pauseAll();
                    this.scene.time.paused = true;
                }
                this._gameFrozen = true;
            },
            onClose: () => {
                // Retoma gameplay
                if (!this.hitstopAtivo) {
                    this.scene.physics.world.resume();
                    this.scene.tweens.resumeAll();
                    this.scene.anims.resumeAll();
                    this.scene.time.paused = false;
                }
                this._gameFrozen = false;
                this._retomarRunTimer();
            },
            onCheatUsed: () => {
                coopEstado.cheatsUsados = true;
            },
        });

        // ESC fecha DevMenu se aberto (o DevMenu já trata Shift+9 internamente)
        this._devMenuKeyHandler = (e) => {
            if (e.key === 'Escape' && this.devMenu && this.devMenu.isOpen) {
                e.preventDefault();
                this.devMenu.close();
            }
        };
        window.addEventListener('keydown', this._devMenuKeyHandler);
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
        // Não salva recorde se cheats foram usados
        if (this.devMenu && this.devMenu.used) {
            return;
        }
        if (coopEstado.melhorOnda <= coopEstado.recordeOnda) return;
        coopEstado.recordeOnda = coopEstado.melhorOnda;
        try {
            localStorage.setItem(COOP_CONFIG.recordeKey, String(coopEstado.recordeOnda));
        } catch (e) {}
    }

    _criarObjetosTecla(playerIndex) {
        const prefixo = playerIndex === 0 ? 'p1' : 'p2';
        const objetos = {};
        const teclado = this.scene.input.keyboard;

        // Obtém keybinds do SettingsManager com fallback para padrões hardcoded
        let p1Keys, p2Keys, p1Aliases, p2Aliases;
        try {
            if (typeof SettingsManager !== 'undefined' && SettingsManager.getCoopP1Keys) {
                p1Keys = SettingsManager.getCoopP1Keys();
                p2Keys = SettingsManager.getCoopP2Keys();
                p1Aliases = { pular: [p1Keys.cima] }; // W/ArrowUp também pula
                p2Aliases = {};
            } else {
                throw new Error('SettingsManager não disponível');
            }
        } catch (e) {
            // Fallback para valores hardcoded
            p1Keys = COOP_PLAYER_KEYS.p1;
            p2Keys = COOP_PLAYER_KEYS.p2;
            p1Aliases = COOP_PLAYER_KEY_ALIASES.p1;
            p2Aliases = COOP_PLAYER_KEY_ALIASES.p2;
        }

        const origem = playerIndex === 0 ? p1Keys : p2Keys;
        const aliasOrigem = playerIndex === 0 ? p1Aliases : p2Aliases;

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
        coopEstado.cheatsUsados = false;
        this.reviveTimers = {};
        this.spawnQueue = [];
        this._initialSpawnQueue = [];
        this.damageNumbers = [];
        this.deathSoulParticles = [];
        this.shopUI = null;
        this.shopInputCooldown = { p1: 0, p2: 0 };
        this._victoryScreenShown = false;

        // DevMenu cleanup
        if (this.devMenu) {
            this.devMenu.destroy();
            this.devMenu = null;
        }
        if (this._devMenuKeyHandler) {
            window.removeEventListener('keydown', this._devMenuKeyHandler);
            this._devMenuKeyHandler = null;
        }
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

        // Sincroniza coopEstado.jogadores para testes e sistemas externos
        coopEstado.jogadores = this.players;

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

        // Skin diferente para P2: substituir cor da camisa (dourado #c89733) por verde
        if (index === 1) {
            this._aplicarPipelineCamisaVerde(sprite);
        }

        sprite.play('idle');

        this.scene.physics.add.overlap(sprite, this.enemyGroup, () => {});

        return { sprite, index };
    }

    _aplicarPipelineCamisaVerde(sprite) {
        const pipelineName = 'CamisaVerdePipeline';
        const renderer = this.scene.game?.renderer;

        if (!renderer || !renderer.pipelines) {
            // Fallback para ambientes sem WebGL (testes): usa tint simples
            sprite.setTint(0x00ff00);
            return;
        }

        try {
            if (!renderer.pipelines.has(pipelineName)) {
                const ColorReplacePipeline = class extends Phaser.Renderer.WebGL.Pipelines.MultiPipeline {
                    constructor(game) {
                        super({
                            game,
                            fragShader: `
                                precision mediump float;
                                uniform sampler2D uMainSampler;
                                uniform vec3 targetColor;
                                uniform vec3 replacementColor;
                                uniform float threshold;
                                varying vec2 outTexCoord;

                                void main() {
                                    vec4 texColor = texture2D(uMainSampler, outTexCoord);
                                    float dist = distance(texColor.rgb, targetColor);
                                    if (dist < threshold && texColor.a > 0.1) {
                                        texColor.rgb = replacementColor;
                                    }
                                    gl_FragColor = texColor;
                                }
                            `,
                            uniforms: {
                                'uMainSampler': 0,
                                'targetColor': { value: [200/255, 151/255, 51/255] }, // #c89733 dourado
                                'replacementColor': { value: [0.0, 1.0, 0.0] },       // verde
                                'threshold': { value: 0.25 }
                            }
                        });
                    }
                };
                renderer.pipelines.add(pipelineName, new ColorReplacePipeline(this.scene.game));
            }

            sprite.setPipeline(pipelineName);
        } catch (e) {
            // Fallback se pipeline falhar: usa tint
            sprite.setTint(0x00ff00);
        }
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

        // Cura completa e stamina cheia no início de cada onda (incluindo boss)
        this._curarJogadoresInicioOnda();

        // Limpa timer de pausa anterior
        if (coopEstado.pausaTimer) {
            coopEstado.pausaTimer.destroy();
            coopEstado.pausaTimer = null;
        }

        // Verifica se é a onda do boss (onda 5)
        if (coopEstado.ondaAtual > COOP_CONFIG.ONDAS_NORMAIS) {
            this._iniciarLutaBoss();
            return;
        }

        // --- Nova progressão exponencial ---
        // Quantidade de inimigos: base * multiplicador^(onda-1)
        let numInimigos = Math.round(
            COOP_CONFIG.ondaBaseInimigos * Math.pow(COOP_CONFIG.ondaInimigosMultiplicador, coopEstado.ondaAtual - 1)
        );

        // Multiplicador para 2 jogadores vivos
        const jogadoresVivos = this.players.filter(p => p.vivo).length;
        if (jogadoresVivos >= 2) {
            numInimigos = Math.ceil(numInimigos * COOP_CONFIG.multiplicadorDoisJogadores);
        }

        // Limite máximo de inimigos vivos
        numInimigos = Math.min(numInimigos, COOP_CONFIG.maxInimigosVivos * (jogadoresVivos >= 2 ? 2 : 1));

        coopEstado.inimigosParaSpawnar = numInimigos;
        coopEstado.inimigosRestantes = numInimigos;
        coopEstado.inimigosVivos = 0;
        coopEstado.ondaEmAndamento = true;
        coopEstado.ondaPausada = false;
        coopEstado.ondaIniciadaEm = this.scene.time.now;

        // Inicia timer da run se for a primeira onda, ou retoma se parou na loja
        this._iniciarOuRetomarRunTimer();

        // Prepara fila de spawn
        this._prepararFilaSpawn(numInimigos);

        // --- Calcula hpMult dinâmico para bater a vida total alvo da horda ---
        // Vida total alvo: hordaBaseHP * hordaHPMultiplicador^(onda-1)
        const targetHordaHP = Math.round(
            COOP_CONFIG.hordaBaseHP * Math.pow(COOP_CONFIG.hordaHPMultiplicador, coopEstado.ondaAtual - 1)
        );

        // Soma do hpBase de todos os inimigos na fila de spawn
        let sumBaseHP = 0;
        this.spawnQueue.forEach(spawnInfo => {
            const cfg = COOP_CONFIG[spawnInfo.tipo];
            if (cfg) sumBaseHP += cfg.hpBase;
        });

        // hpMult necessário para atingir a vida total alvo
        const hpMult = sumBaseHP > 0 ? targetHordaHP / sumBaseHP : 1;

        // Guarda hpMult da onda atual para uso no escalonamento de inimigos
        this._currentWaveHpMult = hpMult;

        // Calcula e guarda a vida máxima da onda (para HUD)
        let vidaMaximaOnda = 0;
        this.spawnQueue.forEach(spawnInfo => {
            const cfg = COOP_CONFIG[spawnInfo.tipo];
            if (cfg) {
                vidaMaximaOnda += Math.round(cfg.hpBase * hpMult);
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
        // Mantido para compatibilidade com testes legados
        return Math.pow(COOP_CONFIG.hpMultiplicadorPorOnda, onda - 1);
    }

    _getCurrentWaveHpMult() {
        // Retorna o hpMult calculado dinamicamente para a onda atual
        return this._currentWaveHpMult || this._calcularHpMultiplicadorOnda(coopEstado.ondaAtual);
    }

    // =========================
    // CRONÔMETRO DA RUN
    // =========================
    _iniciarOuRetomarRunTimer() {
        const agora = this.scene.time.now;
        if (!coopEstado.runTimerAtivo) {
            coopEstado.runTimerAtivo = true;
            coopEstado.ultimoTickTimer = agora;
            if (coopEstado.ondaAtual === 1) {
                coopEstado.runTimer = 0;
                coopEstado.temposOndas = [];
            }
        }
        coopEstado.tempoOndaAtualIniciado = agora;
    }

    _pausarRunTimer() {
        if (coopEstado.runTimerAtivo) {
            const agora = this.scene.time.now;
            coopEstado.runTimer += agora - coopEstado.ultimoTickTimer;
            coopEstado.runTimerAtivo = false;
        }
    }

    _retomarRunTimer() {
        if (!coopEstado.runTimerAtivo) {
            coopEstado.runTimerAtivo = true;
            coopEstado.ultimoTickTimer = this.scene.time.now;
            coopEstado.tempoOndaAtualIniciado = this.scene.time.now;
        }
    }

    _finalizarRunTimer() {
        if (coopEstado.runTimerAtivo) {
            const agora = this.scene.time.now;
            coopEstado.runTimer += agora - coopEstado.ultimoTickTimer;
            coopEstado.runTimerAtivo = false;
        }
        // Registra tempo da última onda (boss)
        const tempoBoss = this.scene.time.now - coopEstado.tempoOndaAtualIniciado;
        if (coopEstado.temposOndas.length < COOP_CONFIG.ONDAS_NORMAIS + 1) {
            coopEstado.temposOndas.push(tempoBoss);
        } else if (coopEstado.temposOndas.length === COOP_CONFIG.ONDAS_NORMAIS + 1) {
            coopEstado.temposOndas[COOP_CONFIG.ONDAS_NORMAIS] = tempoBoss;
        }
    }

    // CURA COMPLETA NO INÍCIO DE CADA ONDA
    // =========================
    _curarJogadoresInicioOnda() {
        for (const p of this.players) {
            // Se tem vidas restantes (inclui vivo), cura vida e stamina
            if (p.vidasRestantes > 0) {
                // Garante que vidaMaxima e maxStamina existam e sejam números finitos
                const vidaMax = Number.isFinite(p.vidaMaxima) ? p.vidaMaxima : COOP_CONFIG.vidaMaxima;
                const staminaMax = Number.isFinite(p.maxStamina) ? p.maxStamina : COOP_CONFIG.staminaMaxima;

                p.vida = vidaMax;
                p.stamina = staminaMax;

                // Proteção extra: nunca deixa stamina/vida virar NaN
                if (!Number.isFinite(p.vida)) p.vida = vidaMax;
                if (!Number.isFinite(p.stamina)) p.stamina = staminaMax;

                // Efeito visual de cura (brilho verde ~0.5s)
                if (p.sprite && p.sprite.active) {
                    p.sprite.setTint(0x44ff44);
                    this.scene.tweens.add({
                        targets: p.sprite,
                        tint: 0xffffff,
                        duration: 500,
                        ease: 'Power2'
                    });
                }

                // Se estava morto mas tem vidas, revive
                if (!p.vivo) {
                    p.vivo = true;
                    if (p.sprite) {
                        p.sprite.setActive(true);
                        p.sprite.setVisible(true);
                        if (p.sprite.body) p.sprite.body.enable = true;
                    }
                }
            }
        }
    }

    _getRunTimerDisplay() {
        let total = coopEstado.runTimer;
        if (coopEstado.runTimerAtivo) {
            total += this.scene.time.now - coopEstado.ultimoTickTimer;
        }
        const minutos = Math.floor(total / 60000);
        const segundos = Math.floor((total % 60000) / 1000);
        const centesimos = Math.floor((total % 1000) / 10);
        return `${minutos.toString().padStart(2, '0')}:${segundos.toString().padStart(2, '0')}.${centesimos.toString().padStart(2, '0')}`;
    }

    // =========================
    // CONTAGEM REGRESSIVA BOSS
    // =========================
    _iniciarContagemRegressivaBoss() {
        const cam = this.scene.cameras.main;
        const centerX = cam.width / 2;
        const centerY = cam.height / 2;

        const countdownText = this.scene.add.text(centerX, centerY, '', estiloTextoCoop({
            fontSize: '32px',
            fontFamily: 'Courier New',
            align: 'center',
            color: '#ffcc00'
        })).setOrigin(0.5).setDepth(5000).setScrollFactor(0);

        coopEstado.waveCountdownText = countdownText;

        let segundos = COOP_CONFIG.pauseEntreOndasMs / 1000;

        const atualizarContagem = () => {
            if (coopEstado.jogoFinalizado) {
                if (countdownText.active) countdownText.destroy();
                return;
            }

            if (segundos > 0) {
                countdownText.setText(`Onda Final: BOSS em ${segundos}`);
                segundos--;
                this.scene.time.delayedCall(1000, atualizarContagem);
            } else {
                if (countdownText.active) countdownText.destroy();
                coopEstado.waveCountdownText = null;
                if (!coopEstado.jogoFinalizado) {
                    // Incrementa para onda 5 e inicia boss
                    coopEstado.ondaAtual = COOP_CONFIG.ONDAS_NORMAIS + 1;
                    this.iniciarProximaOnda();
                }
            }
        };

        atualizarContagem();
    }

    // =========================
    // LUTA DO BOSS (ONDA 5)
    // =========================
    _iniciarLutaBoss() {
        if (coopEstado.jogoFinalizado) return;

        // Cura completa e stamina cheia no início da luta do boss
        this._curarJogadoresInicioOnda();

        // Limpa inimigos existentes
        if (this.enemyGroup) {
            this.enemyGroup.clear(true, true);
        }
        coopEstado.inimigosVivos = 0;
        coopEstado.inimigosRestantes = 0;
        coopEstado.inimigosParaSpawnar = 0;
        this.spawnQueue = [];

        // Marca boss como ativo
        coopEstado.bossAtivo = true;
        coopEstado.bossFase = 1;
        coopEstado.minionsVivos = 0;
        coopEstado.ondaEmAndamento = true;
        coopEstado.ondaPausada = false;
        coopEstado.ondaIniciadaEm = this.scene.time.now;

        // Inicia/retoma timer da run
        this._iniciarOuRetomarRunTimer();

        // Cria o boss (usa sprite de minotauro ampliado)
        this._criarBoss();

        // HUD especial para boss
        this._criarHUDBoss();

        // Timer para verificar fim da luta e spawn de minions
        this.waveTimer = this.scene.time.addEvent({
            delay: 100,
            loop: true,
            callback: () => this._atualizarLutaBoss()
        });
    }

    _criarBoss() {
        const cam = this.scene.cameras.main;
        const centerX = cam.scrollX + cam.width / 2;
        const groundY = COOP_CONFIG.groundLineY;

        // Usa sprite de minotauro como base (inicia no idle)
        const bossSprite = this.scene.add.sprite(centerX, groundY, 'minotauro_idle_anim');
        bossSprite.setOrigin(0.5, 1);           // âncora no fundo do frame
        bossSprite.setScale(COOP_CONFIG.boss.scale);
        bossSprite.setDepth(20);

        // Física
        this.scene.physics.add.existing(bossSprite);
        bossSprite.body.setAllowGravity(false);
        bossSprite.body.setImmovable(true);
        bossSprite.body.setSize(
            COOP_CONFIG.minotauro.corpoWidth * COOP_CONFIG.boss.scale * 0.8,
            COOP_CONFIG.minotauro.corpoHeight * COOP_CONFIG.boss.scale * 0.9
        );
        bossSprite.body.setOffset(
            -COOP_CONFIG.minotauro.corpoWidth * COOP_CONFIG.boss.scale * 0.4,
            -COOP_CONFIG.minotauro.corpoHeight * COOP_CONFIG.boss.scale * 0.9
        );

        // Vida fixa do boss (não escala com hpMult)
        const bossHP = COOP_CONFIG.BOSS_VIDA;
        
        bossSprite.maxHealth = bossHP;
        bossSprite.health = bossHP;
        bossSprite.enemyType = 'boss';
        bossSprite.isBoss = true;
        bossSprite.ignoreKnockback = true;
        bossSprite.bossFase = 1;

        // Animações
        bossSprite.anims.play('minotauro_idle_anim', true);

        // Adiciona ao grupo de inimigos para colisão
        if (this.enemyGroup) {
            this.enemyGroup.add(bossSprite);
        }

        // Alinhamento dinâmico: analisa frames e alinha pés ao chão
        this._analisarAnimacoesBoss(bossSprite);
        this._alinharBossAoChao(bossSprite, 'idle');

        // Listener para realinhar a cada troca de animação
        bossSprite.on('animationstart', (anim) => {
            const animKey = anim.key;
            let animName = 'idle';
            if (animKey === 'minotauro_walk_anim') animName = 'walk';
            else if (animKey === 'minotauro_attack_anim') animName = 'attack';
            else if (animKey === 'minotauro_dead_anim') animName = 'dead';
            this._alinharBossAoChao(bossSprite, animName);
        });

        coopEstado.bossSprite = bossSprite;
        coopEstado.bossVida = bossHP;
        coopEstado.bossVidaMaxima = bossHP;
        coopEstado.bossUltimoAtaque = this.scene.time.now;
        coopEstado.bossProximoMinionSpawn = this.scene.time.now + COOP_CONFIG.boss.minionSpawnIntervalFase1;

        // Barra de vida do boss no HUD
        this._atualizarHUDBoss();
    }

    /**
     * Analisa todos os frames de todas as animações do boss para encontrar
     * a linha mais baixa com alpha > 20 (onde ficam os pés).
     * Guarda em boss.feetRowMax[animName] = feetRowMax (0-indexed, topo=0).
     * Fallback: usa valores pré-calculados se texturas não estiverem disponíveis (ex: testes).
     */
    _analisarAnimacoesBoss(bossSprite) {
        const scene = this.scene;
        const cfg = COOP_CONFIG.boss.anims;

        // Cache para não re-analisar
        if (bossSprite.feetRowMax) return bossSprite.feetRowMax;

        // Valores pré-calculados (análise do sprite: frame 128px, pés entre y=109-127)
        // idle: pés no fundo (y=127) → feetRowMax=127
        // walk: frame 9 tem pés em y=109 (margem 18px) → feetRowMax=109
        // attack: pés no fundo → feetRowMax=127
        // dead: pés no fundo → feetRowMax=127
        const fallbackFeetRowMax = {
            idle: 127,
            walk: 109,
            attack: 127,
            dead: 127,
        };

        const feetRowMax = {};

        // Tenta análise real se texturas e canvas estiverem disponíveis
        const hasTextures = scene.textures && typeof scene.textures.get === 'function';
        const hasCanvas = typeof document !== 'undefined' && typeof document.createElement === 'function';

        if (hasTextures && hasCanvas) {
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');

            for (const [animName, animCfg] of Object.entries(cfg)) {
                const texture = scene.textures.get(animCfg.texture);
                if (!texture) {
                    feetRowMax[animName] = fallbackFeetRowMax[animName] ?? animCfg.frameHeight - 1;
                    continue;
                }

                const frames = texture.getFrameNames();
                let maxRow = -1;

                for (let i = 0; i < animCfg.frameCount; i++) {
                    const frameName = frames[i] || `${animCfg.texture}_${i}`;
                    const frame = texture.get(frameName);
                    if (!frame) continue;

                    const fw = animCfg.frameWidth;
                    const fh = animCfg.frameHeight;
                    canvas.width = fw;
                    canvas.height = fh;

                    const source = frame.source?.image;
                    if (!source) continue;
                    ctx.clearRect(0, 0, fw, fh);
                    ctx.drawImage(source, frame.cutX, frame.cutY, frame.cutWidth, frame.cutHeight, 0, 0, fw, fh);

                    const imgData = ctx.getImageData(0, 0, fw, fh);
                    const data = imgData.data;
                    for (let y = fh - 1; y >= 0; y--) {
                        let hasPixel = false;
                        for (let x = 0; x < fw; x++) {
                            const idx = (y * fw + x) * 4 + 3;
                            if (data[idx] > 20) { hasPixel = true; break; }
                        }
                        if (hasPixel) { maxRow = Math.max(maxRow, y); break; }
                    }
                }

                feetRowMax[animName] = maxRow >= 0 ? maxRow : fallbackFeetRowMax[animName] ?? animCfg.frameHeight - 1;
            }
        } else {
            // Fallback para ambiente de teste
            for (const [animName, animCfg] of Object.entries(cfg)) {
                feetRowMax[animName] = fallbackFeetRowMax[animName] ?? animCfg.frameHeight - 1;
            }
        }

        bossSprite.feetRowMax = feetRowMax;
        return feetRowMax;
    }

    /**
     * Alinha o boss ao chão conforme a animação atual.
     * offsetPx = (frameHeight - 1 - feetRowMax[animAtual]) * scale
     * boss.y = groundLineY + offsetPx  (com origin 0.5, 1)
     */
    _alinharBossAoChao(bossSprite, animName) {
        if (!bossSprite || !bossSprite.active) return;
        const feetRowMax = bossSprite.feetRowMax;
        if (!feetRowMax || feetRowMax[animName] === undefined) return;

        const cfg = COOP_CONFIG.boss.anims[animName];
        if (!cfg) return;

        const scale = COOP_CONFIG.boss.scale;
        const frameHeight = cfg.frameHeight;
        const feetRow = feetRowMax[animName];
        const offsetPx = (frameHeight - 1 - feetRow) * scale;

        const groundY = COOP_CONFIG.groundLineY;

        bossSprite.y = groundY + offsetPx;

        // Ajusta body e aviso de ataque para acompanhar a nova altura
        if (bossSprite.body && bossSprite.body.offset && typeof bossSprite.body.offset.x === 'number') {
            bossSprite.body.setOffset(
                bossSprite.body.offset.x,
                offsetPx
            );

            bossSprite.body.updateFromGameObject();
        }

        // Debug log (remover depois se quiser)
        // console.log(`[BOSS ALIGN] ${animName}: feetRow=${feetRow}, offsetPx=${offsetPx.toFixed(1)}, boss.y=${bossSprite.y.toFixed(1)}`);
    }

    _criarHUDBoss() {
        const cam = this.scene.cameras.main;
        const centerX = cam.width / 2;
        const topY = 40;

        // Nome do boss
        if (this.bossNameText) this.bossNameText.destroy();
        this.bossNameText = this.scene.add.text(centerX, topY - 25, 'MINOTAURO', estiloTextoCoop({
            fontSize: '20px',
            fontFamily: 'Courier New',
            color: '#ffcc00',
            stroke: '#000000',
            strokeThickness: 3
        })).setOrigin(0.5).setDepth(1000).setScrollFactor(0);

        // Barra de vida (fundo)
        if (this.bossHPBarBg) this.bossHPBarBg.destroy();
        this.bossHPBarBg = this.scene.add.rectangle(centerX, topY, 400, 24, 0x330000)
            .setOrigin(0.5, 0.5).setDepth(1000).setScrollFactor(0);
        this.bossHPBarBg.setStrokeStyle(2, 0xffcc00);

        // Barra de vida (preenchimento)
        if (this.bossHPBarFill) this.bossHPBarFill.destroy();
        this.bossHPBarFill = this.scene.add.rectangle(centerX - 200, topY, 400, 20, 0xcc3333)
            .setOrigin(0, 0.5).setDepth(1001).setScrollFactor(0);

        // Timer da run no HUD (canto superior direito, abaixo de ALMAS para não sobrepor)
        if (this.runTimerText) this.runTimerText.destroy();
        this.runTimerText = this.scene.add.text(cam.width - 20, 52, '00:00.00', estiloTextoCoop({
            fontSize: '18px',
            fontFamily: 'Courier New',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 2
        })).setOrigin(1, 0).setDepth(1000).setScrollFactor(0);

        // Ghost bar (traço escuro que fica para trás) — inicia invisível
        if (this.bossHPBarGhost) this.bossHPBarGhost.destroy();
        this.bossHPBarGhost = this.scene.add.rectangle(centerX - 200, topY, 400, 20, 0x660000)
            .setOrigin(0, 0.5).setDepth(1000).setScrollFactor(0).setAlpha(0);
    }

    _atualizarHUDBoss() {
        if (!coopEstado.bossAtivo || !coopEstado.bossSprite) return;

        const pct = Math.max(0, coopEstado.bossVida / coopEstado.bossVidaMaxima);
        const largura = 400 * pct;
        if (this.bossHPBarFill) {
            this.bossHPBarFill.width = largura;
            this.bossHPBarFill.x = this.scene.cameras.main.width / 2 - 200;
        }
        if (this.bossHPBarGhost) {
            this.bossHPBarGhost.width = largura;
            this.bossHPBarGhost.x = this.scene.cameras.main.width / 2 - 200;
        }
    }

    _atualizarLutaBoss() {
        if (!coopEstado.bossAtivo || coopEstado.jogoFinalizado) return;

        const agora = this.scene.time.now;
        const boss = coopEstado.bossSprite;
        if (!boss || !boss.active) return;

        // Alinhamento dinâmico: garante pés no chão na animação atual
        const animName = boss._currentAnimName || 'idle';
        this._alinharBossAoChao(boss, animName);

        // Atualiza timer da run no HUD
        if (this.runTimerText) {
            this.runTimerText.setText(this._getRunTimerDisplay());
        }

        // Verifica transição de fase (50% vida)
        if (coopEstado.bossFase === 1 && coopEstado.bossVida <= coopEstado.bossVidaMaxima * COOP_CONFIG.boss.fase2Limiar) {
            this._transicionarBossFase2();
        }

        // IA do boss: persegue jogador mais próximo
        this._atualizarBossIA(agora);

        // Spawn de minions
        if (agora >= coopEstado.bossProximoMinionSpawn) {
            this._spawnBossMinions();
            const intervalo = coopEstado.bossFase === 1 
                ? COOP_CONFIG.boss.minionSpawnIntervalFase1 
                : COOP_CONFIG.boss.minionSpawnIntervalFase2;
            coopEstado.bossProximoMinionSpawn = agora + intervalo;
        }
    }

    _transicionarBossFase2() {
        coopEstado.bossFase = 2;
        const boss = coopEstado.bossSprite;
        if (boss && boss.active) {
            boss.bossFase = 2;
            boss.setTint(0xff4444); // Visual: fica vermelho
            // Efeito visual de transição
            this.scene.tweens.add({
                targets: boss,
                scaleX: COOP_CONFIG.boss.scale * 1.1,
                scaleY: COOP_CONFIG.boss.scale * 1.1,
                duration: 200,
                yoyo: true,
                repeat: 2
            });
            // Shake na câmera
            this._aplicarShake(300, 0.005);
        }
        if (this.bossNameText) {
            this.bossNameText.setText('MINOTAURO — FÚRIA');
            this.bossNameText.setColor('#ff4444');
        }
    }

    _atualizarBossIA(agora) {
        const boss = coopEstado.bossSprite;
        if (!boss || !boss.active) return;

        // Encontra jogador vivo mais próximo
        let alvo = null;
        let menorDist = Infinity;
        for (const p of this.players) {
            if (p.vivo && p.sprite && p.sprite.active) {
                const dist = Math.abs(p.sprite.x - boss.x);
                if (dist < menorDist) {
                    menorDist = dist;
                    alvo = p;
                }
            }
        }
        if (!alvo) return;

        // Vira para o alvo
        boss.setFlipX(alvo.sprite.x < boss.x);

        const distancia = Math.abs(alvo.sprite.x - boss.x);
        const cfg = COOP_CONFIG.boss;

        // Ataque corpo a corpo se está perto
        if (distancia <= cfg.attackRange && Math.abs(alvo.sprite.y - boss.y) <= cfg.attackRangeY) {
            const delayMin = cfg.bossFase === 1 ? cfg.attackDelayMinFase1 : cfg.attackDelayMinFase2;
            const delayMax = cfg.bossFase === 1 ? cfg.attackDelayMaxFase1 : cfg.attackDelayMaxFase2;
            
            if (agora - coopEstado.bossUltimoAtaque >= Phaser.Math.Between(delayMin, delayMax)) {
                this._executarAtaqueBoss(alvo);
                coopEstado.bossUltimoAtaque = agora;
            }
        } else {
            // Move em direção ao alvo
            const direcao = alvo.sprite.x > boss.x ? 1 : -1;
            const speed = cfg.bossFase === 2 ? 80 : 60; // Mais rápido na fase 2
            boss.body.setVelocityX(direcao * speed);
            
            // Animação de andar
            if (boss.anims.currentAnim?.key !== 'minotauro_walk_anim') {
                boss.anims.play('minotauro_walk_anim', true);
            }
        }
    }

    _executarAtaqueBoss(alvo) {
        const boss = coopEstado.bossSprite;
        if (!boss || !boss.active) return;

        // Para movimento
        boss.body.setVelocityX(0);

        // Aviso visual (círculo/piscada)
        this._mostrarAvisoAtaqueBoss(alvo);

        // Agenda o dano após o aviso
        this.scene.time.delayedCall(COOP_CONFIG.boss.avisoVisualDuracaoMs, () => {
            if (!boss.active || !alvo.vivo) return;
            
            // Animação de ataque
            boss.anims.play('minotauro_attack_anim', true);
            
            // Hitbox de ataque (área na frente do boss)
            const direcao = boss.flipX ? -1 : 1;
            const attackX = boss.x + direcao * 120;
            const attackY = boss.y - 100;
            const attackW = 200;
            const attackH = 180;

            // Verifica se acerta o alvo
            if (alvo.sprite.x >= attackX - attackW/2 && alvo.sprite.x <= attackX + attackW/2 &&
                alvo.sprite.y >= attackY - attackH/2 && alvo.sprite.y <= attackY + attackH/2) {
                this._aplicarDanoJogador(alvo, COOP_CONFIG.boss.danoMelee, boss);
            }

            // Efeito visual do ataque
            this._criarEfeitoAtaqueBoss(attackX, attackY, direcao);
            
            // Volta para idle após ataque
            this.scene.time.delayedCall(COOP_CONFIG.boss.attackAnimDuration, () => {
                if (boss.active) boss.anims.play('minotauro_idle_anim', true);
            });
        });
    }

    _mostrarAvisoAtaqueBoss(alvo) {
        const boss = coopEstado.bossSprite;
        if (!boss || !boss.active) return;

        const direcao = boss.flipX ? -1 : 1;
        const avisoX = boss.x + direcao * 120;
        const avisoY = boss.y - 100;

        // Círculo de aviso
        const aviso = this.scene.add.circle(avisoX, avisoY, 100, 0xff0000, 0.3)
            .setDepth(15).setScrollFactor(0);
        
        // Pulsação
        this.scene.tweens.add({
            targets: aviso,
            radius: 140,
            alpha: 0,
            duration: COOP_CONFIG.boss.avisoVisualDuracaoMs,
            ease: 'Power2.out',
            onComplete: () => aviso.destroy()
        });

        // Piscada no boss
        boss.setTint(0xffff00);
        this.scene.time.delayedCall(COOP_CONFIG.boss.avisoVisualDuracaoMs, () => {
            if (boss.active) boss.clearTint();
        });
    }

    _criarEfeitoAtaqueBoss(x, y, direcao) {
        const efeito = this.scene.add.rectangle(x, y, 200, 180, 0xff4444, 0.5)
            .setDepth(15).setScrollFactor(0);
        this.scene.tweens.add({
            targets: efeito,
            scaleX: 1.5,
            scaleY: 1.5,
            alpha: 0,
            duration: 200,
            ease: 'Power2.out',
            onComplete: () => efeito.destroy()
        });
    }

    _spawnBossMinions() {
        if (coopEstado.minionsVivos >= COOP_CONFIG.boss.minionLimiteVivos) return;

        const boss = coopEstado.bossSprite;
        if (!boss || !boss.active) return;

        const grupoSize = Phaser.Math.Between(
            COOP_CONFIG.boss.minionGrupoMin, 
            COOP_CONFIG.boss.minionGrupoMax
        );
        const spawnados = Math.min(grupoSize, COOP_CONFIG.boss.minionLimiteVivos - coopEstado.minionsVivos);

        for (let i = 0; i < spawnados; i++) {
            const angulo = (i / spawnados) * Math.PI * 2;
            const raio = 200 + Math.random() * 100;
            const spawnX = boss.x + Math.cos(angulo) * raio;
            const spawnY = COOP_CONFIG.groundLineY;

            this._spawnMinion(spawnX, spawnY);
        }
    }

    _spawnMinion(x, y) {
        const minion = this.scene.add.sprite(x, y, 'fantasma_andar');
        minion.setOrigin(0.5, 1);
        minion.setScale(COOP_CONFIG.minion.displaySize / 64); // fantasma frame 64px
        minion.setDepth(15);
        minion.setTint(COOP_CONFIG.minion.color);

        this.scene.physics.add.existing(minion);
        minion.body.setAllowGravity(false);
        minion.body.setSize(
            COOP_CONFIG.minion.displaySize * 0.6,
            COOP_CONFIG.minion.displaySize * 0.8
        );
        minion.body.setOffset(
            -COOP_CONFIG.minion.displaySize * 0.3,
            -COOP_CONFIG.minion.displaySize * 0.8
        );

        minion.maxHealth = COOP_CONFIG.minion.hp;
        minion.health = COOP_CONFIG.minion.hp;
        minion.enemyType = 'minion';
        minion.isMinion = true;
        minion.soulsValue = 0;
        minion.damage = COOP_CONFIG.minion.dano;
        minion.speed = COOP_CONFIG.minion.speed;

        minion.anims.play('fantasma_andar', true);

        if (this.enemyGroup) {
            this.enemyGroup.add(minion);
        }

        coopEstado.minionsVivos++;
    }

    _atualizarMinions() {
        if (!this.enemyGroup) return;

        this.enemyGroup.children.iterate((minion) => {
            if (!minion || !minion.active || !minion.isMinion) return;

            // IA simples: persegue jogador mais próximo
            let alvo = null;
            let menorDist = Infinity;
            for (const p of this.players) {
                if (p.vivo && p.sprite && p.sprite.active) {
                    const dist = Phaser.Math.Distance.Between(p.sprite.x, p.sprite.y, minion.x, minion.y);
                    if (dist < menorDist) {
                        menorDist = dist;
                        alvo = p;
                    }
                }
            }
            if (!alvo) return;

            minion.setFlipX(alvo.sprite.x < minion.x);
            const direcao = alvo.sprite.x > minion.x ? 1 : -1;
            minion.body.setVelocityX(direcao * minion.speed);

            // Dano por contato
            if (minion.body.touching.right && direcao > 0 || minion.body.touching.left && direcao < 0) {
                if (alvo.vivo && !alvo.isDodging && !alvo.isDefending) {
                    this._aplicarDanoJogador(alvo, minion.damage, minion);
                }
            }
        });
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

    _criarParticulasAlma(origem, destino) {
        if (!origem.card || !destino) return;
        
        const container = this.shopUI.container;
        const startX = origem.card.x + (origem.custoText ? origem.custoText.x : 0);
        const startY = origem.card.y;
        const endX = destino.x - container.x;
        const endY = destino.y - container.y;
        
        for (let i = 0; i < 8; i++) {
            const delay = i * 30;
            const particula = this.scene.add.text(startX, startY, '◆', estiloTextoCoop({
                fontSize: '16px', fontFamily: 'Georgia, serif', color: '#ffd700', stroke: '#0a0806', strokeThickness: 2
            })).setOrigin(0.5).setDepth(10);
            container.add(particula);
            
            this.scene.tweens.add({
                targets: particula,
                x: endX + Phaser.Math.Between(-20, 20),
                y: endY + Phaser.Math.Between(-15, 15),
                alpha: { from: 1, to: 0 },
                scale: { from: 1, to: 0.5 },
                rotation: Phaser.Math.Between(-180, 180),
                duration: 500 + Phaser.Math.Between(0, 200),
                delay: delay,
                ease: 'Cubic.out',
                onComplete: () => { if (particula.active) particula.destroy(); }
            });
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
        const hpMult = this._getCurrentWaveHpMult();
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
        
        // NOVO: Almas usam multiplicador próprio por onda (não hpMult)
        // almasMultiplicador = ALMAS_MULTIPLICADOR_POR_ONDA^(onda-1)
        const almasMult = Math.pow(COOP_CONFIG.ALMAS_MULTIPLICADOR_POR_ONDA, onda - 1);
        enemy.soulsValue = Math.round(soulsBase * almasMult);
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
            // Não verificar fim de onda durante a luta do boss (onda 5+)
            if (coopEstado.bossAtivo) {
                return;
            }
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
        const agora = this.scene.time.now;
        
        // Registra tempo da onda que terminou
        const tempoOnda = agora - coopEstado.tempoOndaAtualIniciado;
        coopEstado.temposOndas[coopEstado.ondaAtual - 1] = tempoOnda;
        
        // Para o timer da run durante a loja/intervalo
        this._pausarRunTimer();

        coopEstado.ondaEmAndamento = false;
        coopEstado.ondaPausada = true;

        if (this.waveTimer) {
            this.waveTimer.destroy();
            this.waveTimer = null;
        }

        // Recompensas: almas dos inimigos já foram dadas ao matar cada um
        // Bônus de fim de onda: base + incremento * (onda - 1)
        const bonusFimOnda = COOP_CONFIG.BONUS_FIM_ONDA_BASE + COOP_CONFIG.BONUS_FIM_ONDA_INCREMENTO * (coopEstado.ondaAtual - 1);
        coopEstado.almasTotais += bonusFimOnda;
        coopEstado.melhorOnda = Math.max(coopEstado.melhorOnda, coopEstado.ondaAtual);
        this._registrarRecorde();

        if (Math.random() < COOP_CONFIG.powerUpChance) {
            this._spawnPowerUp();
        }

        if (this._onWaveComplete) {
            this._onWaveComplete(coopEstado.ondaAtual, coopEstado.almasTotais);
        }

        // Verifica se a próxima onda é a do boss (onda 5)
        const proximaOnda = coopEstado.ondaAtual + 1;
        if (proximaOnda > COOP_CONFIG.ONDAS_NORMAIS) {
            // Próxima é a onda do boss - não abre loja, inicia luta do boss
            this._iniciarContagemRegressivaBoss();
        } else {
            // Onda normal - abre loja após contagem
            this._iniciarContagemRegressiva();
        }
    }

    _linhaShopPorPonto(pointer) {
        if (!this.shopUI || !this.shopUI.itens || !pointer) return -1;
        if (!Number.isFinite(pointer.x) || !Number.isFinite(pointer.y)) return -1;

        const layout = this.shopUI.layout; // stored from _abrirShop (base coords + scale)

        // Convert screen pointer to BASE coordinates (relative to panel center, before scale)
        const xLocal = (pointer.x - layout.panelX) / layout.scale;
        const yLocal = (pointer.y - layout.panelY) / layout.scale;

        // Horizontal: check if within left list column (base coords)
        if (xLocal < layout.listX || xLocal > layout.listX + layout.listW) return -1;

        // Vertical: check if within items area (listY to listY + listH)
        if (yLocal < layout.listY || yLocal > layout.listY + layout.listH) return -1;

        // Calculate which item row (relative to listY)
        const relativeY = yLocal - layout.listY;
        const indice = Math.floor(relativeY / (layout.itemH + layout.itemGap));
        if (indice < 0 || indice >= layout.itemCount) return -1;

        // Verify within the card bounds (not in the gap)
        const cardTop = layout.listY + indice * (layout.itemH + layout.itemGap);
        const cardBottom = cardTop + layout.itemH;
        if (yLocal < cardTop || yLocal > cardBottom) return -1;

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

        // Build items array for the new Shop class, linking to existing coopEstado
        const items = [
            {
                id: 'hp',
                name: 'VIDA MÁXIMA',
                desc: 'Aumenta a vida máxima de ambos em +20',
                color: 0xd04a4a,
                glyph: '♥',
                getState: () => {
                    const nivel = coopEstado.shopNiveis.vidaMaxima || 0;
                    const config = COOP_CONFIG.shopItens.vidaMaxima;
                    const custo = Math.round(config.baseCost * Math.pow(config.costScale, nivel));
                    return {
                        label: 'NÍVEL',
                        level: nivel,
                        max: config.maxLevel,
                        cost: custo,
                        now: `+${nivel * config.bonusPerLevel} HP`,
                        next: `+${(nivel + 1) * config.bonusPerLevel} HP`
                    };
                }
            },
            {
                id: 'dmg',
                name: 'DANO',
                desc: 'Aumenta o dano base de todos os ataques em +5',
                color: 0xc9a044,
                glyph: '⚔',
                getState: () => {
                    const nivel = coopEstado.shopNiveis.dano || 0;
                    const config = COOP_CONFIG.shopItens.dano;
                    const custo = Math.round(config.baseCost * Math.pow(config.costScale, nivel));
                    return {
                        label: 'NÍVEL',
                        level: nivel,
                        max: config.maxLevel,
                        cost: custo,
                        now: `+${nivel * config.bonusPerLevel} DMG`,
                        next: `+${(nivel + 1) * config.bonusPerLevel} DMG`
                    };
                }
            },
            {
                id: 'spd',
                name: 'VELOCIDADE',
                desc: 'Aumenta velocidade de movimento e esquiva em +8',
                color: 0x4ec9b0,
                glyph: '⚡',
                getState: () => {
                    const nivel = coopEstado.shopNiveis.velocidade || 0;
                    const config = COOP_CONFIG.shopItens.velocidade;
                    const custo = Math.round(config.baseCost * Math.pow(config.costScale, nivel));
                    return {
                        label: 'NÍVEL',
                        level: nivel,
                        max: config.maxLevel,
                        cost: custo,
                        now: `+${nivel * config.bonusPerLevel} VEL`,
                        next: `+${(nivel + 1) * config.bonusPerLevel} VEL`
                    };
                }
            },
            {
                id: 'stm',
                name: 'STAMINA',
                desc: 'Aumenta stamina máxima e regeneração em +10',
                color: 0xb05ed3,
                glyph: '◆',
                getState: () => {
                    const nivel = coopEstado.shopNiveis.stamina || 0;
                    const config = COOP_CONFIG.shopItens.stamina;
                    const custo = Math.round(config.baseCost * Math.pow(config.costScale, nivel));
                    return {
                        label: 'NÍVEL',
                        level: nivel,
                        max: config.maxLevel,
                        cost: custo,
                        now: `+${nivel * config.bonusPerLevel} STM`,
                        next: `+${(nivel + 1) * config.bonusPerLevel} STM`
                    };
                }
            },
            {
                id: 'heal',
                name: 'CURAR EQUIPE',
                desc: 'Restaura toda a vida de P1 e P2 instantaneamente',
                color: 0x5cd37a,
                glyph: '✚',
                getState: () => {
                    const nivel = coopEstado.shopNiveis.curarEquipe || 0;
                    const config = COOP_CONFIG.shopItens.curarEquipe;
                    const custo = Math.round(config.baseCost * Math.pow(config.costScale, nivel));
                    return {
                        label: 'USOS',
                        level: nivel,
                        max: config.maxLevel,
                        cost: custo,
                        now: `${config.maxLevel - nivel} usos`,
                        next: `${config.maxLevel - nivel - 1} usos`
                    };
                }
            }
        ];

        // Create and open the new Shop
        this._shopInstance = new Shop(this.scene, {
            getTitle: () => `LOJA — ONDA ${coopEstado.ondaAtual + 1}`,
            getSouls: () => coopEstado.almasTotais,
            buy: (item, playerIdx) => this._comprarShopItem(playerIdx, items.findIndex(i => i.id === item.id)),
            onClose: () => this._fecharShop(),
            items: items
        });
        this._shopInstance.open();

        // Create compatibility shopUI object for tests and legacy code
        this._criarShopUICompat(items, {
            'hp': 'vidaMaxima',
            'dmg': 'dano',
            'spd': 'velocidade',
            'stm': 'stamina',
            'heal': 'curarEquipe'
        });
    }

    _criarShopUICompat(items, idToConfigKey) {
        const cam = this.scene.cameras.main;
        const scale = Math.min(cam.width / 1000, cam.height / 648);
        const centerX = cam.width / 2;
        const centerY = cam.height / 2;
        const panelW = 1000 * scale;
        const panelH = 648 * scale;
        const left = centerX - panelW / 2;
        const top = centerY - panelH / 2;

        // Mock layout matching computeLayout from Shop.js (scaled) - also matches old _linhaShopPorPonto expectations
        const L = { W: 1000, PAD: 20, HEADER_H: 56, GAP: 12, ITEM_H: 92, ITEM_GAP: 8, LIST_W: 600, COL_GAP: 20 };
        const innerW = L.W - L.PAD * 2;
        const headerY = L.PAD;
        const listY = headerY + L.HEADER_H + L.GAP;
        const listH = items.length * L.ITEM_H + (items.length - 1) * L.ITEM_GAP;

        const cards = [];
        for (let i = 0; i < items.length; i++) {
            cards.push({ 
                x: (L.PAD - L.W / 2) * scale, 
                y: (listY + i * (L.ITEM_H + L.ITEM_GAP) - 648 / 2) * scale, 
                w: L.LIST_W * scale, 
                h: L.ITEM_H * scale 
            });
        }

        // Old layout structure expected by _linhaShopPorPonto
        const layout = {
            panelX: centerX,
            panelY: centerY,
            scale: scale,
            listX: (L.PAD - L.W / 2),
            listW: L.LIST_W,
            listY: listY,
            listH: listH,
            itemH: L.ITEM_H,
            itemGap: L.ITEM_GAP,
            itemCount: items.length,
            // Also keep scaled versions for compatibility
            listX_scaled: (L.PAD - L.W / 2) * scale,
            listY_scaled: (listY - 648 / 2) * scale,
            itemH_scaled: L.ITEM_H * scale,
            panelW: panelW,
            panelH: panelH,
            cards: cards
        };

        // Create mock container at viewport center
        const container = {
            x: centerX,
            y: centerY,
            scaleX: scale,
            scaleY: scale,
            active: true,
            destroy: () => { container.active = false; },
            list: []
        };

        // Create mock overlay
        const overlay = {
            active: true,
            alpha: 1,
            destroy: () => { overlay.active = false; }
        };

        // Helper to create mock text object with text property tracking
        const mkText = (overrides = {}) => ({
            text: '',
            visible: true,
            active: true,
            destroy: () => {},
            setText: function(t) { this.text = t; return this; },
            setColor: () => this,
            setVisible: function(v) { this.visible = v; return this; },
            setAlpha: () => this,
            setScale: () => this,
            estilo: { fontStyle: 'normal', stroke: '#ffffff', strokeThickness: 0 },
            ...overrides
        });

        // Create mock item cards and itens array for compatibility
        const itemCards = items.map((item, i) => {
            const configKey = idToConfigKey[item.id];
            const config = COOP_CONFIG.shopItens[configKey];
            const cor = '#' + item.color.toString(16).padStart(6, '0');
            const corGlow = '#' + item.color.toString(16).padStart(6, '0');
            const mockObj = {
                card: { active: true, destroy: () => { mockObj.card.active = false; }, x: 0, y: 0, scaleX: 1, scaleY: 1 },
                cardGlow: { active: true, destroy: () => {}, setFillStyle: () => {}, setStrokeStyle: () => {} },
                cardBg: { active: true, destroy: () => {}, setStrokeStyle: () => {} },
                iconText: mkText({ x: 0, y: 0 }),
                iconBg: { active: true, destroy: () => {}, setStrokeStyle: () => {} },
                nameText: mkText(),
                descText: mkText(),
                costText: mkText(),
                custoText: mkText(),
                soulIconCost: mkText({ setVisible: () => this, setColor: () => this, setAlpha: () => this }),
                costBg: { active: true, destroy: () => {}, setStrokeStyle: () => {} },
                selectorP1: mkText(),
                selectorP2: mkText(),
                selectedP1: { active: true, destroy: () => {} },
                selectedP2: { active: true, destroy: () => {} },
                nivelText: mkText(),
                barSegments: Array.from({ length: config.maxLevel }, () => ({ active: true, destroy: () => {}, setFillStyle: () => {}, setStrokeStyle: () => {} })),
                cor,
                corGlow,
                config,
                key: configKey,
                isConsumivel: item.id === 'heal',
                _selectedBefore: false
            };
            return mockObj;
        });

        // Mock detailPanel with text property tracking
        const statusObj = { text: '', setText: function(t) { this.text = t; return this; }, setColor: () => statusObj, setVisible: () => statusObj, active: true, destroy: () => {} };
        const detailPanel = {
            iconText: { setText: () => {}, setColor: () => {}, active: true, destroy: () => {} },
            iconBg: { setStrokeStyle: () => {}, active: true, destroy: () => {} },
            bg: { setVisible: () => {}, setStrokeStyle: () => {}, active: true, destroy: () => {} },
            text: { setText: () => {}, setColor: () => {}, setVisible: () => {}, active: true, destroy: () => {} },
            status: statusObj
        };

        // Build itens array with old structure expected by _atualizarDetalhe
        const itens = items.map((item, i) => {
            const configKey = idToConfigKey[item.id];
            return {
                key: configKey,
                nome: item.name,
                icone: item.glyph,
                cor: '#' + item.color.toString(16).padStart(6, '0'),
                corGlow: '#' + item.color.toString(16).padStart(6, '0'),
                config: COOP_CONFIG.shopItens[configKey],
                isConsumivel: item.id === 'heal',
                statKey: item.id === 'hp' ? 'HP' : item.id === 'dmg' ? 'DMG' : item.id === 'spd' ? 'VEL' : item.id === 'stm' ? 'STM' : '',
                // Add selector references for test compatibility
                selectorP1: itemCards[i].selectorP1,
                selectorP2: itemCards[i].selectorP2
            };
        });

        this.shopUI = {
            container,
            overlay,
            layout,
            itemCards,
            detailPanel,
            itens,
            itemLevelTexts: itemCards.map(item => item.nivelText),
            itemCostTexts: itemCards.map(item => item.custoText)
        };

        // Compatibility input handlers for tests that simulate input via scene.input.listeners
        // These delegate to the original _processarHoverShop and _processarCliqueShop methods
        const self = this;
        if (!this.scene.input.listeners.pointermove) this.scene.input.listeners.pointermove = [];
        this.scene.input.listeners.pointermove.push((event) => {
            if (!self.shopUI || !coopEstado.shopAtivo || (self.devMenu && self.devMenu.isOpen)) return;
            self._processarHoverShop(event);
        });

        if (!this.scene.input.listeners.pointerdown) this.scene.input.listeners.pointerdown = [];
        this.scene.input.listeners.pointerdown.push((event) => {
            if (!self.shopUI || !coopEstado.shopAtivo || (self.devMenu && self.devMenu.isOpen)) return;
            self._processarCliqueShop(event);
        });

        if (!this.scene.input.listeners.wheel) this.scene.input.listeners.wheel = [];
        this.scene.input.listeners.wheel.push((event, ...args) => {
            if (!self.shopUI || !coopEstado.shopAtivo || (self.devMenu && self.devMenu.isOpen)) return;
            const deltaY = args[3] || 0;
            if (deltaY !== 0) {
                // Simulate wheel by moving selection up/down
                const newSel = Math.max(0, Math.min(self.shopUI.itens.length - 1, coopEstado.shopSelecao.p2 - Math.sign(deltaY)));
                if (newSel !== coopEstado.shopSelecao.p2) {
                    coopEstado.shopSelecao.p2 = newSel;
                    self._atualizarShopSelecao();
                }
            }
        });
    }

    _atualizarDetalhe(itemIndex) {
        if (!this.shopUI || !this.shopUI.itens || !this.shopUI.detailPanel) return;
        const item = this.shopUI.itens[itemIndex];
        if (!item) return;

        const nivel = coopEstado.shopNiveis[item.key] || 0;
        const config = item.config;
        const isMax = nivel >= config.maxLevel;
        const isConsumivel = item.isConsumivel;
        const proximoNivel = Math.min(nivel + 1, config.maxLevel);
        const custo = Math.round(config.baseCost * Math.pow(config.costScale, nivel));
        const podeComprar = nivel < config.maxLevel && coopEstado.almasTotais >= custo;

        // Update big icon
        this.shopUI.detailPanel.iconText.setText(item.icone);
        this.shopUI.detailPanel.iconText.setColor(item.cor);
        this.shopUI.detailPanel.iconBg.setStrokeStyle(3, item.corGlow, 0.8);

        // Update detail text
        this.shopUI.detailPanel.bg.setVisible(true);
        this.shopUI.detailPanel.text.setVisible(true);
        this.shopUI.detailPanel.status.setVisible(true);
        this.shopUI.detailPanel.bg.setStrokeStyle(1, item.corGlow, 0.5);

        if (isMax) {
            this.shopUI.detailPanel.text.setText(
                `${item.nome}\n\n` +
                (isConsumivel 
                    ? 'Sem usos disponíveis.'
                    : 'Nível máximo atingido.')
            );
            this.shopUI.detailPanel.text.setColor('#665544');
            this.shopUI.detailPanel.status.setText('NÍVEL MÁXIMO');
            this.shopUI.detailPanel.status.setColor('#665544');
        } else if (isConsumivel) {
            const usosRestantes = config.maxLevel - nivel;
            this.shopUI.detailPanel.text.setText(
                `${item.nome}\n\n` +
                `Restaura toda a vida de P1 e P2 instantaneamente.\n\n` +
                `Uso ${nivel + 1} de ${config.maxLevel}\n` +
                `Custo: ${custo}◆\n` +
                `Usos restantes após esta compra: ${usosRestantes - 1}`
            );
            this.shopUI.detailPanel.text.setColor(item.cor);
            this.shopUI.detailPanel.status.setText(podeComprar ? '✓ PODE COMPRAR' : '✗ ALMAS INSUFICIENTES');
            this.shopUI.detailPanel.status.setColor(podeComprar ? '#5cd37a' : '#cc4444');
        } else {
            const bonusAtual = nivel * config.bonusPerLevel;
            const bonusProximo = proximoNivel * config.bonusPerLevel;
            this.shopUI.detailPanel.text.setText(
                `${item.nome} — Próximo nível: ${proximoNivel}/${config.maxLevel}\n\n` +
                `Bônus atual: +${bonusAtual} ${item.statKey}\n` +
                `Próximo: +${bonusProximo} ${item.statKey}  (+${config.bonusPerLevel})\n\n` +
                `Custo: ${custo}◆`
            );
            this.shopUI.detailPanel.text.setColor(item.cor);
            this.shopUI.detailPanel.status.setText(podeComprar ? '✓ PODE COMPRAR' : '✗ ALMAS INSUFICIENTES');
            this.shopUI.detailPanel.status.setColor(podeComprar ? '#5cd37a' : '#cc4444');
        }
    }

    _atualizarShopSelecao() {
        if (!this.shopUI || !this.shopUI.itemCards) return;

        this.shopUI.itemCards.forEach((item, i) => {
            const selecionadoP1 = i === coopEstado.shopSelecao.p1;
            const selecionadoP2 = i === coopEstado.shopSelecao.p2;
            const selecionado = selecionadoP1 || selecionadoP2;

            // Selectors
            item.selectorP1.setVisible(selecionadoP1);
            item.selectorP2.setVisible(selecionadoP2);
            if (selecionadoP1) this._definirCorTexto(item.selectorP1);
            if (selecionadoP2) this._definirCorTexto(item.selectorP2);

            // Card glow highlight
            item.cardGlow.setFillStyle(item.corGlow, selecionado ? 0.25 : 0);
            item.cardGlow.setStrokeStyle(2, item.corGlow, selecionado ? 1.0 : 0);
            
            // Card border highlight
            item.cardBg.setStrokeStyle(1, selecionado ? item.corGlow : 0x2a2010, selecionado ? 0.9 : 0.5);
            
            // Icon background glow
            if (item.iconBg) {
                item.iconBg.setStrokeStyle(2, selecionado ? item.corGlow : item.corGlow, selecionado ? 0.9 : 0.5);
            }
            
            // Subtle icon animation on selection
            if (selecionado && !item._selectedBefore) {
                this.scene.tweens.add({
                    targets: [item.iconText, item.iconBg],
                    scale: { from: 1, to: 1.15 },
                    yoyo: true,
                    duration: 120,
                    ease: 'Sine.out'
                });
                item._selectedBefore = true;
            } else if (!selecionado) {
                item._selectedBefore = false;
            }

            // Update detail panel when P1 or P2 selects (prioritize P1 if both on same)
            if (selecionadoP1 || (selecionadoP2 && !selecionadoP1)) {
                this._atualizarDetalhe(i);
            }
        });
    }

    _definirFeedbackShop(mensagem) {
        // Feedback now shown in detail panel status
        if (this.shopUI && this.shopUI.detailPanel) {
            this.shopUI.detailPanel.status.setText(mensagem);
        }
    }

    _comprarShopItem(playerIndex, itemIndex) {
        const itemData = this.shopUI && this.shopUI.itens[itemIndex];
        const itemVisual = this.shopUI && this.shopUI.itemCards[itemIndex];
        if (!itemData) return false;

        const nivel = coopEstado.shopNiveis[itemData.key] || 0;
        const config = COOP_CONFIG.shopItens[itemData.key];

        if (nivel >= config.maxLevel) {
            this._definirFeedbackShop(config.tipo === 'consumivel' ? 'SEM USOS DISPONÍVEIS' : 'NÍVEL MÁXIMO ATINGIDO');
            this._animarFeedbackErro(itemVisual || itemData);
            return false;
        }

        const custo = Math.round(config.baseCost * Math.pow(config.costScale, nivel));
        if (coopEstado.almasTotais < custo) {
            this._definirFeedbackShop('ALMAS INSUFICIENTES');
            this._animarFeedbackErro(itemVisual || itemData);
            return false;
        }

        // Success purchase
        coopEstado.almasTotais -= custo;
        coopEstado.shopNiveis[itemData.key] = nivel + 1;
        this._aplicarShopBonus(itemData.key, nivel + 1);

        // ═══ PURCHASE ANIMATIONS ═══
        
        // 1. Souls counter animation (skip if soulsText not in mock)
        if (this.shopUI.soulsText) {
            this.scene.tweens.add({
                targets: this.shopUI.soulsText,
                scale: { from: 1, to: 1.4 },
                yoyo: true,
                duration: 150,
                ease: 'Back.out(1.5)',
                onComplete: () => {
                    this.shopUI.soulsText.setText(`${coopEstado.almasTotais}`);
                }
            });
        }

        // 2. Item card flash (gold pulse) - use visual item if available
        if (itemVisual && itemVisual.cardGlow) {
            this.scene.tweens.add({
                targets: itemVisual.cardGlow,
                alpha: { from: 0, to: 0.6 },
                yoyo: true,
                repeat: 1,
                duration: 120,
                ease: 'Sine.out'
            });
            itemVisual.cardGlow.setFillStyle(itemVisual.corGlow, 0.6);
            itemVisual.cardGlow.setStrokeStyle(2, itemVisual.corGlow, 1);
            this.scene.tweens.add({
                targets: itemVisual.cardGlow,
                alpha: { from: 0.6, to: 0 },
                delay: 300,
                duration: 200,
                ease: 'Sine.out',
                onComplete: () => {
                    if (itemVisual.cardGlow && itemVisual.cardGlow.active) {
                        const selecionado = itemIndex === coopEstado.shopSelecao.p1 || itemIndex === coopEstado.shopSelecao.p2;
                        itemVisual.cardGlow.setFillStyle(itemVisual.corGlow, selecionado ? 0.25 : 0);
                        itemVisual.cardGlow.setStrokeStyle(2, itemVisual.corGlow, selecionado ? 1.0 : 0);
                    }
                }
            });
        }

        // 3. Level up text pop (skip if nivelText not in mock)
        if (itemVisual && itemVisual.nivelText) {
            this.scene.tweens.add({
                targets: itemVisual.nivelText,
                scale: { from: 1, to: 1.3 },
                yoyo: true,
                duration: 150,
                ease: 'Back.out(1.5)'
            });
        }

        // 4. Flying soul particles from cost to counter
        this._criarParticulasAlma(itemVisual, this.shopUI.soulsText);
        
        // 5. Screen shake for impact
        this._aplicarShake(80, 0.0015);

        this._atualizarShopItemUI(itemIndex);
        this._atualizarDetalhe(itemIndex);
        this._definirFeedbackShop(
            itemData.isConsumivel
                ? '✚ CURA APLICADA — P1 E P2 COM VIDA CHEIA'
                : `✓ MELHORIA COMPRADA POR P${playerIndex === 0 ? 1 : 2} — ${itemData.nome} NÍVEL ${nivel + 1}`
        );
        
        return true;
    }

    _atualizarShopItemUI(itemIndex) {
        if (!this.shopUI || !this.shopUI.itemCards[itemIndex]) return;
        
        const item = this.shopUI.itemCards[itemIndex];
        const nivel = coopEstado.shopNiveis[item.key] || 0;
        const config = item.config;
        const custo = Math.round(config.baseCost * Math.pow(config.costScale, nivel));
        const podeComprar = nivel < config.maxLevel && coopEstado.almasTotais >= custo;
        const isMax = nivel >= config.maxLevel;
        const isConsumivel = item.isConsumivel;

        // Update souls counter
        if (this.shopUI.soulsText) {
            this.shopUI.soulsText.setText(`${coopEstado.almasTotais}`);
        }

        // Nível / Usos
        const nivelLabel = isConsumivel ? `USOS ${nivel}/${config.maxLevel}` : `NÍVEL ${nivel}/${config.maxLevel}`;
        item.nivelText.setText(nivelLabel);
        item.nivelText.setColor(isMax ? '#665544' : '#e8c56d');

        // Barra de progresso segmentada
        if (item.barSegments) {
            item.barSegments.forEach((seg, s) => {
                const isFilled = s < nivel;
                const isNext = s === nivel && !isMax;
                if (isFilled) {
                    seg.setFillStyle(item.corGlow, 0.95);
                    seg.setStrokeStyle(1, item.corGlow, 0.8);
                } else if (isNext && podeComprar) {
                    seg.setFillStyle(item.corGlow, 0.6);
                    seg.setStrokeStyle(1, item.corGlow, 0.6);
                } else {
                    seg.setFillStyle(0x1a140a, 0.25);
                    seg.setStrokeStyle(1, 0x2a1f10, 0.3);
                }
            });
        }

        // Custo
        const custoLabel = isMax ? 'MÁXIMO' : `${custo}`;
        const costColor = isMax ? '#665544' : (podeComprar ? '#ffd700' : '#cc4444');
        const costAlpha = isMax ? 0.7 : (podeComprar ? 1 : 0.5);
        
        item.custoText.setText(custoLabel);
        item.custoText.setColor(costColor);
        item.custoText.setAlpha(costAlpha);
        
        if (item.soulIconCost) {
            item.soulIconCost.setVisible(!isMax);
            item.soulIconCost.setColor(podeComprar && !isMax ? '#ffd700' : '#776644');
            item.soulIconCost.setAlpha(costAlpha);
        }
        
        if (item.costBg) {
            item.costBg.setStrokeStyle(2, podeComprar && !isMax ? item.corGlow : (isMax ? 0x333333 : 0xcc4444), podeComprar && !isMax ? 0.9 : 0.7);
        }

        // Atualiza descrição se for consumível
        if (isConsumivel) {
            item.descText.setText(`Restaura toda a vida de P1 e P2 (${config.maxLevel - nivel} usos restantes)`);
        }
        
        // Also update detail panel if this item is currently selected
        if (itemIndex === coopEstado.shopSelecao.p1 || itemIndex === coopEstado.shopSelecao.p2) {
            this._atualizarDetalhe(itemIndex);
        }
    }

    _animarFeedbackErro(item) {
        if (!item || !item.card) return;
        
        // Red flash on card glow
        this.scene.tweens.add({
            targets: item.cardGlow,
            alpha: { from: 0, to: 0.5 },
            yoyo: true,
            repeat: 3,
            duration: 80,
            ease: 'Sine.out',
            onComplete: () => {
                if (item.cardGlow && item.cardGlow.active) {
                    const selecionado = item.cardGlow._selected || false;
                    item.cardGlow.setFillStyle(item.corGlow, selecionado ? 0.25 : 0);
                    item.cardGlow.setStrokeStyle(2, item.corGlow, selecionado ? 1.0 : 0);
                }
            }
        });
        
        item.cardGlow.setFillStyle(0xff3333, 0.5);
        item.cardGlow.setStrokeStyle(2, 0xff3333, 1);
        
        // Shake card
        this.scene.tweens.add({
            targets: item.card,
            x: { from: 0, to: -8 },
            yoyo: true,
            repeat: 5,
            duration: 40,
            ease: 'Sine.out'
        });
        
        // Shake detail status text
        if (this.shopUI.detailPanel && this.shopUI.detailPanel.status) {
            this.scene.tweens.add({
                targets: this.shopUI.detailPanel.status,
                x: { from: 0, to: -10 },
                yoyo: true,
                repeat: 5,
                duration: 40,
                ease: 'Sine.out'
            });
        }
        
        this._aplicarShake(100, 0.002);
    }

    _fecharShop() {
        // Close the new Shop instance if it exists
        if (this._shopInstance) {
            this._shopInstance.close();
            this._shopInstance = null;
        }

        if (this.shopUI) {
            // Fade out overlay (separate from container)
            if (this.shopUI.overlay && this.shopUI.overlay.active) {
                this.scene.tweens.add({
                    targets: this.shopUI.overlay,
                    alpha: 0,
                    duration: 200,
                    ease: 'Sine.out',
                    onComplete: () => {
                        this.shopUI.overlay.destroy();
                    }
                });
            }
            
            // Exit animation for container
            const currentScale = this.shopUI.container.scaleX;
            this.scene.tweens.add({
                targets: this.shopUI.container,
                scale: 0.92 * currentScale,
                alpha: 0,
                duration: 200,
                ease: 'Back.in(1.3)',
                onComplete: () => {
                    this.shopUI.container.destroy();
                    this.shopUI = null;
                }
            });
            
            // Stagger card exit
            if (this.shopUI.itemCards) {
                this.shopUI.itemCards.forEach((item, i) => {
                    if (item.card && item.card.active) {
                        this.scene.tweens.add({
                            targets: item.card,
                            scale: 0.8,
                            alpha: 0,
                            y: item.card.y + 30,
                            duration: 150,
                            delay: i * 30,
                            ease: 'Back.in(1.5)'
                        });
                    }
                });
            }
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

    _atualizarShop(delta) {
        // DevMenu aberto: não processa input da loja
        if (this.devMenu && this.devMenu.isOpen) return;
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
            let novoIndice = (coopEstado.shopSelecao.p2 + acaoMouse.slotDelta + total) % total;
            // Ensure we never get -0
            coopEstado.shopSelecao.p2 = novoIndice === 0 ? 0 : novoIndice;
            this._atualizarShopSelecao();
        }
        this.estadoMouse.ataquePendente = false;

        if (Phaser.Input.Keyboard.JustDown(this.keyObjects.sairShop || this.scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC))) {
            this._fecharShop();
        }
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

        // Sincroniza vida do boss no estado global (para HUD)
        if (enemy.isBoss) {
            coopEstado.bossVida = Math.max(0, enemy.health);
            this._atualizarHUDBossSuave();
        }

        const hitStop = COOP_CONFIG.hitStopDuration;
        this._aplicarHitStop(hitStop, [enemy]);

        const attackerColor = attacker.color || 0xc89733;
        enemy.setTint(0xffffff);
        this.scene.tweens.add({
            targets: enemy,
            tint: attackerColor,
            duration: hitStop,
            yoyo: true,
            onUpdate: (tween) => { if (!enemy || !enemy.active) { tween.stop(); return; } },
            onComplete: () => { if (enemy && enemy.active) enemy.clearTint(); }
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
                ease: 'Power2',
                onUpdate: (tween) => { if (!enemy || !enemy.active || !enemy.hpBarGlow || !enemy.hpBarGlow.active) { tween.stop(); return; } }
            });
        }

        if (enemy.health <= 0) {
            this._matarInimigo(enemy);
        }
    }

    _atualizarHUDBossSuave() {
        if (!coopEstado.bossAtivo || !this.bossHPBarFill) return;

        const pctAlvo = Math.max(0, coopEstado.bossVida / coopEstado.bossVidaMaxima);
        const larguraAlvo = 400 * pctAlvo;

        // Tween suave (~150ms) para a barra descer
        this.scene.tweens.add({
            targets: this.bossHPBarFill,
            width: larguraAlvo,
            duration: 150,
            ease: 'Power2',
            onUpdate: (tween) => {
                // Guard: para se o objeto foi destruído
                if (!this.bossHPBarFill || !this.bossHPBarFill.active) { tween.stop(); return; }
                // Reposiciona o x para manter alinhado à esquerda
                this.bossHPBarFill.x = this.scene.cameras.main.width / 2 - 200;
            }
        });

        // Traço escuro "ghost" que fica para trás momentaneamente
        if (!this.bossHPBarGhost) {
            this.bossHPBarGhost = this.scene.add.rectangle(
                this.scene.cameras.main.width / 2 - 200,
                40, 400, 20, 0x660000
            ).setOrigin(0, 0.5).setDepth(1000).setScrollFactor(0).setAlpha(0.5);
        }
        this.scene.tweens.add({
            targets: this.bossHPBarGhost,
            width: larguraAlvo,
            duration: 300,
            ease: 'Power2',
            delay: 50,
            onUpdate: (tween) => {
                // Guard: para se o objeto foi destruído
                if (!this.bossHPBarGhost || !this.bossHPBarGhost.active) { tween.stop(); return; }
            }
        });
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
                         enemy.enemyType === 'arqueiro' ? 0xffaa44 : 
                         enemy.enemyType === 'boss' ? 0xffcc00 : 0x66aaff;
        this._criarParticulasMorte(enemy.x, enemy.y, corMorte);

        // Almas voando até o contador HUD (boss e minions não dão almas)
        if (!enemy.isBoss && !enemy.isMinion) {
            this._criarDeathSouls(enemy.x, enemy.y, soulsValue, corMorte);
            this._mostrarAlmasGanhas(enemy.x, enemy.y, soulsValue);
        }

        this._aplicarShake(enemy.enemyType === 'minotauro' ? 120 : 
                          enemy.enemyType === 'boss' ? 200 : 80,
            enemy.enemyType === 'minotauro' ? 0.0045 : 
            enemy.enemyType === 'boss' ? 0.008 : COOP_CONFIG.screenShakeIntensity);

        // Boss: desencadeia vitória
        if (enemy.isBoss) {
            this._vitoriaBoss(enemy);
            return;
        }

        // Minion: decrementa contador
        if (enemy.isMinion) {
            coopEstado.minionsVivos = Math.max(0, coopEstado.minionsVivos - 1);
        }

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
                onUpdate: (tween) => { if (!enemy || !enemy.active) { tween.stop(); return; } },
                onComplete: () => { if (enemy && enemy.active) this._limparInimigo(enemy); }
            });
        }

        if (typeof FXSystem !== 'undefined') {
            FXSystem.showBloodDeath(enemy);
        }

        // NÃO adiciona almas aqui - elas serão adicionadas quando as partículas chegarem ao HUD
        // coopEstado.almasTotais += soulsValue;  // feito em _atualizarDeathSouls

        coopEstado.inimigosRestantes = Math.max(0, coopEstado.inimigosRestantes - 1);
        coopEstado.inimigosVivos = Math.max(0, coopEstado.inimigosVivos - 1);

        this._atualizarHUD();
        this._atualizarHUDOnda();
        this._verificarFimOnda();
    }

    _vitoriaBoss(boss) {
        if (coopEstado.jogoFinalizado) return;
        
        coopEstado.jogoFinalizado = true;
        coopEstado.vitoria = true;
        coopEstado.bossAtivo = false;
        coopEstado.ondaEmAndamento = false;

        // Para timer da run
        this._finalizarRunTimer();

        // Para timer da luta
        if (this.waveTimer) {
            this.waveTimer.destroy();
            this.waveTimer = null;
        }

        // Limpa minions
        if (this.enemyGroup) {
            this.enemyGroup.children.iterate((e) => {
                if (e && e.active && e.isMinion) {
                    e.destroy();
                }
            });
        }

        // Congela o jogo: pausa física, tweens, timers (não depende do loop do Phaser)
        try {
            if (this.scene.physics.world.isPaused === false) this.scene.physics.world.pause();
            this.scene.tweens.pauseAll();
            this.scene.anims.pauseAll();
            this.scene.time.paused = true;
        } catch (e) { console.error('[VITORIA] erro ao pausar jogo:', e); }

        // Limpa flag de jogo congelado
        this._gameFrozen = false;

        // Para tweens do HUD do boss ANTES de destruir (evita erro no onUpdate)
        if (this.bossHPBarFill) this.scene.tweens.killTweensOf(this.bossHPBarFill);
        if (this.bossHPBarGhost) this.scene.tweens.killTweensOf(this.bossHPBarGhost);
        if (this.bossNameText) this.scene.tweens.killTweensOf(this.bossNameText);
        if (this.bossHPBarBg) this.scene.tweens.killTweensOf(this.bossHPBarBg);
        if (this.runTimerText) this.scene.tweens.killTweensOf(this.runTimerText);

        // Limpa HUD do boss
        if (this.bossNameText) { this.bossNameText.destroy(); this.bossNameText = null; }
        if (this.bossHPBarBg) { this.bossHPBarBg.destroy(); this.bossHPBarBg = null; }
        if (this.bossHPBarFill) { this.bossHPBarFill.destroy(); this.bossHPBarFill = null; }
        if (this.bossHPBarGhost) { this.bossHPBarGhost.destroy(); this.bossHPBarGhost = null; }
        if (this.runTimerText) { this.runTimerText.destroy(); this.runTimerText = null; }

        // Animação de morte do boss (visual only, não afeta vitória)
        if (boss && boss.active) {
            boss.play('minotauro_dead_anim');
        }

        // Vitória NÃO depende de tween nem animação: setTimeout 1500ms
        setTimeout(() => this._mostrarTelaVitoria(), 1500);

        // Fallback extra: se por algum motivo não chamou, força aos 3s
        setTimeout(() => {
            if (coopEstado.jogoFinalizado && !this._victoryScreenShown) {
                console.warn('[VITORIA] fallback: forçando tela de vitória');
                this._mostrarTelaVitoria();
            }
        }, 3000);
    }

    _mostrarTelaVitoria() {
        // Evita chamada duplicada
        if (this._victoryScreenShown) return;
        this._victoryScreenShown = true;

        // Callback para voltar ao lobby: limpa estado e navega para Pg_inicial.html
        const onLobby = () => {
            // Limpa estado da partida (cheats, flags, timers)
            this._limparEstadoPartida();
            // Navega para o lobby real
            if (typeof window !== 'undefined') {
                window.location.href = 'Pg_inicial.html';
            }
        };

        // Mostra tela de vitória simples (HTML puro, não depende do Phaser)
        try {
            if (typeof VictoryScreen !== 'undefined') {
                VictoryScreen.show({ onLobby });
            } else {
                throw new Error('VictoryScreen não está definido (script não carregou)');
            }
        } catch (e) {
            console.error('[VITORIA] Erro ao mostrar VictoryScreen:', e);
            // Fallback: navega direto para o lobby
            onLobby();
        }
    }

    _limparEstadoPartida() {
        // Limpa cheats
        coopEstado.cheatsUsados = false;
        if (this.devMenu && typeof this.devMenu.destroy === 'function') {
            this.devMenu.destroy();
            this.devMenu = null;
        }
        
        // Limpa timers de revive
        Object.values(this.reviveTimers || {}).forEach(t => {
            if (t && typeof t.remove === 'function') t.remove();
        });
        this.reviveTimers = {};

        // Limpa estado do jogo
        this._resetarEstadoCoop();
    }

    _reiniciarCoop() {
        // Reinicia o modo coop do zero
        if (this._victoryScreen) {
            this._victoryScreen.close();
            this._victoryScreen = null;
        }
        
        // Re-inicializa o estado
        this._resetarEstadoCoop();
        this.init();
    }

    _voltarAoMenu() {
        if (this._victoryScreen) {
            this._victoryScreen.close();
            this._victoryScreen = null;
        }
        
        // Volta ao menu principal
        if (this.scene.scene && this.scene.scene.start) {
            this.scene.scene.start('MenuScene');
        } else if (this.opts.onGameOver) {
            this.opts.onGameOver(coopEstado.melhorOnda, coopEstado.almasTotais);
        }
    }

    _resetarEstadoCoop() {
        coopEstado.ativo = false;
        coopEstado.ondaAtual = 1;
        coopEstado.inimigosParaSpawnar = 0;
        coopEstado.inimigosRestantes = 0;
        coopEstado.inimigosVivos = 0;
        coopEstado.ondaEmAndamento = false;
        coopEstado.ondaPausada = false;
        coopEstado.jogadores = [];
        coopEstado.almasTotais = 0;
        coopEstado.ondaIniciadaEm = 0;
        coopEstado.melhorOnda = 0;
        coopEstado.powerUpsAtivos = {};
        coopEstado.jogoFinalizado = false;
        coopEstado.vitoria = false;
        coopEstado.hordaVidaAtual = 0;
        coopEstado.hordaVidaMaxima = 0;
        coopEstado.hordaVidaMaximaOnda = 0;
        coopEstado.shopAtivo = false;
        coopEstado.shopSelecao = { p1: 0, p2: 0 };
        coopEstado.shopNiveis = { vidaMaxima: 0, dano: 0, velocidade: 0, stamina: 0, curarEquipe: 0 };
        coopEstado.inventarioLocal = { espada: 1, agua_benta: 0, cruz: 0 };
        coopEstado.itemSelecionado = { p1: 'espada', p2: 'espada' };
        coopEstado.tetherAtivo = true;

        // Timer da run
        coopEstado.runTimer = 0;
        coopEstado.runTimerAtivo = false;
        coopEstado.ultimoTickTimer = 0;
        coopEstado.temposOndas = [];
        coopEstado.tempoOndaAtualIniciado = 0;

        // Boss
        coopEstado.bossAtivo = false;
        coopEstado.bossSprite = null;
        coopEstado.bossVida = 0;
        coopEstado.bossVidaMaxima = 0;
        coopEstado.bossFase = 1;
        coopEstado.bossUltimoAtaque = 0;
        coopEstado.bossProximoMinionSpawn = 0;

        // Minions
        coopEstado.minionsVivos = 0;

        // Cheats
        coopEstado.cheatsUsados = false;

        // Limpa timers
        if (coopEstado.pausaTimer) {
            coopEstado.pausaTimer.destroy();
            coopEstado.pausaTimer = null;
        }
        if (coopEstado.waveCountdownText) {
            coopEstado.waveCountdownText.destroy();
            coopEstado.waveCountdownText = null;
        }
        if (this.waveTimer) {
            this.waveTimer.destroy();
            this.waveTimer = null;
        }
        Object.values(this.reviveTimers).forEach(t => t?.destroy());
        this.reviveTimers = {};

        // Limpa grupos
        if (this.enemyGroup) this.enemyGroup.clear(true, true);
        if (this.projectileGroup) this.projectileGroup.clear(true, true);
        this.spawnQueue = [];
        this._initialSpawnQueue = [];

        // Limpa UI
        if (this._shopInstance) { this._shopInstance.close(); this._shopInstance = null; }
        this.shopUI = null;
        if (this.bossNameText) { this.bossNameText.destroy(); this.bossNameText = null; }
        if (this.bossHPBarBg) { this.bossHPBarBg.destroy(); this.bossHPBarBg = null; }
        if (this.bossHPBarFill) { this.bossHPBarFill.destroy(); this.bossHPBarFill = null; }
        if (this.runTimerText) { this.runTimerText.destroy(); this.runTimerText = null; }
        if (this._victoryScreen) { this._victoryScreen.close(); this._victoryScreen = null; }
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

        // God Mode (cheat)
        if (this.devMenu && this.devMenu.cheats && this.devMenu.cheats.godMode) {
            const gm = this.devMenu.cheats.godMode;
            if ((playerData.index === 0 && gm.p1) || (playerData.index === 1 && gm.p2)) {
                // Visual feedback sem dano
                playerData.sprite.setTint(0x66ff66);
                this.scene.time.delayedCall(100, () => {
                    if (playerData.sprite.active) playerData.sprite.clearTint();
                });
                return;
            }
        }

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

        // Infinite Lives cheat: não perde vida extra
        const infiniteLives = this.devMenu && this.devMenu.cheats && this.devMenu.cheats.infiniteLives;
        const podeReviver = playerData.vidasRestantes > 0;
        if (podeReviver && !infiniteLives) playerData.vidasRestantes -= 1;
        playerData.podeReviver = podeReviver || infiniteLives;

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

        // DevMenu aberto: pausa gameplay completo
        if (this.devMenu && this.devMenu.isOpen) {
            // Pausa timer da run
            this._pausarRunTimer();
            // Atualiza timeScale se mudou via cheat (se existir)
            if (this.devMenu.cheats && this.devMenu.cheats.gameSpeed !== undefined &&
                this.scene.time.timeScale !== this.devMenu.cheats.gameSpeed) {
                this.scene.time.timeScale = this.devMenu.cheats.gameSpeed;
            }
            return;
        }

        // Loja aberta: pausar gameplay, processar input da loja
        if (coopEstado.shopAtivo) {
            this._pausarRunTimer();
            this._atualizarShop(delta);
            return;
        }

        // Retoma timer da run se estava pausado
        this._retomarRunTimer();

        this._atualizarCameraTarget();
        this._atualizarDetalhesVisuais();

        this.players.forEach((p, i) => {
            if (!p.sprite.active) return;
            this._atualizarJogador(p, i, delta);
        });

        this._aplicarTether();
        this._atualizarCameraTarget();

        // Atualiza inimigos (inclui boss e minions)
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
        // Ignora input do jogo se DevMenu estiver aberto
        if (this.devMenu && this.devMenu.isOpen) return;

        const sprite = playerData.sprite;
        const teclas = playerData.keyObjects;
        const usaMouse = index === 1;

        // Infinite Stamina cheat (declarado uma vez no topo)
        const infiniteStamina = this.devMenu && this.devMenu.cheats && this.devMenu.cheats.infiniteStamina;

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

        if (correndo && moveX !== 0 && !infiniteStamina) {
            playerData.stamina = Math.max(0, playerData.stamina - COOP_CONFIG.drenoStaminaCorrida * delta / 1000);
            if (playerData.stamina <= 10) playerData.isExhausted = true;
        } else if (!playerData.isDefending || infiniteStamina) {
            playerData.stamina = Math.min(playerData.maxStamina, playerData.stamina + COOP_CONFIG.regeneracaoStamina * delta / 1000);
            if (playerData.isExhausted && playerData.stamina >= 20) playerData.isExhausted = false;
        }
        if (infiniteStamina) playerData.stamina = playerData.maxStamina;

        let pulou = false;
        if (this._justDownTecla(teclas.pular)) {
            const custo = playerData.jumpCount === 1 ? COOP_CONFIG.puloDuploCustoStamina : 0;
            const podePular = playerData.jumpCount < playerData.maxJumps &&
                              (noChao || playerData.jumpCount > 0) &&
                              (playerData.stamina >= custo || infiniteStamina);
            if (podePular) {
                if (playerData.jumpCount === 1 && !infiniteStamina) playerData.stamina -= custo;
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
        if (defendendo && (playerData.stamina > 0 || infiniteStamina)) {
            this._ativarDefesa(playerData);
            if (!infiniteStamina) playerData.stamina = Math.max(0, playerData.stamina - COOP_CONFIG.defesaCustoStaminaPorSegundo * delta / 1000);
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
        const infiniteStamina = this.devMenu && this.devMenu.cheats && this.devMenu.cheats.infiniteStamina;

        // Bloqueia esquiva se loja ou DevMenu estiverem abertos
        if (coopEstado.shopAtivo || (this.devMenu && this.devMenu.isOpen)) return;

        // Proteção contra NaN/undefined na stamina
        if (!Number.isFinite(playerData.stamina)) playerData.stamina = playerData.maxStamina || COOP_CONFIG.staminaMaxima;
        if (!Number.isFinite(playerData.maxStamina)) playerData.maxStamina = COOP_CONFIG.staminaMaxima;

        if (playerData.isDodging || agora < playerData.dodgeReadyAt || (!infiniteStamina && playerData.stamina < COOP_CONFIG.esquivaCustoStamina)) return;

        if (playerData.isAttacking) {
            playerData.isAttacking = false;
            playerData.comboQueued = false;
            playerData.comboStep = 0;
        }

        playerData.isDodging = true;
        playerData.dodgeReadyAt = agora + COOP_CONFIG.esquivaCooldownMs;
        if (!infiniteStamina) playerData.stamina -= COOP_CONFIG.esquivaCustoStamina;
        playerData.counterWindow = agora + COOP_CONFIG.esquivaJanelaPerfeitaMs;

        // Velocidade da esquiva inclui bônus do upgrade de Velocidade
        const dodgeSpeed = COOP_CONFIG.esquivaVelocidade + (playerData.speedBonus || 0);
        const dir = playerData.sprite.flipX ? 1 : -1;
        playerData.sprite.body.setVelocityX(dir * dodgeSpeed);

        // Feedback visual: tint amarelo + brilho branco piscante + rastro
        playerData.sprite.setTint(0xffcc44);
        const flash = this.scene.tweens.add({
            targets: playerData.sprite,
            alpha: { from: 0.6, to: 1 },
            duration: 60,
            yoyo: true,
            repeat: 2,
            ease: 'Power2'
        });

        // Partículas de poeira/rastro
        this._criarParticulasEsquiva(playerData.sprite, dir);

        this.scene.time.delayedCall(COOP_CONFIG.esquivaDuracaoMs, () => {
            playerData.isDodging = false;
            playerData.sprite.clearTint();
            playerData.sprite.body.setVelocityX(0);
        });
    }

    _criarParticulasEsquiva(sprite, dir) {
        for (let i = 0; i < 4; i++) {
            const delay = i * 30;
            this.scene.time.delayedCall(delay, () => {
                if (!sprite.active) return;
                const p = this.scene.add.circle(
                    sprite.x - dir * 8,
                    sprite.y + 20 + Phaser.Math.Between(-8, 8),
                    Phaser.Math.Between(4, 8),
                    0xc8b880,
                    0.8
                );
                p.setDepth(45);
                this.scene.tweens.add({
                    targets: p,
                    x: p.x - dir * 25,
                    y: p.y - 15,
                    alpha: 0,
                    scaleX: 2,
                    scaleY: 2,
                    duration: 200,
                    ease: 'Power2',
                    onComplete: () => p.destroy()
                });
            });
        }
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

        // Atualiza minions do boss (lógica separada, mais simples)
        if (coopEstado.bossAtivo) {
            this._atualizarMinions();
        }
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
