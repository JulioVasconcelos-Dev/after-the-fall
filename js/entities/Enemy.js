// ============================================================
// ENEMY.JS — Entidade de inimigo do After The Fall
// Depende das variáveis globais: enemies, weaponDamage,
// adicionarAlmas, player, game
// ============================================================

const MINOTAURO_CONFIG = {
    maxHealth: 620,      // ← HP do Minotauro padrão — altere aqui
    damage: 35,          // ← Dano do Minotauro padrão — altere aqui
    speed: 48,
    displaySize: 185,
    detectRange: 430,
    attackRange: 125,
    attackRangeY: 125,
    attackDelayMin: 2000,
    attackDelayMax: 4000,
    soulsMin: 150, // ← Almas mínimas dropadas — altere aqui
    soulsMax: 150  // ← Almas máximas dropadas — altere aqui (igual ao min = valor fixo)
};

//=========================
// Cria um inimigo com patrulha e barra de HP
//=========================
function createEnemy(scene, x, y, patrolMinX, patrolMaxX, damage = 12) {

    let enemy = scene.add.sprite(x, y, "fantasma1");
    enemy.setDisplaySize(125, 125);
    enemy.setDepth(9);

    scene.physics.add.existing(enemy);

    enemy.body.setAllowGravity(false);
    enemy.body.setImmovable(false); // precisa ser false para perseguição funcionar
    enemy.body.setCollideWorldBounds(true);

    enemy.body.setSize(0, 0);
    enemy.body.setOffset(0, 0);
    enemy.body.checkCollision.none = true; 

    enemy.spawnY = y;

    enemy.speed = 90;
    enemy.patrolMinX = patrolMinX;
    enemy.patrolMaxX = patrolMaxX;
    enemy.direction = 1;

    enemy.maxHealth = 100;
    enemy.health = 100;
    enemy.damage = damage;

    enemy.poisoned = false;
    enemy.frozen = false;

    enemy.isKnockedBack = false;
    enemy.knockbackForce = 200;
    enemy.knockbackDuration = 180;

    // [IA] Novos estados e variáveis
    enemy.iaEstado = "patrulha";     // patrulha | perseguicao | ataque
    enemy.detectRange = 360;         // distância para detectar o jogador
    enemy.attackRange = 120;          // distância para atacar
    enemy.attackCooldown = false;    // evita atacar várias vezes seguidas
    enemy.attackDelay = 1200;        // milissegundos entre ataques

    enemy.play("fantasma_andar");

    // Barra de HP
    enemy.hpBarBg = scene.add.rectangle(x, y - 70, 54, 8, 0x222222);
    enemy.hpBarBg.setDepth(20);

    enemy.hpBar = scene.add.rectangle(x, y - 70, 54, 8, 0x44dd44);
    enemy.hpBar.setDepth(21);
    enemy.hpBar.setOrigin(0.5, 0.5);

    enemies.add(enemy);
    return enemy;
}

