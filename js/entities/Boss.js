// ============================================================
// BOSS.JS — Entidade de Boss do After The Fall
// Reutiliza: hitPlayer() de Enemy.js via integration
// Integra com: enemies group, playerAttack(), SaveManager
// Física: gravidadePhaser + collider chão + knockback real
// ============================================================

// ============================================================
// CLASSE BOSS
// ============================================================
class Boss {
    // ----------------------------------------------------------
    // Construtor
    // scene: referência à cena do Phaser
    // x, y: posição inicial (y = onde vai ficar no chão)
    // config: { name, maxHealth, damage, attackRange, speed }
    // ----------------------------------------------------------
    constructor(scene, x, y, config = {}) {
        this.scene = scene;

        // ── STATUS ────────────────────────────────────────────
        this.name = config.name || "BOSS";
        this.maxHealth = config.maxHealth || 2800;
        this.health = this.maxHealth;
        this.damage = config.damage || 20;
        this.attackRange = config.attackRange || 120;
        this.speed = config.speed || 90;

        // ── ESTADO DA IA ──────────────────────────────────────
        this.state = "IDLE";        // IDLE | CHASE | ATTACK | COOLDOWN | STUNNED | DEAD
        this.direction = 1;         // 1 = direita, -1 = esquerda
        this.groundY = y;          // posição Y do chão (base)

        // ── FREEZE (ÁGUA BENTA) ───────────────────────────────
        this.frozen = false;
        this.freezeDurationMs = 3000;
        this._freezeTimer = null;

        // ── KNOCKBACK ─────────────────────────────────────────
        this.knockbackForce = 300;  // Agora o Boss desliza suavemente ao sofrer dano
        this.stunDuration = 200;   // Recuperação mais rápida para manter a pressão
        this._isStunned = false;
        this._knockbackVelocityX = 0;

        // ── ATAQUE ────────────────────────────────────────────
        this.attackCooldownMs = 1400;
        this.telegraphMs = 700;
        this._attackScheduled = false;   // previne double-scheduling
        this._attackHitDealt = false;    // previne dano duplo por ciclo de ataque
        this._attackImpactFrame = 3;     // frame de impacto visual (0-based) — último frame = visual strike

        // ── ATAQUE SECUNDÁRIO (BOLA ROXA / VENENO NO PLAYER) ─────────
        this._purpleBallDecisionCooldownMs = 3000; // decide a cada 3s
        this._purpleBallDecisionAt = 0;
        this._purpleBallActive = null;
        this._purpleBallHasHit = false;

        // Veneno: 5 ticks, 800ms entre ticks, dano por tick no player = 7
        this._bossPoisonTicks = 5;
        this._bossPoisonTickDelayMs = 800;
        this._bossPoisonDamagePerTick = 7;
        this._bossPoisonPlayerToken = 0; // invalida timers antigos após novos hits/respawn
        this._bossPoisonTimer = null;

        // ── FASE DE IMUNIDADE (50% HP na forma transtornada) ──────────
        this._immunityPhaseTriggered = false; // garante ativação única por sessão
        this._immunityActive = false;          // imunidade ativa no momento
        this._immunityPhaseCompleted = false;  // checkpoint: servos já foram eliminados
        this._immunityEnemies = [];            // sprites dos inimigos invocados
        this._immunityEnemiesTotal = 5;        // 2 minotauros + 3 fantasmas
        this._immunityEnemiesDead = 0;         // contador de mortes nesta fase
        this._immunityText = null;             // UI de instrução exibida durante imunidade
        this._immunityEnemyClampFns = [];      // preupdate listeners de clamp de X por inimigo

        // ── DETECÇÃO ──────────────────────────────────────────
        this.detectRange = 1100;
        this.attackRangeY = 360;    // tolerância vertical para atacar (aumentado)

        // ── STATUS ────────────────────────────────────────────
        this.isDead = false;
        this._cinematicActive = false;
        this.phase = 1; // já existia na transformação, mas garantindo aqui

        // ── SPRITE ────────────────────────────────────────────
        this.sprite = scene.add.sprite(x, y, "boss_1");
        this.sprite.setDisplaySize(160, 160);
        this.sprite.setDepth(15);
        this.sprite.setFlipX(false);

        // Animações opcionais da Fase 2 (spritesheets 2x2)
        this._animResp = scene.anims?.exists("boss_fase2_resp_anim") ? "boss_fase2_resp_anim" : null;
        this._animAtaqueCurto = scene.anims?.exists("boss_fase2_ataque_curto_anim") ? "boss_fase2_ataque_curto_anim" : null;
        this._animDestruindoBiblia = scene.anims?.exists("boss_destruindo_biblia_anim") ? "boss_destruindo_biblia_anim" : null;
        this._animRespTranstornado = scene.anims?.exists("boss_transtornado_resp_anim") ? "boss_transtornado_resp_anim" : null;
        this._animAtaqueCurtoTranstornado = scene.anims?.exists("boss_transtornado_ataque_curto_anim") ? "boss_transtornado_ataque_curto_anim" : null;

        // ── SISTEMA DE FASES DO BOSS ──────────────────────────
        this.phase = 1;            // 1 = forma original, 2 = forma transtornada
        this.isTransforming = false;
        this._animAtual = null;

        scene.physics.add.existing(this.sprite);
        this.sprite.body.setAllowGravity(true);

        // Hitbox será calculada exclusivamente por _rebuildBossBodyHitbox()
        // (única fonte de verdade para evitar inconsistência entre boss_1 e spritesheets 256).
        // Referência circular (para damageEnemy detectar)
        this.sprite.bossInstance = this;

        // Garante pose correta ao spawn (normal/respirando)
        this._swapBossAnim(this._animResp);

        // Garante hitbox alinhada já no frame inicial (boss_1 pode ser imagem sem animKey)
        this._rebuildBossBodyHitbox();

        // ── SINCRONIZAÇÃO DO DANO COM O FRAME VISUAL DE IMPACTO ──────
        this.sprite.on('animationupdate', (anim, frame) => {
            if (this.isDead || this.isTransforming || this._attackHitDealt) return;
            if (this.state !== "TELEGRAPHING") return;
            if (!this._animAtaqueCurto || anim.key !== this._animAtaqueCurto) return;
            if (frame.index !== this._attackImpactFrame) return;

            this._attackHitDealt = true;

            const dX = Math.abs(player.x - this.sprite.x);
            const dY = Math.abs(player.y - this.sprite.y);

            // Forgiveness: amplia alcance durante janela de esquiva perfeita.
            // Movido aqui do estado ATTACK onde era dead code (nunca alcançava o check real).
            let alcanceEfetivo = this.attackRange;
            if (typeof perfectDodgeWindowAtiva !== "undefined" && perfectDodgeWindowAtiva) {
                alcanceEfetivo += 160;
            }

            if (dX < alcanceEfetivo && dY < 130) {
                hitPlayer(player, this.sprite);
            }
        });

        // ── FÍSICA DO BOSS ─────────────────────────────────────────
        // setMaxVelocity: limita velocidade de queda para evitar tunelamento
        this.sprite.body.setMaxVelocity(300, 800);

        // Segurança: se o sprite passar de Y=680 (atravessar o chão), força volta
        this._fallbackY = 680;

        // ── ADICIONA AO GRUPO DE INIMIGOS ────────────────────
        // Boss é alvejado automaticamente pelo playerAttack()
        enemies.add(this.sprite);

        // ── BARRA DE HP (HUD fixa no topo) ───────────────────
        this._createHealthBar();
    }

