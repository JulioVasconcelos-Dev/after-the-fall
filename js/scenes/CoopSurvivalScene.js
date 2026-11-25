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
                console.warn('[CoopSurvivalScene] Falha ao carregar nuvens.png (muito grande para WebGL?), usando fallback procedural');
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
        
        // Som de vento (música de combate)
        if (!this.cache.audio.exists('som_vento')) {
            this.load.audio("som_vento", "../assets/sounds/vento.mp3");
        }
    }
    
    create() {
        this._criarAnimacoes();
        console.log('[CoopSurvivalScene] Iniciando modo cooperativo...');
        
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
        
        // Configura mundo
        this.physics.world.setBounds(0, 0, COOP_CONFIG.mapaLargura, 720);
        this.cameras.main.setBounds(0, 0, COOP_CONFIG.mapaLargura, 720);
        
        // ── Novo Sistema Unificado de Chão e Background ──────────────
        try {
            this.groundBgSystem = GroundBackgroundSystem.createGroundBackground(this, {
                mapWidth: COOP_CONFIG.mapaLargura,
                mapHeight: 720,
                groundLineY: 700
            });
            this.ground = this.groundBgSystem.elements.groundBody;
        } catch (e) {
            console.error('[CoopSurvivalScene] Falha ao criar GroundBackgroundSystem:', e);
            // Fallback: chão simples para não quebrar o jogo
            this.ground = this.add.rectangle(COOP_CONFIG.mapaLargura / 2, 680, COOP_CONFIG.mapaLargura, 80, 0x1a1a2e, 0);
            this.physics.add.existing(this.ground, true);
            this.groundBgSystem = null;
        }
        
        // Ajuste de escala responsiva para caber no monitor
        if (window.GroundBackgroundSystem && window.GroundBackgroundSystem.setupResponsiveScale) {
            window.GroundBackgroundSystem.setupResponsiveScale(this.game);
        }
        this.scale.on('resize', () => {
            if (window.GroundBackgroundSystem && window.GroundBackgroundSystem.setupResponsiveScale) {
                window.GroundBackgroundSystem.setupResponsiveScale(this.game);
            }
        });
        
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
        
        // Teclas globais
        this._setupGlobalKeys();
        
        // Partículas de ambiente
        this._criarParticulasAmbiente();
        
        // Flag para evitar múltiplos game over
        this._gameOverTratado = false;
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
        this.cameras.main.on('cameraupdate', () => {
            if (this.nevoa && this.nevoa.clear) {
                this._desenharNevoaProcedural();
            }
        });
        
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
        // Animações do player (iguais à CenaJogo)
        this.anims.create({
            key: "idle",
            frames: this.anims.generateFrameNumbers("player_idle", { start: 0, end: 5 }),
            frameRate: 6,
            repeat: -1
        });
        
        this.anims.create({
            key: "walk",
            frames: this.anims.generateFrameNumbers("player_walk", { start: 0, end: 3 }),
            frameRate: 8,
            repeat: -1
        });
        
        this.anims.create({
            key: "run",
            frames: this.anims.generateFrameNumbers("player_run", { start: 0, end: 9 }),
            frameRate: 14,
            repeat: -1
        });
        
        this.anims.create({
            key: "jump_subindo",
            frames: this.anims.generateFrameNumbers("player_jump", { start: 0, end: 3 }),
            frameRate: 12,
            repeat: 0
        });
        
        this.anims.create({
            key: "jump_caindo",
            frames: this.anims.generateFrameNumbers("player_jump", { start: 4, end: 7 }),
            frameRate: 10,
            repeat: 0
        });
        
        this.anims.create({
            key: "jump2_subindo",
            frames: this.anims.generateFrameNumbers("player_jump2", { start: 0, end: 4 }),
            frameRate: 14,
            repeat: 0
        });
        
        this.anims.create({
            key: "jump2_caindo",
            frames: this.anims.generateFrameNumbers("player_jump2", { start: 5, end: 8 }),
            frameRate: 10,
            repeat: 0
        });
        
        this.anims.create({
            key: "morte",
            frames: this.anims.generateFrameNumbers("player_morte", { start: 0, end: 4 }),
            frameRate: 3,
            repeat: 0
        });
        
        // Animações de ataque (usadas pelo CoopSurvivalSystem)
        this.anims.create({
            key: "ataque1",
            frames: this.anims.generateFrameNumbers("player_ataque1", { start: 0, end: 5 }),
            frameRate: 12,
            repeat: 0
        });
        
        this.anims.create({
            key: "ataque2",
            frames: this.anims.generateFrameNumbers("player_ataque2", { start: 0, end: 5 }),
            frameRate: 12,
            repeat: 0
        });
        
        this.anims.create({
            key: "ataque3",
            frames: this.anims.generateFrameNumbers("player_ataque3", { start: 0, end: 7 }),
            frameRate: 14,
            repeat: 0
        });
        
        this.anims.create({
            key: "defesa_hold",
            frames: this.anims.generateFrameNumbers("player_defesa", { start: 0, end: 3 }),
            frameRate: 10,
            repeat: 0
        });
        
        this.anims.create({
            key: "defesa_release",
            frames: this.anims.generateFrameNumbers("player_defesa", { start: 4, end: 7 }),
            frameRate: 10,
            repeat: 0
        });
        
        if (!this.anims.exists("jogar_agua_benta")) {
            this.anims.create({
                key: "jogar_agua_benta",
                frames: this.anims.generateFrameNumbers("player_jogando_agua_benta", { start: 0, end: 5 }),
                frameRate: 12,
                repeat: 0
            });
        }
        
        if (!this.anims.exists("agua_benta_voo")) {
            this.anims.create({
                key: "agua_benta_voo",
                frames: this.anims.generateFrameNumbers("aguabentajogada", { start: 0, end: 7 }),
                frameRate: 14,
                repeat: -1
            });
        }
        
        // Animações dos inimigos (fantasmas - usam imagens individuais)
        this.anims.create({
            key: "fantasma_andar",
            frames: [
                { key: "fantasma1" }, { key: "fantasma2" },
                { key: "fantasma3" }, { key: "fantasma4" }
            ],
            frameRate: 3,
            repeat: -1
        });
        
        this.anims.create({
            key: "fantasma_ataque",
            frames: [{ key: "fantasma4" }, { key: "fantasma3" }, { key: "fantasma4" }],
            frameRate: 6,
            repeat: 0
        });
        
        this.anims.create({
            key: "fantasma_hit",
            frames: [{ key: "fantasma4" }],
            frameRate: 1,
            repeat: 0
        });
        
        // Animações do Minotauro
        this.anims.create({
            key: "minotauro_idle_anim",
            frames: this.anims.generateFrameNumbers("minotauro_idle", { start: 0, end: 9 }),
            frameRate: 6,
            repeat: -1
        });
        
        this.anims.create({
            key: "minotauro_walk_anim",
            frames: this.anims.generateFrameNumbers("minotauro_walk", { start: 0, end: 11 }),
            frameRate: 6,
            repeat: -1
        });
        
        this.anims.create({
            key: "minotauro_attack_anim",
            frames: this.anims.generateFrameNumbers("minotauro_attack", { start: 0, end: 4 }),
            frameRate: 8,
            repeat: 0
        });
        
        this.anims.create({
            key: "minotauro_dead_anim",
            frames: this.anims.generateFrameNumbers("minotauro_dead", { start: 0, end: 4 }),
            frameRate: 4,
            repeat: 0
        });
    }
    
    _criarParticulasAmbiente() {
        // Referência para uso no sistema de combate
        this.fx_poeira_particles = true;
        
        // Camada 1: Cinzas lentas (fundo)
        this.cinzasEmitter = this.add.particles(0, 0, 'fx_poeira', {
            x: { min: 0, max: COOP_CONFIG.mapaLargura },
            y: { min: 0, max: 720 },
            lifespan: { min: 12000, max: 20000 },
            speedX: { min: -10, max: 10 },
            speedY: { min: -20, max: -3 },
            scale: { start: 0.2, end: 0 },
            alpha: { start: 0.2, end: 0 },
            quantity: 1,
            frequency: 600,
            blendMode: 'ADD',
            tint: [0x444466, 0x555577, 0x666688]
        });
        this.cinzasEmitter.setDepth(-30);
        
        // Camada 2: Partículas médias
        this.cinzasEmitter2 = this.add.particles(0, 0, 'fx_poeira', {
            x: { min: 0, max: COOP_CONFIG.mapaLargura },
            y: { min: 200, max: 600 },
            lifespan: { min: 6000, max: 10000 },
            speedX: { min: -30, max: 30 },
            speedY: { min: -40, max: -10 },
            scale: { start: 0.4, end: 0 },
            alpha: { start: 0.4, end: 0 },
            quantity: 1,
            frequency: 1000,
            blendMode: 'ADD',
            tint: [0x6688aa, 0x7799bb, 0x88aacc]
        });
        this.cinzasEmitter2.setDepth(-20);
        
        // Camada 3: Embers brilhantes (mais raro)
        this.embersEmitter = this.add.particles(0, 0, 'fx_poeira', {
            x: { min: 0, max: COOP_CONFIG.mapaLargura },
            y: { min: 400, max: 680 },
            lifespan: { min: 3000, max: 6000 },
            speedX: { min: -50, max: 50 },
            speedY: { min: -80, max: -30 },
            scale: { start: 0.6, end: 0 },
            alpha: { start: 0.8, end: 0 },
            quantity: 1,
            frequency: 2000,
            blendMode: 'ADD',
            tint: [0xffaa44, 0xffcc66, 0xffee88]
        });
        this.embersEmitter.setDepth(-10);
    }
    
    // Constantes de estilo do HUD (centralizadas para fácil ajuste)
    static HUD_TEXT_COLOR = '#ffffff';
    static HUD_TEXT_STROKE = '#000000';
    static HUD_TEXT_STROKE_THICKNESS = 1;  // Reduzido de 3 para 1 - stroke fino para não cobrir o fill
    static HUD_TEXT_FONT = 'Courier New';
    static HUD_TEXT_FONT_STYLE = 'bold';
    
    _criarHUDCoop() {
        const w = this.cameras.main.width;
        const h = this.cameras.main.height;
        
        // Container PRINCIPAL do HUD (fixo na câmera) - ESTE é o único com setScrollFactor(0)
        // Todos os filhos devem ser adicionados AQUI e NÃO ter seu próprio setScrollFactor(0)
        this.hudContainer = this.add.container(0, 0).setDepth(1000).setScrollFactor(0);
        
        // === VIDA COMPARTILHADA (Centro topo) - Estilo moderno ===
        const vidaW = 440, vidaH = 32;
        const vidaX = w / 2, vidaY = 45;
        
        // Fundo com gradiente simulado
        this.hudElements.vidaBg = this.add.graphics().setDepth(1000);
        this._desenharBarraHP(this.hudElements.vidaBg, vidaX - vidaW/2, vidaY - vidaH/2, vidaW, vidaH, 0);
        
        this.hudElements.vidaBar = this.add.graphics().setDepth(1001);
        this.hudElements.vidaBarGlow = this.add.graphics().setDepth(1002);
        
        this.hudElements.vidaText = drawBarText(this, vidaX, vidaY, '200 / 200', {
            fontSize: '16px',
            origin: [0.5, 0.5],
            fill: '#ffffff',
            strokeThickness: 0  // Sem contorno, texto cheio
        });
        
        // Borda animada
        this.hudElements.vidaBorder = this.add.graphics().setDepth(1004);
        this._desenharBordaVida(this.hudElements.vidaBorder, vidaX - vidaW/2, vidaY - vidaH/2, vidaW, vidaH);
        
        this.hudContainer.add([this.hudElements.vidaBg, this.hudElements.vidaBar, this.hudElements.vidaBarGlow, this.hudElements.vidaText, this.hudElements.vidaBorder]);
        
        // Animação de pulso na borda
        this.tweens.add({
            targets: this.hudElements.vidaBorder,
            alpha: { from: 0.5, to: 1 },
            duration: 1500,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });
        
        // === ONDA (Canto superior esquerdo) - Estilo badge ===
        this.hudElements.ondaBadge = this.add.container(90, 45).setDepth(1000);
        this.hudElements.ondaBadgeBg = this.add.graphics();
        this._desenharBadge(this.hudElements.ondaBadgeBg, 0, 0, 180, 50, 0x1a1a2e, 0x4488ff);
        
        this.hudElements.ondaIcon = drawHUDText(this, -80, -8, '⚔', {
            fontSize: '28px',
            origin: [0.5, 0.5],
            depth: 1001,
            fill: '#ffffff',
            strokeThickness: 0  // Sem contorno, texto cheio
        });
        
        this.hudElements.ondaText = drawHUDText(this, -30, -8, 'ONDA 1', {
            fontSize: '20px',
            origin: [0, 0.5],
            depth: 1001,
            fill: '#ffffff',
            strokeThickness: 0  // Sem contorno, texto cheio
        });
        
        this.hudElements.inimigosText = drawHUDText(this, -80, 18, 'INIMIGOS: 0', {
            fontSize: '12px',
            origin: [0, 0.5],
            depth: 1001,
            fill: '#ffffff',
            strokeThickness: 0  // Sem contorno, texto cheio
        });
        
        this.hudElements.ondaBadge.add([this.hudElements.ondaBadgeBg, this.hudElements.ondaIcon, this.hudElements.ondaText, this.hudElements.inimigosText]);
        
        // === ALMAS (Canto superior direito) - Estilo badge ===
        this.hudElements.almasBadge = this.add.container(w - 90, 45).setDepth(1000);
        this.hudElements.almasBadgeBg = this.add.graphics();
        this._desenharBadge(this.hudElements.almasBadgeBg, 0, 0, 180, 50, 0x1a1a2e, 0xff4488);
        
        this.hudElements.almasIcon = drawHUDText(this, -80, -8, '✦', {
            fontSize: '32px',
            origin: [0.5, 0.5],
            depth: 1001,
            fill: '#ffffff',
            strokeThickness: 0  // Sem contorno, texto cheio
        });
        
        this.hudElements.almasText = drawHUDText(this, -30, -8, 'ALMAS: 0', {
            fontSize: '20px',
            origin: [0, 0.5],
            depth: 1001,
            fill: '#ffffff',
            strokeThickness: 0  // Sem contorno, texto cheio
        });
        
        this.hudElements.almasBadge.add([this.hudElements.almasBadgeBg, this.hudElements.almasIcon, this.hudElements.almasText]);
        
        // Animação do ícone de almas
        this.tweens.add({
            targets: this.hudElements.almasIcon,
            scale: { from: 1, to: 1.2 },
            duration: 1000,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });
        
        // === JOGADORES (Barras laterais) - posições ajustadas para ficar dentro da tela ===
        // Painel largura 220, precisa de margem de 110 de cada lado do centro
        this.hudElements.p1 = this._criarHUDPlayer(0, 140, h - 95, 0x4488ff);    // P1: centro em 140 = painel de 30 a 250
        this.hudElements.p2 = this._criarHUDPlayer(1, w - 140, h - 95, 0xff4488);  // P2: centro em w-140 = painel de w-250 a w-30
        
        // === MENSAGENS CENTRAIS ===
        this.hudElements.mensagemCentral = drawHUDText(this, w / 2, h / 2 - 100, '', {
            fontSize: '36px',
            align: 'center',
            origin: [0.5, 0.5],
            visible: false,
            fill: '#ffffff',
            strokeThickness: 0  // Sem contorno, texto cheio
        });
        
        this.hudContainer.add([
            this.hudElements.ondaBadge,
            this.hudElements.almasBadge,
            this.hudElements.p1.container,
            this.hudElements.p2.container,
            this.hudElements.mensagemCentral
        ]);
    }
    
    _desenharBarraHP(gfx, x, y, w, h, pct) {
        gfx.clear();
        // Sombra sutil
        gfx.fillStyle(0x000000, 0.4);
        gfx.fillRoundedRect(x + 2, y + 2, w, h, 8);
        // Fundo semi-transparente
        gfx.fillStyle(0x0a0806, 0.85);
        gfx.fillRoundedRect(x, y, w, h, 8);
        gfx.lineStyle(2, 0x334466, 0.8);
        gfx.strokeRoundedRect(x, y, w, h, 8);
    }
    
    _desenharBordaVida(gfx, x, y, w, h) {
        gfx.clear();
        gfx.lineStyle(2, 0x4466aa, 0.8);
        gfx.strokeRoundedRect(x, y, w, h, 8);
        // Cantos decorativos
        gfx.lineStyle(3, 0x6688cc, 1);
        const cs = 12;
        // TL
        gfx.beginPath();
        gfx.moveTo(x, y + cs);
        gfx.lineTo(x, y);
        gfx.lineTo(x + cs, y);
        gfx.strokePath();
        // TR
        gfx.beginPath();
        gfx.moveTo(x + w - cs, y);
        gfx.lineTo(x + w, y);
        gfx.lineTo(x + w, y + cs);
        gfx.strokePath();
        // BL
        gfx.beginPath();
        gfx.moveTo(x, y + h - cs);
        gfx.lineTo(x, y + h);
        gfx.lineTo(x + cs, y + h);
        gfx.strokePath();
        // BR
        gfx.beginPath();
        gfx.moveTo(x + w - cs, y + h);
        gfx.lineTo(x + w, y + h);
        gfx.lineTo(x + w, y + h - cs);
        gfx.strokePath();
    }
    
    _desenharBadge(gfx, x, y, w, h, fillColor, borderColor) {
        gfx.clear();
        // Sombra sutil
        gfx.fillStyle(0x000000, 0.3);
        gfx.fillRoundedRect(x - w/2 + 2, y - h/2 + 2, w, h, 8);
        // Fundo semi-transparente
        gfx.fillStyle(0x0a0806, 0.8);
        gfx.fillRoundedRect(x - w/2, y - h/2, w, h, 8);
        // Borda colorida
        gfx.lineStyle(2, borderColor, 0.8);
        gfx.strokeRoundedRect(x - w/2, y - h/2, w, h, 8);
        // Glow interno superior
        gfx.lineStyle(1, Phaser.Display.Color.IntegerToColor(borderColor).color, 0.4);
        gfx.beginPath();
        gfx.moveTo(x - w/2 + 8, y - h/2);
        gfx.lineTo(x + w/2 - 8, y - h/2);
        gfx.strokePath();
    }
    
    _criarHUDPlayer(index, x, y, cor) {
        // Container do jogador - SEM setScrollFactor(0), será adicionado ao hudContainer principal
        const container = this.add.container(x, y).setDepth(1000);
        const corHex = Phaser.Display.Color.IntegerToColor(cor).rgba;
        const w = 220, h = 150; // Aumentado altura para caber barra de vida
        
        // Background panel
        const bg = this.add.graphics();
        this._desenharPainelJogador(bg, -w/2, -h/2, w, h, cor);
        
        // Nome com ícone
        const nome = drawHUDText(this, 0, -h/2 + 15, `P${index + 1}`, {
            fontSize: '18px',
            origin: [0.5, 0.5],
            depth: 1001,
            fill: '#ffffff',
            strokeThickness: 0  // Sem contorno, texto cheio
        });
        
        // === VIDA INDIVIDUAL (topo do painel) ===
        const hpW = 180, hpH = 14;
        const hpX = -hpW/2, hpY = -h/2 + 35;
        
        const hpBg = this.add.graphics().setDepth(1001);
        hpBg.fillStyle(0x0d0d1a, 0.9);
        hpBg.fillRoundedRect(hpX, hpY, hpW, hpH, 4);
        hpBg.lineStyle(2, 0x444466);
        hpBg.strokeRoundedRect(hpX, hpY, hpW, hpH, 4);
        
        const hpBar = this.add.graphics().setDepth(1002);
        const hpGlow = this.add.graphics().setDepth(1003);
        
        const hpText = drawBarText(this, 0, hpY + hpH/2, '200 / 200', {
            fontSize: '11px',
            origin: [0.5, 0.5],
            fill: '#ffffff',
            strokeThickness: 0  // Sem contorno, texto cheio
        });
        
        // Stamina bar
        const spW = 180, spH = 16;
        const spX = -spW/2, spY = hpY + hpH + 8;
        
        const staminaBg = this.add.graphics().setDepth(1001);
        staminaBg.fillStyle(0x0d0d1a, 0.9);
        staminaBg.fillRoundedRect(spX, spY, spW, spH, 4);
        staminaBg.lineStyle(2, 0x444466);
        staminaBg.strokeRoundedRect(spX, spY, spW, spH, 4);
        
        const staminaBar = this.add.graphics().setDepth(1002);
        const staminaGlow = this.add.graphics().setDepth(1003);
        
        const staminaText = drawBarText(this, 0, spY + spH/2, '120 / 120', {
            fontSize: '11px',
            origin: [0.5, 0.5],
            fill: '#ffffff',
            strokeThickness: 0  // Sem contorno, texto cheio
        });
        
        // Ícone de arma - profundidade alta para ficar acima do painel
        const armaIcon = drawHUDText(this, -w/2 + 20, spY + 28, '⚔', {
            fontSize: '18px',
            origin: [0, 0.5],
            depth: 1020,
            fill: '#ffffff',
            strokeThickness: 0  // Sem contorno, texto cheio
        });
        
        const armaText = drawHUDText(this, -w/2 + 50, spY + 28, 'ESPADA', {
            fontSize: '12px',
            origin: [0, 0.5],
            depth: 1020,
            fill: '#ffffff',
            strokeThickness: 0  // Sem contorno, texto cheio
        });
        
        // Status: cores vibrantes para contraste (VIVO = verde claro, CAÍDO = vermelho claro)
        // SEM stroke - usa background para contraste
        const STATUS_VIVO_COLOR = '#55ff55';
        const STATUS_CAIDO_COLOR = '#ff5555';
        
        // Background para o texto de status - PROFUNDIDADE ABAIXO do texto mas ACIMA do painel
        const statusBg = this.add.graphics().setDepth(1010);
        statusBg.fillStyle(0x000000, 0.85);
        statusBg.fillRoundedRect(-60, h/2 - 30, 120, 24, 6);
        
        const statusText = drawStatusText(this, 0, h/2 - 18, 'VIVO', {
            origin: [0.5, 0.5],
            depth: 1012,
            strokeThickness: 0,  // SEM stroke - evita borrão
            fontSize: '14px',
            fill: '#55ff55'  // Força cor verde vibrante
        });
        
        // Indicador de poder ativo (amarelo claro)
        const powerText = drawHUDText(this, w/2 - 15, -h/2 + 15, '', {
            fontSize: '10px',
            fill: '#ffff55',
            origin: [1, 0.5],
            depth: 1001,
            visible: false,
            strokeThickness: 0  // Sem contorno, texto cheio
        });
        
        // Guarda as cores de status no objeto hud para uso nas callbacks
        // corInt é a cor inteira para fillStyle, corHex é RGBA string para textos
        const hud = { 
            container, 
            hpBar, hpGlow, hpText, hpX, hpY, hpW, hpH,
            staminaBar, 
            staminaGlow,
            staminaText, 
            armaText, 
            statusText, 
            statusBg,
            nome,
            powerText,
            cor: corHex,
            corInt: cor,  // cor inteira para fillStyle
            spX, spY, spW, spH,
            STATUS_VIVO_COLOR,
            STATUS_CAIDO_COLOR
        };
        
        container.add([bg, nome, hpBg, hpBar, hpGlow, hpText, staminaBg, staminaBar, staminaGlow, staminaText, armaIcon, armaText, statusBg, statusText, powerText]);
        
        return hud;
    }
    
    _desenharPainelJogador(gfx, x, y, w, h, cor) {
        gfx.clear();
        // Sombra sutil
        gfx.fillStyle(0x000000, 0.3);
        gfx.fillRoundedRect(x + 2, y + 2, w, h, 12);
        // Fundo semi-transparente (para ver chão/inimigos atrás)
        gfx.fillStyle(0x0a0806, 0.75);
        gfx.fillRoundedRect(x, y, w, h, 12);
        // Borda colorida
        gfx.lineStyle(2, cor, 0.8);
        gfx.strokeRoundedRect(x, y, w, h, 12);
        // Linha superior brilhante (destaque)
        gfx.lineStyle(1, Phaser.Display.Color.IntegerToColor(cor).color, 0.4);
        gfx.beginPath();
        gfx.moveTo(x + 12, y);
        gfx.lineTo(x + w - 12, y);
        gfx.strokePath();
        // Linha inferior sutil
        gfx.lineStyle(1, 0x2a2620, 0.4);
        gfx.beginPath();
        gfx.moveTo(x + 12, y + h);
        gfx.lineTo(x + w - 12, y + h);
        gfx.strokePath();
    }
    
    _setupGlobalKeys() {
        // ESC - Pausar / Menu
        this.input.keyboard.on('keydown-ESC', () => this._togglePause());
        
        // F1 - Debug info
        this.input.keyboard.on('keydown-F1', () => this._toggleDebugInfo());
        
        // R - Reiniciar (apenas em game over)
        this.input.keyboard.on('keydown-R', () => {
            if (coopEstado.jogoFinalizado) this._reiniciarPartida();
        });
        
        // Teclas de revive manual (F para P1, Num3 para P2)
        this.reviveKeyP1 = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.F);
        this.reviveKeyP2 = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.NUMPAD_THREE);
        
        this.reviveKeyP1.on('down', () => this.coopSystem?.tentarReviveManual(0));
        this.reviveKeyP2.on('down', () => this.coopSystem?.tentarReviveManual(1));
    }
    
    _togglePause() {
        if (coopEstado.jogoFinalizado) return;
        
        this.scene.pause();
        this.scene.launch('CoopPauseScene');
    }
    
    _toggleDebugInfo() {
        if (!this.debugText) {
            this.debugText = drawDebugText(this, 20, 100, '');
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
        } catch (e) {
            console.error('[CoopSurvivalScene] Erro ao atualizar névoa:', e);
        }
        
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
        } catch (e) {
            console.error('[CoopSurvivalScene] Erro no update do GroundBackgroundSystem:', e);
        }
        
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
        if (!this.hudContainer) return;
        
        const cam = this.cameras.main;
        const shake = cam._shake;
        
        if (shake && (shake.offsetX !== 0 || shake.offsetY !== 0)) {
            // O shake da câmera move o viewport; elementos com scrollFactor(0) não acompanham
            // Aplicamos o mesmo offset no container do HUD para que tudo trema junto
            this.hudContainer.x = shake.offsetX;
            this.hudContainer.y = shake.offsetY;
        } else {
            // Sem shake - reseta posição base
            if (this.hudContainer.x !== 0 || this.hudContainer.y !== 0) {
                this.hudContainer.x = 0;
                this.hudContainer.y = 0;
            }
        }
    }
    
    _atualizarDebugInfo() {
        const p1 = this.coopSystem.players[0];
        const p2 = this.coopSystem.players[1];
        this.debugText.setText([
            `Onda: ${coopEstado.ondaAtual} | Inimigos: ${coopEstado.inimigosRestantes} | Fase Diff: ${coopEstado.faseDificuldade}`,
            `Almas: ${coopEstado.almasTotais} | Vida: ${coopEstado.vidaCompartilhada}/${coopEstado.vidaMaximaCompartilhada}`,
            `P1: ${p1?.vivo ? 'VIVO' : 'MORTO'} | HP: ${p1?.vida} | SP: ${Math.round(p1?.stamina)} | Atk: ${p1?.isAttacking} | Dog: ${p1?.isDodging} | Def: ${p1?.isDefending}`,
            `P2: ${p2?.vivo ? 'VIVO' : 'MORTO'} | HP: ${p2?.vida} | SP: ${Math.round(p2?.stamina)} | Atk: ${p2?.isAttacking} | Dog: ${p2?.isDodging} | Def: ${p2?.isDefending}`,
            `Enemies active: ${this.coopSystem.enemyGroup?.countActive() || 0}`
        ].join('\n'));
    }
    
    // =========================
    // HUD CALLBACKS
    // =========================
    // ORDA - barra superior central (vida total dos inimigos vivos)
    atualizarVida(vidaAtual, maxOverride) {
        if (!this.hudElements.vidaBar) return;
        const max = maxOverride || coopEstado.hordaVidaMaximaOnda || coopEstado.hordaVidaMaxima || 1;
        const pct = Phaser.Math.Clamp(vidaAtual / max, 0, 1);
        
        // Redesenha barra com graphics
        const w = 440, h = 32;
        const x = this.cameras.main.width / 2 - w/2;
        const y = 45 - h/2;
        
        this.hudElements.vidaBar.clear();
        const barW = (w - 4) * pct;
        
        // Cor da horda (vermelho/laranja para diferenciar da vida do jogador)
        let hordaCor = 0xff4444;
        if (pct <= 0.3) hordaCor = 0xff6666;
        else if (pct <= 0.6) hordaCor = 0xffaa44;
        
        this.hudElements.vidaBar.fillStyle(hordaCor, 1);
        this.hudElements.vidaBar.fillRoundedRect(x + 2, y + 2, barW, h - 4, 6);
        
        // Glow
        this.hudElements.vidaBarGlow.clear();
        if (pct > 0 && pct < 1) {
            this.hudElements.vidaBarGlow.fillStyle(Phaser.Display.Color.IntegerToColor(hordaCor).color, 0.4);
            this.hudElements.vidaBarGlow.fillRoundedRect(x + 2, y + 2, barW, h - 4, 6);
        }
        
        this.hudElements.vidaText.setText(`ORDA ${Math.round(vidaAtual)} / ${max}`);
        if (typeof this.hudElements.vidaText.setColor === 'function') {
            this.hudElements.vidaText.setColor(CoopSurvivalScene.HUD_TEXT_COLOR);
        }
        
        // Pulse quando horda baixa
        if (pct <= 0.25 && !this._lowHordeShake) {
            this._lowHordeShake = true;
            this.tweens.add({
                targets: this.hudElements.vidaBorder,
                alpha: { from: 1, to: 0.3 },
                duration: 200,
                yoyo: true,
                repeat: -1
            });
        } else if (pct > 0.25 && this._lowHordeShake) {
            this._lowHordeShake = false;
            this.tweens.killTweensOf(this.hudElements.vidaBorder);
            this.hudElements.vidaBorder.setAlpha(1);
        }
    }
    
    atualizarVidaMaxima(max) {
        // Não necessário - usa coopEstado.hordaVidaMaxima
    }
    
    atualizarStaminaP1(stamina) { this._atualizarStaminaHUD(0, stamina); }
    atualizarStaminaP2(stamina) { this._atualizarStaminaHUD(1, stamina); }
    
    atualizarVidaP1(vida) { this._atualizarVidaHUD(0, vida); }
    atualizarVidaP2(vida) { this._atualizarVidaHUD(1, vida); }
    
    _atualizarVidaHUD(index, vida) {
        const max = COOP_CONFIG.vidaMaxima;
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
        
        // Glow
        hud.hpGlow.clear();
        if (pct > 0 && pct < 1) {
            hud.hpGlow.fillStyle(vidaCor, 0.4);
            hud.hpGlow.fillRoundedRect(hud.hpX + 2, hud.hpY + 2, barW, hud.hpH - 4, 3);
        }
        
        hud.hpText.setText(`${Math.round(vida)} / ${max}`);
        if (typeof hud.hpText.setColor === 'function') {
            hud.hpText.setColor(CoopSurvivalScene.HUD_TEXT_COLOR);
        }
    }
    
    _atualizarStaminaHUD(index, stamina) {
        const max = COOP_CONFIG.staminaMaxima;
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
        
        // Glow
        hud.staminaGlow.clear();
        if (pct > 0 && pct < 1) {
            hud.staminaGlow.fillStyle(staminaCor, 0.4);
            hud.staminaGlow.fillRoundedRect(hud.spX + 2, hud.spY + 2, barW, hud.spH - 4, 3);
        }
        
        hud.staminaText.setText(`${Math.round(stamina)} / ${max}`);
        if (typeof hud.staminaText.setColor === 'function') {
            hud.staminaText.setColor(CoopSurvivalScene.HUD_TEXT_COLOR);
        }
    }
    
    atualizarAlmas(almas) {
        if (this.hudElements.almasText) {
            this.hudElements.almasText.setText(`ALMAS: ${almas}`);
            
            // Pop animation
            this.tweens.killTweensOf(this.hudElements.almasText);
            this.hudElements.almasText.setScale(1);
            this.tweens.add({
                targets: this.hudElements.almasText,
                scale: { from: 1.3, to: 1 },
                duration: 200,
                ease: 'Back.easeOut'
            });
        }
    }
    
    atualizarOnda(onda, inimigosRestantes) {
        if (this.hudElements.ondaText) {
            this.hudElements.ondaText.setText(`ONDA ${onda}`);
            
            // Pop animation
            this.tweens.killTweensOf(this.hudElements.ondaText);
            this.hudElements.ondaText.setScale(1);
            this.tweens.add({
                targets: this.hudElements.ondaText,
                scale: { from: 1.4, to: 1 },
                duration: 300,
                ease: 'Back.easeOut'
            });
        }
        if (this.hudElements.inimigosText) {
            this.hudElements.inimigosText.setText(`INIMIGOS: ${inimigosRestantes}`);
        }
        
        // Atualiza badge de onda - usa novos valores (180x50) e cor azul brilhante
        if (this.hudElements.ondaBadgeBg) {
            this._desenharBadge(this.hudElements.ondaBadgeBg, 0, 0, 180, 50, 0x1a1a2e, 0x4488ff);
        }
    }
    
    // =========================
    // EVENTOS DO SISTEMA
    // =========================
    _onWaveComplete(onda, almas) {
        // Mensagem central épica
        this._mostrarMensagemCentral(`⚔ ONDA ${onda} COMPLETA! ⚔`, 3000, 0x44dd44);
        
        // Recompensa de almas
        this._mostrarMensagemSecundaria(`+${almas} ALMAS`, 2000, 0x44ddff);
        
        // Partículas de celebração
        this._criarParticulasCelebracao();
        
        // Pulse na onda badge
        this.tweens.add({
            targets: this.hudElements.ondaBadge,
            scale: { from: 1.2, to: 1 },
            duration: 400,
            ease: 'Back.easeOut'
        });
    }
    
    _criarParticulasCelebracao() {
        const w = this.cameras.main.width;
        const h = this.cameras.main.height;
        const centerX = this.cameras.main.scrollX + w/2;
        const centerY = this.cameras.main.scrollY + h/2;
        
        if (!this.fx_poeira_particles) return;
        
        // Explosão de partículas douradas
        const emitter = this.add.particles(centerX, centerY, 'fx_poeira', {
            x: { min: -w/2, max: w/2 },
            y: { min: -h/2, max: h/2 },
            lifespan: 1500,
            speed: { min: 100, max: 400 },
            scale: { start: 1.0, end: 0 },
            alpha: { start: 1, end: 0 },
            quantity: 30,
            blendMode: 'ADD',
            tint: [0xc89733, 0xffdd44, 0xffee88, 0xffffff]
        });
        this.time.delayedCall(1500, () => emitter.destroy());
        
        // Anel expansivo
        const ring = this.add.circle(centerX, centerY, 50, 0xc89733, 0).setStrokeStyle(4, 0xc89733, 0.8).setDepth(1500).setScrollFactor(0);
        this.tweens.add({
            targets: ring,
            radius: Math.max(w, h),
            alpha: 0,
            duration: 800,
            ease: 'Power2',
            onComplete: () => ring.destroy()
        });
    }
    
    _mostrarMensagemSecundaria(texto, duracao, cor) {
        const w = this.cameras.main.width;
        const h = this.cameras.main.height;
        const msg = drawHUDText(this, w/2, h/2 + 50, texto, {
            fontSize: '24px',
            fill: Phaser.Display.Color.IntegerToColor(cor).rgba,
            align: 'center',
            origin: [0.5, 0.5],
            depth: 2000,
            scrollFactor: 0,
            strokeThickness: 0  // Sem contorno, texto cheio
        });
        
        this.tweens.add({
            targets: msg,
            y: h/2,
            scale: { from: 0.5, to: 1 },
            alpha: { from: 0, to: 1 },
            duration: 300,
            ease: 'Back.easeOut',
            onComplete: () => {
                this.time.delayedCall(duracao, () => {
                    this.tweens.add({
                        targets: msg,
                        y: h/2 - 50,
                        alpha: 0,
                        duration: 300,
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
    
    _onPlayerDown(index, vida) {
        const hud = this.hudElements[`p${index + 1}`];
        if (hud) {
            hud.statusText.setText('CAÍDO');
            hud.statusText.setColor(hud.STATUS_CAIDO_COLOR);
            hud.nome.setColor(hud.STATUS_CAIDO_COLOR);
            if (hud.statusBg) {
                hud.statusBg.clear();
                hud.statusBg.fillStyle(0x880000, 0.9);
                hud.statusBg.fillRoundedRect(-60, hud.container.height/2 - 30, 120, 24, 6);
            }
        }
        // Mensagem "JOGADOR X CAIU!" removida
    }
    
    _onPlayerRevive(index) {
        const hud = this.hudElements[`p${index + 1}`];
        if (hud) {
            hud.statusText.setText('VIVO');
            hud.statusText.setColor(hud.STATUS_VIVO_COLOR);
            hud.nome.setColor(CoopSurvivalScene.HUD_TEXT_COLOR);
            if (hud.statusBg) {
                hud.statusBg.clear();
                hud.statusBg.fillStyle(0x000000, 0.8);
                hud.statusBg.fillRoundedRect(-60, hud.container.height/2 - 30, 120, 24, 6);
            }
        }
        
        this._mostrarMensagemCentral(`JOGADOR ${index + 1} REVIVIDO!`, 2000, 0x44dd44);
        
        if (this.sound.get('sfx_revive')) {
            this.sound.play('sfx_revive', { volume: 0.4 });
        }
    }
    
    _mostrarMensagemCentral(texto, duracao, cor) {
        const msg = this.hudElements.mensagemCentral;
        msg.setText(texto);
        msg.setColor(Phaser.Display.Color.IntegerToColor(cor).rgba);
        msg.setVisible(true);
        msg.setAlpha(1);
        msg.setScale(1);
        
        // Animação de entrada
        this.tweens.add({
            targets: msg,
            scale: { from: 0.5, to: 1 },
            alpha: { from: 0, to: 1 },
            duration: 300,
            ease: 'Back.easeOut',
            onComplete: () => {
                this.time.delayedCall(duracao, () => {
                    this.tweens.add({
                        targets: msg,
                        alpha: 0,
                        scale: 1.2,
                        duration: 500,
                        ease: 'Power2',
                        onComplete: () => msg.setVisible(false)
                    });
                });
            }
        });
    }
    
    // Nova mensagem de início de onda no centro da tela
    mostrarMensagemOnda(onda, isBossWave) {
        const msg = this.hudElements.mensagemCentral;
        const texto = isBossWave ? `⚔ ONDA ${onda} - BOSS ⚔` : `ONDA ${onda}`;
        const cor = isBossWave ? 0xff3333 : 0x44dd44;
        
        msg.setText(texto);
        msg.setColor(Phaser.Display.Color.IntegerToColor(cor).rgba);
        msg.setFontSize('48px');
        msg.setVisible(true);
        msg.setAlpha(1);
        msg.setScale(1);
        
        // Animação de entrada dramática
        this.tweens.add({
            targets: msg,
            scale: { from: 0.3, to: 1.1 },
            alpha: { from: 0, to: 1 },
            duration: 500,
            ease: 'Back.easeOut',
            onComplete: () => {
                // Pausa no tamanho máximo
                this.time.delayedCall(1500, () => {
                    this.tweens.add({
                        targets: msg,
                        alpha: 0,
                        scale: 0.8,
                        duration: 400,
                        ease: 'Power2',
                        onComplete: () => {
                            msg.setVisible(false);
                            msg.setFontSize('36px'); // Reset para tamanho padrão
                        }
                    });
                });
            }
        });
    }
    
    _mostrarTelaGameOver(ondas, almas) {
        const w = this.cameras.main.width;
        const h = this.cameras.main.height;
        const centerX = w/2, centerY = h/2;
        
        // Container para o game over
        this.gameOverContainer = this.add.container(0, 0).setDepth(5000).setScrollFactor(0);
        
        // Overlay escuro com gradiente
        const overlay = this.add.graphics();
        overlay.fillStyle(0x000000, 0.95);
        overlay.fillRect(0, 0, w, h);
        
        // Vignette
        const vignette = this.add.graphics();
        for (let i = 0; i < 10; i++) {
            vignette.fillStyle(0x000000, 0.05);
            vignette.fillRect(i * 20, 0, 20, h);
        }
        
        // Título dramático (vermelho claro para alerta)
        const titulo = drawTitleText(this, centerX, centerY - 150, '☠ VOCÊ MORREU ☠', {
            fill: '#ff5555',
            depth: 5001,
            alpha: 0,
            scale: 0.5
        });
        
        // Subtítulo (branco, consistente com HUD)
        const subtitulo = drawSubtitleText(this, centerX, centerY - 60, 'A escuridão prevaleceu...', {
            depth: 5001,
            alpha: 0
        });
        
        // Stats container
        const statsContainer = this.add.container(centerX, centerY + 30).setDepth(5001).setAlpha(0);
        
        const statsBg = this.add.graphics();
        statsBg.fillStyle(0x111122, 0.9);
        statsBg.fillRoundedRect(-180, -40, 360, 120, 16);
        statsBg.lineStyle(2, 0x333355);
        statsBg.strokeRoundedRect(-180, -40, 360, 120, 16);
        
        const ondasText = drawHighlightLabel(this, 0, -20, `ONDAS SOBREVIVIDAS`, {
            origin: [0.5, 0.5]
        });
        
        const ondasValor = drawHighlightValue(this, 0, 5, `${ondas}`, {
            fill: '#c89733',
            origin: [0.5, 0.5]
        });
        
        const almasText = drawHighlightLabel(this, 0, 55, `ALMAS COLETADAS`, {
            origin: [0.5, 0.5]
        });
        
        const almasValor = drawHighlightValue(this, 0, 80, `${almas}`, {
            fontSize: '36px',
            fill: '#44ddff',
            origin: [0.5, 0.5]
        });
        
        statsContainer.add([statsBg, ondasText, ondasValor, almasText, almasValor]);
        
        // Botões de ação
        const botoesContainer = this.add.container(centerX, centerY + 170).setDepth(5001).setAlpha(0);
        
        // Botão Respawn
        const btnRestart = this.add.container(0, 0).setInteractive(new Phaser.Geom.Rectangle(-150, -25, 300, 50), Phaser.Geom.Rectangle.Contains);
        const btnRestartBg = this.add.graphics();
        btnRestartBg.fillStyle(0x44dd44, 1);
        btnRestartBg.fillRoundedRect(-150, -25, 300, 50, 8);
        const btnRestartText = drawButtonText(this, 0, 0, 'RESPAWN (R)', {
            origin: [0.5, 0.5]
        });
        btnRestart.add([btnRestartBg, btnRestartText]);
        
        btnRestart.on('pointerover', () => {
            btnRestartBg.clear();
            btnRestartBg.fillStyle(0x66ee66, 1);
            btnRestartBg.fillRoundedRect(-150, -25, 300, 50, 8);
        });
        btnRestart.on('pointerout', () => {
            btnRestartBg.clear();
            btnRestartBg.fillStyle(0x44dd44, 1);
            btnRestartBg.fillRoundedRect(-150, -25, 300, 50, 8);
        });
        btnRestart.on('pointerdown', () => this._reiniciarPartida());
        
        // Botão Menu
        const btnMenu = this.add.container(0, 70).setInteractive(new Phaser.Geom.Rectangle(-150, -25, 300, 50), Phaser.Geom.Rectangle.Contains);
        const btnMenuBg = this.add.graphics();
        btnMenuBg.fillStyle(0x333355, 1);
        btnMenuBg.fillRoundedRect(-150, -25, 300, 50, 8);
        const btnMenuText = drawButtonText(this, 0, 0, 'MENU PRINCIPAL (ESC)', {
            fontSize: '18px',
            origin: [0.5, 0.5]
        });
        btnMenu.add([btnMenuBg, btnMenuText]);
        
        btnMenu.on('pointerover', () => {
            btnMenuBg.clear();
            btnMenuBg.fillStyle(0x555577, 1);
            btnMenuBg.fillRoundedRect(-150, -25, 300, 50, 8);
        });
        btnMenu.on('pointerout', () => {
            btnMenuBg.clear();
            btnMenuBg.fillStyle(0x333355, 1);
            btnMenuBg.fillRoundedRect(-150, -25, 300, 50, 8);
        });
        btnMenu.on('pointerdown', () => this._voltarAoMenu());
        
        botoesContainer.add([btnRestart, btnMenu]);
        
        this.gameOverContainer.add([overlay, vignette, titulo, subtitulo, statsContainer, botoesContainer]);
        
        // Animação de entrada cinematográfica
        this.tweens.add({
            targets: titulo,
            alpha: 1,
            scale: 1,
            duration: 800,
            ease: 'Back.easeOut',
            delay: 300
        });
        
        this.tweens.add({
            targets: subtitulo,
            alpha: 1,
            duration: 500,
            delay: 800,
            ease: 'Power2'
        });
        
        this.tweens.add({
            targets: statsContainer,
            alpha: 1,
            y: statsContainer.y - 30,
            duration: 600,
            delay: 1000,
            ease: 'Back.easeOut'
        });
        
        this.tweens.add({
            targets: botoesContainer,
            alpha: 1,
            y: botoesContainer.y - 30,
            duration: 600,
            delay: 1300,
            ease: 'Back.easeOut'
        });
        
        // Partículas de cinzas na tela de game over
        this._criarParticulasGameOver();
        
        // Piscar botão reiniciar
        this.tweens.add({
            targets: btnRestartBg,
            alpha: { from: 1, to: 0.6 },
            duration: 1000,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });
        
        // Setup input handlers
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
    
    _voltarAoMenu() {
        if (this.goParticles) this.goParticles.destroy();
        if (this.gameOverContainer) this.gameOverContainer.destroy();
        
        this.musicaCombate?.stop();
        this.coopSystem?.destruir();
        
        // Volta para o menu inicial (página HTML)
        window.location.href = 'Pg_inicial.html';
    }
    
    _setupGameOverInput() {
        this._gameOverRestartHandler = function() { this._reiniciarPartida(); }.bind(this);
        this._gameOverMenuHandler = function() { this._voltarAoMenu(); }.bind(this);
        
        this.input.keyboard.once('keydown-R', this._gameOverRestartHandler);
        this.input.keyboard.once('keydown-ESC', this._gameOverMenuHandler);
    }
    
    _reiniciarPartida() {
        // Limpa handlers
        this.input.keyboard.off('keydown-R', this._gameOverRestartHandler);
        this.input.keyboard.off('keydown-ESC', this._gameOverMenuHandler);
        
        if (this.goParticles) this.goParticles.destroy();
        if (this.gameOverContainer) this.gameOverContainer.destroy();
        
        // Reset estado
        coopEstado.jogoFinalizado = false;
        coopEstado.vitoria = false;
        this._gameOverTratado = false;
        
        // Reinicia cena
        this.scene.restart();
    }
    
    _voltarAoMenu() {
        this.input.keyboard.off('keydown-R', this._gameOverRestartHandler);
        this.input.keyboard.off('keydown-ESC', this._gameOverMenuHandler);
        
        if (this.goParticles) this.goParticles.destroy();
        if (this.gameOverContainer) this.gameOverContainer.destroy();
        
        this.musicaCombate?.stop();
        this.coopSystem?.destruir();
        this.scene.start('PgInicialScene');
    }
    
    // Cleanup
    shutdown() {
        this.coopSystem?.destruir();
        this.musicaCombate?.destroy();
        this.cinzasEmitter?.destroy();
    }
}

// Registra cena globalmente
window.CoopSurvivalScene = CoopSurvivalScene;