function createMinotauro(scene, x, y, patrolMinX, patrolMaxX, saveId) {
    let enemy = scene.add.sprite(x, y, "minotauro_idle", 0);
    enemy.setDisplaySize(MINOTAURO_CONFIG.displaySize, MINOTAURO_CONFIG.displaySize);
    enemy.setDepth(9);

    scene.physics.add.existing(enemy);

    enemy.body.setAllowGravity(true);
    enemy.body.setImmovable(false);
    enemy.body.setCollideWorldBounds(true);
    enemy.body.setSize(70, 100, false);
    enemy.body.setOffset(29, 28);

    enemy.enemyType = "minotauro";
    enemy.spawnY = y;
    enemy.speed = MINOTAURO_CONFIG.speed;
    enemy.chaseSpeedMultiplier = 1.15;
    enemy.patrolMinX = patrolMinX;
    enemy.patrolMaxX = patrolMaxX;
    enemy.direction = 1;
    enemy.flipXWhenFacingRight = false;

    enemy.maxHealth = MINOTAURO_CONFIG.maxHealth;
    enemy.health = MINOTAURO_CONFIG.maxHealth;
    enemy.damage = MINOTAURO_CONFIG.damage;
    enemy.soulsMin = MINOTAURO_CONFIG.soulsMin;
    enemy.soulsMax = MINOTAURO_CONFIG.soulsMax;
    enemy.useGravity = true;
    enemy.deathLingerMs = 2500; // tempo em ms que o último frame fica visível após a morte

    enemy.poisoned = false;
    enemy.frozen = false;
    enemy.isKnockedBack = false;
    enemy.ignoreKnockback = true;
    enemy.visualOnlyHitFreeze = true;

    enemy.iaEstado = "patrulha";
    enemy.detectRange = MINOTAURO_CONFIG.detectRange;
    enemy.attackRange = MINOTAURO_CONFIG.attackRange;
    enemy.attackRangeY = MINOTAURO_CONFIG.attackRangeY;
    enemy.attackCooldown = false;
    enemy.attackDelayMin = MINOTAURO_CONFIG.attackDelayMin;
    enemy.attackDelayMax = MINOTAURO_CONFIG.attackDelayMax;
    enemy.attackReadyAt = 0;
    enemy.isAttacking = false;
    enemy.attackHasHit = false;
    enemy.attackImpactFrame = 4;
    enemy.attackShakeDuration = 120;
    enemy.attackShakeIntensity = 0.0045;

    enemy.animIdle = "minotauro_idle_anim";
    enemy.animWalk = "minotauro_walk_anim";
    enemy.animAttack = "minotauro_attack_anim";
    enemy.animDead = "minotauro_dead_anim";
    enemy.animHit = null;

    enemy.hpBarWidth = 78;
    enemy.hpBarOffsetY = -96;

    enemy.hpBarBg = scene.add.rectangle(x, y + enemy.hpBarOffsetY, enemy.hpBarWidth, 9, 0x222222);
    enemy.hpBarBg.setDepth(20);

    enemy.hpBar = scene.add.rectangle(x, y + enemy.hpBarOffsetY, enemy.hpBarWidth, 9, 0x44dd44);
    enemy.hpBar.setDepth(21);
    enemy.hpBar.setOrigin(0.5, 0.5);

    enemy.saveId = saveId || null;

    enemy.on("animationupdate", function(anim, frame) {
        if (!enemy || !enemy.active || enemy.isDying) return;
        if (!enemy.isAttacking || enemy.attackHasHit) return;
        if (!anim || anim.key !== enemy.animAttack) return;
        if (!frame || frame.index !== enemy.attackImpactFrame) return;

        enemy.attackHasHit = true;

        try {
            if (typeof SettingsManager !== 'undefined' && SettingsManager && typeof SettingsManager.applyShake === 'function') {
                SettingsManager.applyShake(enemy.scene.cameras.main, enemy.attackShakeDuration, enemy.attackShakeIntensity);
            } else {
                enemy.scene.cameras.main.shake(enemy.attackShakeDuration, enemy.attackShakeIntensity);
            }
        } catch (e) {}

        let distAtualX = Math.abs(player.x - enemy.x);
        let distAtualY = Math.abs(player.y - enemy.y);

        // ==========================================
        // COMPENSAÇÃO DE ESQUIVA (Hitbox Forgiveness)
        let alcanceEfetivoX = enemy.attackRange;
        if (typeof perfectDodgeWindowAtiva !== "undefined" && perfectDodgeWindowAtiva) {
            alcanceEfetivoX += 160; 
        }
        // ==========================================

        if (distAtualX < alcanceEfetivoX && distAtualY < enemy.attackRangeY) {
            hitPlayer(null, enemy);
        }
    });

    enemy.on("animationcomplete", function(anim) {
        if (!enemy || !enemy.active || enemy.isDying) return;
        if (!anim) return;
        if (anim.key === enemy.animDead) return; // deixa iniciarMorteInimigo cuidar da morte
        if (anim.key !== enemy.animAttack) return;

        enemy.isAttacking = false;
        enemy.attackCooldown = false;
        enemy.attackReadyAt = enemy.scene.time.now + Phaser.Math.Between(enemy.attackDelayMin, enemy.attackDelayMax);
        enemy.iaEstado = "perseguicao";
        playEnemyAnimation(enemy, enemy.animWalk);
    });

    enemy.play(enemy.animIdle);
    enemies.add(enemy);
    return enemy;
}