    // ========================================================
    // CRIA A BARRA DE HP — screen-space, não segue câmera
    // ========================================================
    _createHealthBar() {
        // Usa coordenadas fixas da tela (não depende de câmera/scroll)
        const screenW = this.scene.scale.width;
        const barWidth = Math.min(520, screenW * 0.65);
        const barHeight = 24;
        const posX = screenW / 2;
        const posY = 44;

        this._barFullWidth = barWidth;

        // Fundo escuro com borda
        this.hpBarBg = this.scene.add.rectangle(
            posX, posY, barWidth + 8, barHeight + 8, 0x0a0a0a
        );
        this.hpBarBg.setOrigin(0.5, 0.5);
        this.hpBarBg.setDepth(999);
        this.hpBarBg.setScrollFactor(0);
        this.hpBarBg.setStrokeStyle(2, 0x333333);

        // Barra preenchida (verde)
        this.hpBar = this.scene.add.rectangle(
            posX - barWidth / 2, posY,
            barWidth, barHeight,
            0x44ee55
        );
        this.hpBar.setOrigin(0, 0.5);
        this.hpBar.setDepth(1000);
        this.hpBar.setScrollFactor(0);

        // Barra de dano (vermelho, fica para trás mostrando dano recente)
        this.hpBarDamage = this.scene.add.rectangle(
            posX - barWidth / 2, posY,
            barWidth, barHeight,
            0xee4444
        );
        this.hpBarDamage.setOrigin(0, 0.5);
        this.hpBarDamage.setDepth(998);
        this.hpBarDamage.setScrollFactor(0);

        // Nome do boss centralizado
        this.hpLabel = this.scene.add.text(posX, posY - 20, this.name, {
            fontSize: "15px",
            fill: "#ffcc66",
            fontFamily: "Courier New",
            fontStyle: "bold",
            letterSpacing: 4
        });
        this.hpLabel.setOrigin(0.5, 0.5);
        this.hpLabel.setDepth(1001);
        this.hpLabel.setScrollFactor(0);

        // Texto HP
        this.hpText = this.scene.add.text(posX, posY + 2, `${this.health} / ${this.maxHealth}`, {
            fontSize: "11px",
            fill: "#eeeeee",
            fontFamily: "Courier New"
        });
        this.hpText.setOrigin(0.5, 0.5);
        this.hpText.setDepth(1001);
        this.hpText.setScrollFactor(0);

        this._hideHealthBar();
    }

    _showHealthBar() {
        [this.hpBarBg, this.hpBar, this.hpBarDamage, this.hpLabel, this.hpText]
            .forEach(el => { if (el) el.setVisible(true); });
    }

    _hideHealthBar() {
        [this.hpBarBg, this.hpBar, this.hpBarDamage, this.hpLabel, this.hpText]
            .forEach(el => { if (el) el.setVisible(false); });
    }

    _updateHealthBar() {
        if (!this.hpBar || !this.hpBarDamage || this.isDead) return;

        const pct = Math.max(0, Math.min(1, this.health / this.maxHealth));
        const barWidth = this._barFullWidth;

        // Cor baseada na vida
        let cor;
        if (pct > 0.6) cor = 0x44ee55;
        else if (pct > 0.3) cor = 0xffcc00;
        else cor = 0xff3333;

        this.hpBar.setFillStyle(cor);
        this.hpBar.setSize(barWidth * pct, 24);

        this.hpText.setText(`${Math.round(Math.max(0, this.health))} / ${this.maxHealth}`);
    }

    _animateHealthBar() {
        // Anima a barra de dano mais devagar (efeito de "sangue escorrendo")
        if (!this.hpBarDamage) return;
        const targetPct = Math.max(0, Math.min(1, this.health / this.maxHealth));
        const barWidth = this._barFullWidth;

        this.hpBarDamage.setSize(barWidth * targetPct, 24);
    }

    // ========================================================
    // UPDATE — chamado a cada frame pela Fase2Scene
    // ========================================================
    _swapBossAnim(animKey) {
        if (!this.sprite || !this.sprite.active) return;

        if (animKey) {
            try {
                this.sprite.play(animKey, true);
                this._animAtual = animKey;
            } catch (e) {}
        }

        // Tamanho visual do boss — ajuste este valor até o tamanho ficar bom
        this.sprite.setDisplaySize(256, 256);

        this._rebuildBossBodyHitbox();
    }
    _rebuildBossBodyHitbox() {
        if (!this.sprite || !this.sprite.body) return;

        const displayW = this.sprite.displayWidth || 160;
        const displayH = this.sprite.displayHeight || 160;

        const baseW = 160;
        const baseH = 160;

        const bodyW = Math.round((displayW * 110) / baseW);
        const bodyH = Math.round((displayH * 120) / baseH);

        // Com origin 0.5/0.5, o Phaser internamente trata o body como
        // ancorado no top-left do FRAME (0,0 local), e o offset desloca
        // o body a partir desse ponto. Para centralizar o body dentro
        // do display, o offset é simplesmente a margem entre o tamanho
        // de display e o tamanho do body, dividida por 2.
        const offsetX = Math.round((displayW - bodyW) / 2);
        const offsetY = Math.round((displayH - bodyH) / 2);

        this.sprite.body.setSize(bodyW, bodyH);
        this.sprite.body.setOffset(offsetX, offsetY);

        if (typeof this.sprite.body.setCollideWorldBounds === "function") {
            this.sprite.body.setCollideWorldBounds(true);
        }
    }

