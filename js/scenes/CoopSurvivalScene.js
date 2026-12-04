// ============================================================
// COOP SURVIVAL SCENE — Cena do modo cooperativo de sobrevivência
// ============================================================

class CoopSurvivalScene extends Phaser.Scene {
    constructor() {
        super({ key: 'CoopSurvivalScene' });
        this.coopSystem = null;
        this.hudElements = {};
    }
    
    preload() {
        // Flag para controlar se nuvens falhou ao carregar
        this._nuvensLoadFailed = false;
        
        // Listener para erros de carregamento (ex: texturas muito grandes para WebGL)
        this.load.on('loaderror', (file) => {
            if (file.key === 'nuvens') {
                this._nuvensLoadFailed = true;
            }
        });

        // Spritesheets do player (necessários pois não passamos pela CenaJogo/CenaLoading)
        if (!this.textures.exists('player_idle')) {
            this.load.spritesheet("player_idle", "../assets/sprites/player/idle.png", { frameWidth: 80, frameHeight: 80 });
        }
        if (!this.textures.exists('player_walk')) {
            this.load.spritesheet("player_walk", "../assets/sprites/player/walk.png", { frameWidth: 80, frameHeight: 80 });
        }
        if (!this.textures.exists('player_run')) {
            this.load.spritesheet("player_run", "../assets/sprites/player/run.png", { frameWidth: 80, frameHeight: 80 });
        }
        if (!this.textures.exists('player_jump')) {
            this.load.spritesheet("player_jump", "../assets/sprites/player/player_jump.png", { frameWidth: 80, frameHeight: 80 });
        }
        if (!this.textures.exists('player_jump2')) {
            this.load.spritesheet("player_jump2", "../assets/sprites/player/player_jump2.png", { frameWidth: 80, frameHeight: 80 });
        }
        if (!this.textures.exists('player_morte')) {
            this.load.spritesheet("player_morte", "../assets/sprites/player/morte.png", { frameWidth: 80, frameHeight: 80 });
        }
        if (!this.textures.exists('player_defesa')) {
            this.load.spritesheet("player_defesa", "../assets/sprites/player/defesa.png", { frameWidth: 80, frameHeight: 80 });
        }
        if (!this.textures.exists('player_ataque1')) {
            this.load.spritesheet("player_ataque1", "../assets/sprites/player/ataque_1.png", { frameWidth: 80, frameHeight: 80 });
        }
        if (!this.textures.exists('player_ataque2')) {
            this.load.spritesheet("player_ataque2", "../assets/sprites/player/ataque_2.png", { frameWidth: 80, frameHeight: 80 });
        }
        if (!this.textures.exists('player_ataque3')) {
            this.load.spritesheet("player_ataque3", "../assets/sprites/player/ataque_3.png", { frameWidth: 80, frameHeight: 80 });
        }
        
        // Água benta
        if (!this.textures.exists('player_jogando_agua_benta')) {
            this.load.spritesheet("player_jogando_agua_benta", "../assets/sprites/player/player_jogando_agua_benta.png", { frameWidth: 80, frameHeight: 80 });
        }
        if (!this.textures.exists('aguabentajogada')) {
            this.load.spritesheet("aguabentajogada", "../assets/sprites/player/aguabentajogada.png", { frameWidth: 80, frameHeight: 80 });
        }
        
        // Minotauro spritesheets
        if (!this.textures.exists('minotauro_idle')) {
            this.load.spritesheet("minotauro_idle", "../assets/sprites/minotauro/minotauro_idle.png", { frameWidth: 128, frameHeight: 128 });
        }
        if (!this.textures.exists('minotauro_walk')) {
            this.load.spritesheet("minotauro_walk", "../assets/sprites/minotauro/minotauro_walk.png", { frameWidth: 128, frameHeight: 128 });
        }
        if (!this.textures.exists('minotauro_attack')) {
            this.load.spritesheet("minotauro_attack", "../assets/sprites/minotauro/minotauro_attack.png", { frameWidth: 128, frameHeight: 128 });
        }
        if (!this.textures.exists('minotauro_dead')) {
            this.load.spritesheet("minotauro_dead", "../assets/sprites/minotauro/minotauro_dead.png", { frameWidth: 128, frameHeight: 128 });
        }

        // Assets do modo cooperativo
        if (!this.textures.exists('fx_poeira')) {
            this.load.spritesheet("fx_poeira", "../assets/sprites/FX/PoeiraCaminhar.png", { frameWidth: 32, frameHeight: 32 });
        }
        // nuvens.png é 6000x720 - pode exceder limite de textura WebGL em alguns dispositivos
        if (!this.textures.exists('nuvens')) {
            this.load.image("nuvens", "../assets/maps/nuvens.png?v=10");
        }
        if (!this.textures.exists('cruz')) {
            this.load.image("cruz", "../assets/cruz.png");
        }
        if (!this.textures.exists('agua_benta')) {
            this.load.image("agua_benta", "../assets/agua_benta.png");
        }
        
        // Fantasmas (imagens individuais)
        if (!this.textures.exists('fantasma1')) {
            this.load.image("fantasma1", "../assets/sprites/fantasma1.png");
        }
        if (!this.textures.exists('fantasma2')) {
            this.load.image("fantasma2", "../assets/sprites/fantasma2.png");
        }
        if (!this.textures.exists('fantasma3')) {
            this.load.image("fantasma3", "../assets/sprites/fantasma3.png");
        }
        if (!this.textures.exists('fantasma4')) {
            this.load.image("fantasma4", "../assets/sprites/fantasma4.png");
        }
        
        // Arqueiro: variantes de fantasma, sem reutilizar arte de boss
        if (!this.textures.exists('arqueiro_idle')) {
            this.load.image("arqueiro_idle", "../assets/sprites/fantasma3.png");
        }
        if (!this.textures.exists('arqueiro_attack')) {
            this.load.image("arqueiro_attack", "../assets/sprites/fantasma4.png");
        }

        if (!this.cache.audio.exists('som_vento')) {
            this.load.audio("som_vento", "../assets/sounds/vento.mp3");
        }
        if (!this.cache.audio.exists('sfx_espada')) {
            this.load.audio("sfx_espada", "../assets/sounds/sword.mp3");
        }
        if (!this.cache.audio.exists('sfx_revive')) {
            this.load.audio("sfx_revive", "../assets/sounds/swip.mp3");
        }
    }
    