function createEnemyHorde(scene, centerX, y, amount = 6, spacing = 120) {
    let startX = centerX - ((amount - 1) * spacing) / 2;

    for (let i = 0; i < amount; i++) {
        let enemyX = startX + i * spacing;
        let enemyId = "horda_" + centerX + "_" + i;

        if (SaveManager.inimigoMorto(enemyId)) {
            continue;
        }

        let enemy = createEnemy(
            scene,
            enemyX,
            y,
            enemyX - 100,
            enemyX + 100,
            15
        );

        enemy.saveId = enemyId;
    }
}

function spawnReforcoProximoAoPlayer(scene) {
    if (enemySpawnPoolRemaining <= 0) return;
    if (!player || !player.active) return;
    if (Math.random() > REFORCO_CHANCE) return;

    let lado = Math.random() < 0.5 ? -1 : 1;
    let distancia = REFORCO_DISTANCIA_MIN + Math.random() * (REFORCO_DISTANCIA_MAX - REFORCO_DISTANCIA_MIN);
    let spawnX = player.x + lado * distancia;

    spawnX = Phaser.Math.Clamp(spawnX, REFORCO_LIMITE_MAPA_MIN, REFORCO_LIMITE_MAPA_MAX);

    let novoInimigo = createEnemy(scene, spawnX, REFORCO_Y, spawnX - 100, spawnX + 100, 15);
    novoInimigo.iaEstado = "perseguicao"; // já nasce perseguindo, sem precisar detectar

    enemySpawnPoolRemaining--;
}

function playEnemyAnimation(enemy, animKey) {
    if (!enemy || !enemy.active || !enemy.anims || !animKey) return;
    if (!enemy.anims.isPlaying || enemy.anims.getName() !== animKey) {
        enemy.play(animKey);
    }
}

function setEnemyFacing(enemy, direction) {
    if (!enemy) return;
    enemy.direction = direction;
    let flipWhenFacingRight = enemy.flipXWhenFacingRight !== false;
    enemy.setFlipX(direction === 1 ? flipWhenFacingRight : !flipWhenFacingRight);
}

function getEnemyAttackWait(enemy) {
    if (!enemy || enemy.attackDelayMin === undefined || enemy.attackDelayMax === undefined) {
        return 0;
    }
    return Phaser.Math.Between(enemy.attackDelayMin, enemy.attackDelayMax);
}

var _enemyLastHP = new WeakMap();

function atualizarBarraHPOtimizado(enemy) {
    var larguraBase = enemy.hpBarWidth || 54;
    var offsetY = enemy.hpBarOffsetY !== undefined ? enemy.hpBarOffsetY : -70;

    if (enemy.hpBarBg) {
        enemy.hpBarBg.setPosition(enemy.x, enemy.y + offsetY);
    }

    if (enemy.hpBar) {
        var barraLargura = larguraBase * (enemy.health / enemy.maxHealth);
        enemy.hpBar.setPosition(
            enemy.x - larguraBase / 2 + barraLargura / 2,
            enemy.y + offsetY
        );
    }

    var currentHP = enemy.health;
    var lastHP = _enemyLastHP.get(enemy);
    if (lastHP === currentHP) return;
    _enemyLastHP.set(enemy, currentHP);
    atualizarBarraHP(enemy);
}

