const CORREDOR_PROMPT_INTERAGIR = "F";
const CORREDOR_ESCALA_PLAYER = 4;
const CORREDOR_ALTURA_CHAO_RATIO = 0.88;
const CORREDOR_VELOCIDADE_CAMINHADA = 220;
const CORREDOR_VELOCIDADE_CORRIDA = 420;
const CORREDOR_FORCA_PULO = -520;
const CORREDOR_DISTANCIA_PROMPT = 160;
const CORREDOR_MENSAGEM_Y_RATIO = 0.15;
const CORREDOR_TEMPO_MENSAGEM = 3200;
const CORREDOR_ESPESSURA_PAREDE = 30;
const CORREDOR_NUVENS_ESCALA = 1.8;
const CORREDOR_NUVENS_TINT = 0xaa8866;
const CORREDOR_NUVENS_VENTO = 0.25;
const CORREDOR_NUVENS_OFFSET_Y = 170;

class CorredorScene extends Phaser.Scene {

    constructor() {
        super({ key: "CorredorScene" });
    }

    preload() {
        if (!this.textures.exists("corredor_fundo")) {
            this.load.image("corredor_fundo", "../assets/maps/Corredor.png");
        }

        if (!this.textures.exists("nuvens")) {
            this.load.image("nuvens", "../assets/maps/nuvens.png?v=10");
        }

        if (!this.textures.exists("player_idle")) {
            this.load.spritesheet("player_idle", "../assets/sprites/player/idle.png", {
                frameWidth: 80,
                frameHeight: 80
            });
        }

        if (!this.textures.exists("player_walk")) {
            this.load.spritesheet("player_walk", "../assets/sprites/player/walk.png", {
                frameWidth: 80,
                frameHeight: 80
            });
        }

        if (!this.textures.exists("player_run")) {
            this.load.spritesheet("player_run", "../assets/sprites/player/run.png", {
                frameWidth: 80,
                frameHeight: 80
            });
        }
    }