    create() {
        this._criarAnimacoes();
        
        // Para música da fase anterior
        if (this.ventoAmbiente) {
            this.ventoAmbiente.stop();
        }
        
        // Música de combate
        this.musicaCombate = this.sound.add('som_vento', { loop: true, volume: 0.08 });
        if (typeof AudioManager !== 'undefined' && AudioManager.registerPhaserSound) {
            AudioManager.registerPhaserSound(this.musicaCombate, 'music', 0.08);
        }
        this.musicaCombate.play();

        this.soundsCoop = {
            sfx_espada: this.sound.add('sfx_espada', { volume: 0.5 }),
            sfx_revive: this.sound.add('sfx_revive', { volume: 0.4 })
        };
        if (typeof AudioManager !== 'undefined' && AudioManager.registerPhaserSound) {
            AudioManager.registerPhaserSound(this.soundsCoop.sfx_espada, 'sfx', 0.5);
            AudioManager.registerPhaserSound(this.soundsCoop.sfx_revive, 'sfx', 0.4);
        }
        
        // Configura mundo
        this.physics.world.setBounds(0, 0, COOP_CONFIG.mapaLargura, 720);
        this.cameras.main.setBounds(0, 0, COOP_CONFIG.mapaLargura, 720);
        
        // ── Novo Sistema Unificado de Chão e Background ──────────────
        if (typeof GroundBackgroundSystem !== 'undefined' && GroundBackgroundSystem.createGroundBackground) {
            this.groundBgSystem = GroundBackgroundSystem.createGroundBackground(this, {
                mapWidth: COOP_CONFIG.mapaLargura,
                mapHeight: 720,
                groundLineY: COOP_CONFIG.groundLineY
            });
            this.ground = this.groundBgSystem.elements.groundBody;
        }
        if (!this.ground) {
            this.ground = this.add.rectangle(COOP_CONFIG.mapaLargura / 2, COOP_CONFIG.groundLineY,
                COOP_CONFIG.mapaLargura, 80, 0x0a0806, 1);
            this.physics.add.existing(this.ground, true);
        }

        // A resolução lógica permanece 1280x720; Phaser.Scale.FIT cuida do dimensionamento.
        
        // Inicializa sistema coop
        this.coopSystem = new CoopSurvivalSystem(this, {
            maxPlayers: 2,
            hud: this,
            onWaveComplete: (onda, almas) => this._onWaveComplete(onda, almas),
            onGameOver: (ondas, almas) => this._onGameOver(ondas, almas),
            onPlayerDown: (index, vida) => this._onPlayerDown(index, vida),
            onPlayerRevive: (index) => this._onPlayerRevive(index),
        });
        this.coopSystem.init();
        
        // Força câmera na posição dos jogadores imediatamente (evita transição longa do lerp)
        // Usa delayedCall para garantir que cameraTarget e players estejam prontos
        this.time.delayedCall(0, () => {
            const camTarget = this.coopSystem?.cameraTarget;
            if (camTarget) {
                this.cameras.main.scrollX = camTarget.x - this.cameras.main.width / 2;
                this.cameras.main.scrollY = camTarget.y - this.cameras.main.height / 2;
            }
        });
        
        // Colisão jogadores com chão
        this.coopSystem.players.forEach(p => {
            this.physics.add.collider(p.sprite, this.ground);
        });
        
        // Colisão inimigos com chão
        this.physics.add.collider(this.coopSystem.enemyGroup, this.ground);
        
        // Cria HUD do coop
        this._criarHUDCoop();
        if (this.events && this.events.once) this.events.once('shutdown', this.shutdown, this);

        // Teclas globais
        this._setupGlobalKeys();
        
        // Partículas de ambiente
        this._criarParticulasAmbiente();
        
        // Flag para evitar múltiplos game over
        this._gameOverTratado = false;
        this._reinicioAgendado = false;
    }
    
    _criarBackground() {
        // Céu noturno - usa cor de fundo da câmera (definida no create)
        const w = this.cameras.main.width;
        const h = this.cameras.main.height;
        const mapW = COOP_CONFIG.mapaLargura;
        
        // Container para camadas de background
        this.bgLayers = this.add.container(0, 0).setDepth(-100);
        
        // === CAMADA 1: Estrelas distantes (parallax 0.05) ===
        this.bgStarsFar = this.add.container(0, 0).setDepth(-95);
        for (let i = 0; i < 300; i++) {
            const x = Phaser.Math.Between(0, mapW);
            const y = Phaser.Math.Between(0, h * 0.5);
            const star = this.add.circle(x, y, Phaser.Math.FloatBetween(0.3, 1), 0xffffff, Phaser.Math.FloatBetween(0.2, 0.6));
            this.bgStarsFar.add(star);
            
            // Piscar lento
            this.tweens.add({
                targets: star,
                alpha: 0.1,
                duration: Phaser.Math.Between(3000, 6000),
                yoyo: true,
                repeat: -1,
                ease: 'Sine.easeInOut'
            });
        }
        this.bgStarsFar.setScrollFactor(0.05);
        
        // === CAMADA 2: Estrelas médias (parallax 0.15) ===
        this.bgStarsMid = this.add.container(0, 0).setDepth(-90);
        for (let i = 0; i < 150; i++) {
            const x = Phaser.Math.Between(0, mapW);
            const y = Phaser.Math.Between(0, h * 0.6);
            const star = this.add.circle(x, y, Phaser.Math.FloatBetween(0.5, 1.5), 0xaaccff, Phaser.Math.FloatBetween(0.4, 0.8));
            this.bgStarsMid.add(star);
            
            this.tweens.add({
                targets: star,
                alpha: 0.2,
                duration: Phaser.Math.Between(2000, 4000),
                yoyo: true,
                repeat: -1,
                ease: 'Sine.easeInOut'
            });
        }
        this.bgStarsMid.setScrollFactor(0.15);
        
        // === CAMADA 3: Estrelas próximas (parallax 0.3) ===
        this.bgStarsNear = this.add.container(0, 0).setDepth(-85);
        for (let i = 0; i < 80; i++) {
            const x = Phaser.Math.Between(0, mapW);
            const y = Phaser.Math.Between(0, h * 0.7);
            const star = this.add.circle(x, y, Phaser.Math.FloatBetween(1, 2), 0xfff0cc, Phaser.Math.FloatBetween(0.6, 1));
            this.bgStarsNear.add(star);
            
            this.tweens.add({
                targets: star,
                alpha: 0.3,
                duration: Phaser.Math.Between(1500, 3000),
                yoyo: true,
                repeat: -1,
                ease: 'Sine.easeInOut'
            });
        }
        this.bgStarsNear.setScrollFactor(0.3);
        
        // === CAMADA 4: Lua grande (parallax 0.1) ===
        this.lua = this.add.circle(mapW * 0.85, h * 0.15, 120, 0xf0e0b0, 0.95);
        this.lua.setDepth(-80).setScrollFactor(0.1);
        this.lua.setStrokeStyle(4, 0xf0d080, 0.6);
        
        // Brilho da lua
        this.luaGlow = this.add.circle(mapW * 0.85, h * 0.15, 160, 0xf0e0b0, 0.15);
        this.luaGlow.setDepth(-81).setScrollFactor(0.1);
        this.tweens.add({
            targets: this.luaGlow,
            alpha: { from: 0.1, to: 0.25 },
            scale: { from: 1, to: 1.1 },
            duration: 4000,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });
        
        // === CAMADA 5: Montanhas/silhuetas distantes (parallax 0.4) ===
        this._criarMontanhas();
        
        // === CAMADA 6: Névoa no chão (parallax 0.8) ===
        this.nevoa = this.add.graphics();
        this.nevoa.setDepth(-30).setScrollFactor(0.8);
        this._desenharNevoaProcedural();
        
        // Atualiza névoa procedural ao rolar a câmera
        this._onCameraUpdate = () => {
            if (this.nevoa && this.nevoa.clear) {
                this._desenharNevoaProcedural();
            }
        };
        this.cameras.main.on('cameraupdate', this._onCameraUpdate);
        
        // === CAMADA 7: Partículas de ambiente (parallax 1.0) ===
        // Já criadas em _criarParticulasAmbiente()
    }
    