//=========================
// Atualiza movimento e barra de HP de todos os inimigos
//=========================
function updateEnemies() {
    if (!player || !player.active) return;
    if (!enemies || enemies.countActive() === 0) return;

    var camScrollX = 0;
    var viewWidth = 0;
    try {
        var cam = player.scene && player.scene.cameras && player.scene.cameras.main;
        if (cam) {
            camScrollX = cam.scrollX;
            viewWidth = cam.width;
        }
    } catch(e) {}

    var cullMargin = 400;
    var minX = camScrollX - cullMargin;
    var maxX = camScrollX + viewWidth + cullMargin;

    enemies.children.iterate(function(enemy) {
        if (!enemy || !enemy.active) return;
        if (enemy.bossInstance) return;

        if (enemy.isDying) {
            if (enemy.body) {
                enemy.body.setVelocityX(0);
                enemy.body.setVelocityY(0);
            }
            return;
        }

        var enemyVisible = enemy.x >= minX && enemy.x <= maxX;

        if (!enemyVisible) {
            if (!enemy.useGravity && enemy.body) {
                enemy.body.setVelocityX(0);
            }
            if (enemy.hpBar) enemy.hpBar.setVisible(false);
            if (enemy.hpBarBg) enemy.hpBarBg.setVisible(false);
            return;
        } else {
            if (enemy.hpBar) enemy.hpBar.setVisible(true);
            if (enemy.hpBarBg) enemy.hpBarBg.setVisible(true);
        }

        if (enemy.isKnockedBack) {
            enemy.setPosition(enemy.x, enemy.spawnY);
            atualizarBarraHPOtimizado(enemy);
            return;
        }

        if (enemy.frozen) {
            enemy.body.setVelocityX(0);
            if (!enemy.useGravity) {
                enemy.body.setVelocityY(0);
                enemy.setPosition(enemy.x, enemy.spawnY);
            }
            atualizarBarraHPOtimizado(enemy);
            return;
        }

        var distX = player.x - enemy.x;
        var distAbs = Math.abs(distX);
        var distY = Math.abs(player.y - enemy.y);

        var jogadorProximo = distAbs < enemy.detectRange && distY < 220;
        var jogadorNoAlcanceDeAtaque = distAbs < enemy.attackRange && distY < (enemy.attackRangeY || 120);

        //=========================
        // MÁQUINA DE ESTADOS DA IA
        //=========================

        if (enemy.iaEstado === "patrulha") {

            // Transição: detectou o jogador → perseguição
            if (jogadorProximo) {
                enemy.iaEstado = "perseguicao";
            }

            // Movimento de patrulha normal
            if (enemy.x <= enemy.patrolMinX) {
                enemy.direction = 1;
            } else if (enemy.x >= enemy.patrolMaxX) {
                enemy.direction = -1;
            }

            enemy.body.setVelocityX(enemy.speed * enemy.direction);
            if (!enemy.useGravity) enemy.body.setVelocityY(0);
            setEnemyFacing(enemy, enemy.direction);

            playEnemyAnimation(enemy, enemy.animWalk || "fantasma_andar");

        } else if (enemy.iaEstado === "perseguicao") {

            // Transição: perdeu o jogador → volta à patrulha
            if (!jogadorProximo) {
                enemy.iaEstado = "patrulha";
                enemy.attackReadyAt = 0;
            }

            // Transição: chegou perto o suficiente → ataque
            if (jogadorNoAlcanceDeAtaque) {
                enemy.iaEstado = "ataque";
            }

            // Persegue o jogador — vai na direção dele
            let direcao = distX > 0 ? 1 : -1;
            enemy.body.setVelocityX(enemy.speed * (enemy.chaseSpeedMultiplier || 1.4) * direcao);
            if (!enemy.useGravity) enemy.body.setVelocityY(0);
            setEnemyFacing(enemy, direcao);

            playEnemyAnimation(enemy, enemy.animWalk || "fantasma_andar");

        } else if (enemy.iaEstado === "ataque") {

            // Para de se mover ao atacar
            enemy.body.setVelocityX(0);
            if (!enemy.useGravity) enemy.body.setVelocityY(0);

            // Transição: jogador saiu do alcance de ataque → perseguição
            // Transição: jogador saiu do alcance de ataque → perseguição
            if (!jogadorNoAlcanceDeAtaque) {
                enemy.iaEstado = "perseguicao";
                enemy.attackReadyAt = 0;
                enemy.isAttacking = false;
                enemy.attackCooldown = false; // impede travamento permanente quando animação é interrompida
                enemy.attackHasHit = false;   // limpa flag de hit para o próximo ciclo
            }

            let direcaoAtaque = distX > 0 ? 1 : -1;
            setEnemyFacing(enemy, direcaoAtaque);

            if (enemy.isAttacking) {
                if (!enemy.useGravity) enemy.setPosition(enemy.x, enemy.spawnY);
                atualizarBarraHPOtimizado(enemy);
                return;
            }

            if (enemy.attackDelayMin !== undefined && enemy.attackDelayMax !== undefined) {
                if (!enemy.attackReadyAt) {
                    enemy.attackReadyAt = enemy.scene.time.now + getEnemyAttackWait(enemy);
                }

                if (enemy.scene.time.now < enemy.attackReadyAt) {
                    playEnemyAnimation(enemy, enemy.animIdle || enemy.animWalk || "fantasma_andar");
                    if (!enemy.useGravity) enemy.setPosition(enemy.x, enemy.spawnY);
                    atualizarBarraHPOtimizado(enemy);
                    return;
                }
            }

            // Executa o ataque se não estiver em cooldown
            if (!enemy.attackCooldown) {
                enemy.attackCooldown = true;

                // Animação de ataque
                enemy.isAttacking = true;
                enemy.attackHasHit = false;
                enemy.play(enemy.animAttack || "fantasma_ataque");

                // Dano é aplicado no meio da animação (400ms)
                let scene = enemy.scene;

                if (enemy.attackImpactFrame === undefined || enemy.attackImpactFrame === null) {
                    scene.time.delayedCall(400, function() {
                        if (!enemy || !enemy.active || enemy.isDying) return;

                    // Checa se o jogador ainda está no alcance antes de causar dano
                        let distAtualX = Math.abs(player.x - enemy.x);
                        let distAtualY = Math.abs(player.y - enemy.y);

                        // ==========================================
                        // COMPENSAÇÃO DE ESQUIVA (Hitbox Forgiveness)
                        // Aumenta o alcance do inimigo em 160px se a janela de esquiva estiver aberta
                        let alcanceEfetivoX = enemy.attackRange;
                        if (typeof perfectDodgeWindowAtiva !== "undefined" && perfectDodgeWindowAtiva) {
                            alcanceEfetivoX += 160; 
                        }
                        // ==========================================

                        if (distAtualX < alcanceEfetivoX && distAtualY < (enemy.attackRangeY || 120)) {
                            hitPlayer(null, enemy);
                        }
                    });

                    // Cooldown termina após attackDelay
                    scene.time.delayedCall(enemy.attackDelay, function() {
                        if (enemy && enemy.active && !enemy.isDying) {
                            enemy.attackCooldown = false;
                            enemy.isAttacking = false;
                            playEnemyAnimation(enemy, enemy.animWalk || "fantasma_andar");
                        }
                    });
                }
            }
        }

        // Trava o Y para inimigos sem gravidade (fantasmas)
        if (!enemy.useGravity) {
            enemy.setPosition(enemy.x, enemy.spawnY);
        }

        // Atualiza barra de HP (só quando o dano mudou)
        atualizarBarraHPOtimizado(enemy);
    });
}