    update() {
        if (!this.sprite || !this.sprite.active || this.isDead) return;

        // Segurança máxima: se boss atravessar o chão, teletransporta de volta
        if (this.sprite.y > this._fallbackY) {
            this.sprite.y = this._fallbackY;
            this.sprite.body.velocity.y = 0;
            this.groundY = this._fallbackY;
        }

        // Freeze: paralisa e impede knockback/IA durante o efeito
        if (this.frozen) {
            this.sprite.body.setVelocity(0, 0);
            return;
        }

        // Se está stunned, só deixa a física actuar
        if (this._isStunned) {
            if (Math.abs(this.sprite.body.velocity.x) < 5) {
                this._isStunned = false;
                this.state = "IDLE";
            }
            return;
        }

        // Distâncias
        let distX = player.x - this.sprite.x;
        let distAbs = Math.abs(distX);
        let distY = Math.abs(player.y - this.sprite.y);

        // "Campo de visão / perseguição" existente no boss:
        // playerNear indica que ele entrou/está na lógica CHASE.
        let playerNear   = distAbs < this.detectRange && distY < this.attackRangeY;
        // Range do ataque normal:
        let playerAttack = distAbs < this.attackRange && distY < 130;

        // Ataque secundário:
        // - só quando playerNear (FOV/perseguição ativa)
        // - só quando NÃO está no range do ataque normal (playerAttack)
        // - cooldown: decisão a cada 3s
        // Observação: executa enquanto boss persegue (não durante telegraph/attack para não conflitar).
        if (
            playerNear &&
            !playerAttack &&
            !this.frozen &&
            !this._isStunned &&
            !this.isDead &&
            (this.state === "CHASE" || this.state === "IDLE" || this.state === "COOLDOWN")
        ) {
            const now = this.scene.time.now;

            if (!this._purpleBallDecisionAt) {
                this._purpleBallDecisionAt = now + this._purpleBallDecisionCooldownMs;
            }

            // Evita múltiplas bolas ao mesmo tempo
            if (now >= this._purpleBallDecisionAt && !this._purpleBallActive) {
                const shouldThrow = Math.random() < 0.30;
                this._purpleBallDecisionAt = now + this._purpleBallDecisionCooldownMs;

                if (shouldThrow) {
                    this._throwPurpleBall(distX);
                }
            }
        }

        switch (this.state) {
            case "IDLE":
                this.sprite.body.setVelocityX(0);
                this._showHealthBar();
                // normal/respirando
                this._swapBossAnim(this._animResp);
                if (playerNear) this.state = "CHASE";
                break;

            case "CHASE":
                // força respiração sempre durante o estado de andar/perseguir
                this._swapBossAnim(this._animResp);

                if (!playerNear) {
                    this.state = "IDLE";
                    this.sprite.body.setVelocityX(0);
                    break;
                }
                if (playerAttack) {
                    this.state = "TELEGRAPHING";
                    break;
                }

                // Persegue
                this.direction = distX > 0 ? 1 : -1;
                this.sprite.body.setVelocityX(this.speed * this.direction);
                this.sprite.setFlipX(this.direction === -1);
                break;

            case "TELEGRAPHING":
                this.sprite.body.setVelocityX(0);
                this.sprite.setTint(0xff4444);
                // ataque curto
                this._swapBossAnim(this._animAtaqueCurto);

                // Só agenda uma vez por ciclo de ataque
                if (!this._attackScheduled) {
                    this._attackScheduled = true;
                    this._attackHitDealt = false; // reset: novo ciclo de ataque
                    this.scene.time.delayedCall(this.telegraphMs, () => {
                        if (this.isDead) return;
                        if (this._immunityActive) return; // ← timer não pode sobrescrever imunidade
                        this.sprite.clearTint();
                        this._attackScheduled = false;
                        this.state = "ATTACK";
                    });
                }
                break;

             case "ATTACK":
                // O dano já foi resolvido pelo animationupdate durante TELEGRAPHING.
                // Não chama _swapBossAnim(attack) aqui: a animação parou em ~666ms
                // (repeat:0) e play(key,true) a reiniciaria desnecessariamente por
                // 1 frame antes de ser sobrescrita — causando flash visual.
                this.state = "COOLDOWN";
                this._swapBossAnim(this._animResp);
                break;

            case "COOLDOWN":
                // força respiração sempre no cooldown
                this._swapBossAnim(this._animResp);
                let dXc = Math.abs(player.x - this.sprite.x);
                let dYc = Math.abs(player.y - this.sprite.y);
                if (dXc < this.detectRange && dYc < this.attackRangeY) {
                    this.state = "CHASE";
                } else {
                    this.state = "IDLE";
                }
                break;

            case "IMMUNE":
                // Boss imóvel e intocável durante a fase de invocação de servos.
                // A IA retoma automaticamente em _endImmunityPhase().
                if (this.sprite && this.sprite.body) {
                    this.sprite.body.setVelocityX(0);
                }
                this._swapBossAnim(this._animResp);
                break;
        }
    }