    _criarChaoVisual() {
        const mapW = COOP_CONFIG.mapaLargura;
        const groundY = 680;
        
        // Container para o chão visual
        this.groundVisual = this.add.container(0, 0).setDepth(5);
        
        // Camada base do chão
        const baseGfx = this.add.graphics();
        baseGfx.fillStyle(0x0d0d1a, 1);
        baseGfx.fillRect(0, groundY + 40, mapW, 40);
        this.groundVisual.add(baseGfx);
        
        // Textura do chão (linhas horizontais)
        const textureGfx = this.add.graphics();
        textureGfx.lineStyle(1, 0x1a1a2e, 0.5);
        for (let y = groundY + 42; y < 720; y += 8) {
            textureGfx.beginPath();
            textureGfx.moveTo(0, y);
            textureGfx.lineTo(mapW, y);
            textureGfx.strokePath();
        }
        this.groundVisual.add(textureGfx);
        
        // Detalhes: rachaduras, destroços, poças
        for (let i = 0; i < 100; i++) {
            const x = Phaser.Math.Between(0, mapW);
            const tipo = Phaser.Math.Between(0, 4);
            
            const gfx = this.add.graphics();
            
            if (tipo === 0) {
                // Rachadura
                gfx.lineStyle(2, 0x111111, 0.8);
                gfx.beginPath();
                gfx.moveTo(x, groundY + 40);
                gfx.lineTo(x + Phaser.Math.Between(-20, 20), 720);
                gfx.strokePath();
            } else if (tipo === 1) {
                // Destroço/pedra
                gfx.fillStyle(0x222233, 0.8);
                const size = Phaser.Math.Between(10, 30);
                gfx.fillRect(x, groundY + 40 - size/2, size, size);
            } else if (tipo === 2) {
                // Poça
                gfx.fillStyle(0x001122, 0.4);
                const w = Phaser.Math.Between(30, 80);
                gfx.fillEllipse(x, groundY + 42, w, 10);
            } else {
                // Musgo/verde escuro
                gfx.fillStyle(0x113311, 0.3);
                const size = Phaser.Math.Between(5, 15);
                gfx.fillCircle(x, groundY + 40 + Phaser.Math.Between(0, 20), size);
            }
            
            this.groundVisual.add(gfx);
        }
        
        // Linha superior do chão (destaque)
        const topLine = this.add.graphics();
        topLine.lineStyle(2, 0x334455, 0.8);
        topLine.beginPath();
        topLine.moveTo(0, groundY + 40);
        topLine.lineTo(mapW, groundY + 40);
        topLine.strokePath();
        this.groundVisual.add(topLine);
        
        // Brilho sutil na borda
        const glowLine = this.add.graphics();
        glowLine.lineStyle(1, 0x446688, 0.3);
        glowLine.beginPath();
        glowLine.moveTo(0, groundY + 39);
        glowLine.lineTo(mapW, groundY + 39);
        glowLine.strokePath();
        this.groundVisual.add(glowLine);
    }
    
    _criarMontanhas() {
        const w = this.cameras.main.width;
        const h = this.cameras.main.height;
        const mapW = COOP_CONFIG.mapaLargura;
        
        this.montanhas = this.add.container(0, 0).setDepth(-70).setScrollFactor(0.4);
        
        // Silhuetas de montanhas/ruínas
        for (let i = 0; i < 30; i++) {
            const x = Phaser.Math.Between(0, mapW);
            const baseY = h - 80;
            const width = Phaser.Math.Between(200, 500);
            const height = Phaser.Math.Between(150, 350);
            const peakCount = Phaser.Math.Between(2, 5);
            
            const gfx = this.add.graphics();
            gfx.fillStyle(0x0a0a1a, 0.9);
            
            gfx.beginPath();
            gfx.moveTo(x, baseY);
            
            let currentX = x;
            for (let p = 0; p < peakCount; p++) {
                const peakX = currentX + Phaser.Math.Between(50, width / peakCount);
                const peakY = baseY - Phaser.Math.Between(height * 0.6, height);
                gfx.lineTo(peakX, peakY);
                currentX = peakX;
            }
            
            gfx.lineTo(x + width, baseY);
            gfx.closePath();
            gfx.fillPath();
            
            // Detalhes (janelas/ruínas)
            gfx.fillStyle(0x111122, 0.5);
            for (let d = 0; d < 5; d++) {
                const dx = x + Phaser.Math.Between(20, width - 20);
                const dy = baseY - Phaser.Math.Between(30, height * 0.5);
                gfx.fillRect(dx, dy, Phaser.Math.Between(10, 30), Phaser.Math.Between(10, 30));
            }
            
            this.montanhas.add(gfx);
        }
    }
    
    _desenharNevoaProcedural() {
        if (!this.nevoa || !this.nevoa.clear) return;
        
        const cam = this.cameras.main;
        const mapW = COOP_CONFIG.mapaLargura;
        const y = 600;
        const h = 200;
        
        this.nevoa.clear();
        this.nevoa.fillStyle(0x444466, 0.4);
        
        // Desenha várias camadas de retângulos com offset para simular névoa
        for (let layer = 0; layer < 3; layer++) {
            const alpha = 0.15 + layer * 0.1;
            this.nevoa.fillStyle(0x444466, alpha);
            
            const segmentWidth = 400;
            const numSegments = Math.ceil(mapW / segmentWidth) + 2;
            const camX = cam.scrollX;
            const startSeg = Math.floor(camX / segmentWidth) - 1;
            
            for (let i = 0; i < numSegments; i++) {
                const seg = startSeg + i;
                const x = seg * segmentWidth;
                const waveOffset = Math.sin((this.time.now * 0.0005) + seg * 2.5) * 30;
                const layerOffset = layer * 40;
                this.nevoa.fillRect(x, y + waveOffset + layerOffset, segmentWidth, h / 3);
            }
        }
    }
    