// Função auxiliar separada para não repetir código
function atualizarBarraHP(enemy) {
    let larguraBase = enemy.hpBarWidth || 54;
    let offsetY = enemy.hpBarOffsetY !== undefined ? enemy.hpBarOffsetY : -70;

    if (enemy.hpBarBg) {
        enemy.hpBarBg.setPosition(enemy.x, enemy.y + offsetY);
    }

    if (enemy.hpBar) {
        let pct = enemy.health / enemy.maxHealth;
        let barraLargura = larguraBase * pct;

        let cor;
        if (pct > 0.6) cor = 0x44dd44;
        else if (pct > 0.3) cor = 0xffcc00;
        else cor = 0xff3333;

        enemy.hpBar.setFillStyle(cor);
        enemy.hpBar.setSize(Math.max(0, barraLargura), 8);
        enemy.hpBar.setPosition(
            enemy.x - larguraBase / 2 + barraLargura / 2,
            enemy.y + offsetY
        );
    }
}

function applyEnemyKnockback(enemy) {
    if (!enemy || !enemy.active || !enemy.body) {
        return;
    }
    if (enemy.ignoreKnockback) {
        return;
    }

    let scene = enemy.scene;

    enemy.isKnockedBack = true;

    let direction = enemy.x >= player.x ? 1 : -1;

    enemy.body.setVelocityX(direction * enemy.knockbackForce);
    enemy.body.setVelocityY(0);

    if (enemy.animHit && enemy.anims && enemy.anims.currentAnim?.key !== enemy.animHit) {
        enemy.play(enemy.animHit);
    } else if (!enemy.animHit && enemy.anims && enemy.anims.currentAnim?.key !== "fantasma_hit") {
        enemy.play("fantasma_hit");
    }

    scene.time.delayedCall(enemy.knockbackDuration, function() {
        if (!enemy || !enemy.active || !enemy.body) {
            return;
        }

        enemy.isKnockedBack = false;
        enemy.body.setVelocityX(0);
        enemy.iaEstado = "perseguicao";
    });
}

