const CASA_PROMPT_INTERAGIR = "F";
const CASA_MENSAGEM_Y_RATIO = 0.15;
const CASA_ESCALA_PLAYER = 5;
const CASA_PAREDE_ESQUERDA_RATIO = 0.12;
const CASA_NUVENS_ESCALA = 1.8;
const CASA_NUVENS_TINT = 0xaa8866;
const CASA_NUVENS_VENTO = 0.25;
const CASA_NUVENS_OFFSET_Y = 170;

class CasaScene extends Phaser.Scene {

    constructor() {
        super({ key: "CasaScene" });
    }

    preload() {
        this.load.image("terco_item", "../assets/sprites/terco.png");
        this.load.image("apartamento_fundo", "../assets/maps/Apartamento.png");
        this.load.image("nuvens", "../assets/maps/nuvens.png?v=10");

        this.load.spritesheet("player_idle", "../assets/sprites/player/idle.png", {
            frameWidth: 80,
            frameHeight: 80
        });

        this.load.spritesheet("player_walk", "../assets/sprites/player/walk.png", {
            frameWidth: 80,
            frameHeight: 80
        });

        this.load.spritesheet("player_run", "../assets/sprites/player/run.png", {
            frameWidth: 80,
            frameHeight: 80
        });
    }

    create() {
        if (this.scene.isActive("CenaJogo")) {
            this.scene.stop("CenaJogo");
        }

        // Ensure HUD is hidden in CasaScene
        if (window.__hudController && typeof window.__hudController.setVisible === 'function') {
            window.__hudController.setVisible(false);
        }

        const W = this.scale.width;
        const H = this.scale.height;
        this.W = W;
        this.H = H;
        this.chaoY = H * 0.88;

        this.cameras.main.setBounds(0, 0, W, H);
        this.cameras.main.setBackgroundColor("#1a0a05");

        // Detecção de renderizador problemático (Samsung Internet OU Canvas)
        const isSamsung = typeof navigator !== "undefined" &&
            navigator.userAgent && /SamsungBrowser/i.test(navigator.userAgent);
        const isCanvasRenderer = this.renderer &&
            typeof Phaser !== "undefined" && Phaser.CANVAS !== undefined &&
            this.renderer.type === Phaser.CANVAS;
        const problematic = isSamsung || isCanvasRenderer;

        // Fundo do apartamento - compatível com Canvas/Samsung
        if (this.textures.exists("apartamento_fundo")) {
            try {
                this.fundoImg = this.add.image(W / 2, H / 2, "apartamento_fundo").setDepth(-10);
                let escalaX = W / this.fundoImg.width;
                let escalaY = H / this.fundoImg.height;
                this.fundoImg.setScale(Math.max(escalaX, escalaY));
                // SEM tint no renderizador problemático
            } catch (e) {
                // Fallback: interior simples desenhado com Graphics
                this.fundoImg = this.add.graphics({ x: 0, y: 0 });
                this.fundoImg.setDepth(-10);
                // Piso
                this.fundoImg.fillStyle(0x1a100a, 1);
                this.fundoImg.fillRect(0, H * 0.6, W, H * 0.4);
                // Paredes laterais
                this.fundoImg.fillStyle(0x120a08, 1);
                this.fundoImg.fillRect(0, 0, W * 0.15, H);
                this.fundoImg.fillRect(W * 0.85, 0, W * 0.15, H);
                // Teto
                this.fundoImg.fillRect(0, 0, W, H * 0.1);
                // Janelas (retângulos mais claros sugerindo exterior)
                this.fundoImg.fillStyle(0x2a1a15, 1);
                for (let i = 0; i < 3; i++) {
                    const wx = W * 0.2 + i * W * 0.25;
                    this.fundoImg.fillRect(wx, H * 0.15, 60, 120);
                }
            }
        } else {
            // Fallback se textura não existe
            this.fundoImg = this.add.graphics({ x: 0, y: 0 });
            this.fundoImg.setDepth(-10);
            this.fundoImg.fillStyle(0x120a08, 1);
            this.fundoImg.fillRect(0, 0, W, H);
        }

        const criarCeuFallback = (scene, W, H, depth) => {
            const graphics = scene.add.graphics({ x: 0, y: 0 });
            graphics.setDepth(depth);
            graphics.setScrollFactor(0);
            const gradient = [
                { color: 0x1a1020, alpha: 1 },
                { color: 0x2d1b3d, alpha: 1 },
                { color: 0x4a2c5a, alpha: 1 },
                { color: 0x6b3f6b, alpha: 1 },
            ];
            const steps = 60;
            for (let i = 0; i < steps; i++) {
                const t = i / (steps - 1);
                const idx = t * (gradient.length - 1);
                const i0 = Math.floor(idx);
                const i1 = Math.min(i0 + 1, gradient.length - 1);
                const localT = idx - i0;
                const c0 = gradient[i0].color;
                const c1 = gradient[i1].color;
                const r = ((c0 >> 16) & 0xff) + (((c1 >> 16) & 0xff) - ((c0 >> 16) & 0xff)) * localT;
                const g = ((c0 >> 8) & 0xff) + (((c1 >> 8) & 0xff) - ((c0 >> 8) & 0xff)) * localT;
                const b = (c0 & 0xff) + (((c1 & 0xff) - (c0 & 0xff)) * localT);
                const color = (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(b);
                const y = (H / steps) * i;
                const h = H / steps + 1;
                graphics.fillStyle(color, 1);
                graphics.fillRect(0, y, W, h);
            }
            return graphics;
        };

        const useFallback = problematic || !this.textures.exists("nuvens");

        if (useFallback) {
            this.nuvens = criarCeuFallback(this, W, H, -100);
        } else {
            try {
                this.nuvens = this.add.tileSprite(0, 0, W, H, "nuvens");
                this.nuvens.setOrigin(0, 0).setScrollFactor(0).setDepth(-100);
                this.nuvens.setTileScale(CASA_NUVENS_ESCALA, CASA_NUVENS_ESCALA);
                if (!problematic) this.nuvens.setTint(CASA_NUVENS_TINT);
            } catch (e) {
                this.nuvens = criarCeuFallback(this, W, H, -100);
            }
        }

        this.cameras.main.fadeIn(600, 0, 0, 0);

        this.criarCenario(W, H);
        this.criarAnimacoesPlayer();

        this.player = this.physics.add.sprite(
        W * 0.45,
        this.chaoY,
        "player_idle",
        0
    );

        this.player.setOrigin(0.5, 0.5);
        this.player.setDepth(10);

        this.player.setScale(CASA_ESCALA_PLAYER);

        this.player.body.setSize(40, 72);
        this.player.body.setOffset(20, 8);
        let peDoPlayer = this.player.body.height * this.player.scaleY;
        this.player.y = this.chaoY - peDoPlayer / 2 - 32;
        this.player.body.setCollideWorldBounds(true);

        this.player.play("idle");
        this.physics.world.setBounds(0, 0, W, H);
        this.physics.world.gravity.y = 800;

        if (typeof criarFpsCounter === 'function') criarFpsCounter(this);

        this.physics.add.collider(this.player, this.paredes);

        this.criarEspada(W, H);
        this.criarZonaSaida(W, H);

        this.cursors = this.input.keyboard.addKeys({
            left: Phaser.Input.Keyboard.KeyCodes.A,
            right: Phaser.Input.Keyboard.KeyCodes.D,
            up:   Phaser.Input.Keyboard.KeyCodes.W,
            jump: Phaser.Input.Keyboard.KeyCodes.SPACE,

            arrowLeft: Phaser.Input.Keyboard.KeyCodes.LEFT,
            arrowRight: Phaser.Input.Keyboard.KeyCodes.RIGHT,
            arrowUp: Phaser.Input.Keyboard.KeyCodes.UP
        });

        this.teclaF = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.F);

        // Bloqueia ESC na CasaScene para não quebrar o pauseMenu do main.js
        this.input.keyboard.on("keydown-ESC", (e) => {
            e.stopPropagation();
        });

        InteracaoManager.limpar();

        this.textoPrompt = this.add.text(0, 0, "", {
            fontFamily: "Courier New",
            fontSize: "20px",
            fontStyle: "bold",
            fill: "#ffcc66",
            backgroundColor: "#000000cc",
            padding: { x: 10, y: 5 }
        }).setDepth(100).setVisible(false);

        this.textoMensagem = this.add.text(W / 2, H * CASA_MENSAGEM_Y_RATIO, "", {
            fontSize: "20px",
            fill: "#ffcc66",
            backgroundColor: "#000000cc",
            padding: { x: 12, y: 8 },
            align: "center"
        }).setOrigin(0.5).setDepth(200).setVisible(false);

        //this.scale.once("resize", () => {
        //    this.scene.restart();
        //});
        
    }