    _criarAnimacoes() {
        const criar = (config) => {
            if (!this.anims || this.anims.exists(config.key)) return;
            this.anims.create(config);
        };
        const spritesheet = (key, texture, start, end, frameRate, repeat = 0) => criar({
            key,
            frames: this.anims.generateFrameNumbers(texture, { start, end }),
            frameRate,
            repeat
        });

        spritesheet("idle", "player_idle", 0, 5, 6, -1);
        spritesheet("walk", "player_walk", 0, 3, 8, -1);
        spritesheet("run", "player_run", 0, 9, 14, -1);
        spritesheet("jump_subindo", "player_jump", 0, 3, 12);
        spritesheet("jump_caindo", "player_jump", 4, 7, 10);
        spritesheet("jump2_subindo", "player_jump2", 0, 4, 14);
        spritesheet("jump2_caindo", "player_jump2", 5, 8, 10);
        spritesheet("morte", "player_morte", 0, 4, 3);
        spritesheet("ataque1", "player_ataque1", 0, 10, 14);
        spritesheet("ataque2", "player_ataque2", 0, 8, 18);
        spritesheet("ataque3", "player_ataque3", 0, 12, 12);
        spritesheet("defesa_hold", "player_defesa", 0, 3, 10);
        spritesheet("defesa_release", "player_defesa", 4, 7, 10);
        spritesheet("jogar_agua_benta", "player_jogando_agua_benta", 0, 5, 12);
        spritesheet("agua_benta_voo", "aguabentajogada", 0, 7, 14, -1);

        criar({
            key: "fantasma_andar",
            frames: [
                { key: "fantasma1" }, { key: "fantasma2" },
                { key: "fantasma3" }, { key: "fantasma4" }
            ],
            frameRate: 3,
            repeat: -1
        });
        criar({
            key: "fantasma_ataque",
            frames: [{ key: "fantasma4" }, { key: "fantasma3" }, { key: "fantasma4" }],
            frameRate: 6,
            repeat: 0
        });
        criar({
            key: "fantasma_hit",
            frames: [{ key: "fantasma4" }],
            frameRate: 1,
            repeat: 0
        });

        spritesheet("minotauro_idle_anim", "minotauro_idle", 0, 9, 6, -1);
        spritesheet("minotauro_walk_anim", "minotauro_walk", 0, 11, 6, -1);
        spritesheet("minotauro_attack_anim", "minotauro_attack", 0, 4, 4);
        spritesheet("minotauro_dead_anim", "minotauro_dead", 0, 4, 4);

        criar({
            key: "arqueiro_idle",
            frames: [{ key: "arqueiro_idle" }],
            frameRate: 1,
            repeat: -1
        });
        criar({
            key: "arqueiro_walk",
            frames: [{ key: "arqueiro_idle" }],
            frameRate: 4,
            repeat: -1
        });
        criar({
            key: "arqueiro_attack",
            frames: [{ key: "arqueiro_attack" }],
            frameRate: 2,
            repeat: 0
        });
        criar({
            key: "arqueiro_dead",
            frames: [{ key: "arqueiro_attack" }],
            frameRate: 1,
            repeat: 0
        });
    }
    
    _criarParticulasAmbiente() {
        this.fx_poeira_particles = true;

        const w = this.cameras.main.width;
        const h = this.cameras.main.height;
        const criarEmissor = (yMin, yMax, frequencia, tamanho, alpha, tint, depth) => {
            const emissor = this.add.particles(0, 0, 'fx_poeira', {
                x: { min: 0, max: w },
                y: { min: yMin, max: yMax },
                lifespan: { min: 5000, max: 10000 },
                speedX: { min: -20, max: 20 },
                speedY: { min: -30, max: -5 },
                scale: { start: tamanho, end: 0 },
                alpha: { start: alpha, end: 0 },
                quantity: 1,
                frequency: frequencia,
                blendMode: 'ADD',
                tint
            });
            emissor.setDepth(depth);
            if (emissor.setScrollFactor) emissor.setScrollFactor(0);
            return emissor;
        };

        this.cinzasEmitter = criarEmissor(0, h / 2, 600, 0.2, 0.2, [0x444466, 0x555577, 0x666688], -30);
        this.cinzasEmitter2 = criarEmissor(h / 4, h * 0.75, 1000, 0.4, 0.4, [0x6688aa, 0x7799bb, 0x88aacc], -20);
        this.embersEmitter = criarEmissor(h * 0.55, h, 2000, 0.6, 0.8, [0xc89733, 0xffcc66, 0xffee88], -10);
    }
    
    // Constantes de estilo do HUD (centralizadas para fácil ajuste)
    static HUD_TEXT_COLOR = '#ffffff';
    static HUD_TEXT_STROKE = '#ffffff';
    static HUD_TEXT_STROKE_THICKNESS = 0;
    static HUD_TEXT_FONT = 'Courier New';
    static HUD_TEXT_FONT_STYLE = 'normal';
    
    _criarHUDCoop() {
        const w = this.cameras.main.width;
        const h = this.cameras.main.height;

        // Container PRINCIPAL do HUD (fixo na câmera) - todos os filhos entram aqui
        this.hudContainer = this.add.container(0, 0).setDepth(1000).setScrollFactor(0);

        const textoTopo = (texto, x, y, fontSize, origin = [0, 0.5]) => drawHUDText(this, x, y, texto, estiloTextoCoop({
            fontSize,
            origin,
            depth: 1001
        }));

        // Texto branco simples no topo: sem badges, ícones, fundos ou bordas
        this.hudElements.ondaText = textoTopo('ONDA 1', 28, 28, '18px');
        this.hudElements.inimigosText = textoTopo('INIMIGOS: 0', 28, 52, '13px');
        this.hudElements.hordaText = textoTopo('ORDA 0 / 0', w / 2, 28, '14px', [0.5, 0.5]);
        this.hudElements.almasText = textoTopo('ALMAS: 0', w - 28, 28, '18px', [1, 0.5]);

        this.hudElements.p1 = this._criarHUDPlayer(0, 140, h - 76);
        this.hudElements.p2 = this._criarHUDPlayer(1, w - 140, h - 76);

        this.hudElements.mensagemCentral = drawHUDText(this, w / 2, h / 2 - 100, '', estiloTextoCoop({
            fontSize: '28px',
            align: 'center',
            origin: [0.5, 0.5],
            visible: false
        }));

        this.hudContainer.add([
            this.hudElements.ondaText,
            this.hudElements.inimigosText,
            this.hudElements.hordaText,
            this.hudElements.almasText,
            this.hudElements.p1.container,
            this.hudElements.p2.container,
            this.hudElements.mensagemCentral
        ]);
    }
    