const ENEMY_DROPS = [
    { itemKey: "agua_benta", chance: 0.25 }, // 25%
    { itemKey: "cruz", chance: 0.10 }        // 10%
];

function sortearDropInimigo() {
    let sorteio = Math.random();
    let acumulado = 0;

    for (let i = 0; i < ENEMY_DROPS.length; i++) {
        acumulado += ENEMY_DROPS[i].chance;

        if (sorteio < acumulado) {
            return ENEMY_DROPS[i].itemKey;
        }
    }

    return null;
}

function aplicarDropInimigo() {
    let itemDropado = sortearDropInimigo();

    if (!itemDropado) return;

    let adicionouAoManager = true;
    if (typeof InventarioManager !== "undefined" && InventarioManager.adicionarItem) {
        adicionouAoManager = InventarioManager.adicionarItem(itemDropado);
    }

    if (adicionouAoManager && typeof inventory !== "undefined" && Array.isArray(inventory)) {
        inventory.push(itemDropado);
    }

    if (typeof updateSelectedItemText === "function") {
        updateSelectedItemText();
    }

    if (
        typeof renderizarSlots === "function" &&
        typeof inventoryOpen !== "undefined" &&
        inventoryOpen
    ) {
        renderizarSlots();
    }

    if (typeof SaveManager !== "undefined" && SaveManager.salvarAuto) {
        SaveManager.salvarAuto();
    }
}

function finalizarMorteInimigo(enemy, scene) {
    try {
        if (
            typeof window !== "undefined" &&
            window.loucuraSystem &&
            typeof window.loucuraSystem.add === "function"
        ) {
            try {
                window.loucuraSystem.add(2);
            } catch (e) {}
        }
    } catch (e) {}

    let soulsMin = (enemy.soulsMin !== undefined) ? enemy.soulsMin : 40;
    let soulsMax = (enemy.soulsMax !== undefined) ? enemy.soulsMax : 80;
    let soulsDropadas = Math.floor(soulsMin + Math.random() * (soulsMax - soulsMin + 1));

    if (typeof spawnSoulOrbs === 'function') {
        spawnSoulOrbs(scene, enemy.x, enemy.y, soulsDropadas);
    } else {
        adicionarAlmas(soulsDropadas);
    }
    aplicarDropInimigo();

    if (enemy.saveId) {
        SaveManager.marcarInimigoMorto(enemy.saveId);
    }

    SaveManager.salvarAuto();

    spawnReforcoProximoAoPlayer(scene);

    enemy.destroy();
}

function iniciarMorteInimigo(enemy, scene) {
    if (!enemy || !enemy.active || enemy.isDying) return;

    // Mostra blood FX na morte
    if (typeof FXSystem !== 'undefined') {
        FXSystem.showBloodDeath(enemy);
    }

    enemy.isDying = true;
    enemy.iaEstado = "morto";
    enemy.attackCooldown = true;
    enemy.isAttacking = false;

    if (enemy.body) {
        enemy.body.setVelocity(0, 0);
        enemy.body.checkCollision.none = true;
        enemy.body.enable = false;
    }

    if (enemy.hpBar) {
        enemy.hpBar.destroy();
        enemy.hpBar = null;
    }
    if (enemy.hpBarBg) {
        enemy.hpBarBg.destroy();
        enemy.hpBarBg = null;
    }

    if (enemy.animDead) {
        enemy.clearTint();
        enemy.play(enemy.animDead, true);
        enemy.once("animationcomplete", function(anim) {
            if (!anim || anim.key !== enemy.animDead) return;
            let lingerMs = enemy.deathLingerMs || 0;
            if (lingerMs > 0) {
                scene.time.delayedCall(lingerMs, function() {
                    if (enemy && enemy.active) {
                        finalizarMorteInimigo(enemy, scene);
                    }
                });
            } else {
                finalizarMorteInimigo(enemy, scene);
            }
        });
        return;
    }

    finalizarMorteInimigo(enemy, scene);
}

