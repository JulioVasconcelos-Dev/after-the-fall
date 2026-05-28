// ============================================================
// CASA SCENE — Fase inicial: quarto do jogador
// ============================================================
class CasaScene extends Phaser.Scene {

    constructor() {
        super({ key: "CasaScene" });
    }

    preload() {
        this.load.image("espada_item", "../assets/sprites/espada.png");
        this.load.image("casa_fundo", "../assets/maps/casa_fundo.jpg");
    }

    create() {
        const W = this.scale.width;
        const H = this.scale.height;
        this.W = W;
        this.H = H;

        this.cameras.main.setBounds(0, 0, W, H);
        this.cameras.main.setBackgroundColor("#1a0a05");

        if (this.textures.exists("casa_fundo")) {
            this.fundoImg = this.add.image(W / 2, H / 2, "casa_fundo")
                .setDepth(-2);

            // Escala proporcional — cobre a tela sem distorcer
            let escalaX = W / this.fundoImg.width;
            let escalaY = H / this.fundoImg.height;
            let escala = Math.max(escalaX, escalaY); // usa o maior para cobrir tudo
            this.fundoImg.setScale(escala);
        }

        this.cameras.main.fadeIn(600, 0, 0, 0);

        this.criarCenario(W, H);

        this.player = this.add.rectangle(W * 0.2, H - 240, 160, 120, 0xffffff);
        this.player.setOrigin(0.5, 0.5);
        this.physics.add.existing(this.player);
        this.player.body.setSize(160, 120);
        this.player.body.setOffset(0, 0);
        this.player.body.setCollideWorldBounds(true);
        this.player.body.setGravityY(600);
        this.physics.world.setBounds(0, 0, W, H);
        this.physics.world.gravity.y = 800;

        this.physics.add.collider(this.player, this.paredes);

        this.criarEspada(W, H);
        this.criarZonaSaida(W, H);

        this.cursors = this.input.keyboard.addKeys({
            left:  Phaser.Input.Keyboard.KeyCodes.A,
            right: Phaser.Input.Keyboard.KeyCodes.D,
            up:    Phaser.Input.Keyboard.KeyCodes.W,
            jump:  Phaser.Input.Keyboard.KeyCodes.SPACE
        });

        this.teclaF = this.input.keyboard.addKey(
            Phaser.Input.Keyboard.KeyCodes.F
        );

        InteracaoManager.limpar();

        this.textoPrompt = this.add.text(0, 0, "[ F ] Interagir", {
            fontSize: "16px",
            fill: "#ffcc66",
            backgroundColor: "#000000cc",
            padding: { x: 8, y: 4 }
        })
        .setDepth(100)
        .setVisible(false);

        this.textoMensagem = this.add.text(W / 2, H / 2 - 60, "", {
            fontSize: "18px",
            fill: "#ffcc66",
            backgroundColor: "#000000cc",
            padding: { x: 12, y: 8 },
            align: "center"
        }).setOrigin(0.5).setDepth(200).setVisible(false);
    }

    criarCenario(W, H) {
        this.paredes = this.physics.add.staticGroup();

        const e = 30;

        let chao = this.add.rectangle(W / 2, H - 120, W + 200, e, 0x3a2010, 0);
        this.physics.add.existing(chao, true);
        this.paredes.add(chao);

        let esq = this.add.rectangle(e / 2, H / 2, e, H + 200, 0x2a1508, 0);
        this.physics.add.existing(esq, true);
        this.paredes.add(esq);

        let dir = this.add.rectangle(W - e / 2, H / 2, e, H + 200, 0x2a1508, 0);
        this.physics.add.existing(dir, true);
        this.paredes.add(dir);

        let teto = this.add.rectangle(W / 2, e / 2, W + 200, e, 0x2a1508, 0);
        this.physics.add.existing(teto, true);
        this.paredes.add(teto);
    }

    criarEspada(W, H) {
        const baseY = H - 220;

        this.espada = this.add.image(W * 0.4, baseY, "espada_item");
        this.espada.setDisplaySize(180, 180);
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
        this.zonaSaidaX = W - 60;
        this.zonaSaidaY = H - 80;

        this.add.text(W - 45, H - 120, "SAÍDA →", {
            fontSize: "13px",
            fill: "#886644"
        }).setOrigin(0.5).setDepth(5);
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
            this.player.body.setVelocityX(-200);
        } else if (this.cursors.right.isDown) {
            this.player.body.setVelocityX(200);
        }

        if (
            Phaser.Input.Keyboard.JustDown(this.cursors.up) ||
            Phaser.Input.Keyboard.JustDown(this.cursors.jump)
        ) {
            if (this.player.body.blocked.down) {
                this.player.body.setVelocityY(-550);
            }
        }

        this.objetoProximo = null;

        if (this.espada) {
            let d = Phaser.Math.Distance.Between(
                this.player.x, this.player.y,
                this.espada.x, this.espada.y
            );
            if (d < 90) this.objetoProximo = "espada";
        }

        if (this.player.x > this.zonaSaidaX - 60) {
            this.objetoProximo = "saida";
        }

        if (this.objetoProximo === "espada" && this.espada) {
            this.textoPrompt.setPosition(this.espada.x - 60, this.espada.y - 120);
            this.textoPrompt.setText("[ F ] Interagir");
            this.textoPrompt.setVisible(true);
        } else if (this.objetoProximo === "saida") {
            this.textoPrompt.setPosition(this.W - 180, this.H / 2);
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