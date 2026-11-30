// main.js mantém o cache do iframe; o fallback serve para testes isolados da cena.
function obterHudIframeFase2() {
    return typeof obterHudIframe === "function"
        ? obterHudIframe()
        : document.getElementById("hud-jogo");
}

class Fase2Scene extends Phaser.Scene {
    constructor() {
        super({ key: "Fase2Scene" });
    }

    preload() {
        // ── CARREGUE SUAS IMAGENS AQUI ──────────────────────────────
        this.load.image("fase2_fundo", "../assets/maps/boss_pt1.png");
        this.load.image("fase2_frente", "../assets/maps/boss_pt1.png");

        // Carregando as 3 folhas de sprite do player
        this.load.spritesheet("player_idle_novo", "../assets/sprites/player/idle.png", { frameWidth: 80, frameHeight: 80 });
        this.load.spritesheet("player_walk_novo", "../assets/sprites/player/walk.png", { frameWidth: 80, frameHeight: 80 });
        this.load.spritesheet("player_run_novo", "../assets/sprites/player/run.png", { frameWidth: 80, frameHeight: 80 });
        this.load.spritesheet("player_ataque1", "../assets/sprites/player/ataque_1.png", { frameWidth: 80, frameHeight: 80 });
        this.load.spritesheet("player_ataque2", "../assets/sprites/player/ataque_2.png", { frameWidth: 80, frameHeight: 80 });
        this.load.spritesheet("player_ataque3", "../assets/sprites/player/ataque_3.png", { frameWidth: 80, frameHeight: 80 });
        this.load.spritesheet("player_morte", "../assets/sprites/player/morte.png", { frameWidth: 80, frameHeight: 80 });
        this.load.spritesheet("player_defesa", "../assets/sprites/player/defesa.png", { frameWidth: 80, frameHeight: 80 });
        this.load.spritesheet("player_jogando_agua_benta", "../assets/sprites/player/player_jogando_agua_benta.png", { frameWidth: 80, frameHeight: 80 });
        this.load.spritesheet("aguabentajogada", "../assets/sprites/player/aguabentajogada.png", { frameWidth: 80, frameHeight: 80 });

        // ── SPRITE DO BOSS ─────────────────────────────────────────
        this.load.image("boss_1", "../assets/sprites/primeiroboss/boss_1.png");

        // Fase 2 — apostolo respira no normal e usa ataque curto no ataque
        // spritesheets 2x2 => 4 frames (frame 128x128)
        this.load.spritesheet("boss_fase2_resp", "../assets/sprites/primeiroboss/apostolo_respirando.png", { frameWidth: 256, frameHeight: 256 });
        this.load.spritesheet("boss_fase2_ataque_curto", "../assets/sprites/primeiroboss/apostolo_ataque_curto.png", { frameWidth: 256, frameHeight: 256 });

        // Animações da transformação do boss (Fase 2 → forma "transtornada")
        this.load.spritesheet("boss_destruindo_biblia", "../assets/sprites/primeiroboss/boss_destruindo_a_biblia.png", { frameWidth: 256, frameHeight: 256 });
        this.load.spritesheet("boss_transtornado_resp", "../assets/sprites/primeiroboss/boss_transtornado_respirando.png", { frameWidth: 256, frameHeight: 256 });
        this.load.spritesheet("boss_transtornado_ataque_curto", "../assets/sprites/primeiroboss/boss_transtornado_ataque_curto.png", { frameWidth: 256, frameHeight: 256 });

        // Novo cenário de fundo (segunda forma do boss)
        this.load.image("boss_pt2", "../assets/maps/boss_pt2.png");

        // ── FX (Blood + Poeira) ─────────────────────────────────
        this.load.spritesheet("fx_blood", "../assets/sprites/FX/FX blood Roxo.png", { frameWidth: 110, frameHeight: 93 });
        this.load.spritesheet("fx_poeira", "../assets/sprites/FX/PoeiraCaminhar.png", { frameWidth: 32, frameHeight: 32 });
    }