//=========================
// Aplica dano em um inimigo
//=========================
function damageEnemy(enemy, dano = null, aplicarKnockback = null, isAguaBenta = false) {
    if (!enemy || !enemy.active || enemy.isDying) return;

    // ── SE É UM BOSS — delega para o Boss.takeDamage() ────────────
    // Dano base
    let danoFinal = dano !== null ? dano : weaponDamage;

    // Multiplicadores (só em ataques diretos do player, dano === null)
    if (dano === null) {
        if (typeof furyAtiva !== "undefined" && furyAtiva) {
            danoFinal = Math.round(danoFinal * FURY_DANO_MULTIPLICADOR);
        }
        if (typeof _counterAttackNextHit !== "undefined" && _counterAttackNextHit) {
            danoFinal = Math.round(danoFinal * COUNTER_ATTACK_MULTIPLICADOR);
            _counterAttackNextHit = false;
            counterAttackTargetEnemy = null; // limpa o alvo após consumir
            if (counterAttackExpiryTimer) { clearTimeout(counterAttackExpiryTimer); counterAttackExpiryTimer = null; }
            counterAttackPronto = false;
            try { player.scene.cameras.main.flash(120, 255, 200, 50, true); } catch(e) {}
        }
    }

    // Boss: delega com dano já calculado (incluindo multiplicadores)
    if (enemy.bossInstance && typeof enemy.bossInstance.takeDamage === "function") {
        enemy.bossInstance.takeDamage(danoFinal, playerDirection, isAguaBenta);
        return;
    }
    enemy.health -= danoFinal;

    let deveAplicarKnockback = aplicarKnockback !== null ? aplicarKnockback : dano === null;

    if (deveAplicarKnockback) {
        applyEnemyKnockback(enemy);
    }

    // Flash branco ao tomar dano (setTint funciona em sprites)
    enemy.setTint(0xffffff);

    let scene = enemy.scene;

    if (enemy.health <= 0) {
        iniciarMorteInimigo(enemy, scene);
        return;
    }

    // Toca animação de hit
    if (enemy.animHit) {
        enemy.play(enemy.animHit);
    } else if (!enemy.visualOnlyHitFreeze) {
        enemy.play("fantasma_hit");
    }

    scene.time.delayedCall(200, function() {
        if (enemy.active && !enemy.isDying) {
            // Restaura a cor correta após o flash
            if (enemy.poisoned && enemy.frozen) {
                enemy.setTint(0x9b59b6);
            } else if (enemy.poisoned) {
                enemy.setTint(0x9b59b6);
            } else if (enemy.frozen) {
                enemy.setTint(0x66ccff);
            } else {
                enemy.clearTint(); // sem efeito: volta ao normal
            }
            if (!enemy.visualOnlyHitFreeze) {
                playEnemyAnimation(enemy, enemy.animWalk || "fantasma_andar");
            }
        }
    });
}

//=========================
// Dano ao jogador ao encostar no inimigo
//=========================
function hitPlayer(playerObject, enemy) {
    if (!enemy || !enemy.active || enemy.isDying) return;

    // Esquiva ativa: cancela o hit
    if (typeof isDodging !== "undefined" && isDodging) {
        if (typeof perfectDodgeWindowAtiva !== "undefined" && perfectDodgeWindowAtiva) {
            counterAttackTargetEnemy = enemy; // salva o inimigo que gerou a esquiva perfeita
            try { triggerPerfectDodge(player.scene); } catch(e) {}
        }
        return;
    }

    // Defesa ativa: cancela dano e knockback
    if (typeof isDefending !== "undefined" && isDefending) {
        return;
    }

    if (!playerCanTakeDamage) return;

    playerHealth = Math.max(0, playerHealth - (enemy.damage || 25));

    if (typeof window.__hudFadeManager !== 'undefined') {
        window.__hudFadeManager.onActivity();
    }

    let hudFrame = document.getElementById("hud-jogo");
    if (
        hudFrame &&
        hudFrame.contentDocument &&
        hudFrame.contentDocument.readyState === "complete" &&
        hudFrame.contentWindow.atualizarVida
    ) {
        hudFrame.contentWindow.atualizarVida(playerHealth);
    }

    playerCanTakeDamage = false;
    player.setTint(0xff7777);

    if (player.x < enemy.x) {
        player.body.setVelocityX(-350);
    } else {
        player.body.setVelocityX(350);
    }

    player.body.setVelocityY(-250);

    let scene = player.scene;

    scene.time.delayedCall(800, function() {
        if (scene.jogadorMorto) return;
        playerCanTakeDamage = true;
        player.clearTint();
    });

    if (playerHealth <= 0) {
        respawnPlayer();
    }
}