    criarAnimacoesPlayer() {
        if (!this.anims.exists("idle")) {
            this.anims.create({
                key: "idle",
                frames: this.anims.generateFrameNumbers("player_idle", { start: 0, end: 5 }),
                frameRate: 6,
                repeat: -1
            });
        }

        if (!this.anims.exists("walk")) {
            this.anims.create({
                key: "walk",
                frames: this.anims.generateFrameNumbers("player_walk", { start: 0, end: 3 }),
                frameRate: 8,
                repeat: -1
            });
        }

        if (!this.anims.exists("run")) {
            this.anims.create({
                key: "run",
                frames: this.anims.generateFrameNumbers("player_run", { start: 0, end: 9 }),
                frameRate: 14,
                repeat: -1
            });
        }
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

        // Parede invisível no sofá (lado direito do sofá)
        // Ajuste o W * 0.32 para a esquerda ou direita até ficar no lugar certo
        let paredesofa = this.add.rectangle(W * CASA_PAREDE_ESQUERDA_RATIO, chaoY - 100, espessura, 220, 0x000000, 0);
        this.physics.add.existing(paredesofa, true);
        this.paredes.add(paredesofa);
    }

    criarEspada(W, H) {
        const baseY = this.chaoY - 190;

        this.espada = this.add.image(W * 0.65, baseY, "terco_item");
        this.espada.setDisplaySize(200, 200);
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
            fontSize: "15px",
            fill: "#886644",
            align: "right"
        }).setOrigin(1, 0.5).setDepth(5);
    }

    coletarEspada() {
        InventarioManager.espadaColetada = true;
        this.espada.destroy();
        this.espada = null;
        this.mostrarMensagem("Você obteve: Terço Sagrado");
        this.cameras.main.flash(400, 255, 204, 0, true);
    }

    sairPelaPorta() {
        InventarioManager.hudVisivel = true;
        TransicaoManager.ir(this, "CorredorScene");
    }

    mostrarMensagem(texto) {
        this.textoMensagem.setPosition(this.W / 2, this.H * CASA_MENSAGEM_Y_RATIO);
        this.textoMensagem.setText(texto);
        this.textoMensagem.setVisible(true);
        this.time.delayedCall(2500, () => {
            if (this.textoMensagem) this.textoMensagem.setVisible(false);
        });
    }

    update() {
        if (typeof atualizarFpsCounter === 'function') atualizarFpsCounter();

        if (this.nuvens) {
            this.nuvens.tilePositionX = (this.time.now * CASA_NUVENS_VENTO * 0.005) | 0;
            this.nuvens.tilePositionY = CASA_NUVENS_OFFSET_Y;
        }

        if (!this.player || !this.player.body) return;

        // Mantém o player parado por padrão (evita “vazamento” de velocidade)
        this.player.body.setVelocityX(0);

        let andando = false;
        const leftDown = this.cursors.left.isDown || this.cursors.arrowLeft.isDown;
        const rightDown = this.cursors.right.isDown || this.cursors.arrowRight.isDown;

        if (leftDown) {
            this.player.body.setVelocityX(-220);
            this.player.setFlipX(true);
            andando = true;
        } else if (rightDown) {
            this.player.body.setVelocityX(220);
            this.player.setFlipX(false);
            andando = true;
        }


        if (andando) {
            if (this.player.anims.currentAnim?.key !== "walk") {
                this.player.play("walk", true);
            }
        } else {
            if (this.player.anims.currentAnim?.key !== "idle") {
                this.player.play("idle", true);
            }
        }

        if (
            Phaser.Input.Keyboard.JustDown(this.cursors.up) ||
            Phaser.Input.Keyboard.JustDown(this.cursors.arrowUp) ||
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
            if (d < 250) this.objetoProximo = "espada";
        }

        // Saída: player tocou a borda direita
        if (this.player.body.right >= this.W - 32) {
            this.objetoProximo = "saida";
        }

        // Prompt acima da espada
        if (this.objetoProximo === "espada" && this.espada) {
            this.textoPrompt.setPosition(
                this.espada.x - this.textoPrompt.width / 2,
                this.espada.y - 80
            );
            this.textoPrompt.setText((typeof textoInteracaoMobile === "function") ? textoInteracaoMobile() : CASA_PROMPT_INTERAGIR);
            this.textoPrompt.setVisible(true);

        // Prompt na borda direita, meio da tela
        } else if (this.objetoProximo === "saida") {
            this.textoPrompt.setPosition(
                this.W - this.textoPrompt.width - 12,
                this.H / 2 - 12
            );
            this.textoPrompt.setText(((typeof textoInteracaoLongoMobile === "function") ? textoInteracaoLongoMobile() : "[ F ]") + " Ir para o mundo");
            this.textoPrompt.setVisible(true);

        } else {
            this.textoPrompt.setVisible(false);
        }

        if (Phaser.Input.Keyboard.JustDown(this.teclaF)) {
            if (this.objetoProximo === "espada") {
                this.coletarEspada();
            } else if (this.objetoProximo === "saida") {
                if (!InventarioManager.espadaColetada) {
                    this.mostrarMensagem("Pegue o Terço primeiro.");
                } else {
                    this.sairPelaPorta();
                }
            }
        }
    }
}