    _criarHUDPlayer(index, x, y) {
        const container = this.add.container(x, y).setDepth(1000);
        const w = 220, h = 116;
        const fundoBarra = 0x333333;

        const nome = drawHUDText(this, -w / 2 + 12, -h / 2 + 16, `P${index + 1}`, estiloTextoCoop({
            fontSize: '16px',
            origin: [0, 0.5],
            depth: 1001
        }));

        const statusText = drawHUDText(this, w / 2 - 12, -h / 2 + 16, 'VIVO', estiloTextoCoop({
            fontSize: '14px',
            origin: [1, 0.5],
            depth: 1001
        }));

        const vidasText = drawHUDText(this, w / 2 - 12, -h / 2 + 38, 'VIDAS 3', estiloTextoCoop({
            fontSize: '12px',
            origin: [1, 0.5],
            depth: 1001
        }));

        const hpW = 180, hpH = 14;
        const hpX = -hpW / 2, hpY = -h / 2 + 56;
        const hpBg = this.add.graphics().setDepth(1001);
        hpBg.fillStyle(fundoBarra, 0.7);
        hpBg.fillRoundedRect(hpX, hpY, hpW, hpH, 4);

        const hpBar = this.add.graphics().setDepth(1002);
        const hpText = drawHUDText(this, 0, hpY + hpH / 2, '100 / 100', estiloTextoCoop({
            fontSize: '12px',
            origin: [0.5, 0.5],
            depth: 1003
        }));

        const spW = 180, spH = 14;
        const spX = -spW / 2, spY = hpY + hpH + 10;
        const staminaBg = this.add.graphics().setDepth(1001);
        staminaBg.fillStyle(fundoBarra, 0.7);
        staminaBg.fillRoundedRect(spX, spY, spW, spH, 4);

        const staminaBar = this.add.graphics().setDepth(1002);
        const staminaText = drawHUDText(this, 0, spY + spH / 2, '100 / 100', estiloTextoCoop({
            fontSize: '12px',
            origin: [0.5, 0.5],
            depth: 1003
        }));

        const armaText = drawHUDText(this, -w / 2 + 12, spY + spH + 16, 'ESPADA', estiloTextoCoop({
            fontSize: '12px',
            origin: [0, 0.5],
            depth: 1001
        }));

        const hud = {
            container,
            altura: h,
            hpBar, hpText, hpX, hpY, hpW, hpH,
            staminaBar, staminaText, spX, spY, spW, spH,
            statusText, vidasText, nome, armaText
        };

        container.add([nome, statusText, vidasText, hpBg, hpBar, hpText, staminaBg, staminaBar, staminaText, armaText]);

        return hud;
    }

    _setupGlobalKeys() {
        this._pauseHandler = () => this._togglePause();
        this.input.keyboard.on('keydown-ESC', this._pauseHandler);

        this._debugHandler = () => this._toggleDebugInfo();
        this.input.keyboard.on('keydown-F1', this._debugHandler);

        this._restartHandler = () => {
            if (coopEstado.jogoFinalizado) this._reiniciarPartida();
        };
        this.input.keyboard.on('keydown-R', this._restartHandler);
    }

    _togglePause() {
        if (coopEstado.jogoFinalizado || coopEstado.shopAtivo) return;
        
        this.scene.pause();
        this.scene.launch('CoopPauseScene');
    }
    
    _toggleDebugInfo() {
        if (!this.debugText) {
            this.debugText = drawHUDText(this, 20, 100, '', estiloTextoCoop({ origin: [0, 0] }));
        }
        this.debugText.setVisible(!this.debugText.visible);
    }
    
    update(time, delta) {
        if (coopEstado.jogoFinalizado) return;
        
        // Atualiza sistema coop
        this.coopSystem?.update(delta);
        
        // Atualiza névoa procedural (do novo sistema)
        try {
            if (this.groundBgSystem) {
                this.groundBgSystem.drawProceduralFog();
            }
        } catch (e) {}
        
        // ── Atualiza depth sorting e sombras do novo sistema de chão ─────
        try {
            if (this.groundBgSystem) {
                // Coleta todas as entidades vivas (jogadores + inimigos)
                const entities = [];
                this.coopSystem.players.forEach(p => {
                    if (p && p.sprite && p.sprite.active) entities.push(p.sprite);
                });
                if (this.coopSystem.enemyGroup && this.coopSystem.enemyGroup.getChildren) {
                    this.coopSystem.enemyGroup.getChildren().forEach(e => {
                        if (e && e.active && e.sprite) entities.push(e.sprite);
                        else if (e && e.active) entities.push(e);
                    });
                }
                // Atualiza depths por posição Y (quem está mais embaixo fica na frente)
                this.groundBgSystem.updateEntityDepths(entities);
                // Atualiza sombras
                this.groundBgSystem.updateAllShadows(entities);
            }
        } catch (e) {}
        
        // Aplica screen shake ao HUD container inteiro
        // O container tem setScrollFactor(0) então ignora o shake da câmera automaticamente
        // Precisamos aplicar o offset manualmente para que TODO o HUD trema junto
        this._aplicarShakeHUD();
        
        // Atualiza debug
        if (this.debugText && this.debugText.visible) {
            this._atualizarDebugInfo();
        }
    }
    
    _aplicarShakeHUD() {
        // HUD fixo: o tremor da câmera não deve deslocar os textos
        if (!this.hudContainer) return;
        if (this.hudContainer.x !== 0 || this.hudContainer.y !== 0) {
            this.hudContainer.x = 0;
            this.hudContainer.y = 0;
        }
    }
    