    // ========================================================
    // takeDamage — chamado por damageEnemy() em Enemy.js
    // knockbackDir: direcção do knockback (-1 esquerda, 1 direita)
    // ========================================================
    takeDamage(dano = null, knockbackDir = null, isAguaBenta = false) {
        if (!this.sprite || !this.sprite.active || this.isDead) return;

        // ── FASE DE IMUNIDADE: bloqueia TUDO (dano, freeze, knockback) ──
        if (this._immunityActive) return;

        // Corrige posição se atravessou o chão
        if (this.sprite.y > this._fallbackY) {
            this.sprite.y = this._fallbackY;
            this.sprite.body.velocity.y = 0;
        }

        let danoFinal = dano !== null ? dano : weaponDamage;

        // ── INTERCEPTAÇÃO DO TRIGGER DE IMUNIDADE (fase 2, 50% HP) ──────
        // Deve vir ANTES do check cinematico para ter prioridade sobre a morte.
        if (
            this.phase === 2 &&
            !this._immunityPhaseTriggered &&
            (this.health - danoFinal) <= Math.ceil(this.maxHealth * 0.5)
        ) {
            // Aplica flash e knockback, mas trava HP exatamente em 50%
            this.health = Math.ceil(this.maxHealth * 0.5);
            this.sprite.setTint(0xffffff);
            this.scene.time.delayedCall(120, () => {
                if (this.sprite && this.sprite.active) this.sprite.clearTint();
            });
            if (!isAguaBenta) {
                const dir = knockbackDir !== null ? knockbackDir : (this.direction * -1);
                this._applyKnockback(dir);
            }
            this._updateHealthBar();
            this._animateHealthBar();
            this._triggerImmunityPhase();
            return; // imunidade tem prioridade sobre morte
        }

        // Cinemático do golpe fatal (apenas fase 2 — após imunidade concluída)
        if (this.phase === 2 && !this._cinematicActive && (this.health - danoFinal) <= 0) {
            this._cinematicGolpeFinal(danoFinal);
            return;
        }
        this.health -= danoFinal;

        // Flash branco
        this.sprite.setTint(0xffffff);
        this.scene.time.delayedCall(120, () => {
            if (this.sprite && this.sprite.active) this.sprite.clearTint();
        });

        // ── EFEITO: ÁGUA BENTA (freeze) ─────────────────────
        if (isAguaBenta) {
            this.applyFreeze();
        } else {
            let dir = knockbackDir !== null ? knockbackDir : (this.direction * -1);
            this._applyKnockback(dir);
        }

        this._updateHealthBar();
        this._animateHealthBar();

        if (this.health <= 0) {
            if (this.phase === 1) {
                this._iniciarTransformacao();
            } else {
                this.die();
            }
        }
    }

    _throwPurpleBall(distX) {
        if (this.isDead) return;
        if (!player || !player.active) return;
        if (this.frozen || this._isStunned) return;
        if (this._purpleBallActive) return;

        // Emissor da bola
        const originX = this.sprite.x;
        const originY = this.sprite.y - 5;

        // Placeholder: círculo roxo com hit simples por distância
        const ball = this.scene.add.circle(originX, originY, 10, 0x7d2cff, 0.9);
        ball.setDepth(14);

        this.scene.physics.add.existing(ball);
        ball.body.setAllowGravity(false);
        ball.body.setCircle(10);

        // Direção: usa o sinal do distX (para não depender de ângulo)
        this.direction = distX > 0 ? 1 : -1;

        const speed = 320;
        ball.body.setVelocityX(speed * this.direction);
        ball.body.setVelocityY(0);

        this._purpleBallActive = ball;
        this._purpleBallHasHit = false;

        // Loop de detecção por distância (evita colisão complexa sem hitbox/phisics)
        const hitCheck = this.scene.time.addEvent({
            delay: 32,
            loop: true,
            callback: () => {
                if (!ball || !ball.active) {
                    hitCheck.destroy();
                    return;
                }

                // Se boss estiver morto (ou congelado) durante o voo, destrói a bola
                if (this.isDead) {
                    hitCheck.destroy();
                    ball.destroy();
                    if (this._purpleBallActive === ball) this._purpleBallActive = null;
                    return;
                }

                const d = Phaser.Math.Distance.Between(ball.x, ball.y, player.x, player.y);

                // atingiu o player (placeholder)
                if (!this._purpleBallHasHit && d < 24) {
                    this._purpleBallHasHit = true;
                    hitCheck.destroy();
                    this._applyBossPoisonToPlayer();
                    this._destroyPurpleBall();
                    return;
                }

                // Despawn se passar muito longe
                const distFromBoss = Phaser.Math.Distance.Between(ball.x, ball.y, originX, originY);
                if (distFromBoss > 1200) {
                    hitCheck.destroy();
                    this._destroyPurpleBall();
                }
            }
        });

        // Segurança: limpa check em caso de cleanup
        ball.__hitCheck = hitCheck;
    }

    _destroyPurpleBall() {
        const ball = this._purpleBallActive;
        if (ball) {
            if (ball.__hitCheck && ball.__hitCheck.destroy) {
                try { ball.__hitCheck.destroy(); } catch (e) {}
            }
            try { ball.destroy(); } catch (e) {}
        }
        this._purpleBallActive = null;
        this._purpleBallHasHit = false;
    }

    _applyBossPoisonToPlayer() {
        if (!player || !player.active) return;

        // Token para invalidar ticks anteriores
        this._bossPoisonPlayerToken += 1;
        const token = this._bossPoisonPlayerToken;

        // Se o player estiver morto e/ou puder ser respawnado, a referência deve ser segura.
        if (this._bossPoisonTimer) {
            try { this._bossPoisonTimer.destroy(); } catch (e) {}
            this._bossPoisonTimer = null;
        }

        let ticksRestantes = this._bossPoisonTicks;

        // Aplica ticks
        this._bossPoisonTimer = this.scene.time.addEvent({
            delay: this._bossPoisonTickDelayMs,
            repeat: ticksRestantes - 1,
            callback: () => {
                if (!player || !player.active) {
                    if (this._bossPoisonTimer) this._bossPoisonTimer.destroy();
                    return;
                }

                // Se houver novo token (outro veneno), abandona loop antigo
                if (token !== this._bossPoisonPlayerToken) {
                    if (this._bossPoisonTimer) this._bossPoisonTimer.destroy();
                    return;
                }

                // Reaproveita o mesmo comportamento visual/knockback do hit normal:
                // (tint vermelho + pulo) via hitPlayer()
                //
                // hitPlayer() também atualiza HUD e respawn quando chega a 0.
                // Passamos um "source" com .damage e .x para direcionar knockback.
                const poisonSource = {
                    active: true,
                    x: this.sprite ? this.sprite.x : player.x,
                    damage: this._bossPoisonDamagePerTick
                };

                // hitPlayer aplica o dano, tint avermelhado, pulo/knockback e faz respawn se necessário.
                hitPlayer(player, poisonSource);

                ticksRestantes -= 1;
            }
        });
    }

    applyFreeze(durationMs = this.freezeDurationMs) {
        if (this.isDead) return;
        if (!this.sprite || !this.sprite.active) return;

        this.frozen = true;
        this.sprite.setTint(0x66ccff);

        // Reinicia timer se outro golpe de água benta atingir enquanto congela
        if (this._freezeTimer) {
            this._freezeTimer.remove(false);
            this._freezeTimer = null;
        }

        this._freezeTimer = this.scene.time.delayedCall(durationMs, () => {
            if (!this.sprite || !this.sprite.active || this.isDead) return;
            this.frozen = false;
            this.sprite.clearTint();
        });
    }

