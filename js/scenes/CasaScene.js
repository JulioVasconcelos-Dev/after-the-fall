class CasaScene extends Phaser.Scene {

    constructor() {
        super({ key: "CasaScene" });
    }

    preload() {
        this.load.image("espada_item", "../assets/sprites/espada.png");
        this.load.image("casa_fundo", "../assets/maps/casa_fundo.png");
    }

    create() {
        if (this.scene.isActive("CenaJogo")) {
            this.scene.stop("CenaJogo");
        }

        const W = this.scale.width;
        const H = this.scale.height;
        this.W = W;
        this.H = H;
        this.chaoY = H * 0.88;

        this.cameras.main.setBounds(0, 0, W, H);
        this.cameras.main.setBackgroundColor("#1a0a05");

        if (this.textures.exists("casa_fundo")) {
            this.fundoImg = this.add.image(W / 2, H / 2, "casa_fundo").setDepth(-10);
            let escalaX = W / this.fundoImg.width;
            let escalaY = H / this.fundoImg.height;
            this.fundoImg.setScale(Math.max(escalaX, escalaY));
        }

        this.cameras.main.fadeIn(600, 0, 0, 0);

        this.criarCenario(W, H);

        const alturaPlayer = H * 0.18;
        const larguraPlayer = alturaPlayer * 0.45;
        this.alturaPlayer = alturaPlayer;
        this.larguraPlayer = larguraPlayer;

        this.player = this.add.rectangle(
            W * 0.15,
            this.chaoY - alturaPlayer / 2,
            larguraPlayer,
            alturaPlayer,
            0xffffff
        );
        this.player.setOrigin(0.5, 0.5);
        this.player.setDepth(10);

        this.physics.add.existing(this.player);
        this.player.body.setSize(larguraPlayer, alturaPlayer);
        this.player.body.setOffset(0, 0);
        this.player.body.setCollideWorldBounds(true);
        this.physics.world.setBounds(0, 0, W, H);
        this.physics.world.gravity.y = 800;

        this.physics.add.collider(this.player, this.paredes);

        this.criarEspada(W, H);
        this.criarZonaSaida(W, H);

        this.cursors = this.input.keyboard.addKeys({
            left: Phaser.Input.Keyboard.KeyCodes.A,
            right: Phaser.Input.Keyboard.KeyCodes.D,
            up:   Phaser.Input.Keyboard.KeyCodes.W,
            jump: Phaser.Input.Keyboard.KeyCodes.SPACE
        });

        this.teclaF = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.F);

        // Bloqueia ESC na CasaScene para não quebrar o pauseMenu do main.js
        this.input.keyboard.on("keydown-ESC", (e) => {
            e.stopPropagation();
        });

        InteracaoManager.limpar();

        this.textoPrompt = this.add.text(0, 0, "", {
            fontSize: "16px",
            fill: "#ffcc66",
            backgroundColor: "#000000cc",
            padding: { x: 8, y: 4 }
        }).setDepth(100).setVisible(false);

        this.textoMensagem = this.add.text(W / 2, H / 2 - 60, "", {
            fontSize: "18px",
            fill: "#ffcc66",
            backgroundColor: "#000000cc",
            padding: { x: 12, y: 8 },
            align: "center"
        }).setOrigin(0.5).setDepth(200).setVisible(false);

        //this.scale.once("resize", () => {
        //    this.scene.restart();
        //});
        
    }

    criarCenario(W, H) {
        this.paredes = this.physics.add.staticGroup();

        const espessura = 30;
        const chaoY = this.chaoY;

        // Chão — invisível mas com física
        let chao = this.add.rectangle(W / 2, chaoY + espessura / 2, W + 200, espessura, 0x000000, 0);
        this.physics.add.existing(chao, true);
        this.paredes.add(chao);

        // Parede esquerda
        let esq = this.add.rectangle(-espessura / 2, H / 2, espessura, H + 200, 0x000000, 0);
        this.physics.add.existing(esq, true);
        this.paredes.add(esq);

        // Parede direita
        let dir = this.add.rectangle(W + espessura / 2, H / 2, espessura, H + 200, 0x000000, 0);
        this.physics.add.existing(dir, true);
        this.paredes.add(dir);

        // Teto
        let teto = this.add.rectangle(W / 2, -espessura / 2, W + 200, espessura, 0x000000, 0);
        this.physics.add.existing(teto, true);
        this.paredes.add(teto);
    }

    criarEspada(W, H) {
        const baseY = this.chaoY - 90;

        this.espada = this.add.image(W * 0.35, baseY, "espada_item");
        this.espada.setDisplaySize(120, 120);
        this.espada.setDepth(5);
        this.espada.setOrigin(0.5, 0.5);

        this.tweens.add({
            targets: this.espada,
            y: baseY - 14,
            duration: 1200,
            yoyo: true,
            loop: -1,
            ease: "Sine.easeInOut"
        });

        this.tweens.add({
            targets: this.espada,
            alpha: 0.75,
            duration: 800,
            yoyo: true,
            loop: -1,
            ease: "Sine.easeInOut"
        });
    }

    criarZonaSaida(W, H) {
        // zonaSaidaX usa W diretamente — sem depender de variável externa
        this.zonaSaidaX = W - 30;
        this.zonaSaidaY = H / 2;

        this.add.text(W - 10, H / 2, "SAÍDA\n→", {
            fontSize: "13px",
            fill: "#886644",
            align: "right"
        }).setOrigin(1, 0.5).setDepth(5);
    }

    coletarEspada() {
        InventarioManager.espadaColetada = true;
        this.espada.destroy();
        this.espada = null;
        this.mostrarMensagem("Você obteve: A Palavra de Deus");
        this.cameras.main.flash(400, 255, 204, 0, true);
    }

    sairPelaPorta() {
        InventarioManager.hudVisivel = true;
        TransicaoManager.ir(this, "CenaJogo");
    }

    mostrarMensagem(texto) {
        this.textoMensagem.setText(texto);
        this.textoMensagem.setVisible(true);
        this.time.delayedCall(2500, () => {
            if (this.textoMensagem) this.textoMensagem.setVisible(false);
        });
    }

    update() {
        if (!this.player || !this.player.body) return;

        this.player.body.setVelocityX(0);

        if (this.cursors.left.isDown) {
            this.player.body.setVelocityX(-220);
        } else if (this.cursors.right.isDown) {
            this.player.body.setVelocityX(220);
        }

        if (
            Phaser.Input.Keyboard.JustDown(this.cursors.up) ||
            Phaser.Input.Keyboard.JustDown(this.cursors.jump)
        ) {
            if (this.player.body.blocked.down) {
                this.player.body.setVelocityY(-520);
            }
        }

        this.objetoProximo = null;

        if (this.espada) {
            let d = Phaser.Math.Distance.Between(
                this.player.x, this.player.y,
                this.espada.x, this.espada.y
            );
            if (d < 160) this.objetoProximo = "espada";
        }

        // Saída: player tocou a borda direita
        if (this.player.x + this.larguraPlayer / 2 >= this.W - 32) {
            this.objetoProximo = "saida";
        }

        // Prompt acima da espada
        if (this.objetoProximo === "espada" && this.espada) {
            this.textoPrompt.setPosition(
                this.espada.x - this.textoPrompt.width / 2,
                this.espada.y - 80
            );
            this.textoPrompt.setText("[ F ] Interagir");
            this.textoPrompt.setVisible(true);

        // Prompt na borda direita, meio da tela
        } else if (this.objetoProximo === "saida") {
            this.textoPrompt.setPosition(
                this.W - this.textoPrompt.width - 12,
                this.H / 2 - 12
            );
            this.textoPrompt.setText("[ F ] Ir para o mundo");
            this.textoPrompt.setVisible(true);

        } else {
            this.textoPrompt.setVisible(false);
        }

        if (Phaser.Input.Keyboard.JustDown(this.teclaF)) {
            if (this.objetoProximo === "espada") {
                this.coletarEspada();
            } else if (this.objetoProximo === "saida") {
                if (!InventarioManager.espadaColetada) {
                    this.mostrarMensagem("Pegue a espada primeiro.");
                } else {
                    this.sairPelaPorta();
                }
            }
        }
    }
}