    _atualizarDebugInfo() {
        const p1 = this.coopSystem.players[0];
        const p2 = this.coopSystem.players[1];
        this.debugText.setText([
            `Onda: ${coopEstado.ondaAtual} | Inimigos: ${coopEstado.inimigosRestantes} | Recorde: ${coopEstado.recordeOnda}`,
            `Almas: ${coopEstado.almasTotais}`,
            `P1: ${p1?.vivo ? 'VIVO' : 'MORTO'} | HP: ${p1?.vida}/${p1?.vidaMaxima || COOP_CONFIG.vidaMaxima} | Vidas: ${p1?.vidasRestantes ?? 3} | SP: ${Math.round(p1?.stamina)}`,
            `P2: ${p2?.vivo ? 'VIVO' : 'MORTO'} | HP: ${p2?.vida}/${p2?.vidaMaxima || COOP_CONFIG.vidaMaxima} | Vidas: ${p2?.vidasRestantes ?? 3} | SP: ${Math.round(p2?.stamina)}`,
            `Enemies active: ${this.coopSystem.enemyGroup?.countActive() || 0}`
        ].join('\n'));
    }
    
    // =========================
    // HUD CALLBACKS
    // =========================
    atualizarHordaVida(vidaAtual, max) {
        if (!this.hudElements.hordaText) return;
        const total = Math.max(0, Math.round(max || 0));
        this.hudElements.hordaText.setText(`ORDA ${Math.round(vidaAtual)} / ${total}`);
    }

    atualizarStaminaP1(stamina, max) { this._atualizarStaminaHUD(0, stamina, max); }
    atualizarStaminaP2(stamina, max) { this._atualizarStaminaHUD(1, stamina, max); }
    
    atualizarVidaP1(vida, max) { this._atualizarVidaHUD(0, vida, max); }
    atualizarVidaP2(vida, max) { this._atualizarVidaHUD(1, vida, max); }
    
    atualizarVidasRestantes(vidasP1, vidasP2) {
        [vidasP1, vidasP2].forEach((vidas, index) => {
            const hud = this.hudElements[`p${index + 1}`];
            if (hud && hud.vidasText) hud.vidasText.setText(`VIDAS ${vidas}`);
        });
    }
    
    _atualizarVidaHUD(index, vida, maxOverride) {
        const max = maxOverride || COOP_CONFIG.vidaMaxima;
        const pct = Phaser.Math.Clamp(vida / max, 0, 1);
        const hud = this.hudElements[`p${index + 1}`];
        if (!hud || !hud.hpW) return;
        
        const barW = (hud.hpW - 4) * pct;
        
        hud.hpBar.clear();
        let vidaCor = 0x44dd44;
        if (pct <= 0.3) vidaCor = 0xff3333;
        else if (pct <= 0.6) vidaCor = 0xffcc00;
        hud.hpBar.fillStyle(vidaCor, 1);
        hud.hpBar.fillRoundedRect(hud.hpX + 2, hud.hpY + 2, barW, hud.hpH - 4, 3);

        hud.hpText.setText(`${Math.round(vida)} / ${max}`);
        if (typeof hud.hpText.setColor === 'function') {
            hud.hpText.setColor(CoopSurvivalScene.HUD_TEXT_COLOR);
        }
    }
    
    _atualizarStaminaHUD(index, stamina, maxOverride) {
        const max = maxOverride || COOP_CONFIG.staminaMaxima;
        const pct = Phaser.Math.Clamp(stamina / max, 0, 1);
        const hud = this.hudElements[`p${index + 1}`];
        if (!hud || !hud.spW) return;
        
        const barW = (hud.spW - 4) * pct;
        
        // Cor da stamina baseada na porcentagem (igual à vida: verde -> amarelo -> vermelho)
        let staminaCor = 0x44dd44; // verde
        if (pct <= 0.3) staminaCor = 0xff3333; // vermelho
        else if (pct <= 0.6) staminaCor = 0xffcc00; // amarelo
        
        hud.staminaBar.clear();
        hud.staminaBar.fillStyle(staminaCor, 1);
        hud.staminaBar.fillRoundedRect(hud.spX + 2, hud.spY + 2, barW, hud.spH - 4, 3);

        hud.staminaText.setText(`${Math.round(stamina)} / ${max}`);
        if (typeof hud.staminaText.setColor === 'function') {
            hud.staminaText.setColor(CoopSurvivalScene.HUD_TEXT_COLOR);
        }
    }

    atualizarInventarioLocal(inventarioLocal, itemSelecionado) {
        const nomes = {
            espada: 'ESPADA',
            agua_benta: 'AGUA BENTA',
            cruz: 'CRUZ'
        };
        [0, 1].forEach(index => {
            const hud = this.hudElements[`p${index + 1}`];
            if (!hud) return;
            const dono = index === 0 ? 'p1' : 'p2';
            const chave = itemSelecionado && itemSelecionado[dono]
                ? itemSelecionado[dono]
                : 'espada';
            if (hud.armaText && hud.armaText.setText) {
                hud.armaText.setText(nomes[chave] || 'ESPADA');
            }
        });
    }

    atualizarAlmas(almas) {
        if (!this.hudElements.almasText) return;
        if (this._ultimasAlmasHUD === almas) return;
        this._ultimasAlmasHUD = almas;
        this.hudElements.almasText.setText(`ALMAS: ${almas}`);
    }
    
    atualizarOnda(onda, inimigosRestantes) {
        if (this.hudElements.ondaText && this._ultimaOndaHUD !== onda) {
            this._ultimaOndaHUD = onda;
            // Onda 5 = boss, mostra texto especial
            if (onda >= 5) {
                this.hudElements.ondaText.setText(`ONDA FINAL: BOSS`);
            } else {
                this.hudElements.ondaText.setText(`ONDA ${onda}`);
            }
        }
        if (this.hudElements.inimigosText) {
            // Durante boss, não mostra contador de inimigos
            if (onda >= 5) {
                this.hudElements.inimigosText.setText('');
            } else {
                this.hudElements.inimigosText.setText(`INIMIGOS: ${inimigosRestantes}`);
            }
        }
        // Durante boss, esconde "ORDA x / y" (a barra do boss substitui)
        if (this.hudElements.hordaText) {
            if (onda >= 5) {
                this.hudElements.hordaText.setVisible(false);
            } else {
                this.hudElements.hordaText.setVisible(true);
            }
        }
    }

    // =========================
    // EVENTOS DO SISTEMA
    // =========================
    _onWaveComplete(onda, almas) {
        this._mostrarMensagemCentral(`ONDA ${onda} COMPLETA! +${almas} ALMAS`, 3000);

        // Partículas de celebração
        this._criarParticulasCelebracao();
    }
    