    create() {
        gamePaused = false;
        this._phase3Started = false;
        this._transicaoFinalIniciada = false;
        this._fase2NextVoiceAt = 0;
        this._fase2VoiceHideAt = 0;
        this._fase2LastVoiceText = "";

        this.cameras.main.fadeIn(800, 0, 0, 0);

        // ==============================================================
        // 1. CONFIGURAÇÃO DOS CENÁRIOS (FUNDO E FRENTE)
        // ==============================================================

        // A FRENTE (Agora como uma IMAGEM estática, ela dita o fim do mapa)
        let alturaDaFrente = -210; // subiu ~40px pra alinhar com o chão
        this.frente = this.add.image(0, alturaDaFrente, "fase2_frente");
        this.frente.setOrigin(0, 0).setDepth(5);
        this.frente.setScale(1.25);

        // CONFIGURAÇÃO AUTOMÁTICA DO TAMANHO DO MUNDO
        // displayWidth pega a largura exata do PNG já multiplicada pelo scale(1.5)
        this.worldWidth = this.frente.displayWidth;
        this.worldHeight = 640;

        this.physics.world.gravity.y = 1000;
        this.physics.world.setBounds(0, 0, this.worldWidth, this.worldHeight);

        // ── CHÃO ───────────────────────────────────────────────
        // Centro em Y=680, altura 80 → top do chão em Y=640
        ground = this.add.rectangle(this.worldWidth / 2, 680, this.worldWidth, 80, 0xffffff, 0);
        this.physics.add.existing(ground, true);

        // O FUNDO (Céu/Parallax - Continua tileSprite para o céu se mover suavemente)
        let fundoX = -700; 
        let fundoY = -300; // ajuste aqui (ex.: -260 / -340)
        let fundoLargura = this.scale.width;
        let fundoAltura = this.scale.height + 400; 

        this.fundo = this.add.tileSprite(fundoX, fundoY, fundoLargura, fundoAltura, "fase2_fundo");
        this.fundo.setOrigin(0, 0).setScrollFactor(0).setDepth(-50);
        this.fundo.setScale(1.25);

        // ==============================================================
        // 3. ANIMAÇÕES DO PLAYER
        // ==============================================================
        this.anims.create({
            key: "idle",
            frames: this.anims.generateFrameNumbers("player_idle_novo", { start: 0, end: 3 }), 
            frameRate: 6,
            repeat: -1
        });

        this.anims.create({
            key: "walk",
            frames: this.anims.generateFrameNumbers("player_walk_novo", { start: 0, end: 5 }), 
            frameRate: 10,
            repeat: -1
        });

        this.anims.create({
            key: "run",
            frames: this.anims.generateFrameNumbers("player_run_novo", { start: 0, end: 7 }), 
            frameRate: 14, 
            repeat: -1
        });

        if (!this.anims.exists("jump_subindo")) {
            this.anims.create({
                key: "jump_subindo",
                frames: this.anims.generateFrameNumbers("player_jump", { start: 0, end: 3 }),
                frameRate: 12,
                repeat: 0
            });
        }
        if (!this.anims.exists("jump_caindo")) {
            this.anims.create({
                key: "jump_caindo",
                frames: this.anims.generateFrameNumbers("player_jump", { start: 4, end: 7 }),
                frameRate: 10,
                repeat: 0
            });
        }
        if (!this.anims.exists("jump2_subindo")) {
            this.anims.create({
                key: "jump2_subindo",
                frames: this.anims.generateFrameNumbers("player_jump2", { start: 0, end: 4 }),
                frameRate: 14,
                repeat: 0
            });
        }
        if (!this.anims.exists("jump2_caindo")) {
            this.anims.create({
                key: "jump2_caindo",
                frames: this.anims.generateFrameNumbers("player_jump2", { start: 5, end: 8 }),
                frameRate: 10,
                repeat: 0
            });
        }

        // ===============================================================
        // ANIMAÇÕES DO BOSS (Fase 2) — spritesheets 2x2 (4 frames)
        // ===============================================================
        this.anims.create({
            key: "boss_fase2_resp_anim",
            frames: this.anims.generateFrameNumbers("boss_fase2_resp", { start: 0, end: 3 }),
            frameRate: 6,
            repeat: -1
        });

        this.anims.create({
            key: "boss_fase2_ataque_curto_anim",
            frames: this.anims.generateFrameNumbers("boss_fase2_ataque_curto", { start: 0, end: 3 }),
            frameRate: 6,
            repeat: 0
        });

        this.anims.create({
            key: "boss_destruindo_biblia_anim",
            frames: this.anims.generateFrameNumbers("boss_destruindo_biblia", { start: 0, end: 12 }), // 13 de 16 (últimas 3 inexistentes)
            frameRate: 10,
            repeat: 0
        });

        this.anims.create({
            key: "boss_transtornado_resp_anim",
            frames: this.anims.generateFrameNumbers("boss_transtornado_resp", { start: 0, end: 3 }),
            frameRate: 6,
            repeat: -1
        });

        this.anims.create({
            key: "boss_transtornado_ataque_curto_anim",
            frames: this.anims.generateFrameNumbers("boss_transtornado_ataque_curto", { start: 0, end: 3 }),
            frameRate: 6,
            repeat: 0
        });

        this.anims.create({
            key: "morte",
            frames: this.anims.generateFrameNumbers("player_morte", { start: 0, end: 4 }),
            frameRate: 3,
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

        // ── Inicializa o sistema de FX ─────────────────────────
        if (typeof FXSystem !== 'undefined') {
            FXSystem.init(this);
            FXSystem.createDustAnimations(this);
        }

        // ===============================================================
        // PLATAFORMAS (4) - colisão com Player e Boss
        // Edite POSIÇÃO e TAMANHO separadamente aqui:
        // ===============================================================

        let plataforma1;
        let plataforma2;
        let plataformaVertical1;
        let plataformaVertical2;
        let rampDiagonal1Steps = [];
        let rampDiagonal2Steps = [];

        // Plataforma 1
        plataforma1 = this.add.rectangle(
            /* x */ 120,
            /* y */ 405,
            /* largura */ 220,
            /* altura */ 24,
            0xffffff,
            0
        );
        this.physics.add.existing(plataforma1, true);
        this.plataforma1 = plataforma1;

        this.playerSpawnX = plataforma1.x;
        this.playerSpawnY = plataforma1.y - 102; // topo da plataforma 1 + ajuste de 50px

        // Plataforma 2
        plataforma2 = this.add.rectangle(
            /* x */ 1610,
            /* y */ 405,
            /* largura */ 260,
            /* altura */ 24,
            0xffffff,
            0
        );
        this.physics.add.existing(plataforma2, true);
        this.plataforma2 = plataforma2;

        // Plataforma vertical 1
        plataformaVertical1 = this.add.rectangle(
            /* x */ 200,
            /* y */ 550,
            /* largura */ 24,
            /* altura */ 260,
            0xffffff,
            0
        );
        this.physics.add.existing(plataformaVertical1, true);

        // Plataforma vertical 2
        plataformaVertical2 = this.add.rectangle(
            /* x */ 1500,
            /* y */ 550,
            /* largura */ 24,
            /* altura */ 300,
            0xffffff,
            0
        );
        this.physics.add.existing(plataformaVertical2, true);

        // Rampa diagonal 1 - edite estes valores
        const rampDiagonal1Config = {
            baseX: 1020,      // ponto de partida inferior esquerdo
            baseY: 1080,      // altura do ponto de partida
            largura: 1,
            altura: 24,
            angulo: 20,
            passos: 8,
            sentido: 1      // 1 = sobe para a direita, -1 = sobe para a esquerda
        };

        const rampDiagonal2Config = {
            baseX: 390,     // ponto de partida inferior direito
            baseY: 640,
            largura: 180,
            altura: 40,
            angulo: 18,
            passos: 7,
            sentido: -1     // 1 = sobe para a direita, -1 = sobe para a esquerda
        };

        const criarRampa = (config, stepsArray) => {
            const stepWidth = config.largura / config.passos;
            const angleRad = Phaser.Math.DegToRad(config.angulo);
            const totalRise = Math.tan(angleRad) * config.largura;
            const risePerStep = totalRise / config.passos;
            for (let i = 0; i < config.passos; i++) {
                const stepX = config.baseX + config.sentido * (stepWidth * i + stepWidth / 2);
                const stepY = config.baseY - risePerStep * i - config.altura / 2;
                const step = this.add.rectangle(
                    stepX,
                    stepY,
                    stepWidth + 2,
                    config.altura,
                    0xffffff,
                    0
                );
                this.physics.add.existing(step, true);
                stepsArray.push(step);
            }
        };

        criarRampa(rampDiagonal1Config, rampDiagonal1Steps);
        criarRampa(rampDiagonal2Config, rampDiagonal2Steps);

        // ==============================================================
        // 4. CRIAÇÃO DO PLAYER
        // ==============================================================
        player = this.physics.add.sprite(this.playerSpawnX, this.playerSpawnY, "player_idle_novo", 0);
        player.setDepth(10);
        player.setScale(2);
        player.body.setSize(40, 72);
        player.body.setOffset(20, 8);
        player.body.setAllowGravity(true);
        player.body.setCollideWorldBounds(true); // Faz o player colidir com o fim do mapa

        playerDirection = 1;

        player.play("idle");
        criarAnimacoesAtaque(this);
        registrarListenersDeAtaque(this);
        criarFpsCounter(this);

        this.physics.add.collider(player, ground);
        this.physics.add.collider(player, plataforma1);
        this.physics.add.collider(player, plataforma2);
        this.physics.add.collider(player, plataformaVertical1);
        this.physics.add.collider(player, plataformaVertical2);
        rampDiagonal1Steps.forEach(step => this.physics.add.collider(player, step));
        rampDiagonal2Steps.forEach(step => this.physics.add.collider(player, step));
        // ==============================================================
        // 5. RESTO DO CÓDIGO
        // ==============================================================
        enemies = this.physics.add.group();
        itemsGroup = this.physics.add.staticGroup();
        chestsGroup = this.physics.add.staticGroup();

        this.physics.add.collider(enemies, ground);
        this.physics.add.collider(enemies, plataforma1);
        this.physics.add.collider(enemies, plataforma2);
        this.physics.add.collider(enemies, plataformaVertical1);
        this.physics.add.collider(enemies, plataformaVertical2);
        rampDiagonal1Steps.forEach(step => this.physics.add.collider(enemies, step));
        rampDiagonal2Steps.forEach(step => this.physics.add.collider(enemies, step));

        // Configuração única de câmera: limites >= viewport, follow e centerOn inicial.
        if (typeof configurarCameraDeMundo === "function") {
            configurarCameraDeMundo(this, player, this.worldWidth, this.worldHeight, { arredondar: true });
        } else {
            this.cameras.main.setBounds(0, 0, this.worldWidth, Math.max(this.worldHeight, this.cameras.main.height || 720));
            this.cameras.main.startFollow(player, true);
            this.cameras.main.setDeadzone(300, 200);
            this.cameras.main.followOffset.set(-50, 0);
        }

        cursors = this.input.keyboard.addKeys({
            up: Phaser.Input.Keyboard.KeyCodes.W,
            left: Phaser.Input.Keyboard.KeyCodes.A,
            down: Phaser.Input.Keyboard.KeyCodes.S,
            right: Phaser.Input.Keyboard.KeyCodes.D,

            arrowUp: Phaser.Input.Keyboard.KeyCodes.UP,
            arrowLeft: Phaser.Input.Keyboard.KeyCodes.LEFT,
            arrowDown: Phaser.Input.Keyboard.KeyCodes.DOWN,
            arrowRight: Phaser.Input.Keyboard.KeyCodes.RIGHT
        });

        jumpKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
        shiftKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT);
        interactKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.F);
        escKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);

