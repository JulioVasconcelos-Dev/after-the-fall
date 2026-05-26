// ============================================================
// ENEMY.JS — Entidade de inimigo do After The Fall
// Depende das variáveis globais: enemies, weaponDamage,
// adicionarAlmas, player, game
// ============================================================

//=========================
// Cria um inimigo com patrulha e barra de HP
//=========================
function createEnemy(scene, x, y, patrolMinX, patrolMaxX, damage = 25) {

    // Troca scene.add.rectangle por scene.add.sprite
    let enemy = scene.add.sprite(x, y, "fantasma1");

    // Define o tamanho visual do sprite
    enemy.setDisplaySize(96, 96); // 64px original escalado — ajuste se quiser maior/menor
    enemy.setDepth(10);

    // Adiciona física ao sprite
    scene.physics.add.existing(enemy);

    enemy.body.setAllowGravity(true);
    enemy.body.setCollideWorldBounds(true);
    enemy.body.setImmovable(true);

    // Ajusta o hitbox de colisão (pode ser menor que o sprite visual)
    enemy.body.setSize(36, 44);   // largura, altura do hitbox
    enemy.body.setOffset(6, 4);   // deslocamento para centralizar

    enemy.speed = 90;
    enemy.patrolMinX = patrolMinX;
    enemy.patrolMaxX = patrolMaxX;
    enemy.direction = 1;

    enemy.maxHealth = 100;
    enemy.health = 100;
    enemy.damage = damage;
    enemy.body.setVelocityX(enemy.speed);

    enemy.poisoned = false;
    enemy.frozen = false;

    // Inicia a animação de andar imediatamente
    enemy.play("fantasma_andar");

    // Barra de HP — fundo
    enemy.hpBarBg = scene.add.rectangle(x, y - 38, 54, 8, 0x222222);
    enemy.hpBarBg.setDepth(20);

    // Barra de HP — preenchimento
    enemy.hpBar = scene.add.rectangle(x, y - 38, 54, 8, 0x44dd44);
    enemy.hpBar.setDepth(21);
    enemy.hpBar.setOrigin(0.5, 0.5);

    enemies.add(enemy);
    return enemy;
}

//=========================
// Atualiza movimento e barra de HP de todos os inimigos
//=========================
function updateEnemies() {
    enemies.children.iterate(function(enemy) {
        if (!enemy || !enemy.active) return;

        // Paralisia trava o movimento
        if (!enemy.frozen) {
            if (enemy.x <= enemy.patrolMinX) {
                enemy.direction = 1;
            } else if (enemy.x >= enemy.patrolMaxX) {
                enemy.direction = -1;
            }
            enemy.body.setVelocityX(enemy.speed * enemy.direction);

            // NOVO: vira o sprite conforme a direção
            enemy.setFlipX(enemy.direction === 1);

            // Toca animação de andar se não estiver tocando
            if (!enemy.anims.isPlaying || enemy.anims.getName() !== "fantasma_andar") {
                enemy.play("fantasma_andar");
            }
        } else {
            enemy.body.setVelocityX(0);
        }

        // Barra de HP segue o inimigo
        if (enemy.hpBarBg) {
            enemy.hpBarBg.setPosition(enemy.x, enemy.y - 38);
        }

        if (enemy.hpBar) {
            let pct = enemy.health / enemy.maxHealth;
            let largura = 54 * pct;

            let cor;
            if (pct > 0.6) cor = 0x44dd44;
            else if (pct > 0.3) cor = 0xffcc00;
            else cor = 0xff3333;

            enemy.hpBar.setFillStyle(cor);
            enemy.hpBar.setSize(Math.max(0, largura), 8);
            enemy.hpBar.setPosition(
                enemy.x - 27 + largura / 2,
                enemy.y - 38
            );
        }
    });
}

//=========================
// Aplica dano em um inimigo
//=========================
function damageEnemy(enemy, dano = null) {
    if (!enemy || !enemy.active) return;

    let danoFinal = dano !== null ? dano : weaponDamage;
    enemy.health -= danoFinal;

    // Flash branco ao tomar dano (setTint funciona em sprites)
    enemy.setTint(0xffffff);

    let scene = game.scene.scenes[1];

    if (enemy.health <= 0) {
        if (enemy.hpBar) enemy.hpBar.destroy();
        if (enemy.hpBarBg) enemy.hpBarBg.destroy();
        adicionarAlmas(50);
        enemy.destroy();
        return;
    }

    // Toca animação de hit
    enemy.play("fantasma_hit");

    scene.time.delayedCall(200, function() {
        if (enemy.active) {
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
            enemy.play("fantasma_andar");
        }
    });
}

//=========================
// Dano ao jogador ao encostar no inimigo
//=========================
function hitPlayer(playerObject, enemy) {
    if (!playerCanTakeDamage) return;

    playerHealth = Math.max(0, playerHealth - (enemy.damage || 25));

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
    player.setFillStyle(0xff7777);

    if (player.x < enemy.x) {
        player.body.setVelocityX(-350);
    } else {
        player.body.setVelocityX(350);
    }

    player.body.setVelocityY(-250);

    let scene = game.scene.scenes[1];

    scene.time.delayedCall(800, function() {
        playerCanTakeDamage = true;
        player.setFillStyle(0xffffff);
    });

    if (playerHealth <= 0) {
        respawnPlayer();
    }
}

//=========================
// Água benta — paralisa e envenena o inimigo
//=========================
function useAguaBenta(scene) {
    removeInventoryItem("agua_benta");

    let projectile = scene.add.circle(
        player.x + playerDirection * 40,
        player.y,
        8,
        0x66ccff
    );

    projectile.setDepth(25);
    scene.physics.add.existing(projectile);
    projectile.body.setAllowGravity(false);
    projectile.body.setVelocityX(playerDirection * 550);
    projectile.body.setVelocityY(-40);

    scene.physics.add.overlap(
        projectile,
        enemies,
        function(proj, enemy) {
            if (!enemy || !enemy.active) return;

            proj.destroy();

            // Dano imediato
            damageEnemy(enemy, 20);
            if (!enemy.active) return;

            // [PARALISIA] Tinta azul via tint (funciona em sprites)
            if (!enemy.frozen) {
                enemy.frozen = true;
                enemy.setTint(0x66ccff); // azul — substitui setFillStyle

                scene.time.delayedCall(3000, function() {
                    if (enemy.active) {
                        enemy.frozen = false;
                        // restaura tint conforme estado atual
                        if (enemy.poisoned) {
                            enemy.setTint(0x9b59b6);
                        } else {
                            enemy.clearTint();
                        }
                    }
                });
            }

            // [VENENO] 5 ticks de 10 de dano a cada 0.8s
            if (!enemy.poisoned) {
                enemy.poisoned = true;
                enemy.setTint(0x9b59b6); // roxo

                let ticksRestantes = 5;

                let poisonTimer = scene.time.addEvent({
                    delay: 800,
                    repeat: ticksRestantes - 1,
                    callback: function() {
                        if (!enemy || !enemy.active) {
                            poisonTimer.destroy();
                            return;
                        }

                        damageEnemy(enemy, 10);
                        ticksRestantes--;

                        if (ticksRestantes <= 0) {
                            if (enemy.active) {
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
        },
        null,
        scene
    );

    scene.time.delayedCall(1000, function() {
        if (projectile.active) projectile.destroy();
    });
}