    _criarParticulasCelebracao() {
        const w = this.cameras.main.width;
        const h = this.cameras.main.height;
        const centerX = w / 2;
        const centerY = h / 2;
        const reduceMotion = typeof SettingsManager !== 'undefined' && SettingsManager.get('reduceMotion');

        if (!this.fx_poeira_particles || reduceMotion) return;
        
        const emitter = this.add.particles(centerX, centerY, 'fx_poeira', {
            x: { min: -w / 4, max: w / 4 },
            y: { min: -h / 4, max: h / 4 },
            lifespan: 900,
            speed: { min: 60, max: 180 },
            scale: { start: 0.6, end: 0 },
            alpha: { start: 0.8, end: 0 },
            quantity: 12,
            blendMode: 'ADD',
            tint: [0xc89733, 0xffdd44, 0xd4c4a0]
        });
        emitter.setScrollFactor?.(0);
        this.time.delayedCall(900, () => emitter.destroy());
        
        const ring = this.add.circle(centerX, centerY, 50, 0xc89733, 0)
            .setStrokeStyle(4, 0xc89733, 0.8).setDepth(1500).setScrollFactor(0);
        this.tweens.add({
            targets: ring,
            radius: Math.min(w, h) / 2,
            alpha: 0,
            duration: 600,
            ease: 'Power2',
            onComplete: () => ring.destroy()
        });
    }
    
    _mostrarMensagemSecundaria(texto, duracao) {
        const w = this.cameras.main.width;
        const h = this.cameras.main.height;
        const msg = drawHUDText(this, w / 2, h / 2 + 40, texto, estiloTextoCoop({
            fontSize: '20px',
            align: 'center',
            origin: [0.5, 0.5],
            depth: 2000,
            scrollFactor: 0
        }));
        if (msg.setScrollFactor) msg.setScrollFactor(0);

        this.tweens.add({
            targets: msg,
            alpha: { from: 0, to: 1 },
            duration: 220,
            ease: 'Power2',
            onComplete: () => {
                this.time.delayedCall(duracao, () => {
                    this.tweens.add({
                        targets: msg,
                        alpha: 0,
                        duration: 220,
                        ease: 'Power2',
                        onComplete: () => msg.destroy()
                    });
                });
            }
        });
    }
    
    _onGameOver(ondas, almas) {
        if (this._gameOverTratado) return;
        this._gameOverTratado = true;
        
        this.musicaCombate?.stop();
        
        // Mostra tela de game over imediatamente (sem shake)
        this._mostrarTelaGameOver(ondas, almas);
    }
    
    _onPlayerDown(index) {
        const hud = this.hudElements[`p${index + 1}`];
        if (!hud) return;
        hud.statusText.setText('CAÍDO');
        hud.statusText.setColor?.(CoopSurvivalScene.HUD_TEXT_COLOR);
        hud.nome.setColor?.(CoopSurvivalScene.HUD_TEXT_COLOR);
    }
    
    _onPlayerRevive(index) {
        const hud = this.hudElements[`p${index + 1}`];
        if (hud) {
            hud.statusText.setText('VIVO');
            hud.statusText.setColor?.(CoopSurvivalScene.HUD_TEXT_COLOR);
            hud.nome.setColor?.(CoopSurvivalScene.HUD_TEXT_COLOR);
        }

        this._mostrarMensagemCentral(`P${index + 1} REVIVIDO`, 1600);
        
        if (this.sound.get('sfx_revive')) {
            this.sound.play('sfx_revive', { volume: 0.4 });
        }
    }
    
    _mostrarMensagemCentral(texto, duracao) {
        const msg = this.hudElements.mensagemCentral;
        if (!msg) return;
        this.tweens.killTweensOf(msg);
        msg.setText(texto);
        msg.setColor(CoopSurvivalScene.HUD_TEXT_COLOR);
        if (msg.setFontSize) msg.setFontSize('28px');
        msg.setVisible(true);
        msg.setAlpha(1);

        this.tweens.add({
            targets: msg,
            alpha: { from: 0, to: 1 },
            duration: 220,
            ease: 'Power2',
            onComplete: () => {
                this.time.delayedCall(duracao, () => {
                    this.tweens.add({
                        targets: msg,
                        alpha: 0,
                        duration: 300,
                        ease: 'Power2',
                        onComplete: () => msg.setVisible(false)
                    });
                });
            }
        });
    }
    
    // Mensagem de início de onda no centro da tela
    mostrarMensagemOnda(onda) {
        const msg = this.hudElements.mensagemCentral;
        if (!msg) return;

        this.tweens.killTweensOf(msg);
        msg.setText(`ONDA ${onda}`);
        msg.setColor(CoopSurvivalScene.HUD_TEXT_COLOR);
        if (msg.setFontSize) msg.setFontSize('32px');
        msg.setVisible(true);
        msg.setAlpha(1);
        
        this.tweens.add({
            targets: msg,
            alpha: { from: 0, to: 1 },
            duration: 260,
            ease: 'Power2',
            onComplete: () => {
                this.time.delayedCall(1200, () => {
                    this.tweens.add({
                        targets: msg,
                        alpha: 0,
                        duration: 320,
                        ease: 'Power2',
                        onComplete: () => {
                            msg.setVisible(false);
                            if (msg.setFontSize) msg.setFontSize('28px');
                        }
                    });
                });
            }
        });
    }

