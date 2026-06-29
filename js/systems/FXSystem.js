// ============================================================
// FXSystem.js — Sistema de efeitos visuais (Blood + Dust)
// After The Fall
// ============================================================

const FXSystem = {
    // Referência à cena Phaser
    scene: null,

    // Dimensões do spritesheet de blood (1540x837, 14 cols x 9 rows)
    BLOOD_FRAME_W: 110,
    BLOOD_FRAME_H: 93,
    BLOOD_COLS: 14,
    BLOOD_TOTAL_ROWS: 9,

    // Mapeamento de frames por linha (row 1-based → 0-based frame indices)
    // Cada linha tem 14 frames no spritesheet, mas só usamos os frames necessários
    BLOOD_ROW_DATA: {
        1: { start: 0,  count: 8  },  // Morte do monstro
        2: { start: 14, count: 9  },  // Ataque 1
        3: { start: 28, count: 5  },  // Ataque 2 (opção A)
        5: { start: 56, count: 8  },  // Ataque 3 (opção B)
        6: { start: 70, count: 8  },  // Ataque 2 (opção B)
        7: { start: 84, count: 14 },  // Ataque 3 (opção C)
        9: { start: 112, count: 9 }   // Ataque 3 (opção A)
    },

    // Animações de blood por tipo de ataque
    BLOOD_ANIMS: {
        attack1: ["blood_row2"],           // Row 2 (9 frames)
        attack2: ["blood_row3", "blood_row6"],  // Row 3 ou 6 (aleatório)
        attack3: ["blood_row9", "blood_row5", "blood_row7"],  // Row 9, 5 ou 7 (aleatório)
        death: ["blood_row1"]              // Row 1 (8 frames)
    },

    // Tamanho de exibição do blood (proporcional) — hit maior, morte normal
    BLOOD_HIT_SIZE: { w: 160, h: 130 },
    BLOOD_DEATH_SIZE: { w: 180, h: 150 },

    // Delay antes do blood de hit aparecer (ms) — espera knockback assentar
    BLOOD_HIT_DELAY_MS: 180,

    // Poeira de corrida
    DUST_FRAME_W: 0,
    DUST_FRAME_H: 0,

    // ========================================================
    // INICIALIZAÇÃO
    // ========================================================
    init(scene) {
        this.scene = scene;
        this.createBloodAnimations(scene);
    },

    // ========================================================
    // CRIA ANIMAÇÕES DE BLOOD
    // ========================================================
    createBloodAnimations(scene) {
        const rows = {
            1: { start: 0,  count: 8,  key: "blood_row1" },
            2: { start: 14, count: 9,  key: "blood_row2" },
            3: { start: 28, count: 5,  key: "blood_row3" },
            5: { start: 56, count: 8,  key: "blood_row5" },
            6: { start: 70, count: 8,  key: "blood_row6" },
            7: { start: 84, count: 14, key: "blood_row7" },
            9: { start: 112, count: 9, key: "blood_row9" }
        };

        for (const [rowNum, data] of Object.entries(rows)) {
            const animKey = data.key;
            if (!scene.anims.exists(animKey)) {
                scene.anims.create({
                    key: animKey,
                    frames: scene.anims.generateFrameNumbers("fx_blood", {
                        start: data.start,
                        end: data.start + data.count - 1
                    }),
                    frameRate: 14,
                    repeat: 0
                });
            }
        }
    },

    // ========================================================
    // CRIA ANIMAÇÕES DE POEIRA
    // ========================================================
    createDustAnimations(scene) {
        if (!scene.textures.exists("fx_poeira")) return;

        const tex = scene.textures.get("fx_poeira");
        const frameSource = tex.source[0];
        const totalWidth = frameSource.width;
        const totalHeight = frameSource.height;

        // Detecta dimensões automaticamente (baseado no tamanho da imagem)
        // Assumindo 1 linha com múltiplos frames
        let fw, fh, frameCount;

        // Tenta detectar frames quadrados ou retangulares
        // Para "PoeiraCaminhar", vamos assumir que cada frame é quadrado
        // e temos N frames em sequência horizontal
        if (totalWidth > totalHeight) {
            // Frames lado a lado
            fh = totalHeight;
            fw = fh; // assume quadrado
            frameCount = Math.floor(totalWidth / fw);
        } else {
            // Frames empilhados
            fw = totalWidth;
            fh = fw; // assume quadrado
            frameCount = Math.floor(totalHeight / fh);
        }

        // Ajusta para pelo menos 1 frame
        if (frameCount < 1) frameCount = 1;

        this.DUST_FRAME_W = fw;
        this.DUST_FRAME_H = fh;

        // Cria animação de poeira
        if (!scene.anims.exists("poeira_andar")) {
            scene.anims.create({
                key: "poeira_andar",
                frames: scene.anims.generateFrameNumbers("fx_poeira", {
                    start: 0,
                    end: frameCount - 1
                }),
                frameRate: 10,
                repeat: 0
            });
        }

        if (!scene.anims.exists("poeira_correr")) {
            scene.anims.create({
                key: "poeira_correr",
                frames: scene.anims.generateFrameNumbers("fx_poeira", {
                    start: 0,
                    end: frameCount - 1
                }),
                frameRate: 14,
                repeat: 0
            });
        }
    },

    // ========================================================
    // MOSTRA BLOOD FX EM UM INIMIGO (hit)
    // ========================================================
    showBloodHit(enemy, comboStep) {
        if (!this.scene || !enemy || !enemy.active) return;

        let animPool;
        switch (comboStep) {
            case 1:
                animPool = this.BLOOD_ANIMS.attack1;
                break;
            case 2:
                animPool = this.BLOOD_ANIMS.attack2;
                break;
            case 3:
                animPool = this.BLOOD_ANIMS.attack3;
                break;
            default:
                animPool = this.BLOOD_ANIMS.attack1;
        }

        const animKey = animPool[Math.floor(Math.random() * animPool.length)];
        const scene = this.scene;
        // Blood aparece um pouco atrás do inimigo (direção oposta a que ele olha)
        const behindOffset = (enemy.direction || 1) * -50;
        const blood = scene.add.sprite(enemy.x + behindOffset, enemy.y - 20, "fx_blood", 0);
        blood.setDepth(50);
        blood.setScale(
            this.BLOOD_HIT_SIZE.w / this.BLOOD_FRAME_W,
            this.BLOOD_HIT_SIZE.h / this.BLOOD_FRAME_H
        );
        blood.setAlpha(0.9);
        blood.anims.msPerFrame = 40;
        blood.play(animKey);

        // Sangue acompanha o inimigo enquanto knockback estiver ativo
        let followDuration = 200;
        let followTimer = scene.time.addEvent({
            delay: 16,
            repeat: Math.floor(followDuration / 16),
            callback: () => {
                if (!blood || !blood.active) { followTimer.destroy(); return; }
                if (!enemy || !enemy.active) { followTimer.destroy(); blood.destroy(); return; }
                blood.x = enemy.x + behindOffset;
                blood.y = enemy.y - 20;
            }
        });

        blood.once("animationcomplete", () => {
            if (blood && blood.active) {
                scene.tweens.add({
                    targets: blood,
                    alpha: 0,
                    duration: 150,
                    onComplete: () => { if (blood && blood.active) blood.destroy(); }
                });
            }
        });

        scene.time.delayedCall(5000, () => {
            if (blood && blood.active) blood.destroy();
        });
    },

    // ========================================================
    // MOSTRA BLOOD FX NA MORTE DO MONSTRO (sem delay)
    // ========================================================
    showBloodDeath(enemy) {
        if (!this.scene || !enemy) return;

        const animKey = this.BLOOD_ANIMS.death[0];
        this._spawnBloodFX(enemy.x, enemy.y - 10, animKey, true);
    },

    // ========================================================
    // SPAWN INTERNO DO BLOOD
    // ========================================================
    _spawnBloodFX(x, y, animKey, isDeath = false) {
        const scene = this.scene;

        const size = isDeath ? this.BLOOD_DEATH_SIZE : this.BLOOD_HIT_SIZE;

        const blood = scene.add.sprite(x, y, "fx_blood", 0);
        blood.setDepth(isDeath ? 11 : 50);
        blood.setScale(
            size.w / this.BLOOD_FRAME_W,
            size.h / this.BLOOD_FRAME_H
        );
        blood.setAlpha(0.9);

        // Hit: mais rápido. Morte: velocidade normal
        if (!isDeath) {
            blood.anims.msPerFrame = 40;
        }

        blood.play(animKey);

        blood.once("animationcomplete", () => {
            if (blood && blood.active) {
                scene.tweens.add({
                    targets: blood,
                    alpha: 0,
                    duration: 150,
                    onComplete: () => {
                        if (blood && blood.active) blood.destroy();
                    }
                });
            }
        });

        scene.time.delayedCall(5000, () => {
            if (blood && blood.active) blood.destroy();
        });
    },

    // ========================================================
    // CRIA POEIRA DE CORRIDA (chamado no update)
    // ========================================================
    _lastDustTime: 0,
    _dustInterval: 120, // ms entre partículas de poeira

    updateDust(player, delta, isRunning, isOnGround) {
        if (!this.scene) return;
        if (!isRunning || !isOnGround) return;

        const now = Date.now();
        if (now - this._lastDustTime < this._dustInterval) return;
        this._lastDustTime = now;

        // Posição dos pés do player
        const footX = player.x + (player.flipX ? 15 : -15);
        const footY = player.y + 35;

        // Cria sprite de poeira
        const dust = this.scene.add.sprite(footX, footY, "fx_poeira", 0);
        dust.setDepth(44);
        dust.setScale(0.6);
        dust.setAlpha(0.7);
        dust.setFlipX(player.flipX);

        // Toca animação
        const animKey = isRunning ? "poeira_correr" : "poeira_andar";
        if (this.scene.anims.exists(animKey)) {
            dust.play(animKey);
        }

        // Animação de dissolução
        this.scene.tweens.add({
            targets: dust,
            y: footY - 20,
            alpha: 0,
            scaleX: 1.2,
            scaleY: 1.2,
            duration: 500,
            ease: "Power2",
            onComplete: () => {
                if (dust && dust.active) dust.destroy();
            }
        });

        // Auto-destrói se animação não existe
        this.scene.time.delayedCall(1000, () => {
            if (dust && dust.active) dust.destroy();
        });
    }
};

// Torna global
window.FXSystem = FXSystem;
