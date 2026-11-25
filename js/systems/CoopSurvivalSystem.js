// ============================================================
// COOP SURVIVAL SYSTEM — Modo cooperativo de sobrevivência
// Dois jogadores, ondas infinitas com spawn escalonado, bosses,
// inimigos variados e HUD de ondas com contagem regressiva
// ============================================================

// ============================================================
// CONSTANTES DE CONFIGURAÇÃO — TUDO AJUSTÁVEL AQUI
// ============================================================
const COOP_CONFIG = {
    // ── Mundo ──────────────────────────────────────────────
    mapaLargura: 50000,
    spawnY: 560,
    groundLineY: 700,

    // ── Jogadores ──────────────────────────────────────────
    vidaMaxima: 200,
    staminaMaxima: 120,
    vidaCompartilhada: true,
    danoBaseJogador: 35,
    maxDistanciaTela: 1.0,          // multiplicador da largura da tela (1.0 = 1 tela)
    tetherForca: 120,               // força que puxa jogadores juntos

    // ── Ondas ──────────────────────────────────────────────
    ondaInicial: 1,
    inimigosBasePorOnda: 5,           // 5 + onda * 2
    inimigosIncrementoPorOnda: 2,
    multiplicadorDoisJogadores: 1.5,
    maxInimigosVivos: 12,             // limite simultâneo
    hpMultiplicadorPorOnda: 1.10,     // +10% vida por onda
    speedMultiplicadorPorOnda: 1.03,  // +3% velocidade por onda
    speedMultiplicadorTeto: 1.8,      // teto máximo de velocidade
    pauseEntreOndasMs: 8000,          // 8 segundos de pausa

    // ── Spawn ──────────────────────────────────────────────
    spawnMargemForaTelaMin: 600,      // px além da borda da câmera
    spawnMargemForaTelaMax: 900,
    spawnGruposMin: 1,                // inimigos por grupo
    spawnGruposMax: 3,
    spawnIntervaloMinMs: 2000,        // 2-4 segundos entre grupos
    spawnIntervaloMaxMs: 4000,

    // ── Tipos de inimigos (pesos para sorteio) ─────────────
    // fantasma: rápido, frágil | minotauro: lento, forte | arqueiro: à distância
    tipoPesos: { fantasma: 55, minotauro: 30, arqueiro: 15 },
    fantasma: {
        hpBase: 20,
        danoBase: 8,
        speedBase: 140,           // rápido
        scale: 1.0,
        displaySize: 140,
        hpBarWidth: 60,
        hpBarOffsetY: -85,
        corpoWidth: 70,
        corpoHeight: 90,
        corpoOffsetX: 35,
        corpoOffsetY: 25,
        detectRange: 500,
        attackRange: 90,
        attackRangeY: 100,
        attackDelayMin: 1500,
        attackDelayMax: 2800,
        animIdle: 'fantasma_andar',
        animWalk: 'fantasma_andar',
        animAttack: 'fantasma_ataque',
        animDead: null,
        gravity: false,
        ignoreKnockback: false,
        soulsValue: 20,
        color: 0x66aaff,
    },
    minotauro: {
        hpBase: 50,
        danoBase: 25,
        speedBase: 45,            // lento
        scale: 1.0,
        displaySize: 220,
        hpBarWidth: 130,
        hpBarOffsetY: -135,
        corpoWidth: 80,
        corpoHeight: 120,
        corpoOffsetX: 50,
        corpoOffsetY: 30,
        detectRange: 600,
        attackRange: 140,
        attackRangeY: 140,
        attackDelayMin: 3500,
        attackDelayMax: 5500,
        animIdle: 'minotauro_idle_anim',
        animWalk: 'minotauro_walk_anim',
        animAttack: 'minotauro_attack_anim',
        animDead: 'minotauro_dead_anim',
        gravity: true,
        ignoreKnockback: true,
        visualOnlyHitFreeze: true,
        soulsValue: 100,
        color: 0xff6644,
        attackImpactFrame: 4,
    },
    arqueiro: {
        hpBase: 30,
        danoBase: 15,
        speedBase: 60,            // médio
        scale: 1.0,
        displaySize: 120,
        hpBarWidth: 70,
        hpBarOffsetY: -95,
        corpoWidth: 50,
        corpoHeight: 80,
        corpoOffsetX: 25,
        corpoOffsetY: 20,
        detectRange: 800,
        attackRange: 350,         // ataque à distância
        attackRangeY: 80,
        attackDelayMin: 2500,
        attackDelayMax: 4000,
        animIdle: 'arqueiro_idle',
        animWalk: 'arqueiro_walk',
        animAttack: 'arqueiro_attack',
        animDead: 'arqueiro_dead',
        gravity: true,
        ignoreKnockback: false,
        soulsValue: 35,
        color: 0xffaa44,
        projectileKey: 'proj_arqueiro',
        projectileSpeed: 400,
        projectileScale: 1.2,
    },

    // ── Boss Wave (a cada 5 ondas) ─────────────────────────
    bossWaveInterval: 5,
    bossMinotauro: {
        hpMultiplicador: 5.0,     // 5x vida
        sizeMultiplicador: 1.5,
        danoMultiplicador: 1.5,
        speedMultiplicador: 0.7,  // mais lento
        soulsValue: 500,
        color: 0xff2222,
    },

    // ── Revive ─────────────────────────────────────────────
    reviveTempo: 3000,            // 3 segundos segurando perto
    reviveDistancia: 80,          // distância máxima para reviver
    reviveCustoAlmas: 0,          // gratuito se parceiro ajudar

    // ── Recompensas ────────────────────────────────────────
    almasBonusOnda: 50,
    almasBonusBossWave: 300,

    // ── Power-ups ──────────────────────────────────────────
    powerUpChance: 0.15,
    powerUpTipos: ['cruz', 'agua_benta'],

    // ── Visual/Combat ──────────────────────────────────────
    hitStopDuration: 50,          // 2-3 frames @ 60fps
    screenShakeIntensity: 0.005,  // mais leve
    particleIntensity: 1.5,
    damageNumberDuration: 800,    // duração dos números de dano
    deathSoulsFlyDuration: 1200,  // duração das almas voando ao HUD

    // ── Redução de velocidade global (40-50%) ──────────────
    globalSpeedReduction: 0.5,    // 0.5 = 50% da velocidade original

    // ── Loja entre ondas ───────────────────────────────────
    shopItens: {
        vidaMaxima: { baseCost: 50, costScale: 1.5, maxLevel: 10, bonusPerLevel: 20 },
        dano: { baseCost: 75, costScale: 1.6, maxLevel: 10, bonusPerLevel: 5 },
        velocidade: { baseCost: 60, costScale: 1.5, maxLevel: 10, bonusPerLevel: 8 },
        stamina: { baseCost: 40, costScale: 1.4, maxLevel: 10, bonusPerLevel: 10 },
    },
};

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
    vidaCompartilhada: COOP_CONFIG.vidaMaxima,
    vidaMaximaCompartilhada: COOP_CONFIG.vidaMaxima,
    almasTotais: 0,
    ondaIniciadaEm: 0,
    melhorOnda: 0,
    powerUpsAtivos: {},
    jogoFinalizado: false,
    vitoria: false,
    waveCountdownText: null,
    // Horda (inimigos vivos)
    hordaVidaAtual: 0,
    hordaVidaMaxima: 0,
    hordaVidaMaximaOnda: 0, // Vida máxima fixa da onda (não muda enquanto inimigos spawname)
    // Novos estados
    shopAtivo: false,
    shopSelecao: { p1: 0, p2: 0 },
    shopNiveis: { vidaMaxima: 0, dano: 0, velocidade: 0, stamina: 0 },
    shakeOffset: { x: 0, y: 0 },  // offset de shake unificado por frame
    tetherAtivo: true,
};