        slotKeys = this.input.keyboard.addKeys({
            espada: Phaser.Input.Keyboard.KeyCodes.ONE,
            aguaBenta: Phaser.Input.Keyboard.KeyCodes.TWO,
            cruz: Phaser.Input.Keyboard.KeyCodes.THREE
        });

        inventoryKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E);

        if (typeof InventarioManager !== "undefined") {
            if (!InventarioManager.carregado) {
                InventarioManager.carregar();
            }
        }

        if (typeof criarInventario === "function") {
            criarInventario(this);
            if (typeof atualizarPainelArma === "function") {
                atualizarPainelArma();
            }
            if (typeof atualizarPainelAtributos === "function") {
                atualizarPainelAtributos();
            }
            if (typeof atualizarHUDProgressao === "function") {
                atualizarHUDProgressao();
            }
        }

        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
            if (typeof fecharInventario === "function") {
                fecharInventario();
            }
            this._inventarioPausouFisica = false;
        });

        itemPromptText = this.add.text(0, 0, ((typeof textoInteracaoLongoMobile === "function") ? textoInteracaoLongoMobile() : "[ F ]") + " Interagir", {
            fontSize: "18px", fill: "#ffffff", backgroundColor: "#000000", padding: { x: 8, y: 4 }
        }).setDepth(200).setVisible(false);

        attackBox = this.add.rectangle(0, 0, 150, 55, 0xffcc66, 0.35);
        attackBox.setVisible(false).setDepth(50);

        let teclaQ = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.Q);
        teclaQ.on("down", () => {
            if (gamePaused || inventoryOpen) return;
            executarEsquiva(this);
        });

        this.teclaDefesa = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.L);
        this.teclaDefesa.on("down", () => {
            if (gamePaused || inventoryOpen || this.jogadorMorto) return;
            isDefending = true;
            isDefesaRelease = false;
            if (playerIsAttacking) {
                playerIsAttacking = false;
                comboStep = 0;
                comboQueued = false;
                if (player) player.anims.stop();
            }
        });
        this.teclaDefesa.on("up", () => {
            isDefending = false;
            if (player && player.anims.currentAnim?.key === "defesa_hold") {
                isDefesaRelease = true;
                player.play("defesa_release");
                player.once("animationcomplete-defesa_release", () => { isDefesaRelease = false; });
            }
        });

        this.input.on("pointerdown", (pointer) => {
            if (pointer.rightButtonDown()) {
                if (gamePaused || inventoryOpen || this.jogadorMorto) return;
                isDefending = true;
                isDefesaRelease = false;
                if (playerIsAttacking) {
                    playerIsAttacking = false;
                    comboStep = 0;
                    comboQueued = false;
                    if (player) player.anims.stop();
                }
            }
        });
        this.input.on("pointerup", (pointer) => {
            if (pointer.button === 2) {
                isDefending = false;
                if (player && player.anims.currentAnim?.key === "defesa_hold") {
                    isDefesaRelease = true;
                    player.play("defesa_release");
                    player.once("animationcomplete-defesa_release", () => { isDefesaRelease = false; });
                }
            }
        });
        this.input.mouse.disableContextMenu();

        // Tecla K para usar o item selecionado (mesmo comportamento do clique esquerdo)
        let teclaK = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.K);
        teclaK.on("down", function () {
            if (gamePaused || inventoryOpen) return;
            useSelectedHandItem(this);
        }, this);


        this.input.on("pointerdown", function(pointer) {
            if (pointer.button === 2) return;
            if (this.jogadorMorto || gamePaused || inventoryOpen) return;
            if (pointer && pointer.wasTouch && typeof MobileSupport !== 'undefined' && MobileSupport.detectar && MobileSupport.detectar()) return;
            useSelectedHandItem(this);
        }, this);

        this.input.on("wheel", function (pointer, currentlyOver, deltaX, deltaY, deltaZ) {
            if (gamePaused || inventoryOpen) return;
            if (pointer && pointer.event && typeof pointer.event.preventDefault === "function") {
                pointer.event.preventDefault();
            }
            cycleSelectedHandItem(deltaY);
        }, this);

        if (typeof createHandHud === "function") createHandHud(this);
        if (typeof updateSelectedItemText === "function") updateSelectedItemText();
        if (typeof createPauseMenu === "function") createPauseMenu(this);
        if (typeof createVignette === "function") createVignette(this);
        if (typeof criarFilmGrain === "function") criarFilmGrain(this);
        if (typeof criarMotionBlurPlayer === "function") criarMotionBlurPlayer(this);

        // Debug — só inicializa uma vez (se já existe debugDOM, skip)
        if (typeof criarDebug === "function" && !debugDOM) {
            criarDebug(this);
        }

        if (typeof createSoulOrbTexture === 'function') {
            createSoulOrbTexture(this);
        }

        if (typeof LightingSystem !== "undefined") {
            LightingSystem.init(this);
            registrarIluminacaoCena(this);
        }

        if (typeof SaveManager !== "undefined") {
            SaveManager.aplicarEstadoPendente();
            SaveManager.salvarSnapshotBoss("fase1");
        }

        if (typeof sincronizarInventarioManager === "function") {
            sincronizarInventarioManager();
        }
        if (typeof atualizarHUDProgressao === "function") {
            atualizarHUDProgressao();
        }

        this.scale.on("resize", function() {
            this.redimensionar(this.scale.width, this.scale.height);
        }, this);

        try {
            this.redimensionar(this.scale.width, this.scale.height);
        } catch (e) {}

        this.time.addEvent({
            delay: 2000,
            loop: true,
            callback: function() {
                if (typeof SaveManager !== "undefined") SaveManager.salvarAuto();
            }
        });

        // Reset das variáveis de controle do player
        jumpCount = 0;

        // ==============================================================
        // 6. BOSS — Spawna o boss da Fase 2
        // Sprite 128x128, posicionado sobre a plataforma 2
        // O boss aparece apenas na Fase 2 e é alvejado pelo playerAttack()
        // ==============================================================
        let bossSpawnX = plataforma2.x - 50;
        let bossSpawnY = plataforma2.y - 300; // topo da plataforma 2 - half boss height (80) - 12/2

        // Guarda o spawn para resetar o boss quando o player morrer/respawnar na Fase 2
        this.bossSpawnX = bossSpawnX;
        this.bossSpawnY = bossSpawnY;

        this.boss = createBoss(this, bossSpawnX, bossSpawnY, {
            name: "BOSS",
            maxHealth: 2800,
            damage: 35,
            attackRange: 130,
            speed: 150,
            worldWidth: this.worldWidth
        });

        if (typeof window.__hudFadeManager !== 'undefined') {
            window.__hudFadeManager.onBossFight(true);
        }

        // Collide Boss com as plataformas
        this.physics.add.collider(this.boss.sprite, plataforma1);
        this.physics.add.collider(this.boss.sprite, plataforma2);
        this.physics.add.collider(this.boss.sprite, plataformaVertical1);
        this.physics.add.collider(this.boss.sprite, plataformaVertical2);
        rampDiagonal1Steps.forEach(step => this.physics.add.collider(this.boss.sprite, step));
        rampDiagonal2Steps.forEach(step => this.physics.add.collider(this.boss.sprite, step));

        // Referência acessível pelo main.js (onde fica respawnPlayer())
        window.__bossFase2 = this.boss;
        window.__bossFase2Spawn = { x: this.bossSpawnX, y: this.bossSpawnY };


        // ── Sistema de Loucura na Fase 2: texto das vozes ────────