    // ========================================================
    // resetToSpawn — usado quando o player respawna na Fase 2
    // (reaproveita runtime sem afetar saves/checkpoints)
    // ========================================================
    resetToSpawn(spawnX, spawnY) {
        // Se o sprite já foi destruído no die(), não dá pra resetar; o chamador deve recriar.
        if (!this.sprite || !this.sprite.active) {
            return false;
        }

        // Remove efeitos temporários
        if (this._freezeTimer) {
            this._freezeTimer.remove(false);
            this._freezeTimer = null;
        }
        this.frozen = false;

        // Cancela projétil e veneno runtime
        this._destroyPurpleBall();
        if (this._bossPoisonTimer) {
            try { this._bossPoisonTimer.destroy(); } catch (e) {}
            this._bossPoisonTimer = null;
        }
        this._bossPoisonPlayerToken += 1;

        // Se a física/gravity tiver sido desativada no die(), reabilita
        if (this.sprite.body) {
            this.sprite.body.setVelocity(0, 0);
            if (typeof this.sprite.body.setAllowGravity === "function") {
                this.sprite.body.setAllowGravity(true);
            }
        }

        // ── CHECKPOINT DE IMUNIDADE ────────────────────────────────────
        if (this._immunityPhaseCompleted) {
            // Jogador já eliminou os servos nesta sessão: boss retorna com 50% HP.
            // _immunityPhaseTriggered mantém-se true — a mecânica não se repete.
            this.health = Math.ceil(this.maxHealth * 0.5);
        } else if (this._immunityActive) {
            // Jogador morreu DURANTE a fase de imunidade: limpa servos e reseta tudo.
            // Boss volta com HP cheio na próxima tentativa.
            this._cleanupImmunityEnemies(); // seta _immunityActive = false internamente
            this._immunityPhaseTriggered = false;
            this._immunityEnemiesDead = 0;
            this.health = this.maxHealth;
        } else {
            // Morte antes de acionar a imunidade: boss com HP cheio.
            this.health = this.maxHealth;
        }
        this.isDead = false;
        this.state = "IDLE";
        this.direction = 1;

        // Reposiciona no spawn da Fase 2
        if (spawnX !== undefined && spawnY !== undefined) {
            this.sprite.setPosition(spawnX, spawnY);
            this.groundY = spawnY;
        }

        // Restaura tint/flash e barra
        try { this.sprite.clearTint(); } catch (e) {}
        this._showHealthBar();
        this._updateHealthBar();
        this._animateHealthBar();

        return true;
    }

    _applyKnockback(dir) {
        this._isStunned = true;
        this.state = "STUNNED";

        let forceX = this.knockbackForce * dir;
        this.sprite.body.setVelocityX(forceX);

        if (this._knockbackTimer) {
            try { this._knockbackTimer.remove(false); } catch (e) {}
        }

        this._knockbackTimer = this.scene.time.delayedCall(this.stunDuration, () => {
            this._knockbackTimer = null;
            if (!this.isDead && !this.isTransforming && this.sprite && this.sprite.active) {
                this.sprite.body.setVelocityX(0);
                this._isStunned = false;
                if (!this._immunityActive) {
                    this.state = "IDLE";
                }
            }
        });
    }

