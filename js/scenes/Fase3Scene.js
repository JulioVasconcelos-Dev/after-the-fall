class Fase3Scene extends Phaser.Scene {
    constructor() {
        super({ key: "Fase3Scene" });
    }

    preload() {
        // Reutiliza sprites do player já existentes (fase2 “_novo”)
        this.load.spritesheet("player_idle_novo", "../assets/sprites/player/idle.png", {
            frameWidth: 80,
            frameHeight: 80
        });
        this.load.spritesheet("player_walk_novo", "../assets/sprites/player/walk.png", {
            frameWidth: 80,
            frameHeight: 80
        });
        this.load.spritesheet("player_run_novo", "../assets/sprites/player/run.png", {
            frameWidth: 80,
            frameHeight: 80
        });
        this.load.spritesheet("player_defesa", "../assets/sprites/player/defesa.png", {
            frameWidth: 80,
            frameHeight: 80
        });
    }

    create() {
        gamePaused = false;

        this.cameras.main.fadeIn(800, 0, 0, 0);

        let hud = document.getElementById("hud-jogo");
        if (hud) hud.style.display = "block";

        // Dimensão simples (mesma altura das fases atuais)
        this.worldWidth = 3000;
        this.worldHeight = 720;

        this.physics.world.gravity.y = 1000;
        this.physics.world.setBounds(0, 0, this.worldWidth, this.worldHeight);

        // Chão
        // Centro em Y=680, altura 80 → top do chão em Y=640 (mesmo padrão das fases)
        ground = this.add.rectangle(this.worldWidth / 2, 680, this.worldWidth, 80, 0xffffff, 0);
        this.physics.add.existing(ground, true);

        // Player (reaproveita sprite/anims do padrão “_novo”)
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

        player = this.physics.add.sprite(300, 560, "player_idle_novo", 0);
        player.setDepth(10);
        player.setScale(2);
        player.body.setSize(40, 72);
        player.body.setOffset(20, 8);
        player.body.setAllowGravity(true);
        player.body.setCollideWorldBounds(true);

        playerDirection = 1;
        player.play("idle");
        if (typeof criarFpsCounter === 'function') criarFpsCounter(this);

        this.physics.add.collider(player, ground);

        // Grupos (mantém consistência com playerAttack e sistemas globais)
        enemies = this.physics.add.group();
        itemsGroup = this.physics.add.staticGroup();
        chestsGroup = this.physics.add.staticGroup();

        this.physics.add.collider(enemies, ground);

        // Câmera (mesma regra de enquadramento da Fase 1 e da Fase 2)
        if (typeof configurarCameraDeMundo === "function") {
            configurarCameraDeMundo(this, player, this.worldWidth, this.worldHeight, { arredondar: true });
        } else {
            this.cameras.main.setBounds(0, 0, this.worldWidth, Math.max(this.worldHeight, this.cameras.main.height || 720));
            this.cameras.main.startFollow(player, true);
            this.cameras.main.setDeadzone(300, 200);
            this.cameras.main.followOffset.set(-50, 0);
        }

        // Teclado
        cursors = this.input.keyboard.addKeys({
            up: Phaser.Input.Keyboard.KeyCodes.W,
            left: Phaser.Input.Keyboard.KeyCodes.A,
            down: Phaser.Input.Keyboard.KeyCodes.S,
            right: Phaser.Input.Keyboard.KeyCodes.D
        });

        jumpKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
        shiftKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT);
        interactKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.F);
        escKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);

        let teclaL = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.L);
        teclaL.on("down", () => {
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
        teclaL.on("up", () => {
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

        this.input.on("wheel", function (pointer, currentlyOver, deltaX, deltaY, deltaZ) {
            if (gamePaused || inventoryOpen) return;
            if (pointer && pointer.event && typeof pointer.event.preventDefault === "function") {
                pointer.event.preventDefault();
            }
            cycleSelectedHandItem(deltaY);
        }, this);

        slotKeys = this.input.keyboard.addKeys({
            espada: Phaser.Input.Keyboard.KeyCodes.ONE,
            aguaBenta: Phaser.Input.Keyboard.KeyCodes.TWO,
            cruz: Phaser.Input.Keyboard.KeyCodes.THREE
        });

        inventoryKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E);

        // Sistemas/Dom (quando existirem no escopo global)
        if (typeof criarInventario === "function") {
            criarInventario(this);

            // Sincroniza visual do inventário após o DOM existir
            // (necessário na Fase 3 para refletir upgrades vindos do SaveManager)
            if (typeof atualizarPainelArma === "function") {
                atualizarPainelArma();
            }
            if (typeof atualizarPainelAtributos === "function") {
                atualizarPainelAtributos();
            }
        }

        itemPromptText = this.add.text(0, 0, ((typeof textoInteracaoLongoMobile === "function") ? textoInteracaoLongoMobile() : "[ F ]") + " Interagir", {
            fontSize: "18px",
            fill: "#ffffff",
            backgroundColor: "#000000",
            padding: { x: 8, y: 4 }
        }).setDepth(200).setVisible(false);

        attackBox = this.add.rectangle(0, 0, 150, 55, 0xffcc66, 0.35);
        attackBox.setVisible(false).setDepth(50);

        this.input.on("pointerdown", function (pointer) {
            if (pointer.button === 2) return;
            if (this.jogadorMorto || gamePaused || inventoryOpen) return;
            if (pointer && pointer.wasTouch && typeof MobileSupport !== 'undefined' && MobileSupport.detectar && MobileSupport.detectar()) return;
            useSelectedHandItem(this);
        }, this);

        if (typeof createHandHud === "function") createHandHud(this);
        if (typeof updateSelectedItemText === "function") updateSelectedItemText();
        if (typeof createPauseMenu === "function") createPauseMenu(this);
        if (typeof createVignette === "function") createVignette(this);

        if (typeof LightingSystem !== "undefined") {
            LightingSystem.init(this);
            registrarIluminacaoCena(this);
        }

        if (typeof criarDebug === "function" && !debugDOM) {
            criarDebug(this);
        }

        if (typeof SaveManager !== "undefined") {
            SaveManager.aplicarEstadoPendente();
        }

        this.scale.on("resize", function () {
            this.redimensionar(this.scale.width, this.scale.height);
        }, this);

        try {
            this.redimensionar(this.scale.width, this.scale.height);
        } catch (e) {}

        // Auto-save (mesmo padrão de Fase2)
        this.time.addEvent({
            delay: 2000,
            loop: true,
            callback: function () {
                if (typeof SaveManager !== "undefined") SaveManager.salvarAuto();
            }
        });

        // Reset controle
        jumpCount = 0;
    }

    update() {
        if (typeof atualizarFpsCounter === 'function') atualizarFpsCounter();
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

        if (Phaser.Input.Keyboard.JustDown(inventoryKey)) {
            if (inventoryOpen) fecharInventario();
            else abrirInventario();
        }

        if (Phaser.Input.Keyboard.JustDown(escKey)) {
            togglePauseMenu();
        }

        if (Phaser.Input.Keyboard.JustDown(slotKeys.espada)) selectHandItem("espada");
        if (Phaser.Input.Keyboard.JustDown(slotKeys.aguaBenta)) selectHandItem("agua_benta");
        if (Phaser.Input.Keyboard.JustDown(slotKeys.cruz)) selectHandItem("cruz");

        if (!player) return;

        let isMoving = cursors.left.isDown || cursors.right.isDown;
        let wantsToRun = shiftKey.isDown;
        let canRun = wantsToRun && isMoving && stamina > 0 && !isExhausted;
        let speed = canRun ? 320 : 180;

        player.body.setVelocityX(0);

        let movingLeft = cursors.left.isDown;
        let movingRight = cursors.right.isDown;

        if (isDefesaRelease) {
            // Durante o release da defesa: só trava, não mexe nada
        } else if (isDefending) {
            if (player.body.blocked.down) {
                if (player.anims.currentAnim?.key !== "defesa_hold") player.play("defesa_hold", true);
            }
            // Safety: se a tecla/botão não está mais pressionado, cancela defesa
            if (!this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.L).isDown && !this.input.activePointer.rightButtonDown()) {
                isDefending = false;
            }
        } else if (movingLeft) {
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

        let running = canRun && (movingLeft || movingRight);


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
            // Reaproveita o mesmo sistema de stamina do CenaJogo/Fase2
            stamina = Math.max(0, stamina - staminaDrain * delta);
            if (stamina === 0) isExhausted = true;
        } else {
            stamina = Math.min(maxStamina, stamina + staminaRegen * delta);
            if (isExhausted && stamina >= exhaustedThreshold) isExhausted = false;
        }

        // HUD stamina (DOM iframe)
        try {
            let hudFrame = document.getElementById("hud-jogo");
            if (hudFrame && hudFrame.contentWindow && hudFrame.contentWindow.atualizarStamina) {
                hudFrame.contentWindow.atualizarStamina(stamina);
            }
        } catch (e) {}

        if (!isMoving) {
            if (player.anims.currentAnim?.key !== "idle") {
                player.play("idle", true);
            }
        } else {
            if (running) {
                if (player.anims.currentAnim?.key !== "run") {
                    player.play("run", true);
                }
            } else {
                if (player.anims.currentAnim?.key !== "walk") {
                    player.play("walk", true);
                }
            }
        }

        if (player.body.blocked.down) {
            jumpCount = 0;
        }

        if (
            (Phaser.Input.Keyboard.JustDown(cursors.up) || Phaser.Input.Keyboard.JustDown(jumpKey)) &&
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
    }

    redimensionar(largura, altura) {
        this.cameras.main.setViewport(0, 0, largura, altura);
        if (typeof configurarLimitesCamera === "function") {
            configurarLimitesCamera(this.cameras.main, this.worldWidth, this.worldHeight);
        } else {
            this.cameras.main.setBounds(0, 0, this.worldWidth, Math.max(this.worldHeight, this.cameras.main.height || 720));
        }
        if (typeof updateHandHudPosition === "function") updateHandHudPosition(largura, altura);
        if (typeof resizeVignette === "function") resizeVignette(largura, altura);
        if (typeof updatePauseMenuPosition === "function" && typeof pauseMenu !== "undefined" && pauseMenu) {
            updatePauseMenuPosition(this);
        }
    }
}

// Garante que o símbolo exista no escopo global (navegador sem módulos)
if (typeof window !== "undefined") {
    window.Fase3Scene = Fase3Scene;
}