    _mostrarTelaGameOver(ondas, almas) {
        const w = this.cameras.main.width;
        const h = this.cameras.main.height;
        const centerX = w / 2, centerY = h / 2;

        this.gameOverContainer = this.add.container(0, 0).setDepth(5000);
        this._gameOverBotoes = [];
        this._gameOverPointerHandlers = [];

        // Overlay simples, sem vinheta nem painéis coloridos
        const overlay = this.add.graphics();
        overlay.fillStyle(0x000000, 0.75);
        overlay.fillRect(0, 0, w, h);

        const titulo = drawTitleText(this, centerX, centerY - 120, 'VOCÊ MORREU', estiloTextoCoop({
            fontSize: '32px',
            depth: 5001,
            alpha: 0
        }));

        const subtitulo = drawSubtitleText(this, centerX, centerY - 70, 'A escuridão prevaleceu...', estiloTextoCoop({
            fontSize: '16px',
            depth: 5001,
            alpha: 0
        }));

        const statsContainer = this.add.container(centerX, centerY - 10).setDepth(5001).setAlpha(0);

        const ondasText = drawHUDText(this, 0, -22, `ONDAS SOBREVIVIDAS: ${ondas}`, estiloTextoCoop({
            fontSize: '14px',
            origin: [0.5, 0.5]
        }));
        const almasText = drawHUDText(this, 0, 8, `ALMAS COLETADAS: ${almas}`, estiloTextoCoop({
            fontSize: '14px',
            origin: [0.5, 0.5]
        }));
        statsContainer.add([ondasText, almasText]);

        // Áreas clicáveis invisíveis: apenas texto branco, sem fundo ou borda
        const botoesContainer = this.add.container(centerX, centerY + 90).setDepth(5001).setAlpha(0);

        const btnRestart = this.add.container(0, 0).setScrollFactor(0, 0).setInteractive(
            new Phaser.Geom.Rectangle(-150, -22, 300, 44),
            Phaser.Geom.Rectangle.Contains
        );
        const btnRestartText = drawButtonText(this, 0, 0, 'RESPAWN (R)', estiloTextoCoop({
            fontSize: '18px',
            origin: [0.5, 0.5]
        }));
        btnRestart.add([btnRestartText]);
        this._registrarBotaoGameOver(btnRestart, btnRestartText, () => this._reiniciarPartida());

        const btnMenu = this.add.container(0, 54).setScrollFactor(0, 0).setInteractive(
            new Phaser.Geom.Rectangle(-150, -22, 300, 44),
            Phaser.Geom.Rectangle.Contains
        );
        const btnMenuText = drawButtonText(this, 0, 0, 'MENU PRINCIPAL (ESC)', estiloTextoCoop({
            fontSize: '16px',
            origin: [0.5, 0.5]
        }));
        btnMenu.add([btnMenuText]);
        this._registrarBotaoGameOver(btnMenu, btnMenuText, () => this._voltarAoMenu());

        botoesContainer.add([btnRestart, btnMenu]);

        this.gameOverContainer.add([overlay, titulo, subtitulo, statsContainer, botoesContainer]);
        // Containers filhos criados antes do add precisam receber scrollFactor 0 explicitamente.
        this.gameOverContainer.setScrollFactor(0, 0, true);

        this.tweens.add({ targets: titulo, alpha: 1, duration: 300, ease: 'Power2' });
        this.tweens.add({ targets: subtitulo, alpha: 1, duration: 300, ease: 'Power2' });
        this.tweens.add({ targets: statsContainer, alpha: 1, duration: 300, ease: 'Power2' });
        this.tweens.add({ targets: botoesContainer, alpha: 1, duration: 300, ease: 'Power2' });

        this._criarParticulasGameOver();
        this._setupGameOverInput();
    }

    _criarParticulasGameOver() {
        const w = this.cameras.main.width;
        const h = this.cameras.main.height;
        
        if (!this.fx_poeira_particles) return;
        
        this.goParticles = this.add.particles(0, 0, 'fx_poeira', {
            x: { min: 0, max: w },
            y: { min: -100, max: h + 100 },
            lifespan: { min: 5000, max: 10000 },
            speedX: { min: -30, max: 30 },
            speedY: { min: 20, max: 80 },
            scale: { start: 0.3, end: 0 },
            alpha: { start: 0.3, end: 0 },
            quantity: 2,
            frequency: 500,
            blendMode: 'ADD',
            tint: [0x444444, 0x666666, 0x333333]
        });
        this.goParticles.setDepth(5000).setScrollFactor(0);
    }

    _registrarBotaoGameOver(botao, texto, acao) {
        const aoClique = () => acao();
        const aoEntrar = () => texto.setAlpha(1);
        const aoSair = () => texto.setAlpha(0.7);

        botao.on('pointerdown', aoClique);
        botao.on('pointerover', aoEntrar);
        botao.on('pointerout', aoSair);

        this._gameOverBotoes.push(botao);
        this._gameOverPointerHandlers.push(
            { botao, evento: 'pointerdown', callback: aoClique },
            { botao, evento: 'pointerover', callback: aoEntrar },
            { botao, evento: 'pointerout', callback: aoSair }
        );
    }

    _removerGameOverInput() {
        (this._gameOverPointerHandlers || []).forEach(({ botao, evento, callback }) => {
            if (botao && typeof botao.off === 'function') botao.off(evento, callback);
        });
        this._gameOverPointerHandlers = [];
        this._gameOverBotoes = [];
        if (this.input && this.input.keyboard && this.input.keyboard.off) {
            this.input.keyboard.off('keydown-R', this._restartHandler);
            this.input.keyboard.off('keydown-ESC', this._gameOverMenuHandler);
            this.input.keyboard.off('once:keydown-ESC', this._gameOverMenuHandler);
        }
    }

    _voltarAoMenu() {
        this._removerGameOverInput();

        if (this.goParticles) this.goParticles.destroy();
        if (this.gameOverContainer) this.gameOverContainer.destroy();
        
        this.musicaCombate?.stop();
        this.coopSystem?.destruir();
        
        window.location.href = 'Pg_inicial.html';
    }
    
    _setupGameOverInput() {
        this._gameOverMenuHandler = () => this._voltarAoMenu();
        this.input.keyboard.once('keydown-ESC', this._gameOverMenuHandler);
    }
    
    _reiniciarPartida() {
        if (this._reinicioAgendado) return;
        this._reinicioAgendado = true;

        this._removerGameOverInput();

        if (this.physics && this.physics.resume) this.physics.resume();
        if (this.goParticles) this.goParticles.destroy();
        if (this.gameOverContainer) this.gameOverContainer.destroy();
        this.coopSystem?.destruir();

        coopEstado.ativo = true;
        coopEstado.jogoFinalizado = false;
        coopEstado.vitoria = false;
        this._gameOverTratado = false;
        this._ultimasAlmasHUD = undefined;
        this._ultimaOndaHUD = undefined;
        this._lowHordeShake = false;

        this.time.delayedCall(0, () => this.scene.restart());
    }
    
    shutdown() {
        if (this.nevoa && this.cameras.main.off) this.cameras.main.off('cameraupdate', this._onCameraUpdate);
        if (this._pauseHandler && this.input.keyboard.off) this.input.keyboard.off('keydown-ESC', this._pauseHandler);
        if (this._debugHandler && this.input.keyboard.off) this.input.keyboard.off('keydown-F1', this._debugHandler);
        if (this._restartHandler && this.input.keyboard.off) this.input.keyboard.off('keydown-R', this._restartHandler);
        this._removerGameOverInput();

        [this.cinzasEmitter, this.cinzasEmitter2, this.embersEmitter, this.goParticles].forEach(emitter => emitter?.destroy());
        this.gameOverContainer?.destroy();
        this.hudContainer?.destroy();
        this.hudContainer = null;
        this.hudElements = {};
        this._ultimasAlmasHUD = undefined;
        this._ultimaOndaHUD = undefined;
        this._lowHordeShake = false;
        this.debugText?.destroy();
        this.groundBgSystem?.destruir?.();

        this.coopSystem?.destruir();
        this.musicaCombate?.stop();
        this.musicaCombate?.destroy();
        this.soundsCoop = null;
    }
}

// Registra cena globalmente
window.CoopSurvivalScene = CoopSurvivalScene;