try {
    if (voicesText && voicesText.scene !== this) {
        voicesText.destroy();
        voicesText = null;
    }

        voicesText = this.add.text(0, 0, "", {
            fontSize: "16px",
        fill: "#ffcc66",
        fontFamily: "Courier New",
        backgroundColor: "rgba(0,0,0,0.55)",
        padding: { x: 10, y: 6 }
    })
    .setDepth(9999)
    .setOrigin(0.5)
    .setVisible(false)
    .setScrollFactor(1);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
        if (voicesText && voicesText.scene === this) {
            voicesText.destroy();
            voicesText = null;
        }
    });
} catch (e) {}


    // Libera as vozes uma vez ao entrar na Fase 2
    try {
        window.__loucaVoicesHumanNextAllowedTimeMs = 0;

        if (window.loucuraSystem) {
            window.loucuraSystem._lastVoicesAt = 0;
        }
    } catch (e) {}



        // Zera completamente a loucura/HUD ao entrar na Fase 2
        try {
            if (window.loucuraSystem && typeof window.loucuraSystem.setValue === "function") {
                window.loucuraSystem.setValue(0);
            }
        } catch (e) {}

        // (Importante) NÃO habilita cap 100 aqui.
        // O cap 100 será habilitado apenas quando o boss realmente transformar (2ª fase do boss).

        // Atualiza a cena do LoucuraSystem para a Fase 2
        // (sem isso o shake continua tentando tremer a câmera da Fase 1)
        try {
            if (window.loucuraSystem) {
                window.loucuraSystem._getScene = () => this;
            }
        } catch (e) {}


    }



    _irParaCenaFinal() {
        if (this._transicaoFinalIniciada) return;
        this._transicaoFinalIniciada = true;

        this._fadeSceneSounds(0, 700, true);

        if (this.scene.isActive("UIScene")) this.scene.stop("UIScene");
        if (this.scene.isActive("HUDScene")) this.scene.stop("HUDScene");

        let hud = obterHudIframeFase2();
        if (hud) hud.style.display = "none";

        const iniciar = () => {
            try {
                if (this.scene && typeof this.scene.start === "function") {
                    this.scene.start("CenaFinal");
                    return;
                }
            } catch (e) {}
            if (typeof game !== "undefined" && game.scene) {
                game.scene.start("CenaFinal");
            }
        };

        // Não usar this.time: ele fica pausado enquanto o inventário está aberto.
        if (typeof setTimeout === "function") setTimeout(iniciar, 700);
        else iniciar();
    }

    _bossFinalizou() {
        if (!this.boss || !this.boss.isDead || this._phase3Started) return false;
        this._phase3Started = true;
        this._irParaCenaFinal();
        return true;
    }

    _fadeSceneSounds(targetVolume, durationMs, onlyPlaying = false) {
        if (!this.sound || !this.time || !Array.isArray(this.sound.sounds)) return;

        const sounds = this.sound.sounds
            .filter(sound => {
                if (!sound || sound.destroyed || sound.pendingRemove) return false;
                if (!onlyPlaying) return true;
                try { return !!sound.isPlaying; } catch (e) { return false; }
            })
            .map(sound => {
                try {
                    const startVolume = Number.isFinite(sound.volume) ? sound.volume : targetVolume;
                    return { sound, startVolume };
                } catch (e) {
                    return null;
                }
            })
            .filter(Boolean);

        if (!sounds.length) return;

        const steps = Math.max(1, Math.ceil(durationMs / 50));
        let currentStep = 0;

        this.time.addEvent({
            delay: Math.max(1, durationMs / steps),
            repeat: steps - 1,
            callback: () => {
                currentStep += 1;
                const t = Math.min(1, currentStep / steps);

                sounds.forEach(entry => {
                    const sound = entry.sound;
                    if (!sound || sound.destroyed || sound.pendingRemove) return;

                    const volume = entry.startVolume + (targetVolume - entry.startVolume) * t;
                    try {
                        if (typeof sound.setVolume === "function") {
                            sound.setVolume(volume);
                        } else {
                            sound.volume = volume;
                        }
                    } catch (e) {}
                });
            }
        });
    }

    _atualizarPausaInventario() {
        if (inventoryOpen) {
            if (!this._inventarioPausouFisica) {
                this._inventarioPausouFisica = true;
                this.physics.pause();
                if (this.time) this.time.paused = true;
            }
            if (player && player.body) {
                player.body.setVelocityX(0);
            }
            return true;
        }

        if (this._inventarioPausouFisica) {
            this._inventarioPausouFisica = false;
            if (this.time) this.time.paused = false;
            if (!gamePaused) {
                this.physics.resume();
            }
        }

        return false;
    }

    update() {
        if (typeof atualizarFpsCounter === 'function') atualizarFpsCounter();

        // A vitória precisa ser detectada antes das travas de pausa/inventário:
        // no celular o relógio da cena pode estar pausado e a transição nunca acontecia.
        if (this._bossFinalizou()) return;

        if (!gamePaused && Phaser.Input.Keyboard.JustDown(inventoryKey)) {
            if (inventoryOpen) {
                fecharInventario();
            } else {
                abrirInventario();
            }
        }

        if (this._atualizarPausaInventario()) {
            return;
        }

        if (Phaser.Input.Keyboard.JustDown(escKey)) {
            togglePauseMenu();
        }

        if (gamePaused) {
            if (typeof updatePauseMenuPosition === "function" && pauseMenu) {
                updatePauseMenuPosition(this);
            }
            if (typeof handlePauseInput === "function") handlePauseInput(this);
            if (player && player.body) {
                player.body.setVelocityX(0);
            }
            return;
        }

            // ── Loucura: fade out do sussurro ───────────────────────
    try {
        if (window.__loucaSussuroAudio && window.__loucaSussuroStopAtMs) {
            const a = window.__loucaSussuroAudio;
            const nowMs = Date.now();

            if (window.__loucaSussuroFadeOutAtMs && nowMs >= window.__loucaSussuroFadeOutAtMs) {
                if (!window.__loucaSussuroDidFadeOut) {
                    window.__loucaSussuroDidFadeOut = true;
                    const steps = 16;
                    const startVol = Math.max(0.0001, a.volume || 0.0001);
                    for (let i = 0; i <= steps; i++) {
                        const t = i / steps;
                        const vol = startVol * (1 - t);
                        setTimeout(() => {
                            try { a.volume = Math.max(0.0001, vol); } catch (e) {}
                        }, 12 + i * 18);
                    }
                }
            }

            if (nowMs >= window.__loucaSussuroStopAtMs) {
                if (!a.paused) a.pause();
                window.__loucaSussuroStopAtMs = 0;
                window.__loucaSussuroFadeOutAtMs = 0;
                window.__loucaSussuroDidFadeOut = false;
            }
        }
    } catch (e) {}

    // ── Loucura: update do sistema ───────────────────────────
    try {
        if (window.loucuraSystem && typeof window.loucuraSystem.update === "function") {
            window.loucuraSystem.update(game.loop.delta / 1000);
        }
    } catch (e) {}

    // ── Loucura: voicesText seguindo o player ────────────────
        try {
        if (voicesText && voicesText.scene === this) {
            const nowMs = Date.now();

            if (voicesText.visible && voicesText.text !== this._fase2LastVoiceText) {
                this._fase2LastVoiceText = voicesText.text;
                this._fase2VoiceHideAt = nowMs + 3500;
            }

            if (voicesText.visible && player) {
                voicesText.setPosition(
                    Math.round(player.x),
                    Math.round(player.y - 95)
                );

                voicesText.setDepth(9999);
            }

            if (voicesText.visible && this._fase2VoiceHideAt && nowMs >= this._fase2VoiceHideAt) {
                voicesText.setVisible(false);
                this._fase2VoiceHideAt = 0;
            }
        }
    } catch (e) {}


    try {
        if (window.loucuraSystem && typeof window.loucuraSystem.getPercent === "function") {
            if (typeof Fase2Scene._lastLoucuraSync === 'undefined') Fase2Scene._lastLoucuraSync = -1;
            const lp = window.loucuraSystem.getPercent();
            if (Math.round(lp) !== Fase2Scene._lastLoucuraSync) {
                Fase2Scene._lastLoucuraSync = Math.round(lp);
                const hudFrame = obterHudIframeFase2();
                if (hudFrame && hudFrame.contentWindow && typeof hudFrame.contentWindow.atualizarLoucura === "function") {
                    hudFrame.contentWindow.atualizarLoucura(lp);
                }
            }
        }
    } catch (e) {}

    // ── Tecla E tratada no início do update ─────────────────
    // Pausa a física antes do boss agir enquanto o inventário estiver aberto.

        // ── Teclas 1/2/3 — Selecionar item na mão ──────────────
        // Mesmo padrão da Fase 1 (main.js linhas 691-701)
        if (Phaser.Input.Keyboard.JustDown(slotKeys.espada)) {
            selectHandItem("espada");
        }
        if (Phaser.Input.Keyboard.JustDown(slotKeys.aguaBenta)) {
            selectHandItem("agua_benta");
        }
        if (Phaser.Input.Keyboard.JustDown(slotKeys.cruz)) {
            selectHandItem("cruz");
        }

        if (!gamePaused) {
            updateEnemies();
            if (typeof updateSoulOrbs === 'function') {
                updateSoulOrbs(this, game.loop.delta);
            }
        }

        // ── Verificação de existência do player ────────────────
        if (!player) return;
        if (this.jogadorMorto) return;

        let isMoving = cursors.left.isDown || cursors.right.isDown || cursors.arrowLeft.isDown || cursors.arrowRight.isDown;
        let wantsToRun = shiftKey.isDown;
        let canRun = wantsToRun && isMoving && stamina > 0 && !isExhausted;
        let speed = canRun ? 320 : 180;

        if (!isDodging) player.body.setVelocityX(0);

        let movingLeft = cursors.left.isDown || cursors.arrowLeft.isDown;
        let movingRight = cursors.right.isDown || cursors.arrowRight.isDown;

        if (isDefesaRelease) {
            // Durante o release da defesa: só trava, não mexe nada
        } else if (isDodging) {
            if (movingLeft) { player.setFlipX(true); playerDirection = -1; }
            else if (movingRight) { player.setFlipX(false); playerDirection = 1; }
        } else if (isDefending) {
            if (player.body.blocked.down) {
                if (player.anims.currentAnim?.key !== "defesa_hold") player.play("defesa_hold", true);
            }
            // Safety: se a tecla/botão não está mais pressionado, cancela defesa
            const teclaDefesa = this.teclaDefesa ||
                (this.teclaDefesa = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.L));
            if (!teclaDefesa.isDown && !this.input.activePointer.rightButtonDown()) {
                isDefending = false;
            }
        } else if (!playerIsAttacking) {
            if (movingLeft) {
                player.body.setVelocityX(-speed);
                player.setFlipX(true);
                playerDirection = -1;
            } else if (movingRight) {
                player.body.setVelocityX(speed);
                player.setFlipX(false);
                playerDirection = 1;
            } else {
                player.body.setVelocityX(0);
            }
        }

        let running = !playerIsAttacking && canRun && (movingLeft || movingRight);


        // ── Sistema de stamina (reutiliza igual fase 1 / HUD / save) ──
        let delta = game.loop.delta / 1000;
        if (isDefending) {
            stamina = Math.max(0, stamina - BLOCK_STAMINA_COST * delta);
            if (stamina === 0) {
                isDefending = false;
                isExhausted = true;
            }
        } else if (isDefesaRelease) {
            stamina = Math.min(maxStamina, stamina + staminaRegen * delta);
            if (isExhausted && stamina >= exhaustedThreshold) isExhausted = false;
        } else if (canRun) {
            stamina = Math.max(0, stamina - staminaDrain * delta);
            if (stamina === 0) isExhausted = true;
        } else {
            stamina = Math.min(maxStamina, stamina + staminaRegen * delta);
            if (isExhausted && stamina >= exhaustedThreshold) isExhausted = false;
        }

        // ── Som de passos ─────────────────────────────────────
        let estaAndandoNoChao = !playerIsAttacking && (movingLeft || movingRight) && player.body.blocked.down;
        let intervaloPasso = running ? PASSO_INTERVALO_CORRENDO : PASSO_INTERVALO_ANDANDO;
        atualizarSomDePasso(this, estaAndandoNoChao, intervaloPasso, delta);

        // ── FX de poeira ao correr ─────────────────────────────
        if (typeof FXSystem !== 'undefined' && canRun && estaAndandoNoChao) {
            FXSystem.updateDust(player, delta, true, true);
        }

        try {
            let hudFrame = obterHudIframeFase2();
            if (hudFrame && hudFrame.contentWindow && hudFrame.contentWindow.atualizarStamina) {
                if (typeof Fase2Scene._lastHudStamina === 'undefined') Fase2Scene._lastHudStamina = -1;
                if (Math.round(stamina) !== Fase2Scene._lastHudStamina) {
                    Fase2Scene._lastHudStamina = Math.round(stamina);
                    hudFrame.contentWindow.atualizarStamina(stamina);
                }
            }
        } catch(e) {}

        if (playerIsAttacking) {
            if (movingLeft) { player.setFlipX(true); playerDirection = -1; }
            else if (movingRight) { player.setFlipX(false); playerDirection = 1; }
        }

        verificarFuria(this);

        if (!playerIsAttacking && !isMoving && !isDefending && !isDefesaRelease && player.anims.currentAnim?.key !== "jogar_agua_benta") {
            if (player.body.blocked.down) {
                if (player.anims.currentAnim?.key !== "idle") {
                    player.play("idle", true);
                }
            }
        } else if (!playerIsAttacking && !isDefending && !isDefesaRelease && player.anims.currentAnim?.key !== "jogar_agua_benta") {
            if (player.body.blocked.down) {
                if (running) {
                    if (player.anims.currentAnim?.key !== "run") player.play("run", true);
                } else {
                    if (player.anims.currentAnim?.key !== "walk") player.play("walk", true);
                }
            }
        }

        if (!playerIsAttacking && !isDodging && !isDefending && !player.body.blocked.down) {
            const velY = player.body.velocity.y;
            if (jumpCount === 2) {
                if (velY < 0) {
                    if (player.anims.currentAnim?.key !== "jump2_subindo") player.play("jump2_subindo");
                } else {
                    if (player.anims.currentAnim?.key !== "jump2_caindo") player.play("jump2_caindo");
                }
            } else {
                if (velY < 0) {
                    if (player.anims.currentAnim?.key !== "jump_subindo") player.play("jump_subindo");
                } else {
                    if (player.anims.currentAnim?.key !== "jump_caindo") player.play("jump_caindo");
                }
            }
        }

        if (player.body.blocked.down) {
            jumpCount = 0;
        }

        if (
            ((Phaser.Input.Keyboard.JustDown(cursors.up) || Phaser.Input.Keyboard.JustDown(cursors.arrowUp)) ||
            Phaser.Input.Keyboard.JustDown(jumpKey)) &&
            jumpCount < maxJumps
        ) {
            player.body.setVelocityY(-500);
            jumpCount++;

            if (jumpCount === 2) {
                stamina = Math.max(0, stamina - 20);
                if (stamina === 0) isExhausted = true;
            }
        }

        if (typeof LightingSystem !== "undefined") {
            LightingSystem.update(this, game.loop.delta);
        }

        if (typeof atualizarFilmGrain === "function") atualizarFilmGrain();
        if (typeof atualizarMotionBlurPlayer === "function") atualizarMotionBlurPlayer();

        if (this.fundo) this.fundo.tilePositionX = this.cameras.main.scrollX * 0.15;

        // ── Update do Boss ──────────────────────────────────────────
        if (this.boss && !this.boss.isDead) {
            this.boss.update();
        }
    } // Fecha o método update

    redimensionar(largura, altura) {
        this.cameras.main.setViewport(0, 0, largura, altura);
        if (typeof configurarLimitesCamera === "function") {
            configurarLimitesCamera(this.cameras.main, this.worldWidth, this.worldHeight);
        } else {
            this.cameras.main.setBounds(0, 0, this.worldWidth, Math.max(this.worldHeight, this.cameras.main.height || 720));
        }

        if (this.fundo) this.fundo.setSize(largura, altura);
        if (typeof redimensionarFilmGrain === "function") redimensionarFilmGrain(largura, altura);
        if (typeof updateHandHudPosition === "function") updateHandHudPosition(largura, altura);
        if (typeof resizeVignette === "function") resizeVignette(largura, altura);
        if (typeof updatePauseMenuPosition === "function" && typeof pauseMenu !== "undefined" && pauseMenu) {
            updatePauseMenuPosition(this);
        }
    }
} // Fecha a classe Fase2Scene

if (typeof window !== "undefined") {
    window.Fase2Scene = Fase2Scene;
}
