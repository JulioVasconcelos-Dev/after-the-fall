class Fase2Scene extends Phaser.Scene {
    constructor() {
        super({ key: "Fase2Scene" });
    }

    create() {
        gamePaused = false;

        let hud = document.getElementById("hud-jogo");
        if (hud) hud.style.display = "block";

        this.worldWidth = 9000;
        this.worldHeight = 720;

        this.physics.world.gravity.y = 1000;
        this.physics.world.setBounds(0, 0, this.worldWidth, this.worldHeight);

        this.fundo = this.add.tileSprite(0, 0, this.scale.width, this.scale.height, "fase2_fundo");
        this.fundo.setOrigin(0, 0).setScrollFactor(0).setDepth(-50);

        this.frente = this.add.tileSprite(0, 0, this.scale.width, this.scale.height, "fase2_frente");
        this.frente.setOrigin(0, 0).setScrollFactor(0).setDepth(60);

        ground = this.add.rectangle(this.worldWidth / 2, 680, this.worldWidth, 80, 0xffffff, 0);
        this.physics.add.existing(ground, true);

        player = this.physics.add.sprite(300, 560, "player_idle", 0);
        player.setDepth(10);
        player.setScale(2);
        player.body.setSize(40, 72);
        player.body.setOffset(20, 8);
        player.body.setAllowGravity(true);
        player.body.setCollideWorldBounds(true);
        player.play("idle");

        this.physics.add.collider(player, ground);

        enemies = this.physics.add.group();
        itemsGroup = this.physics.add.staticGroup();
        chestsGroup = this.physics.add.staticGroup();

        this.physics.add.collider(enemies, ground);

        this.cameras.main.startFollow(player, false);
        this.cameras.main.setDeadzone(300, 200);
        this.cameras.main.setBounds(0, 0, this.worldWidth, this.worldHeight);
        this.cameras.main.roundPixels = true;
        this.cameras.main.followOffset.set(-50, 30);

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

        slotKeys = this.input.keyboard.addKeys({
            espada: Phaser.Input.Keyboard.KeyCodes.ONE,
            aguaBenta: Phaser.Input.Keyboard.KeyCodes.TWO,
            cruz: Phaser.Input.Keyboard.KeyCodes.THREE
        });

        if (typeof invDOM !== "undefined" && invDOM) {
            inventoryKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E);
        } else {
            criarInventario(this);
        }

        itemPromptText = this.add.text(0, 0, "[ F ] Interagir", {
            fontSize: "16px",
            fill: "#ffffff",
            backgroundColor: "#000000",
            padding: { x: 8, y: 4 }
        }).setDepth(200).setVisible(false);

        attackBox = this.add.rectangle(0, 0, 150, 55, 0xffcc66, 0.35);
        attackBox.setVisible(false).setDepth(50);

        let cena = this;
        this.input.on("pointerdown", function() {
            useSelectedHandItem(cena);
        });

        createHandHud(this);
        updateSelectedItemText();
        createPauseMenu(this);
        createVignette(this);

        if (typeof SaveManager !== "undefined") {
            SaveManager.aplicarEstadoPendente();
        }

        this.scale.on("resize", function(gameSize) {
            this.redimensionar(gameSize.width, gameSize.height);
        }, this);

        this.redimensionar(this.scale.width, this.scale.height);

        this.time.addEvent({
            delay: 2000,
            loop: true,
            callback: function() {
                if (typeof SaveManager !== "undefined") {
                    SaveManager.salvarAuto();
                }
            }
        });
    }

    redimensionar(largura, altura) {
        this.cameras.main.setViewport(0, 0, largura, altura);
        this.cameras.main.setBounds(0, 0, this.worldWidth, this.worldHeight);

        if (this.fundo) this.fundo.setSize(largura, altura);
        if (this.frente) this.frente.setSize(largura, altura);

        updateHandHudPosition(largura, altura);
        resizeVignette(largura, altura);

        if (pauseMenu) updatePauseMenuPosition(this);
    }

    update() {
        if (gamePaused) {
            updatePauseMenuPosition(this);
            player.body.setVelocityX(0);
            return;
        }

        if (Phaser.Input.Keyboard.JustDown(escKey)) togglePauseMenu();

        if (Phaser.Input.Keyboard.JustDown(inventoryKey)) {
            if (inventoryOpen) fecharInventario();
            else abrirInventario();
        }

        if (Phaser.Input.Keyboard.JustDown(slotKeys.espada)) selectHandItem("espada");
        if (Phaser.Input.Keyboard.JustDown(slotKeys.aguaBenta)) selectHandItem("agua_benta");
        if (Phaser.Input.Keyboard.JustDown(slotKeys.cruz)) selectHandItem("cruz");

        let camX = this.cameras.main.scrollX;
        let camY = this.cameras.main.scrollY;

        this.fundo.tilePositionX = Math.round(camX * 0.18);
        this.fundo.tilePositionY = Math.round(camY * 0.08);

        this.frente.tilePositionX = Math.round(camX * 1.25);
        this.frente.tilePositionY = Math.round(camY * 1.05);

        updateEnemies();

        let delta = game.loop.delta / 1000;
        let wantsToRun = shiftKey.isDown;
        let isMoving = cursors.left.isDown || cursors.right.isDown;
        let canRun = wantsToRun && isMoving && stamina > 0 && !isExhausted;
        let speed = canRun ? 320 : 200;

        player.body.setVelocityX(0);

        if (cursors.left.isDown) {
            player.body.setVelocityX(-speed);
            player.setFlipX(true);
            playerDirection = -1;
            player.play(canRun ? "run" : "walk", true);
        } else if (cursors.right.isDown) {
            player.body.setVelocityX(speed);
            player.setFlipX(false);
            playerDirection = 1;
            player.play(canRun ? "run" : "walk", true);
        } else {
            player.play("idle", true);
        }

        if (canRun) {
            stamina = Math.max(0, stamina - staminaDrain * delta);
            if (stamina === 0) isExhausted = true;
        } else {
            stamina = Math.min(maxStamina, stamina + staminaRegen * delta);
            if (isExhausted && stamina >= exhaustedThreshold) isExhausted = false;
        }

        if (player.body.blocked.down) jumpCount = 0;

        if (
            (Phaser.Input.Keyboard.JustDown(cursors.up) ||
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

        let hudFrame = document.getElementById("hud-jogo");

        if (hudFrame && hudFrame.contentWindow) {
            if (hudFrame.contentWindow.atualizarVida) {
                hudFrame.contentWindow.atualizarVida(playerHealth);
            }

            if (hudFrame.contentWindow.atualizarStamina) {
                hudFrame.contentWindow.atualizarStamina(stamina);
            }
        }
    }
}