    _fadeSceneSounds(targetVolume, durationMs, onlyPlaying = false) {
        const scene = this.scene;
        if (!scene || !scene.sound || !scene.time || !Array.isArray(scene.sound.sounds)) return;

        const sounds = scene.sound.sounds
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

        scene.time.addEvent({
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

    _cinematicGolpeFinal(danoFinal) {
        if (this._cinematicActive) return;
        this._cinematicActive = true;

        const DURACAO_MS = 1800;
        let cam = this.scene.cameras.main;
        let scene = this.scene;

        this.sprite.body.setVelocity(0, 0);
        this.state = "DEAD_CINEMATIC";
        gamePaused = true;

        if (player && player.body) {
            player.body.setVelocity(0, 0);
            player.body.setAllowGravity(false);
        }
        if (player && player.anims) player.anims.timeScale = 0.08;
        if (this.sprite && this.sprite.anims) this.sprite.anims.timeScale = 0.08;

        // Fade out de todos os sons em execução sem usar Sound como target de tween.
        this._fadeSceneSounds(0, 600, true);

        // Sem zoom nem pan — apenas flash e slow-mo
        cam.flash(80, 255, 255, 255, true);
        if (this.sprite) this.sprite.setTint(0xffffff);

            setTimeout(() => {
            // Restaura volume sem criar tweens sobre sons que podem ter backend nulo.
            this._fadeSceneSounds(1, 400, false);

            if (player && player.body) player.body.setAllowGravity(true);
            if (player && player.anims) player.anims.timeScale = 1.0;

            if (this.sprite && this.sprite.active) {
                this.sprite.clearTint();
                if (this.sprite.anims) this.sprite.anims.timeScale = 1.0;
            }

            gamePaused = false;
            this._cinematicActive = false;
            this.health = 0;
            this.die();

        }, DURACAO_MS);
    }

    // ========================================================
    // TRANSFORMAÇÃO — primeira "morte" do boss (fase 1 → fase 2)
    // ========================================================
    _iniciarTransformacao() {
        if (this.isTransforming || this.isDead) return;

        this.isTransforming = true;
        this.state = "TRANSFORMING";

        // Cancela ataques/efeitos secundários em andamento
        this._destroyPurpleBall();
        if (this._bossPoisonTimer) {
            try { this._bossPoisonTimer.destroy(); } catch (e) {}
            this._bossPoisonTimer = null;
        }
        this._bossPoisonPlayerToken += 1;

        if (this._freezeTimer) {
            this._freezeTimer.remove(false);
            this._freezeTimer = null;
        }
        this.frozen = false;
        this.sprite.clearTint();

        // Trava o boss no lugar durante a animação
        this.sprite.body.setVelocity(0, 0);
        this.sprite.body.setAllowGravity(false);

        this._hideHealthBar();

        // Trava o player sem abrir o menu de pausa
        gamePaused = true;
        if (typeof escKey !== "undefined" && escKey) escKey.enabled = false;

        // Reseta completamente o estado de ataque do player
        // Cancela qualquer combo ativo
        playerIsAttacking = false;
        comboQueued = false;
        comboStep = 0;

        if (comboResetTimer) {
            clearTimeout(comboResetTimer);
            comboResetTimer = null;
        }

        // Força encerramento do ataque atual
        if (player && player.anims) {
            player.emit("animationcomplete", {
                key: player.anims.currentAnim?.key
            });

            player.anims.stop();
            player.play("idle", true);
        }

        if (this._animDestruindoBiblia) {
            let transicaoIniciada = false;
            const dispararTransicao = () => {
                if (transicaoIniciada) return;
                transicaoIniciada = true;
                this._executarTransicaoCinematografica();
            };

            const animConfig = this.scene.anims.get(this._animDestruindoBiblia);
            const totalFrames = (animConfig && animConfig.frames) ? animConfig.frames.length : 0;

            if (totalFrames > 0) {
                this.sprite.once("animationcomplete", (anim) => {
                    if (anim.key !== this._animDestruindoBiblia) return;
                    dispararTransicao();
                });
                this._swapBossAnim(this._animDestruindoBiblia);

                // Watchdog: garante a transição mesmo se o evento não disparar
                const duracaoEstimada = (totalFrames / 10) * 1000 + 1500;
                this.scene.time.delayedCall(duracaoEstimada, dispararTransicao);
            } else {
                dispararTransicao();
            }
        } else {
            this._executarTransicaoCinematografica();
        }
    }

    // ========================================================
    // TRANSIÇÃO CINEMATOGRÁFICA — tremor, tela preta, clarão
    // ========================================================
    _executarTransicaoCinematografica() {
        const cam = this.scene.cameras.main;

        cam.shake(600, 0.012);

        this.scene.time.delayedCall(600, () => {
            cam.fadeOut(700, 0, 0, 0);

            cam.once("camerafadeoutcomplete", () => {
                this._transformarParaFase2();

                // "Clarão": fade-in saindo do branco em vez do preto
                cam.fadeIn(900, 255, 255, 255);

                cam.once("camerafadeincomplete", () => {
                    gamePaused = false;
                    if (typeof escKey !== "undefined" && escKey) escKey.enabled = true;
                });
            });
        });
    }

    // ========================================================
    // TROCA DE ASSETS — executada durante a tela preta
    // ========================================================
    _transformarParaFase2() {
        // Cap 100 + subida forçada até 100 SOMENTE quando o boss realmente entra na 2ª forma
        try {
            if (window.LoucuraOverlay) window.LoucuraOverlay.ativar();
            if (window.loucuraSystem && typeof window.loucuraSystem.enableBossFinalMode === "function") {
                window.loucuraSystem.enableBossFinalMode(true);
            }

            // Garante que a loucura vai para 100 sem depender de matar inimigos
            if (window.loucuraSystem && typeof window.loucuraSystem.setValue === "function") {
                window.loucuraSystem.setValue(100);
            } else if (window.loucuraSystem) {
                window.loucuraSystem.loucura = 100;
                if (typeof window.loucuraSystem._syncHud === "function") window.loucuraSystem._syncHud();
            }
        } catch (e) {}

        // Troca o cenário de fundo
        if (this.scene.fundo) this.scene.fundo.setTexture("boss_pt2");
        if (this.scene.frente) this.scene.frente.setTexture("boss_pt2");

        // Se boss_pt2.png tiver dimensões diferentes de boss_pt1.png, descomente:
        // this.scene.worldWidth = this.scene.frente.displayWidth;
        // this.scene.physics.world.setBounds(0, 0, this.scene.worldWidth, this.scene.worldHeight);
        // this.scene.cameras.main.setBounds(0, 0, this.scene.worldWidth, this.scene.worldHeight);

        // Troca as animações do boss para a forma "transtornada"
        this._animResp = this._animRespTranstornado || this._animResp;
        this._animAtaqueCurto = this._animAtaqueCurtoTranstornado || this._animAtaqueCurto;

        // Vida cheia, fase 2
        this.health = this.maxHealth;
        this.phase = 2;
        this.isTransforming = false;
        this.state = "IDLE";
        this.direction = 1;

        // Reabilita física e visual
        this.sprite.body.setAllowGravity(true);
        this.sprite.clearTint();

        this._swapBossAnim(this._animResp);
        this._showHealthBar();
        this._updateHealthBar();
        this._animateHealthBar();


        // Garante que o player saiu de qualquer animação presa
        if (player) {
            playerIsAttacking = false;
            comboQueued = false;
            comboStep = 0;

            if (player.anims) {
                player.anims.stop();
                player.play("idle", true);
            }
        }

        // Libera novamente o jogo após a transformação
        gamePaused = false;

        if (typeof SaveManager !== "undefined") {
            SaveManager.salvarSnapshotBoss("fase2");
        }

        if (typeof escKey !== "undefined" && escKey) {
            escKey.enabled = true;
        }
        playerIsAttacking = false;
        comboQueued = false;
        comboStep = 0;

        if (player.attackHitbox) {
            player.attackHitbox.destroy();
            player.attackHitbox = null;
        }

        player.body.setVelocity(0, player.body.velocity.y);

        // Reset forçado do estado do player
        playerIsAttacking = false;
        comboQueued = false;
        comboStep = 0;

        player.body.setVelocity(0, 0);

        // Simula soltar todas as teclas de ataque
        if (player.anims) {
            player.anims.stop();
            player.play("idle", true);
        }

        // Força uma atualização de movimento após a transformação
        this.scene.time.delayedCall(50, () => {
            playerIsAttacking = false;
        });

        this.scene.time.delayedCall(200, () => {
            playerIsAttacking = false;
        });

        this.scene.time.delayedCall(500, () => {
            playerIsAttacking = false;
        });
    }

    // ========================================================
    // die — executado quando HP chega a 0
    // ========================================================
    // DEPOIS (correto):
    die() {
        if (this.isDead) return;
        this.isDead = true;
        if (window.LoucuraOverlay) window.LoucuraOverlay.desativar();

        this._destroyPurpleBall();

        if (this._bossPoisonTimer) {
            try { this._bossPoisonTimer.destroy(); } catch (e) {}
            this._bossPoisonTimer = null;
        }
        this._bossPoisonPlayerToken += 1;

        this.sprite.body.setVelocity(0, 0);
        this.sprite.body.setAllowGravity(false);

        this._hideHealthBar();

        if (typeof adicionarAlmas === "function") {
            adicionarAlmas(300);
        }

        if (typeof SaveManager !== "undefined") {
            SaveManager.marcarInimigoMorto("boss_primeiro");
            SaveManager.salvarAuto();
        }

        this.scene.tweens.add({
            targets: this.sprite,
            alpha: 0,
            scaleX: 0.4,
            scaleY: 0.4,
            angle: 20,
            duration: 1200,
            ease: "Power2",
            onComplete: () => { this._destroy(); }
        });

        // Transição para CenaFinal gerenciada por Fase2Scene.update()
        // ao detectar boss.isDead = true. Nenhuma tela DOM aqui.
    }

    _showVictoryScreen() {
        let overlay = document.createElement("div");
        overlay.style.cssText =
            "position:fixed;top:0;left:0;width:100vw;height:100vh;" +
            "background:rgba(0,0,0,0);transition:background 2s ease;" +
            "z-index:99999;pointer-events:all;display:flex;align-items:center;justify-content:center;";
        document.body.appendChild(overlay);

        setTimeout(() => { overlay.style.background = "rgba(0,0,0,0.88)"; }, 80);

        let box = document.createElement("div");
        box.style.cssText =
            "text-align:center;font-family:'Courier New',monospace;" +
            "opacity:0;transition:opacity 1.5s ease;";
        box.innerHTML = `
            <p style="color:#ffcc66;font-size:13px;letter-spacing:10px;margin:0 0 28px;text-transform:uppercase;">Vitória</p>
            <p style="color:#ffffff;font-size:40px;font-weight:bold;letter-spacing:5px;margin:0 0 18px;">BOSS DERROTADO</p>
            <p style="color:#888;font-size:13px;margin:0 0 38px;">+300 almas coletadas</p>
            <button onclick="fecharBossVitória(this)" style="
                background:transparent;border:1px solid #ffcc6655;color:#ffcc66;
                font-family:'Courier New',monospace;font-size:12px;letter-spacing:4px;
                padding:13px 38px;cursor:pointer;transition:all 0.25s ease;
            ">CONTINUAR</button>
        `;

        overlay.appendChild(box);
        setTimeout(() => { box.style.opacity = "1"; }, 1200);
    }

    // ============================================================
    // FASE DE IMUNIDADE — ativada ao atingir 50% HP na fase 2
    // ============================================================
    _triggerImmunityPhase() {
        if (this._immunityPhaseTriggered || this.isDead || this.isTransforming) return;
        this._immunityPhaseTriggered = true;
        this._immunityActive = true;
        this._immunityEnemiesDead = 0;
        this._immunityEnemies = [];

        this.state = "IMMUNE";
        this._attackScheduled = false;
        this._attackHitDealt = false;
        this._isStunned = false;

        if (this._knockbackTimer) {
            try { this._knockbackTimer.remove(false); } catch (e) {}
            this._knockbackTimer = null;
        }

        if (this.sprite && this.sprite.body) {
            this.sprite.body.setVelocityX(0);
        }

        // Limpa tint de telegrafagem (vermelho) antes de aplicar o azul de imunidade
        if (this.sprite) {
            this.sprite.clearTint();
            this.sprite.setTint(0x4488ff);
        }

        this._swapBossAnim(this._animResp);

        this._showImmunityUI();
        this._spawnImmunityEnemies();

        console.log("[Boss] Fase de imunidade iniciada.");
    }

    _spawnImmunityEnemies() {
        const scene = this.scene;

        const p1   = scene.plataforma1;
        const p1X  = p1 ? p1.x      : 120;
        const p1Y  = p1 ? p1.y      : 405;
        const p1H  = p1 ? p1.height : 24;

        const p2   = scene.plataforma2;
        const p2X  = p2 ? p2.x      : 1610;
        const p2Y  = p2 ? p2.y      : 405;
        const p2H  = p2 ? p2.height : 24;

        const platTop1 = p1Y - p1H / 2;
        const platTop2 = p2Y - p2H / 2;

        const minoY1 = platTop1 - 93;
        const minoY2 = platTop2 - 93;

        const minoXMin1 = p1X - 90;
        const minoXMax1 = p1X + 90;
        const minoXMin2 = p2X - 100;
        const minoXMax2 = p2X + 100;

        // ── MINOTAURO 1 — plataforma 1 ──────────────────────────────────────
        const minotauro1 = createMinotauro(
            scene, p1X, minoY1,
            minoXMin1 + 10, minoXMax1 - 10, null
        );
        minotauro1.spawnY = minoY1;

        const clampFn1 = () => {
            if (!minotauro1 || !minotauro1.active || minotauro1.isDying) {
                scene.events.off('preupdate', clampFn1);
                return;
            }
            if (minotauro1.x < minoXMin1) {
                minotauro1.x = minoXMin1;
                if (minotauro1.body) minotauro1.body.velocity.x = 0;
            } else if (minotauro1.x > minoXMax1) {
                minotauro1.x = minoXMax1;
                if (minotauro1.body) minotauro1.body.velocity.x = 0;
            }
        };
        scene.events.on('preupdate', clampFn1);
        this._immunityEnemyClampFns.push(clampFn1);

        minotauro1.once("destroy", () => { this._onImmunityEnemyDied(); });
        this._immunityEnemies.push(minotauro1);

        // ── MINOTAURO 2 — plataforma 2 ──────────────────────────────────────
        const minotauro2 = createMinotauro(
            scene, p2X, minoY2,
            minoXMin2 + 10, minoXMax2 - 10, null
        );
        minotauro2.spawnY = minoY2;

        const clampFn2 = () => {
            if (!minotauro2 || !minotauro2.active || minotauro2.isDying) {
                scene.events.off('preupdate', clampFn2);
                return;
            }
            if (minotauro2.x < minoXMin2) {
                minotauro2.x = minoXMin2;
                if (minotauro2.body) minotauro2.body.velocity.x = 0;
            } else if (minotauro2.x > minoXMax2) {
                minotauro2.x = minoXMax2;
                if (minotauro2.body) minotauro2.body.velocity.x = 0;
            }
        };
        scene.events.on('preupdate', clampFn2);
        this._immunityEnemyClampFns.push(clampFn2);

        minotauro2.once("destroy", () => { this._onImmunityEnemyDied(); });
        this._immunityEnemies.push(minotauro2);

        // ── 3 FANTASMAS — flutuam na base do arena ──────────────────────────
        [380, 850, 1280].forEach((fx) => {
            const f = createEnemy(scene, fx, 530, fx - 120, fx + 120, 12);
            f.saveId = null;

            f.body.setSize(50, 60);
            f.body.setOffset(37, 30);
            f.body.checkCollision.none = false;

            f.once("destroy", () => { this._onImmunityEnemyDied(); });
            this._immunityEnemies.push(f);
        });
    }

    _onImmunityEnemyDied() {
        // Guard: _cleanupImmunityEnemies seta _immunityActive = false antes de
        // destruir sprites, então chamadas de destroy() no cleanup são ignoradas aqui.
        if (!this._immunityActive) return;

        this._immunityEnemiesDead++;
        console.log(`[Boss] Servo eliminado: ${this._immunityEnemiesDead}/${this._immunityEnemiesTotal}`);

        if (this._immunityEnemiesDead >= this._immunityEnemiesTotal) {
            this._endImmunityPhase();
        }
    }

    _endImmunityPhase() {
        this._immunityActive = false;
        this._immunityPhaseCompleted = true;
        this._immunityEnemies = [];

        this._clearEnemyClamps(); // ← linha adicionada

        if (this.sprite && this.sprite.active) this.sprite.clearTint();
        this._hideImmunityUI();

        this.state = "IDLE";

        if (this.scene) {
            this.scene.cameras.main.flash(350, 220, 30, 30, true);
        }

        console.log("[Boss] Imunidade encerrada. Boss retoma combate com 50% HP.");

        if (typeof SaveManager !== "undefined") {
            SaveManager.salvarSnapshotBoss("fase3");
        }
    }

    _cleanupImmunityEnemies() {
        this._immunityActive = false;
        this._hideImmunityUI();
        if (this.sprite && this.sprite.active) this.sprite.clearTint();
        this._clearEnemyClamps();

        this._immunityEnemies.forEach(enemy => {
            if (!enemy) return;

            // HP bars: limpa SEMPRE, independente do estado do inimigo.
            // iniciarMorteInimigo já pode ter destruído (hpBar = null), então
            // a checagem .active evita double-destroy.
            try {
                if (enemy.hpBar && enemy.hpBar.active) {
                    enemy.hpBar.setVisible(false);
                    enemy.hpBar.destroy();
                }
            } catch(e) {}
            enemy.hpBar = null;

            try {
                if (enemy.hpBarBg && enemy.hpBarBg.active) {
                    enemy.hpBarBg.setVisible(false);
                    enemy.hpBarBg.destroy();
                }
            } catch(e) {}
            enemy.hpBarBg = null;

            if (!enemy.active) return;   // sprite já destruído
            if (enemy.isDying) return;   // animação de morte em andamento — finalizarMorteInimigo cuida

            try { enemy.destroy(); } catch(e) {}
        });

        this._immunityEnemies = [];
        this._immunityEnemiesDead = 0;
    }
    _showImmunityUI() {
        if (this._immunityText) return;
        const scene = this.scene;
        if (!scene || !scene.scale) return;

        this._immunityText = scene.add.text(
            scene.scale.width / 2,
            80,
            "✦ ELIMINE OS SERVOS ✦",
            {
                fontSize: "18px",
                fill: "#5599ff",
                fontFamily: "Courier New",
                fontStyle: "bold",
                stroke: "#000000",
                strokeThickness: 4
            }
        );
        this._immunityText.setOrigin(0.5).setDepth(1002).setScrollFactor(0);

        scene.tweens.add({
            targets: this._immunityText,
            alpha: 0.3,
            duration: 700,
            yoyo: true,
            repeat: -1
        });
    }

    _hideImmunityUI() {
        if (this._immunityText) {
            try { this._immunityText.destroy(); } catch(e) {}
            this._immunityText = null;
        }
    }

    _clearEnemyClamps() {
        if (!this._immunityEnemyClampFns) return;
        this._immunityEnemyClampFns.forEach(fn => {
            try {
                if (this.scene && this.scene.events) {
                    this.scene.events.off('preupdate', fn);
                }
            } catch(e) {}
        });
        this._immunityEnemyClampFns = [];
    }

    _destroy() {
        this._clearEnemyClamps(); // ← linha adicionada
        if (this._immunityText) { try { this._immunityText.destroy(); } catch(e) {} this._immunityText = null; }
        if (this.hpBar) { this.hpBar.destroy(); this.hpBar = null; }
        if (this.hpBarDamage) { this.hpBarDamage.destroy(); this.hpBarDamage = null; }
        if (this.hpBarBg) { this.hpBarBg.destroy(); this.hpBarBg = null; }
        if (this.hpLabel) { this.hpLabel.destroy(); this.hpLabel = null; }
        if (this.hpText) { this.hpText.destroy(); this.hpText = null; }
        if (this.sprite) { this.sprite.destroy(); this.sprite = null; }
    }
}

// ============================================================
// FACTORY — cria e retorna instância do Boss
// ============================================================
function createBoss(scene, x, y, config = {}) {
    return new Boss(scene, x, y, config);
}

// ============================================================
//fecha a tela de vitória
function fecharBossVitória(botao) {
    // O overlay full-screen do _showVictoryScreen() é um DIV com estilos bem específicos.
    // Não confiar em closest("div") porque pode retornar um container interno.
    const overlays = Array.from(document.querySelectorAll("div"));

    const overlay = overlays.find(el => {
        const cs = window.getComputedStyle(el);
        return (
            cs.position === "fixed" &&
            (cs.width === "100vw" || cs.width === "100vmax") &&
            (cs.height === "100vh" || cs.height === "100vmax") &&
            cs.zIndex === "99999"
        );
    });

    // fallback: tenta pelo closest caso não encontre pelo filtro
    const fallbackOverlay = overlay ? overlay : botao.closest("div");

    const targetOverlay = fallbackOverlay;
    if (targetOverlay) {
        // caixa interna (texto) — não trava se não achar
        const box = targetOverlay.querySelector("div");

        if (box) {
            box.style.transition = "opacity 0.6s ease";
            box.style.opacity = "0";
        }

        targetOverlay.style.transition = "opacity 0.6s ease, background 0.6s ease";
        targetOverlay.style.opacity = "0";
        targetOverlay.style.background = "rgba(0,0,0,0)";

        // Remove depois do fade (kill-switch para não deixar tela escura presa)
        setTimeout(() => {
            if (targetOverlay && targetOverlay.parentNode) targetOverlay.remove();
        }, 700);
    }

    // Kill-switch adicional: se por algum motivo o overlay correto não foi removido,
    // remove todos overlays z-index 99999 fixed que ainda existirem.
    setTimeout(() => {
        Array.from(document.querySelectorAll("div")).forEach(el => {
            const cs = window.getComputedStyle(el);
            if (cs.position === "fixed" && cs.zIndex === "99999") {
                el.remove();
            }
        });
    }, 900);

    gamePaused = false;
}