//=========================
// Água benta — paralisa e envenena o inimigo
//=========================
function useAguaBenta(scene) {
    if (!player || !player.active || !scene) return;
    if (!removeInventoryItem("agua_benta")) return;

    playerIsAttacking = true;
    comboStep = 0;
    player.body.setVelocityX(0);

    let animDone = false;
    let unlockPlayer = () => {
        if (animDone) return;
        animDone = true;
        playerIsAttacking = false;
        comboStep = 0;
        if (player && player.active) {
            try { player.play("idle", true); } catch (e) {}
        }
    };

    try {
        if (scene.anims.exists("jogar_agua_benta")) {
            player.play("jogar_agua_benta");
            player.once("animationcomplete", (anim) => {
                if (anim.key === "jogar_agua_benta") unlockPlayer();
            });
        }
    } catch (e) {
        console.warn("[AguaBenta] Erro ao tocar animação do player:", e);
    }

    scene.time.delayedCall(600, unlockPlayer);

    let px = player.x + playerDirection * 40;
    let py = player.y;
    let projectile = null;

    try {
        if (scene.textures.exists("aguabentajogada") && scene.anims.exists("agua_benta_voo")) {
            projectile = scene.add.sprite(px, py, "aguabentajogada");
            projectile.setDisplaySize(120, 120);
            projectile.play("agua_benta_voo");
        } else {
            projectile = scene.add.circle(px, py, 10, 0x66ccff);
        }
    } catch (e) {
        console.warn("[AguaBenta] Erro ao criar projétil, usando fallback:", e);
        projectile = scene.add.circle(px, py, 10, 0x66ccff);
    }

    if (!projectile) return;

    projectile.setDepth(25);
    scene.physics.add.existing(projectile);
    projectile.body.setAllowGravity(true);
    projectile.body.setVelocityX(playerDirection * 800);
    projectile.body.setVelocityY(-350);

    let checagem = scene.time.addEvent({
        delay: 32,
        loop: true,
        callback: function() {
            if (!projectile || !projectile.active) {
                checagem.destroy();
                return;
            }

            enemies.children.iterate(function(enemy) {
                if (!enemy || !enemy.active || enemy.isDying) return;

                let dist = Phaser.Math.Distance.Between(
                    projectile.x, projectile.y,
                    enemy.x, enemy.y
                );

                if (dist > 70) return;

                projectile.destroy();
                checagem.destroy();

                damageEnemy(enemy, 20, null, true);
                if (!enemy.active || enemy.isDying) return;

                if (!enemy.frozen) {
                    enemy.frozen = true;
                    enemy.setTint(0x66ccff);

                    scene.time.delayedCall(3000, function() {
                        if (enemy.active && !enemy.isDying) {
                            enemy.frozen = false;
                            if (enemy.poisoned) {
                                enemy.setTint(0x9b59b6);
                            } else {
                                enemy.clearTint();
                            }
                        }
                    });
                }

                if (!enemy.poisoned) {
                    enemy.poisoned = true;
                    enemy.setTint(0x9b59b6);

                    let ticksRestantes = 5;

                    let poisonTimer = scene.time.addEvent({
                        delay: 800,
                        repeat: ticksRestantes - 1,
                        callback: function() {
                            if (!enemy || !enemy.active || enemy.isDying) {
                                poisonTimer.destroy();
                                return;
                            }

                            // Se o alvo ainda estiver congelado (fantasma) ou congelado
                            // via água benta (boss), não reaplica knockback no boss.
                            damageEnemy(enemy, 10, null, !!enemy.frozen);
                            ticksRestantes--;

                            if (ticksRestantes <= 0) {
                                if (enemy.active && !enemy.isDying) {
                                    enemy.poisoned = false;
                                    if (enemy.frozen) {
                                        enemy.setTint(0x66ccff);
                                    } else {
                                        enemy.clearTint();
                                    }
                                }
                            }
                        }
                    });
                }
            });
        }
    });

    scene.time.delayedCall(1000, function() {
        if (projectile.active) projectile.destroy();
        checagem.destroy();
    });
}