    create() {
        if (this.scene.isActive("CenaJogo")) {
            this.scene.stop("CenaJogo");
        }

        if (window.__hudController && typeof window.__hudController.setVisible === "function") {
            window.__hudController.setVisible(false);
        }

        const W = this.scale.width;
        const H = this.scale.height;
        this.W = W;
        this.H = H;
        this.chaoY = H * CORREDOR_ALTURA_CHAO_RATIO;
        this.saindo = false;

        this.cameras.main.setBackgroundColor("#0b0d11");
        this.cameras.main.fadeIn(600, 0, 0, 0);

        this.criarNuvens(W, H);
        this.criarCenario(W, H);
        this.criarAnimacoesPlayer();

        this.player = this.physics.add.sprite(
            W * 0.15,
            this.chaoY,
            "player_idle",
            0
        );

        this.player.setOrigin(0.5, 0.5);
        this.player.setDepth(10);
        this.player.setScale(CORREDOR_ESCALA_PLAYER);

        this.player.body.setSize(40, 72);
        this.player.body.setOffset(20, 8);
        const peDoPlayer = this.player.body.height * this.player.scaleY;
        this.player.y = this.chaoY - peDoPlayer / 2 - 32;
        this.player.body.setCollideWorldBounds(true);
        this.player.play("idle");

        this.physics.world.setBounds(0, 0, this.worldWidth, H);
        this.physics.world.gravity.y = 800;

        this.physics.add.collider(this.player, this.paredes);

        this.cameras.main.setBounds(0, 0, this.worldWidth, H);
        this.cameras.main.startFollow(this.player, true, 0.12, 0.12);
        this.cameras.main.setDeadzone(120, H);

        this.cursors = this.input.keyboard.addKeys({
            left: Phaser.Input.Keyboard.KeyCodes.A,
            right: Phaser.Input.Keyboard.KeyCodes.D,
            up: Phaser.Input.Keyboard.KeyCodes.W,
            jump: Phaser.Input.Keyboard.KeyCodes.SPACE,

            arrowLeft: Phaser.Input.Keyboard.KeyCodes.LEFT,
            arrowRight: Phaser.Input.Keyboard.KeyCodes.RIGHT,
            arrowUp: Phaser.Input.Keyboard.KeyCodes.UP
        });

        this.teclaF = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.F);
        this.teclaCorrida = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT);

        this.input.keyboard.on("keydown-ESC", (e) => {
            e.stopPropagation();
        });

        this.textoPrompt = this.add.text(0, 0, "", {
            fontFamily: "Courier New",
            fontSize: "20px",
            fontStyle: "bold",
            fill: "#ffcc66",
            backgroundColor: "#000000cc",
            padding: { x: 10, y: 5 }
        }).setScrollFactor(0).setDepth(100).setVisible(false);

        this.textoMensagem = this.add.text(W / 2, H * CORREDOR_MENSAGEM_Y_RATIO, "", {
            fontSize: "20px",
            fill: "#ffcc66",
            backgroundColor: "#000000cc",
            padding: { x: 12, y: 8 },
            align: "center"
        }).setOrigin(0.5).setScrollFactor(0).setDepth(200).setVisible(false);

        if (typeof criarFpsCounter === "function") criarFpsCounter(this);

        this.mostrarMensagem("Atravesse o corredor até a saída.");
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

    criarNuvens(W, H) {
        const isSamsung = typeof navigator !== "undefined" &&
            navigator.userAgent && /SamsungBrowser/i.test(navigator.userAgent);
        const isCanvasRenderer = this.renderer &&
            typeof Phaser !== "undefined" && Phaser.CANVAS !== undefined &&
            this.renderer.type === Phaser.CANVAS;
        const problematic = isSamsung || isCanvasRenderer;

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
                this.nuvens.setTileScale(CORREDOR_NUVENS_ESCALA, CORREDOR_NUVENS_ESCALA);
                if (!problematic) this.nuvens.setTint(CORREDOR_NUVENS_TINT);
            } catch (e) {
                this.nuvens = criarCeuFallback(this, W, H, -100);
            }
        }
    }

    criarCenario(W, H) {
        this.paredes = this.physics.add.staticGroup();

        const espessura = CORREDOR_ESPESSURA_PAREDE;

        // Detecção de renderizador problemático
        const isSamsung = typeof navigator !== "undefined" &&
            navigator.userAgent && /SamsungBrowser/i.test(navigator.userAgent);
        const isCanvasRenderer = this.renderer &&
            typeof Phaser !== "undefined" && Phaser.CANVAS !== undefined &&
            this.renderer.type === Phaser.CANVAS;
        const problematic = isSamsung || isCanvasRenderer;

        if (this.textures.exists("corredor_fundo")) {
            try {
                this.corredorImg = this.add.image(0, H / 2, "corredor_fundo").setOrigin(0, 0.5).setDepth(-10);
                const escala = H / this.corredorImg.height;
                this.corredorImg.setScale(escala);
                this.worldWidth = this.corredorImg.width * escala;
                // SEM tint no renderizador problemático
            } catch (e) {
                // Fallback: corredor simples com Graphics
                this.worldWidth = W * 3;
                this.corredorImg = this.add.graphics({ x: 0, y: 0 });
                this.corredorImg.setDepth(-10);
                // Piso
                this.corredorImg.fillStyle(0x120d0a, 1);
                this.corredorImg.fillRect(0, H * 0.5, this.worldWidth, H * 0.5);
                // Paredes
                this.corredorImg.fillStyle(0x0a0806, 1);
                this.corredorImg.fillRect(0, 0, this.worldWidth, H * 0.1); // Teto
                this.corredorImg.fillRect(0, H * 0.5, this.worldWidth, 10); // Rodapé
                // Luzes no teto (pequenos retângulos)
                this.corredorImg.fillStyle(0x2a1a10, 1);
                for (let i = 0; i < 10; i++) {
                    const lx = (this.worldWidth / 10) * i + 50;
                    this.corredorImg.fillRect(lx, H * 0.05, 30, 10);
                }
            }
        } else {
            this.worldWidth = W * 3;
            this.add.rectangle(0, 0, this.worldWidth, H, 0x120d0a, 1)
                .setOrigin(0, 0)
                .setDepth(-10);
        }

        this.add.rectangle(0, 0, this.worldWidth, H, 0x000000, 0.14)
            .setOrigin(0, 0)
            .setDepth(-5);

        let chao = this.add.rectangle(this.worldWidth / 2, this.chaoY + espessura / 2, this.worldWidth + 200, espessura, 0x000000, 0);
        this.physics.add.existing(chao, true);
        this.paredes.add(chao);

        let esq = this.add.rectangle(-espessura / 2, H / 2, espessura, H + 200, 0x000000, 0);
        this.physics.add.existing(esq, true);
        this.paredes.add(esq);

        let dir = this.add.rectangle(this.worldWidth + espessura / 2, H / 2, espessura, H + 200, 0x000000, 0);
        this.physics.add.existing(dir, true);
        this.paredes.add(dir);

        let teto = this.add.rectangle(this.worldWidth / 2, -espessura / 2, this.worldWidth + 200, espessura, 0x000000, 0);
        this.physics.add.existing(teto, true);
        this.paredes.add(teto);

        this.criarSaida();
    }

    criarSaida() {
        const portaX = this.worldWidth - 90;
        const portaY = this.chaoY - 150;

        this.add.rectangle(portaX, portaY, 120, 300, 0xffcc66, 0.08).setDepth(4);

        this.add.text(portaX, this.chaoY - 330, "SAÍDA\n→", {
            fontSize: "18px",
            fill: "#886644",
            align: "center"
        }).setOrigin(0.5).setDepth(5);
    }

    mostrarMensagem(texto) {
        if (!this.textoMensagem) return;

        this.textoMensagem.setPosition(this.W / 2, this.H * CORREDOR_MENSAGEM_Y_RATIO);
        this.textoMensagem.setText(texto);
        this.textoMensagem.setVisible(true);
        this.time.delayedCall(CORREDOR_TEMPO_MENSAGEM, () => {
            if (this.textoMensagem) this.textoMensagem.setVisible(false);
        });
    }

    sairPeloCorredor() {
        if (this.saindo) return;
        this.saindo = true;

        InventarioManager.hudVisivel = true;
        TransicaoManager.ir(this, "CenaJogo");
    }

    update() {
        if (typeof atualizarFpsCounter === "function") atualizarFpsCounter();

        if (this.nuvens) {
            this.nuvens.tilePositionX = (this.time.now * CORREDOR_NUVENS_VENTO * 0.005) | 0;
            this.nuvens.tilePositionY = CORREDOR_NUVENS_OFFSET_Y;
        }

        if (!this.player || !this.player.body || this.saindo) return;

        this.player.body.setVelocityX(0);

        let andando = false;
        const leftDown = this.cursors.left.isDown || this.cursors.arrowLeft.isDown;
        const rightDown = this.cursors.right.isDown || this.cursors.arrowRight.isDown;
        const correndo = this.teclaCorrida && this.teclaCorrida.isDown;
        const velocidade = correndo ? CORREDOR_VELOCIDADE_CORRIDA : CORREDOR_VELOCIDADE_CAMINHADA;

        if (leftDown) {
            this.player.body.setVelocityX(-velocidade);
            this.player.setFlipX(true);
            andando = true;
        } else if (rightDown) {
            this.player.body.setVelocityX(velocidade);
            this.player.setFlipX(false);
            andando = true;
        }

        if (andando) {
            const animacao = correndo && this.anims.exists("run") ? "run" : "walk";
            if (this.player.anims.currentAnim?.key !== animacao) {
                this.player.play(animacao, true);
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
                this.player.body.setVelocityY(CORREDOR_FORCA_PULO);
            }
        }

        this.objetoProximo = null;

        if (this.player.body.right >= this.worldWidth - CORREDOR_DISTANCIA_PROMPT) {
            this.objetoProximo = "saida";
        }

        if (this.objetoProximo === "saida") {
            this.textoPrompt.setText(((typeof textoInteracaoLongoMobile === "function") ? textoInteracaoLongoMobile() : "[ " + CORREDOR_PROMPT_INTERAGIR + " ]") + " Ir para o mundo");
            this.textoPrompt.setPosition(
                this.W - this.textoPrompt.width - 12,
                this.H / 2 - 12
            );
            this.textoPrompt.setVisible(true);
        } else {
            this.textoPrompt.setVisible(false);
        }

        if (Phaser.Input.Keyboard.JustDown(this.teclaF)) {
            if (this.objetoProximo === "saida") {
                this.sairPeloCorredor();
            }
        }
    }
}