const COOP_PLAYER_KEYS = {
    p1: {
        esquerda: Phaser.Input.Keyboard.KeyCodes.A,
        direita: Phaser.Input.Keyboard.KeyCodes.D,
        cima: Phaser.Input.Keyboard.KeyCodes.W,
        baixo: Phaser.Input.Keyboard.KeyCodes.S,
        ataque: Phaser.Input.Keyboard.KeyCodes.Q,
        esquiva: Phaser.Input.Keyboard.KeyCodes.E,
        pular: Phaser.Input.Keyboard.KeyCodes.SPACE,
        corrida: Phaser.Input.Keyboard.KeyCodes.SHIFT,
        defesa: Phaser.Input.Keyboard.KeyCodes.L,
    },
    p2: {
        esquerda: Phaser.Input.Keyboard.KeyCodes.LEFT,
        direita: Phaser.Input.Keyboard.KeyCodes.RIGHT,
        cima: Phaser.Input.Keyboard.KeyCodes.UP,
        baixo: Phaser.Input.Keyboard.KeyCodes.DOWN,
        ataque: Phaser.Input.Keyboard.KeyCodes.NUMPAD_ONE,
        esquiva: Phaser.Input.Keyboard.KeyCodes.NUMPAD_TWO,
        pular: Phaser.Input.Keyboard.KeyCodes.ENTER,
        corrida: Phaser.Input.Keyboard.KeyCodes.NUMPAD_ZERO,
        defesa: Phaser.Input.Keyboard.KeyCodes.NUMPAD_NINE,
    }
};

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
        this._useCollisionGroups = false;
        this.playerCollisionGroup = null;
        this.enemyCollisionGroup = null;
        this._processingSpawnQueue = false; // Guarda contra recursão
        this._checkingWaveEnd = false; // Guarda contra recursão
        // Novos sistemas
        this.damageNumbers = [];      // números de dano flutuantes
        this.deathSoulParticles = []; // almas voando ao morrer
        this.shopUI = null;           // UI da loja
        this.shopInputCooldown = { p1: 0, p2: 0 };
        this.reviveProgressBars = {}; // barras circulares de revive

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

        // Inicia primeira onda após delay curto
        this.scene.time.delayedCall(1500, () => this.iniciarProximaOnda());

        return this;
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
        coopEstado.vidaCompartilhada = COOP_CONFIG.vidaMaxima;
        coopEstado.vidaMaximaCompartilhada = COOP_CONFIG.vidaMaxima;
        coopEstado.almasTotais = 0;
        coopEstado.ondaIniciadaEm = 0;
        coopEstado.melhorOnda = 0;
        coopEstado.powerUpsAtivos = {};
        coopEstado.jogoFinalizado = false;
        coopEstado.vitoria = false;
        coopEstado.jogadores = [];
        coopEstado.shopAtivo = false;
        coopEstado.shopSelecao = { p1: 0, p2: 0 };
        coopEstado.shopNiveis = { vidaMaxima: 0, dano: 0, velocidade: 0, stamina: 0 };
        coopEstado.shakeOffset = { x: 0, y: 0 };
        coopEstado.tetherAtivo = true;
        this.reviveTimers = {};
        this.spawnQueue = [];
        this._initialSpawnQueue = [];
        this.damageNumbers = [];
        this.deathSoulParticles = [];
        this.shopUI = null;
        this.shopInputCooldown = { p1: 0, p2: 0 };
        this.reviveProgressBars = {};
    }

    _criarJogadores() {
        const spawnX = COOP_CONFIG.mapaLargura / 2;
        const spawnY = COOP_CONFIG.spawnY - 100;

        // Player 1 - detalhe azul
        const p1 = this._criarPlayer(0, spawnX - 50, spawnY, 'player1');
        this._adicionarDetalheVisual(p1.sprite, 0x4488ff, 'p1');
        this.players[0] = {
            sprite: p1.sprite,
            index: 0,
            vivo: true,
            vida: COOP_CONFIG.vidaMaxima,
            stamina: COOP_CONFIG.staminaMaxima,
            maxStamina: COOP_CONFIG.staminaMaxima,
            danoBase: COOP_CONFIG.danoBaseJogador,
            nivelArma: 1,
            comboStep: 0,
            isAttacking: false,
            isDodging: false,
            isDefending: false,
            jumpCount: 0,
            maxJumps: 2,
            keys: this._getPlayerKeys(0),
            color: 0x4488ff,
            revivendo: false,
            reviveProgress: 0,
            reviverPerto: false,     // parceiro está perto para reviver
        };

        // Player 2 - detalhe rosa
        const p2 = this._criarPlayer(1, spawnX + 50, spawnY, 'player2');
        this._adicionarDetalheVisual(p2.sprite, 0xff4488, 'p2');
        this.players[1] = {
            sprite: p2.sprite,
            index: 1,
            vivo: true,
            vida: COOP_CONFIG.vidaMaxima,
            stamina: COOP_CONFIG.staminaMaxima,
            maxStamina: COOP_CONFIG.staminaMaxima,
            danoBase: COOP_CONFIG.danoBaseJogador,
            nivelArma: 1,
            comboStep: 0,
            isAttacking: false,
            isDodging: false,
            isDefending: false,
            jumpCount: 0,
            maxJumps: 2,
            keys: this._getPlayerKeys(1),
            color: 0xff4488,
            revivendo: false,
            reviveProgress: 0,
            reviverPerto: false,
        };

        coopEstado.jogadores = this.players.map(p => ({ ...p }));

        // Camera target no centro
        this.cameraTarget = this.scene.add.sprite(spawnX, spawnY, null);
        this.cameraTarget.setVisible(false);
        this.cameraTarget.setDepth(-100);
        this.scene.cameras.main.startFollow(this.cameraTarget, true, 0.08, 0.08);
        this.scene.cameras.main.setDeadzone(250, 180);

        // Collision groups - SEM colisão jogador-jogador (sem fogo amigo)
        if (this.scene.physics.world.createCollisionGroup) {
            this.playerCollisionGroup = this.scene.physics.world.createCollisionGroup();
            this.enemyCollisionGroup = this.scene.physics.world.createCollisionGroup();
            // Jogadores NÃO colidem entre si (sem fogo amigo), só com inimigos
            this.scene.physics.world.collideGroups(this.playerCollisionGroup, this.enemyCollisionGroup);
            this._useCollisionGroups = true;
        }
    }

    _adicionarDetalheVisual(sprite, cor, playerId) {
        // Cria gráficos de detalhe colorido (borda/brilho) que seguem o sprite
        const graphics = this.scene.add.graphics();
        graphics.setDepth(sprite.depth - 1);
        
        // Armazena referência para update
        sprite.detalheVisual = graphics;
        sprite.detalheCor = cor;
        sprite.playerId = playerId;
        
        // Desenha outline inicial
        this._desenharDetalheVisual(sprite);
    }

    _desenharDetalheVisual(sprite) {
        if (!sprite.detalheVisual || !sprite.active) return;
        
        const g = sprite.detalheVisual;
        const cor = sprite.detalheCor;
        const w = sprite.displayWidth;
        const h = sprite.displayHeight;
        
        g.clear();
        g.lineStyle(3, cor, 0.8);
        g.strokeRoundedRect(-w/2 - 4, -h/2 - 4, w + 8, h + 8, 8);
        
        // Pequeno indicador de jogador (P1/P2)
        g.fillStyle(cor, 1);
        const indicatorY = -h/2 - 18;
        if (sprite.playerId === 'p1') {
            // Triângulo para cima (P1)
            g.beginPath();
            g.moveTo(0, indicatorY);
            g.lineTo(-8, indicatorY + 12);
            g.lineTo(8, indicatorY + 12);
            g.closePath();
            g.fillPath();
        } else {
            // Círculo (P2)
            g.fillCircle(0, indicatorY + 6, 8);
        }
        
        // Posiciona no sprite
        g.setPosition(sprite.x, sprite.y);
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

        if (this._useCollisionGroups && sprite.body.setCollisionGroup) {
            sprite.body.setCollisionGroup(this.playerCollisionGroup);
            sprite.body.collides(this.enemyCollisionGroup);
        }

        this.scene.physics.add.overlap(sprite, this.enemyGroup, () => {});

        return { sprite, index };
    }

    _getPlayerKeys(playerIndex) {
        return playerIndex === 0 ? COOP_PLAYER_KEYS.p1 : COOP_PLAYER_KEYS.p2;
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

        const isBossWave = (coopEstado.ondaAtual % COOP_CONFIG.bossWaveInterval === 0);
        
        // Calcula total de inimigos desta onda
        let numInimigos = COOP_CONFIG.inimigosBasePorOnda + (coopEstado.ondaAtual - 1) * COOP_CONFIG.inimigosIncrementoPorOnda;
        
        // Multiplicador para 2 jogadores vivos
        const jogadoresVivos = this.players.filter(p => p.vivo).length;
        if (jogadoresVivos >= 2) {
            numInimigos = Math.ceil(numInimigos * COOP_CONFIG.multiplicadorDoisJogadores);
        }

        if (isBossWave) {
            // Onda de boss: apenas 1 boss minotauro + alguns adicionais
            numInimigos = 1 + Math.floor(coopEstado.ondaAtual / 5) * 2;
        }

        coopEstado.inimigosParaSpawnar = numInimigos;
        coopEstado.inimigosRestantes = numInimigos;
        coopEstado.inimigosVivos = 0;
        coopEstado.ondaEmAndamento = true;
        coopEstado.ondaPausada = false;
        coopEstado.ondaIniciadaEm = this.scene.time.now;

        // Prepara fila de spawn
        this._prepararFilaSpawn(numInimigos, isBossWave);

        // Calcula vida máxima fixa da onda (soma do maxHealth de todos os inimigos que vão spawnear)
        let vidaMaximaOnda = 0;
        const hpMult = 1 + (coopEstado.ondaAtual - 1) * COOP_CONFIG.hpIncrementoPorOnda;
        this.spawnQueue.forEach(spawnInfo => {
            const cfg = COOP_CONFIG[spawnInfo.tipo];
            if (cfg) {
                let hpBase = cfg.hpBase;
                if (spawnInfo.isBoss && spawnInfo.tipo === 'minotauro') {
                    hpBase *= COOP_CONFIG.bossMinotauro.hpMultiplicador;
                }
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
            this.opts.hud.mostrarMensagemOnda(coopEstado.ondaAtual, isBossWave);
        }

        console.log(`[COOP] Onda ${coopEstado.ondaAtual} iniciada (${isBossWave ? 'BOSS' : 'NORMAL'}): ${numInimigos} inimigos total, max ${COOP_CONFIG.maxInimigosVivos} vivos simultâneos`);
    }

    _prepararFilaSpawn(totalInimigos, isBossWave) {
        this.spawnQueue = [];
        
        const tiposDisponiveis = Object.keys(COOP_CONFIG.tipoPesos).filter(t => t !== 'minotauro' || !isBossWave);
        
        // Boss wave: boss minotauro SEMPRE na posição 0
        if (isBossWave) {
            this.spawnQueue.push({ tipo: 'minotauro', isBoss: true });
        }

        // Restante: sorteia pelos pesos
        let restantes = totalInimigos - (isBossWave ? 1 : 0);
        while (restantes > 0) {
            const tipo = this._sortearTipoInimigo(tiposDisponiveis);
            this.spawnQueue.push({ tipo, isBoss: false });
            restantes--;
        }

        // Embaralha apenas a parte NÃO-boss (índices 1+)
        if (isBossWave && this.spawnQueue.length > 2) {
            const boss = this.spawnQueue[0];
            const resto = this.spawnQueue.slice(1);
            this._shuffleArray(resto);
            this.spawnQueue = [boss, ...resto];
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
            console.warn('[COOP] _processarFilaSpawn chamado recursivamente, agendando para próximo tick');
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
                    this._spawnInimigo(spawnInfo.tipo, spawnInfo.isBoss);
                });
            });

            // Agenda próximo grupo
            const proximoIntervalo = Phaser.Math.Between(COOP_CONFIG.spawnIntervaloMinMs, COOP_CONFIG.spawnIntervaloMaxMs);
            this.scene.time.delayedCall(proximoIntervalo, () => this._processarFilaSpawn());
        } finally {
            this._processingSpawnQueue = false;
        }
    }

    _spawnInimigo(tipo, isBoss = false) {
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
        const spawnY = COOP_CONFIG.spawnY;

        // Cria sprite baseado no tipo
        let enemy;
        if (tipo === 'fantasma') {
            enemy = this._criarFantasma(spawnX, spawnY, cfg, isBoss);
        } else if (tipo === 'minotauro') {
            enemy = this._criarMinotauro(spawnX, spawnY, cfg, isBoss);
        } else if (tipo === 'arqueiro') {
            enemy = this._criarArqueiro(spawnX, spawnY, cfg, isBoss);
        }

        if (!enemy) return;

        // Aplica escalonamento de onda
        this._aplicarEscalonamentoOnda(enemy, cfg, isBoss);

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

        // Direção inicial: virado para o centro da câmera
        const centerX = this.cameraTarget ? this.cameraTarget.x : COOP_CONFIG.mapaLargura / 2;
        enemy.setFlipX(enemy.x > centerX);

        return enemy;
    }

    _criarFantasma(x, y, cfg, isBoss) {
        const enemy = this.scene.add.sprite(x, y, 'fantasma1');
        enemy.setDisplaySize(cfg.displaySize, cfg.displaySize);
        enemy.setDepth(9);
        enemy.enemyType = 'fantasma';
        enemy.isBoss = isBoss;
        enemy.spawnY = y;

        this.scene.physics.add.existing(enemy);
        enemy.body.setAllowGravity(cfg.gravity);
        enemy.body.setImmovable(false);
        enemy.body.setCollideWorldBounds(true);
        enemy.body.setSize(cfg.corpoWidth, cfg.corpoHeight);
        enemy.body.setOffset(cfg.corpoOffsetX, cfg.corpoOffsetY);
        enemy.body.setVelocityX(0);

        if (this._useCollisionGroups && enemy.body.setCollisionGroup) {
            enemy.body.setCollisionGroup(this.enemyCollisionGroup);
            enemy.body.collides(this.playerCollisionGroup);
        }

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

        return enemy;
    }

    _criarMinotauro(x, y, cfg, isBoss) {
        const enemy = this.scene.add.sprite(x, y, 'minotauro_idle', 0);
        
        let displaySize = cfg.displaySize;
        if (isBoss) displaySize *= COOP_CONFIG.bossMinotauro.sizeMultiplicador;
        
        enemy.setDisplaySize(displaySize, displaySize);
        enemy.setDepth(9);
        enemy.enemyType = 'minotauro';
        enemy.isBoss = isBoss;

        this.scene.physics.add.existing(enemy);
        enemy.body.setAllowGravity(cfg.gravity);
        enemy.body.setImmovable(false);
        enemy.body.setCollideWorldBounds(true);
        
        let corpoW = cfg.corpoWidth;
        let corpoH = cfg.corpoHeight;
        let offsetX = cfg.corpoOffsetX;
        let offsetY = cfg.corpoOffsetY;
        
        if (isBoss) {
            corpoW *= COOP_CONFIG.bossMinotauro.sizeMultiplicador;
            corpoH *= COOP_CONFIG.bossMinotauro.sizeMultiplicador;
            offsetX *= COOP_CONFIG.bossMinotauro.sizeMultiplicador;
            offsetY *= COOP_CONFIG.bossMinotauro.sizeMultiplicador;
        }
        
        enemy.body.setSize(corpoW, corpoH);
        enemy.body.setOffset(offsetX, offsetY);
        enemy.body.setBounce(0.1);

        if (this._useCollisionGroups && enemy.body.setCollisionGroup) {
            enemy.body.setCollisionGroup(this.enemyCollisionGroup);
            enemy.body.collides(this.playerCollisionGroup);
        }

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
            this._verificarAtaqueMinotauro(enemy);
        });

        enemy.on('animationcomplete', (anim) => {
            if (!enemy.active || enemy.isDying) return;
            if (anim.key === enemy.animDead) return;
            if (anim.key !== enemy.animAttack) return;

            enemy.isAttacking = false;
            enemy.attackCooldown = false;
            enemy.attackReadyAt = enemy.scene.time.now + Phaser.Math.Between(enemy.attackDelayMin, enemy.attackDelayMax);
            enemy.iaEstado = 'perseguicao';
            enemy.play(enemy.animWalk);
        });

        return enemy;
    }

    _criarArqueiro(x, y, cfg, isBoss) {
        // Usa sprite de fantasma recolorido ou cria proceduralmente
        const enemy = this.scene.add.sprite(x, y, 'fantasma1');
        enemy.setDisplaySize(cfg.displaySize, cfg.displaySize);
        enemy.setDepth(9);
        enemy.enemyType = 'arqueiro';
        enemy.isBoss = isBoss;
        enemy.tint = cfg.color;

        this.scene.physics.add.existing(enemy);
        enemy.body.setAllowGravity(cfg.gravity);
        enemy.body.setImmovable(false);
        enemy.body.setCollideWorldBounds(true);
        enemy.body.setSize(cfg.corpoWidth, cfg.corpoHeight);
        enemy.body.setOffset(cfg.corpoOffsetX, cfg.corpoOffsetY);
        enemy.body.setVelocityX(0);

        if (this._useCollisionGroups && enemy.body.setCollisionGroup) {
            enemy.body.setCollisionGroup(this.enemyCollisionGroup);
            enemy.body.collides(this.playerCollisionGroup);
        }

        enemy.iaEstado = 'perseguicao';
        enemy.detectRange = cfg.detectRange;
        enemy.attackRange = cfg.attackRange;
        enemy.attackRangeY = cfg.attackRangeY;
        enemy.attackCooldown = false;
        enemy.attackDelayMin = cfg.attackDelayMin;
        enemy.attackDelayMax = cfg.attackDelayMax;
        enemy.attackReadyAt = 0;
        enemy.isAttacking = false;
        enemy.projectileKey = cfg.projectileKey;
        enemy.projectileSpeed = cfg.projectileSpeed;
        enemy.projectileScale = cfg.projectileScale;

        enemy.play('fantasma_andar');

        return enemy;
    }

    _aplicarEscalonamentoOnda(enemy, cfg, isBoss) {
        const onda = coopEstado.ondaAtual;
        const hpMult = Math.pow(COOP_CONFIG.hpMultiplicadorPorOnda, onda - 1);
        let speedMult = Math.pow(COOP_CONFIG.speedMultiplicadorPorOnda, onda - 1);
        
        // Teto de velocidade
        speedMult = Math.min(speedMult, COOP_CONFIG.speedMultiplicadorTeto);
        
        // Redução global de velocidade (40-50%)
        speedMult *= COOP_CONFIG.globalSpeedReduction;

        let hpBase = cfg.hpBase;
        let danoBase = cfg.danoBase;
        let speedBase = cfg.speedBase;
        let soulsBase = cfg.soulsValue;

        if (isBoss && enemy.enemyType === 'minotauro') {
            hpBase *= COOP_CONFIG.bossMinotauro.hpMultiplicador;
            danoBase *= COOP_CONFIG.bossMinotauro.danoMultiplicador;
            speedBase *= COOP_CONFIG.bossMinotauro.speedMultiplicador;
            soulsBase = COOP_CONFIG.bossMinotauro.soulsValue;
        }

        enemy.maxHealth = Math.round(hpBase * hpMult);
        enemy.health = enemy.maxHealth;
        enemy.damage = Math.round(danoBase * hpMult);
        enemy.speed = Math.round(speedBase * speedMult);
        enemy.chaseSpeedMultiplier = enemy.enemyType === 'minotauro' ? 1.15 : 1.3;
        enemy.soulsValue = Math.round(soulsBase * hpMult);
        if (isBoss && enemy.enemyType === 'minotauro') {
            enemy.soulsValue = COOP_CONFIG.bossMinotauro.soulsValue;
            enemy.tint = COOP_CONFIG.bossMinotauro.color;
        }
    }

    _criarEnemyHPBar(enemy, cfg) {
        const barWidth = cfg.hpBarWidth;
        const offsetY = cfg.hpBarOffsetY;

        enemy.hpBarWidth = barWidth;
        enemy.hpBarOffsetY = offsetY;

        // Background
        enemy.hpBarBg = this.scene.add.rectangle(enemy.x, enemy.y + offsetY, barWidth, 8, 0x111111, 0.9)
            .setDepth(20).setStrokeStyle(1, 0x000000);

        // Foreground (vida atual)
        enemy.hpBar = this.scene.add.rectangle(
            enemy.x - barWidth/2 + 1, enemy.y + offsetY, barWidth - 2, 6, 0x44dd44
        ).setDepth(21).setOrigin(0, 0.5);

        // Glow
        enemy.hpBarGlow = this.scene.add.rectangle(
            enemy.x - barWidth/2 + 1, enemy.y + offsetY, barWidth - 2, 6, 0x88ff88, 0.3
        ).setDepth(20).setOrigin(0, 0.5).setVisible(false);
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
        const isBossWave = ((coopEstado.ondaAtual) % COOP_CONFIG.bossWaveInterval === 0);
        if (isBossWave) {
            coopEstado.almasTotais += COOP_CONFIG.almasBonusBossWave;
        } else {
            coopEstado.almasTotais += COOP_CONFIG.almasBonusOnda;
        }
        coopEstado.melhorOnda = Math.max(coopEstado.melhorOnda, coopEstado.ondaAtual);

        // Power-up chance
        if (Math.random() < COOP_CONFIG.powerUpChance) {
            this._spawnPowerUp();
        }

        // Callback
        if (this._onWaveComplete) {
            this._onWaveComplete(coopEstado.ondaAtual, coopEstado.almasTotais);
        }

        console.log(`[COOP] Onda ${coopEstado.ondaAtual} completada! Abrindo loja...`);

        // Abre a loja entre ondas
        this._abrirShop();
    }

    _abrirShop() {
        coopEstado.shopAtivo = true;
        coopEstado.shopSelecao = { p1: 0, p2: 0 };
        this.shopInputCooldown = { p1: 0, p2: 0 };

        const cam = this.scene.cameras.main;
        const centerX = cam.scrollX + cam.width / 2;
        const centerY = cam.scrollY + cam.height / 2;

        // Container da loja
        const container = this.scene.add.container(centerX, centerY);
        container.setDepth(6000).setScrollFactor(0);
        this.shopUI = { container, elements: [] };

        // Fundo semi-transparente
        const bg = this.scene.add.rectangle(0, 0, 900, 550, 0x111111, 0.95)
            .setStrokeStyle(3, 0x4488ff);
        container.add(bg);

        // Título
        const title = this.scene.add.text(0, -240, `LOJA - ONDA ${coopEstado.ondaAtual + 1}`, {
            fontSize: '36px',
            fontFamily: 'Courier New',
            fill: '#ffcc00',
            fontStyle: 'bold',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5);
        container.add(title);
        this.shopUI.elements.push(title);

        // Almas disponíveis
        const soulsText = this.scene.add.text(0, -190, `ALMAS: ${coopEstado.almasTotais}`, {
            fontSize: '28px',
            fontFamily: 'Courier New',
            fill: '#44ddff',
            fontStyle: 'bold',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5);
        container.add(soulsText);
        this.shopUI.soulsText = soulsText;
        this.shopUI.elements.push(soulsText);

        // Itens da loja
        const itens = [
            { key: 'vidaMaxima', nome: 'VIDA MÁXIMA', icone: '♥', cor: '#ff4466' },
            { key: 'dano', nome: 'DANO', icone: '⚔', cor: '#ff8844' },
            { key: 'velocidade', nome: 'VELOCIDADE', icone: '⚡', cor: '#44ff88' },
            { key: 'stamina', nome: 'STAMINA', icone: '◆', cor: '#ffcc00' },
        ];

        this.shopUI.itemTexts = [];
        this.shopUI.itemCostTexts = [];
        this.shopUI.itemLevelTexts = [];

        itens.forEach((item, i) => {
            const y = -120 + i * 80;
            const nivel = coopEstado.shopNiveis[item.key] || 0;
            const config = COOP_CONFIG.shopItens[item.key];
            const custo = Math.round(config.baseCost * Math.pow(config.costScale, nivel));
            const podeComprar = nivel < config.maxLevel && coopEstado.almasTotais >= custo;

            // Nome do item
            const nomeText = this.scene.add.text(-350, y, `${item.icone} ${item.nome}`, {
                fontSize: '22px',
                fontFamily: 'Courier New',
                fill: item.cor,
                fontStyle: 'bold',
                stroke: '#000000',
                strokeThickness: 2
            }).setOrigin(0, 0.5);
            container.add(nomeText);

            // Nível atual
            const nivelText = this.scene.add.text(-50, y, `Nv. ${nivel}/${config.maxLevel}`, {
                fontSize: '20px',
                fontFamily: 'Courier New',
                fill: nivel >= config.maxLevel ? '#888888' : '#ffffff',
                stroke: '#000000',
                strokeThickness: 2
            }).setOrigin(0, 0.5);
            container.add(nivelText);
            this.shopUI.itemLevelTexts.push(nivelText);

            // Bônus por nível
            const bonusText = this.scene.add.text(100, y, `+${nivel * config.bonusPerLevel}`, {
                fontSize: '20px',
                fontFamily: 'Courier New',
                fill: '#44ff44',
                stroke: '#000000',
                strokeThickness: 2
            }).setOrigin(0, 0.5);
            container.add(bonusText);

            // Custo
            const custoText = this.scene.add.text(250, y, 
                nivel >= config.maxLevel ? 'MAX' : `${custo} ALMAS`, {
                fontSize: '20px',
                fontFamily: 'Courier New',
                fill: podeComprar ? '#ffcc00' : '#ff6666',
                fontStyle: 'bold',
                stroke: '#000000',
                strokeThickness: 2
            }).setOrigin(0, 0.5);
            container.add(custoText);
            this.shopUI.itemCostTexts.push(custoText);

            // Selecionador (seta)
            const selector = this.scene.add.text(-380, y, '▶', {
                fontSize: '24px',
                fontFamily: 'Courier New',
                fill: '#4488ff',
                stroke: '#000000',
                strokeThickness: 3
            }).setOrigin(0.5).setVisible(false);
            container.add(selector);
            item.selector = selector;
            this.shopUI.elements.push(selector);
        });

        this.shopUI.itens = itens;

        // Instruções
        const instText = this.scene.add.text(0, 220, 
            'P1: W/S navega  |  Q compra  |  P2: ↑/↓ navega  |  Num1 compra  |  ESPAÇO/ENTER sai', {
            fontSize: '16px',
            fontFamily: 'Courier New',
            fill: '#aaaaaa',
            stroke: '#000000',
            strokeThickness: 2
        }).setOrigin(0.5);
        container.add(instText);
        this.shopUI.elements.push(instText);

        // Atualiza seleção inicial
        this._atualizarShopSelecao();
    }

    _atualizarShop(delta) {
        // Atualiza cooldowns de input
        this.shopInputCooldown.p1 = Math.max(0, this.shopInputCooldown.p1 - delta);
        this.shopInputCooldown.p2 = Math.max(0, this.shopInputCooldown.p2 - delta);

        const p1Keys = COOP_PLAYER_KEYS.p1;
        const p2Keys = COOP_PLAYER_KEYS.p2;

        // P1 navegação
        if (this.shopInputCooldown.p1 <= 0) {
            if (this._isKeyDown(p1Keys.cima)) {
                coopEstado.shopSelecao.p1 = (coopEstado.shopSelecao.p1 - 1 + this.shopUI.itens.length) % this.shopUI.itens.length;
                this._atualizarShopSelecao();
                this.shopInputCooldown.p1 = 200;
            } else if (this._isKeyDown(p1Keys.baixo)) {
                coopEstado.shopSelecao.p1 = (coopEstado.shopSelecao.p1 + 1) % this.shopUI.itens.length;
                this._atualizarShopSelecao();
                this.shopInputCooldown.p1 = 200;
            } else if (this._isKeyDown(p1Keys.ataque)) { // Q para comprar
                this._comprarShopItem(0, coopEstado.shopSelecao.p1);
                this.shopInputCooldown.p1 = 300;
            }
        }

        // P2 navegação
        if (this.shopInputCooldown.p2 <= 0) {
            if (this._isKeyDown(p2Keys.cima)) {
                coopEstado.shopSelecao.p2 = (coopEstado.shopSelecao.p2 - 1 + this.shopUI.itens.length) % this.shopUI.itens.length;
                this._atualizarShopSelecao();
                this.shopInputCooldown.p2 = 200;
            } else if (this._isKeyDown(p2Keys.baixo)) {
                coopEstado.shopSelecao.p2 = (coopEstado.shopSelecao.p2 + 1) % this.shopUI.itens.length;
                this._atualizarShopSelecao();
                this.shopInputCooldown.p2 = 200;
            } else if (this._isKeyDown(p2Keys.ataque)) { // Num1 para comprar
                this._comprarShopItem(1, coopEstado.shopSelecao.p2);
                this.shopInputCooldown.p2 = 300;
            }
        }

        // Sair da loja (qualquer jogador)
        if (Phaser.Input.Keyboard.JustDown(this.scene.input.keyboard.addKey(p1Keys.pular)) ||
            Phaser.Input.Keyboard.JustDown(this.scene.input.keyboard.addKey(p2Keys.pular))) {
            this._fecharShop();
        }
    }

    _atualizarShopSelecao() {
        if (!this.shopUI || !this.shopUI.itens) return;

        this.shopUI.itens.forEach((item, i) => {
            item.selector.setVisible(false);
            // Mostra seletor do jogador que está sobre este item
            if (i === coopEstado.shopSelecao.p1) {
                item.selector.setVisible(true);
                item.selector.setFill('#4488ff'); // Azul P1
            }
            if (i === coopEstado.shopSelecao.p2) {
                item.selector.setVisible(true);
                item.selector.setFill('#ff4488'); // Rosa P2
            }
        });
    }

    _comprarShopItem(playerIndex, itemIndex) {
        const item = this.shopUI.itens[itemIndex];
        const nivel = coopEstado.shopNiveis[item.key] || 0;
        const config = COOP_CONFIG.shopItens[item.key];
        
        if (nivel >= config.maxLevel) return;
        
        const custo = Math.round(config.baseCost * Math.pow(config.costScale, nivel));
        if (coopEstado.almasTotais < custo) return;

        // Compra
        coopEstado.almasTotais -= custo;
        coopEstado.shopNiveis[item.key] = nivel + 1;
        
        // Aplica bônus
        this._aplicarShopBonus(item.key, nivel + 1);

        // Atualiza UI
        this.shopUI.soulsText.setText(`ALMAS: ${coopEstado.almasTotais}`);
        this._atualizarShopItemUI(itemIndex);

        // Feedback visual
        this.scene.cameras.main.flash(150, 100, 255, 100);
    }

    _atualizarShopItemUI(itemIndex) {
        const item = this.shopUI.itens[itemIndex];
        const nivel = coopEstado.shopNiveis[item.key] || 0;
        const config = COOP_CONFIG.shopItens[item.key];
        const custo = Math.round(config.baseCost * Math.pow(config.costScale, nivel));
        const podeComprar = nivel < config.maxLevel && coopEstado.almasTotais >= custo;

        this.shopUI.itemLevelTexts[itemIndex].setText(`Nv. ${nivel}/${config.maxLevel}`);
        this.shopUI.itemLevelTexts[itemIndex].setFill(nivel >= config.maxLevel ? '#888888' : '#ffffff');
        
        const bonusText = this.shopUI.container.getAt(/* bonus text index */);
        // Recalcula posição do bonus text
        const bonusTexts = this.shopUI.container.list.filter(c => c.text && c.text.includes('+') && !c.text.includes('ALMAS'));
        if (bonusTexts[itemIndex]) {
            bonusTexts[itemIndex].setText(`+${nivel * config.bonusPerLevel}`);
        }

        this.shopUI.itemCostTexts[itemIndex].setText(
            nivel >= config.maxLevel ? 'MAX' : `${custo} ALMAS`
        );
        this.shopUI.itemCostTexts[itemIndex].setFill(podeComprar ? '#ffcc00' : '#ff6666');
    }

    _aplicarShopBonus(key, nivel) {
        const config = COOP_CONFIG.shopItens[key];
        const bonus = nivel * config.bonusPerLevel;

        switch (key) {
            case 'vidaMaxima':
                coopEstado.vidaMaximaCompartilhada = COOP_CONFIG.vidaMaxima + bonus;
                // Cura proporcional
                const ratio = coopEstado.vidaCompartilhada / (COOP_CONFIG.vidaMaxima + (nivel - 1) * config.bonusPerLevel);
                coopEstado.vidaCompartilhada = Math.round(coopEstado.vidaMaximaCompartilhada * ratio);
                this.players.forEach(p => {
                    p.vida = Math.round(p.vida * ratio);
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
        }
    }

    _fecharShop() {
        if (this.shopUI) {
            this.shopUI.container.destroy();
            this.shopUI = null;
        }
        coopEstado.shopAtivo = false;
        
        // Inicia próxima onda após fechar loja
        this.scene.time.delayedCall(500, () => {
            coopEstado.ondaAtual++;
            this.iniciarProximaOnda();
        });
    }

    _iniciarContagemRegressiva() {
        const cam = this.scene.cameras.main;
        const centerX = cam.scrollX + cam.width / 2;
        const centerY = cam.scrollY + cam.height / 2;

        // Texto grande no centro
        const countdownText = this.scene.add.text(centerX, centerY, '', {
            fontSize: '72px',
            fontFamily: 'Courier New',
            fill: '#ffcc00',
            fontStyle: 'bold',
            stroke: '#000000',
            strokeThickness: 4,
            align: 'center'
        }).setOrigin(0.5).setDepth(5000).setScrollFactor(0);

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
                countdownText.setText('ONDA ' + (coopEstado.ondaAtual + 1) + ' COMEÇANDO!');
                this.scene.cameras.main.flash(300, 100, 255, 100);
                
                this.scene.time.delayedCall(1000, () => {
                    if (countdownText.active) countdownText.destroy();
                    coopEstado.waveCountdownText = null;
                    coopEstado.ondaAtual++;
                    this.iniciarProximaOnda();
                });
            }
        };

        atualizarContagem();
    }

    _spawnPowerUp() {
        const tipo = Phaser.Math.RND.pick(COOP_CONFIG.powerUpTipos);
        const centerX = this.cameraTarget ? this.cameraTarget.x : COOP_CONFIG.mapaLargura / 2;
        const x = centerX + Phaser.Math.Between(-200, 200);

        const powerUp = this.scene.add.sprite(x, COOP_CONFIG.spawnY - 50, tipo);
        powerUp.setDisplaySize(48, 48);
        powerUp.setDepth(15);
        powerUp.powerUpType = tipo;
        powerUp.setScale(1.5);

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
        const p = this.players[playerData.index];

        switch (tipo) {
            case 'cruz':
                this._adicionarItemGlobal('cruz');
                break;
            case 'agua_benta':
                this._adicionarItemGlobal('agua_benta');
                break;
            case 'stamina_boost':
                coopEstado.powerUpsAtivos.staminaBoost = this.scene.time.now + 30000;
                break;
            case 'damage_boost':
                coopEstado.powerUpsAtivos.damageBoost = this.scene.time.now + 30000;
                p.danoBase = Math.round(p.danoBase * 1.5);
                this.scene.time.delayedCall(30000, () => {
                    p.danoBase = Math.round(p.danoBase / 1.5);
                });
                break;
            case 'speed_boost':
                coopEstado.powerUpsAtivos.speedBoost = this.scene.time.now + 20000;
                break;
        }

        this.scene.cameras.main.flash(200, 100, 255, 100);
    }

    _adicionarItemGlobal(itemKey) {
        if (typeof InventarioManager !== 'undefined' && InventarioManager.adicionarItem) {
            InventarioManager.adicionarItem(itemKey);
        }
        if (typeof inventory !== 'undefined' && Array.isArray(inventory)) {
            inventory.push(itemKey);
        }
    }

    // =========================
    // COMBATE E DANO
    // =========================
    registrarAtaqueJogador(playerIndex, dano, hitbox) {
        const playerData = this.players[playerIndex];
        if (!playerData || !playerData.sprite.active) return;

        let danoFinal = dano;
        if (coopEstado.powerUpsAtivos.damageBoost && coopEstado.powerUpsAtivos.damageBoost > this.scene.time.now) {
            danoFinal = Math.round(danoFinal * 1.5);
        }

        this.enemyGroup.children.iterate((enemy) => {
            if (!enemy || !enemy.active || enemy.isDying) return;

            const dist = Phaser.Math.Distance.Between(
                hitbox.x, hitbox.y,
                enemy.x, enemy.y
            );

            const reach = hitbox.width / 2 + (enemy.displayWidth || 60) / 2;

            if (dist < reach) {
                this._aplicarDanoInimigo(enemy, danoFinal, playerData);
            }
        });
    }

    _aplicarDanoInimigo(enemy, dano, attacker) {
        if (enemy.isDying) return;

        enemy.health -= dano;

        // Hit-stop: pausa física por 2-3 frames (~50ms)
        const hitStop = COOP_CONFIG.hitStopDuration || 50;
        this._aplicarHitStop(hitStop);

        // Flash branco no inimigo
        const attackerColor = attacker.color || 0x4488ff;
        enemy.setTint(0xffffff);
        this.scene.tweens.add({
            targets: enemy,
            tint: attackerColor,
            duration: hitStop,
            yoyo: true,
            onComplete: () => { if (enemy.active) enemy.clearTint(); }
        });

        this._criarParticulasHit(enemy.x, enemy.y, attackerColor);

        // Knockback leve
        if (!enemy.ignoreKnockback) {
            const dir = enemy.x >= attacker.sprite.x ? 1 : -1;
            enemy.body.setVelocityX(dir * 200); // reduzido de 300
            enemy.isKnockedBack = true;
            this.scene.time.delayedCall(150, () => { // reduzido de 200
                if (enemy.active) enemy.isKnockedBack = false;
            });
        }

        // Screen shake leve
        this.scene.cameras.main.shake(hitStop, COOP_CONFIG.screenShakeIntensity || 0.005);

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

    _aplicarHitStop(duration) {
        // Pausa a física temporariamente para hit-stop
        this.scene.physics.world.isPaused = true;
        this.scene.time.delayedCall(duration, () => {
            this.scene.physics.world.isPaused = false;
        });
    }

    _criarDamageNumber(x, y, dano, cor) {
        const text = this.scene.add.text(x, y, dano.toString(), {
            fontSize: '24px',
            fontFamily: 'Courier New',
            fill: '#ffffff',
            fontStyle: 'bold',
            stroke: '#ffffff',
            strokeThickness: 0  // Sem contorno, texto cheio branco
        }).setOrigin(0.5).setDepth(100);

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

        this.scene.cameras.main.shake(200, enemy.enemyType === 'minotauro' ? 0.015 : 0.01);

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
                scale: 1.3,
                angle: Phaser.Math.Between(-45, 45),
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
            const soulSprite = this.scene.add.circle(x, y, 8, 0xffffff, 1);
            soulSprite.setDepth(100);
            soulSprite.setStrokeStyle(2, 0xffffff, 0.8);
            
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

        const text = this.scene.add.text(x, y - 50, `+${qtd} ALMAS`, {
            fontSize: '18px',
            fontFamily: 'Courier New',
            fill: '#ffffff',
            fontStyle: 'bold',
            stroke: '#ffffff',
            strokeThickness: 0  // Sem contorno, texto cheio branco
        }).setOrigin(0.5).setDepth(2000);

        this.scene.tweens.add({
            targets: text,
            y: y - 100,
            alpha: 0,
            scale: 1.5,
            duration: 1000,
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

        enemy.hpBar.setSize((barWidth - 2) * pct, 6);
        enemy.hpBar.setPosition(barX, enemy.y + (enemy.hpBarOffsetY || -70));

        enemy.hpBarBg.setPosition(enemy.x, enemy.y + (enemy.hpBarOffsetY || -70));

        if (enemy.hpBarGlow) {
            enemy.hpBarGlow.setPosition(barX, enemy.y + (enemy.hpBarOffsetY || -70));
            enemy.hpBarGlow.setSize((barWidth - 4) * pct, 6);
            enemy.hpBarGlow.setVisible(pct < 1);
        }

        if (pct > 0.6) {
            enemy.hpBar.setFillStyle(0x44dd44);
        } else if (pct > 0.3) {
            enemy.hpBar.setFillStyle(0xffcc00);
        } else {
            enemy.hpBar.setFillStyle(0xff3333);
        }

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
            playerData.stamina = Math.max(0, playerData.stamina - 15);
            this.scene.cameras.main.flash(50, 100, 100, 255);
            return;
        }

        playerData.vida = Math.max(0, playerData.vida - dano);

        if (COOP_CONFIG.vidaCompartilhada) {
            coopEstado.vidaCompartilhada = Math.max(0, coopEstado.vidaCompartilhada - dano);
        }

        const dir = playerData.sprite.x >= source.x ? 1 : -1;
        playerData.sprite.body.setVelocityX(dir * 150);
        playerData.sprite.body.setVelocityY(-100);

        playerData.sprite.setTint(0xff6666);
        this.scene.time.delayedCall(500, () => {
            if (playerData.sprite.active) playerData.sprite.clearTint();
        });

        if (playerData.vida <= 0 || (COOP_CONFIG.vidaCompartilhada && coopEstado.vidaCompartilhada <= 0)) {
            this._derrubarJogador(playerData);
        }

        this._atualizarHUDVida();

        if (this._onPlayerDown) {
            this._onPlayerDown(playerData.index, playerData.vida);
        }
    }

    _derrubarJogador(playerData) {
        playerData.vivo = false;
        playerData.vida = 0;
        playerData.sprite.setTint(0x660000);
        playerData.sprite.anims.pause();
        playerData.sprite.body.setVelocity(0, 0);
        playerData.sprite.body.enable = false;

        this._iniciarRevive(playerData.index);

        const todosCaidos = this.players.every(p => !p.vivo);
        if (todosCaidos) {
            this._gameOver();
        }
    }

    _iniciarRevive(playerIndex) {
        const playerData = this.players[playerIndex];
        playerData.revivendo = true;
        playerData.reviveProgress = 0;
        playerData.reviverPerto = false;

        // Mostra UI de revive (instrução para o parceiro)
        this._mostrarReviveUI(playerIndex);

        // Timer de segurança: se ninguém reviver em 30s, game over se ambos caídos
        this.reviveTimers[playerIndex] = this.scene.time.delayedCall(30000, () => {
            const outroVivo = this.players.find((p, i) => i !== playerIndex && p.vivo);
            if (!outroVivo) {
                this._gameOver();
            }
        });
    }

    _mostrarReviveUI(playerIndex) {
        const playerData = this.players[playerIndex];

        // Texto flutuante acima do jogador caído
        const reviveText = this.scene.add.text(
            playerData.sprite.x,
            playerData.sprite.y - 140,
            `CAÍDO\nAguardando parceiro...`,
            {
                fontSize: '16px',
                fill: '#ff6666',
                fontFamily: 'Courier New',
                fontStyle: 'bold',
                backgroundColor: 'rgba(0,0,0,0.8)',
                padding: { x: 12, y: 8 },
                align: 'center',
                lineSpacing: 4
            }
        ).setOrigin(0.5).setDepth(100).setScrollFactor(0);

        playerData.reviveText = reviveText;

        // Atualiza posição do texto
        const updateTimer = this.scene.time.addEvent({
            delay: 100,
            loop: true,
            callback: () => {
                if (!playerData.revivendo || !reviveText.active) {
                    updateTimer.destroy();
                    return;
                }
                reviveText.setPosition(playerData.sprite.x, playerData.sprite.y - 140);
                
                // Muda texto se parceiro está perto
                const vivo = this.players.find(p => p.vivo && !p.revivendo);
                if (vivo) {
                    const dist = Phaser.Math.Distance.Between(
                        playerData.sprite.x, playerData.sprite.y,
                        vivo.sprite.x, vivo.sprite.y
                    );
                    if (dist <= COOP_CONFIG.reviveDistancia) {
                        reviveText.setText(`REVIVENDO...\nParceiro perto! ${Math.ceil((COOP_CONFIG.reviveTempo - playerData.reviveProgress)/1000)}s`);
                    } else {
                        reviveText.setText(`CAÍDO\nParceiro longe (${Math.round(dist)}px)`);
                    }
                }
            }
        });

        playerData.reviveUpdateTimer = updateTimer;
    }

    _reviverJogador(playerIndex, auto = false) {
        const playerData = this.players[playerIndex];
        if (playerData.vivo) return;

        if (auto) {
            coopEstado.almasTotais -= COOP_CONFIG.reviveCustoAlmas;
        }

        if (this.reviveTimers[playerIndex]) {
            this.reviveTimers[playerIndex].destroy();
            this.reviveTimers[playerIndex] = null;
        }
        if (playerData.reviveUpdateTimer) {
            playerData.reviveUpdateTimer.destroy();
        }
        if (playerData.reviveText) {
            playerData.reviveText.destroy();
        }
        // Limpar barra de progresso de revive
        if (playerData.reviveProgressBar) {
            playerData.reviveProgressBar.destroy();
            playerData.reviveProgressBar = null;
        }
        if (playerData.reviveProgressBg) {
            playerData.reviveProgressBg.destroy();
            playerData.reviveProgressBg = null;
        }
        if (playerData.reviveHintText) {
            playerData.reviveHintText.destroy();
            playerData.reviveHintText = null;
        }

        playerData.vivo = true;
        const vidaMax = COOP_CONFIG.vidaCompartilhada ? coopEstado.vidaMaximaCompartilhada : COOP_CONFIG.vidaMaxima;
        playerData.vida = Math.round(vidaMax * 0.3);
        playerData.revivendo = false;
        playerData.reviveProgress = 0;
        playerData.reviverPerto = false;
        playerData.sprite.clearTint();
        playerData.sprite.body.enable = true;
        playerData.sprite.setPosition(
            (this.cameraTarget ? this.cameraTarget.x : COOP_CONFIG.mapaLargura / 2) + (playerIndex === 0 ? -50 : 50),
            COOP_CONFIG.spawnY - 100
        );
        playerData.sprite.play('idle');

        this.scene.cameras.main.flash(500, 100, 255, 100);

        if (this._onPlayerRevive) {
            this._onPlayerRevive(playerIndex);
        }

        console.log(`[COOP] Jogador ${playerIndex + 1} revivido!`);
    }

    tentarReviveManual(reviverIndex) {
        const caido = this.players.find((p, i) => i !== reviverIndex && p.revivendo);
        if (caido) {
            this._reviverJogador(caido.index, false);
        }
    }

    _gameOver() {
        coopEstado.jogoFinalizado = true;
        coopEstado.vitoria = false;

        if (this.waveTimer) this.waveTimer.destroy();
        Object.values(this.reviveTimers).forEach(t => t?.destroy());

        if (coopEstado.waveCountdownText) {
            coopEstado.waveCountdownText.destroy();
            coopEstado.waveCountdownText = null;
        }

        if (this._onGameOver) {
            this._onGameOver(coopEstado.melhorOnda, coopEstado.almasTotais);
        }

        console.log(`[COOP] GAME OVER! Ondas sobrevividas: ${coopEstado.melhorOnda}, Almas: ${coopEstado.almasTotais}`);
    }

    // =========================
    // UPDATE LOOP
    // =========================
    update(delta) {
        if (!coopEstado.ativo || coopEstado.jogoFinalizado) return;

        // Loja aberta: pausar gameplay, processar input da loja
        if (coopEstado.shopAtivo) {
            this._atualizarShop(delta);
            return;
        }

        this._atualizarCameraTarget();

        // Tether: manter jogadores próximos (máx 1 tela)
        this._aplicarTether();

        // Verificar proximidade para revive
        this._verificarProximidadeRevive();

        // Atualizar detalhes visuais dos jogadores
        this._atualizarDetalhesVisuais();

        this.players.forEach((p, i) => {
            if (!p.sprite.active) return;
            this._atualizarJogador(p, i, delta);
        });

        this._atualizarInimigos(delta);
        this._atualizarProjeteis(delta);

        // Atualizar números de dano flutuantes
        this._atualizarDamageNumbers(delta);

        // Atualizar almas voando ao HUD
        this._atualizarDeathSouls(delta);

        // Aplicar screen shake unificado (HUD + câmera)
        this._aplicarShakeUnificado();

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
        
        const maxDist = this.scene.cameras.main.width * COOP_CONFIG.maxDistanciaTela;
        
        if (dist > maxDist) {
            // Força puxando os jogadores juntos
            const forca = COOP_CONFIG.tetherForca;
            const dirX = distX / dist;
            const dirY = distY / dist;
            
            p1.sprite.body.setVelocityX(p1.sprite.body.velocity.x + dirX * forca);
            p1.sprite.body.setVelocityY(p1.sprite.body.velocity.y + dirY * forca);
            p2.sprite.body.setVelocityX(p2.sprite.body.velocity.x - dirX * forca);
            p2.sprite.body.setVelocityY(p2.sprite.body.velocity.y - dirY * forca);
            
            // Feedback visual de tether esticado
            this._mostrarTetherVisual(p1.sprite, p2.sprite, dist, maxDist);
        }
    }

    _verificarProximidadeRevive() {
        const caido = this.players.find(p => p.revivendo);
        const vivo = this.players.find(p => p.vivo && !p.revivendo);
        
        if (!caido || !vivo) {
            // Reset flags
            this.players.forEach(p => p.reviverPerto = false);
            return;
        }

        const dist = Phaser.Math.Distance.Between(
            caido.sprite.x, caido.sprite.y,
            vivo.sprite.x, vivo.sprite.y
        );

        const antes = caido.reviverPerto;
        caido.reviverPerto = dist <= COOP_CONFIG.reviveDistancia;
        vivo.reviverPerto = caido.reviverPerto;

        if (caido.reviverPerto) {
            // Incrementa progresso de revive
            caido.reviveProgress += 16.67; // ~60fps delta em ms
            this._atualizarReviveProgressBar(caido);
            
            if (caido.reviveProgress >= COOP_CONFIG.reviveTempo) {
                this._reviverJogador(caido.index, false);
            }
        } else {
            // Decai progresso se saiu do alcance
            caido.reviveProgress = Math.max(0, caido.reviveProgress - 33.33);
            this._atualizarReviveProgressBar(caido);
        }
    }

    _atualizarReviveProgressBar(playerData) {
        if (!playerData.reviveProgressBar) {
            // Cria barra circular (gráficos)
            const g = this.scene.add.graphics();
            g.setDepth(50);
            playerData.reviveProgressBar = g;
            playerData.reviveProgressBg = this.scene.add.graphics();
            playerData.reviveProgressBg.setDepth(49);
        }

        const g = playerData.reviveProgressBar;
        const bg = playerData.reviveProgressBg;
        const sprite = playerData.sprite;
        const pct = Phaser.Math.Clamp(playerData.reviveProgress / COOP_CONFIG.reviveTempo, 0, 1);
        const radius = 28;
        const x = sprite.x;
        const y = sprite.y - 100;

        // Background
        bg.clear();
        bg.fillStyle(0x000000, 0.6);
        bg.fillCircle(x, y, radius + 4);

        // Progresso
        g.clear();
        g.lineStyle(5, 0x44ff44, 1);
        g.beginPath();
        g.arc(x, y, radius, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct);
        g.strokePath();

        // Texto de instrução
        if (!playerData.reviveHintText) {
            playerData.reviveHintText = this.scene.add.text(x, y + 40, 
                playerData.index === 0 ? '[F] REVIVER' : '[Num3] REVIVER', {
                fontSize: '14px',
                fontFamily: 'Courier New',
                fill: '#44ff44',
                fontStyle: 'bold',
                stroke: '#000000',
                strokeThickness: 3
            }).setOrigin(0.5).setDepth(51).setScrollFactor(0);
        }
        playerData.reviveHintText.setPosition(x, y + 40);
        playerData.reviveHintText.setVisible(playerData.reviverPerto);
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

    _aplicarShakeUnificado() {
        const cam = this.scene.cameras.main;
        if (cam._shakeDuration > 0) {
            // Gera offset único para este frame
            const intensity = COOP_CONFIG.screenShakeIntensity;
            const offsetX = (Math.random() - 0.5) * intensity * cam.width;
            const offsetY = (Math.random() - 0.5) * intensity * cam.height;
            
            coopEstado.shakeOffset.x = offsetX;
            coopEstado.shakeOffset.y = offsetY;
            
            // Aplica na câmera
            cam.scrollX += offsetX;
            cam.scrollY += offsetY;
            
            // Aplica no HUD (se existir)
            if (this.opts.hud && this.opts.hud.container) {
                this.opts.hud.container.x = offsetX;
                this.opts.hud.container.y = offsetY;
            }
        } else {
            // Reset offset
            if (coopEstado.shakeOffset.x !== 0 || coopEstado.shakeOffset.y !== 0) {
                cam.scrollX -= coopEstado.shakeOffset.x;
                cam.scrollY -= coopEstado.shakeOffset.y;
                if (this.opts.hud && this.opts.hud.container) {
                    this.opts.hud.container.x = 0;
                    this.opts.hud.container.y = 0;
                }
                coopEstado.shakeOffset.x = 0;
                coopEstado.shakeOffset.y = 0;
            }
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

    _atualizarJogador(playerData, index, delta) {
        const keys = playerData.keys;
        const sprite = playerData.sprite;

        if (playerData.revivendo || playerData.vida <= 0) return;

        let moveX = 0;
        if (this._isKeyDown(keys.esquerda)) moveX = -1;
        if (this._isKeyDown(keys.direita)) moveX = 1;

        const correndo = this._isKeyDown(keys.corrida) &&
                         playerData.stamina > 10 && !playerData.isAttacking && !playerData.isDodging && !playerData.isDefending;
        const baseSpeed = correndo ? 320 : 200;
        const speed = baseSpeed + (playerData.speedBonus || 0);

        if (moveX !== 0 && !playerData.isAttacking && !playerData.isDodging && !playerData.isDefending) {
            sprite.body.setVelocityX(moveX * speed);
            sprite.setFlipX(moveX === 1 ? false : true);

            if (sprite.body.blocked.down) {
                if (correndo) sprite.play('run', true);
                else sprite.play('walk', true);
            }

            if (correndo) {
                playerData.stamina = Math.max(0, playerData.stamina - 25 * delta / 1000);
                if (playerData.stamina <= 10) playerData.isExhausted = true;
            } else {
                playerData.stamina = Math.min(playerData.maxStamina, playerData.stamina + 10 * delta / 1000);
                if (playerData.isExhausted && playerData.stamina >= 20) playerData.isExhausted = false;
            }
        } else {
            sprite.body.setVelocityX(0);
            if (sprite.body.blocked.down && !playerData.isAttacking && !playerData.isDodging && !playerData.isDefending) {
                sprite.play('idle', true);
            }
            playerData.stamina = Math.min(playerData.maxStamina, playerData.stamina + 10 * delta / 1000);
        }

        if (Phaser.Input.Keyboard.JustDown(this.scene.input.keyboard.addKey(keys.pular))) {
            if (playerData.jumpCount < playerData.maxJumps && sprite.body.blocked.down) {
                sprite.body.setVelocityY(-550);
                playerData.jumpCount++;
                sprite.play(playerData.jumpCount === 2 ? 'jump2_subindo' : 'jump_subindo');
            }
        }

        if (sprite.body.blocked.down) {
            playerData.jumpCount = 0;
        }

        if (!sprite.body.blocked.down && !playerData.isAttacking && !playerData.isDodging) {
            const velY = sprite.body.velocity.y;
            if (playerData.jumpCount === 2) {
                sprite.play(velY < 0 ? 'jump2_subindo' : 'jump2_caindo');
            } else {
                sprite.play(velY < 0 ? 'jump_subindo' : 'jump_caindo');
            }
        }

        if (Phaser.Input.Keyboard.JustDown(this.scene.input.keyboard.addKey(keys.esquiva))) {
            this._executarEsquiva(playerData);
        }

        if (this._isKeyDown(keys.defesa)) {
            this._ativarDefesa(playerData);
        } else {
            this._desativarDefesa(playerData);
        }

        if (Phaser.Input.Keyboard.JustDown(this.scene.input.keyboard.addKey(keys.ataque))) {
            this._executarAtaque(playerData, index);
        }
    }

    _executarEsquiva(playerData) {
        if (playerData.isDodging || playerData.stamina < 30 || playerData.isAttacking) return;

        playerData.isDodging = true;
        playerData.stamina -= 30;

        const dir = playerData.sprite.flipX ? -1 : 1;
        playerData.sprite.body.setVelocityX(dir * 500);
        playerData.sprite.setTint(0x88aaff);

        this.scene.time.delayedCall(280, () => {
            playerData.isDodging = false;
            playerData.sprite.clearTint();
            playerData.sprite.body.setVelocityX(0);
        });

        playerData.counterWindow = this.scene.time.now + 1200;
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

        const comboData = [
            null,
            { animKey: 'ataque1', range: 150, reachY: 70, hitstop: 70, damage: 1.0 },
            { animKey: 'ataque2', range: 150, reachY: 70, hitstop: 70, damage: 1.0 },
            { animKey: 'ataque3', range: 170, reachY: 80, hitstop: 110, damage: 1.5, multiHit: true }
        ];

        const attack = comboData[playerData.comboStep];
        const dir = playerData.sprite.flipX ? -1 : 1;

        playerData.sprite.play(attack.animKey);

        const hitboxX = playerData.sprite.x + dir * attack.range / 2;
        const hitboxY = playerData.sprite.y;

        this.scene.time.delayedCall(100, () => {
            this.registrarAtaqueJogador(index, Math.round(playerData.danoBase * attack.damage), {
                x: hitboxX,
                y: hitboxY,
                width: attack.range,
                height: attack.reachY
            });

            this.scene.cameras.main.shake(attack.hitstop, 0.003);
        });

        if (attack.multiHit) {
            this.scene.time.delayedCall(200, () => {
                this.registrarAtaqueJogador(index, Math.round(playerData.danoBase * 0.8), {
                    x: hitboxX,
                    y: hitboxY,
                    width: attack.range,
                    height: attack.reachY
                });
            });
        }

        this.scene.time.delayedCall(450, () => {
            playerData.isAttacking = false;
            if (playerData.sprite.body.blocked.down) playerData.sprite.play('idle', true);
        });
    }

    _atualizarInimigos(delta) {
        if (!this.enemyGroup) return;

        const cam = this.scene.cameras.main;
        // Margem de culling maior que a de spawn (600-900) para inimigos já perseguirem antes de aparecerem na tela
        const minX = cam.scrollX - 1000;
        const maxX = cam.scrollX + cam.width + 1000;

        this.enemyGroup.children.iterate((enemy) => {
            if (!enemy || !enemy.active || enemy.isDying) return;

            const visivel = enemy.x >= minX && enemy.x <= maxX;
            if (enemy.hpBar) enemy.hpBar.setVisible(visivel);
            if (enemy.hpBarBg) enemy.hpBarBg.setVisible(visivel);
            if (enemy.hpBarGlow) enemy.hpBarGlow.setVisible(visivel && enemy.health < enemy.maxHealth);

            // Encontra jogador mais próximo vivo (sempre, mesmo fora da tela)
            let alvo = null;
            let menorDist = Infinity;

            this.players.forEach(p => {
                if (!p.vivo || !p.sprite.active) return;
                const dist = Math.abs(p.sprite.x - enemy.x);
                if (dist < menorDist) {
                    menorDist = dist;
                    alvo = p;
                }
            });

            if (!alvo) {
                if (!visivel && !enemy.body.allowGravity) enemy.body.setVelocityX(0);
                return;
            }

            const distX = alvo.sprite.x - enemy.x;
            const distAbs = Math.abs(distX);
            const distY = Math.abs(alvo.sprite.y - enemy.y);

            const noAlcanceAtaque = distAbs < (enemy.attackRange || 120) && distY < (enemy.attackRangeY || 120);

            // IA roda mesmo fora da tela se estiver em perseguição/ataque
            const deveAtualizarIA = visivel || enemy.iaEstado === 'perseguicao' || enemy.iaEstado === 'ataque';

            if (!deveAtualizarIA) {
                if (!enemy.body.allowGravity) enemy.body.setVelocityX(0);
                return;
            }

            if (enemy.iaEstado === 'perseguicao' || enemy.iaEstado === 'patrulha') {
                if (noAlcanceAtaque) {
                    enemy.iaEstado = 'ataque';
                } else {
                    const dir = distX > 0 ? 1 : -1;
                    const mult = enemy.chaseSpeedMultiplier || 1.3;
                    enemy.body.setVelocityX(enemy.speed * mult * dir);
                    enemy.setFlipX(dir === 1);

                    if (enemy.enemyType === 'fantasma') enemy.play('fantasma_andar', true);
                    else if (enemy.enemyType === 'arqueiro') enemy.play('fantasma_andar', true);
                    else if (enemy.animWalk) enemy.play(enemy.animWalk, true);
                }
            } else if (enemy.iaEstado === 'ataque') {
                enemy.body.setVelocityX(0);
                enemy.setFlipX(distX > 0);

                if (!noAlcanceAtaque) {
                    enemy.iaEstado = 'perseguicao';
                    enemy.attackReadyAt = 0;
                    return;
                }

                if (enemy.isAttacking) return;

                if (!enemy.attackReadyAt) {
                    enemy.attackReadyAt = enemy.scene.time.now + Phaser.Math.Between(enemy.attackDelayMin || 2000, enemy.attackDelayMax || 4000);
                }

                if (enemy.scene.time.now < enemy.attackReadyAt) {
                    if (enemy.enemyType === 'fantasma') enemy.play('fantasma_andar', true);
                    else if (enemy.enemyType === 'arqueiro') enemy.play('fantasma_andar', true);
                    else if (enemy.animIdle) enemy.play(enemy.animIdle, true);
                    return;
                }

                // Ataca
                enemy.isAttacking = true;
                enemy.attackHasHit = false;

                if (enemy.enemyType === 'fantasma') {
                    enemy.play('fantasma_ataque');
                    enemy.scene.time.delayedCall(400, () => {
                        if (!enemy.active || enemy.isDying) return;
                        if (distAbs < enemy.attackRange && distY < enemy.attackRangeY) {
                            this._aplicarDanoJogador(alvo, enemy.damage, enemy);
                        }
                    });
                    enemy.scene.time.delayedCall(enemy.attackDelay || 1500, () => {
                        if (enemy.active && !enemy.isDying) {
                            enemy.isAttacking = false;
                            enemy.attackCooldown = false;
                            enemy.iaEstado = 'perseguicao';
                        }
                    });
                } else if (enemy.enemyType === 'arqueiro') {
                    // Dispara projétil
                    this._dispararProjetilArqueiro(enemy, alvo, distX > 0 ? 1 : -1);
                    enemy.scene.time.delayedCall(enemy.attackDelay || 1500, () => {
                        if (enemy.active && !enemy.isDying) {
                            enemy.isAttacking = false;
                            enemy.attackCooldown = false;
                            enemy.iaEstado = 'perseguicao';
                        }
                    });
                } else if (enemy.animAttack) {
                    enemy.play(enemy.animAttack);
                    enemy.scene.time.delayedCall(1500, () => {
                        if (enemy.active && !enemy.isDying) {
                            enemy.isAttacking = false;
                            enemy.attackCooldown = false;
                            enemy.attackReadyAt = enemy.scene.time.now + Phaser.Math.Between(enemy.attackDelayMin, enemy.attackDelayMax);
                            enemy.iaEstado = 'perseguicao';
                        }
                    });
                }
            }

            // Mantém Y para fantasmas/arqueiros
            if (!enemy.body.allowGravity) {
                const floatOffset = Math.sin(this.scene.time.now * 0.002 + enemy.x * 0.01) * 8;
                enemy.setPosition(enemy.x, (enemy.spawnY || COOP_CONFIG.spawnY) + floatOffset);
            } else {
                if (enemy.y > 750) {
                    enemy.setPosition(enemy.x, COOP_CONFIG.spawnY - 50);
                    enemy.body.setVelocityY(0);
                }
            }

            this._atualizarEnemyHPBar(enemy);
        });
    }

    _dispararProjetilArqueiro(enemy, alvo, dir) {
        const proj = this.scene.add.sprite(enemy.x + dir * 40, enemy.y - 20, enemy.projectileKey);
        proj.setScale(enemy.projectileScale);
        proj.setDepth(12);
        proj.enemySource = enemy;
        proj.damage = enemy.damage;
        proj.setFlipX(dir === 1);

        this.scene.physics.add.existing(proj);
        proj.body.setAllowGravity(false);
        proj.body.setImmovable(true);
        proj.body.setSize(24, 12);
        proj.body.setOffset(4, 4);
        proj.body.setVelocityX(dir * enemy.projectileSpeed);

        if (this._useCollisionGroups && proj.body.setCollisionGroup) {
            proj.body.setCollisionGroup(this.enemyCollisionGroup);
            proj.body.collides(this.playerCollisionGroup);
        }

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
    }

    _atualizarProjeteis(delta) {
        if (!this.projectileGroup) return;

        this.projectileGroup.children.iterate((proj) => {
            if (!proj || !proj.active) return;

            // Verifica se saiu da tela
            const cam = this.scene.cameras.main;
            if (proj.x < cam.scrollX - 200 || proj.x > cam.scrollX + cam.width + 200) {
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

        // Usa a vida máxima fixa da onda para a barra visual
        const maxParaBarra = coopEstado.hordaVidaMaximaOnda || hordaVida.maxima;

        if (typeof hud.atualizarVida === 'function') {
            hud.atualizarVida(hordaVida.atual, maxParaBarra);
        }
        if (typeof hud.atualizarVidaMaxima === 'function') {
            hud.atualizarVidaMaxima(maxParaBarra);
        }

        this.players.forEach((p, i) => {
            if (typeof hud[`atualizarStaminaP${i+1}`] === 'function') {
                hud[`atualizarStaminaP${i+1}`](p.stamina);
            }
            if (typeof hud[`atualizarVidaP${i+1}`] === 'function') {
                hud[`atualizarVidaP${i+1}`](p.vida);
            }
        });

        if (typeof hud.atualizarAlmas === 'function') {
            hud.atualizarAlmas(coopEstado.almasTotais);
        }
    }

    _atualizarHUDVida() {
        if (this.opts.hud && typeof this.opts.hud.atualizarVida === 'function') {
            this.opts.hud.atualizarVida(coopEstado.vidaCompartilhada);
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
        enemy.setAlpha(0);
        enemy.setScale(0.5);

        this.scene.tweens.add({
            targets: enemy,
            alpha: 1,
            scale: enemy.enemyType === 'minotauro' ? 1.0 : 1.0,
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

        this.scene.cameras.main.flash(150, 
            Phaser.Display.Color.HexStringToColor('#' + cor.toString(16).padStart(6, '0')).color);
    }

    // =========================
    // API PÚBLICA
    // =========================
    getEstado() {
        return { ...coopEstado };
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

        p.vida = Math.min(COOP_CONFIG.vidaMaxima, p.vida + qtd);
        if (COOP_CONFIG.vidaCompartilhada) {
            coopEstado.vidaCompartilhada = Math.min(coopEstado.vidaMaximaCompartilhada, coopEstado.vidaCompartilhada + qtd);
        }
        this._atualizarHUDVida();
    }

    destruir() {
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
            if (p.sprite && p.sprite.active) p.sprite.destroy();
            if (p.reviveText) p.reviveText.destroy();
            if (p.reviveUpdateTimer) p.reviveUpdateTimer.destroy();
            if (p.reviveProgressBar) p.reviveProgressBar.destroy();
            if (p.reviveProgressBg) p.reviveProgressBg.destroy();
            if (p.reviveHintText) p.reviveHintText.destroy();
            if (p.detalheVisual) p.detalheVisual.destroy();
        });

        if (this.cameraTarget) this.cameraTarget.destroy();

        this.enemyGroup?.clear(true, true);
        this.projectileGroup?.clear(true, true);
        this.isInitialized = false;
    }
}

// Exporta para uso global
window.CoopSurvivalSystem = CoopSurvivalSystem;
window.COOP_CONFIG = COOP_CONFIG;
window.coopEstado = coopEstado;