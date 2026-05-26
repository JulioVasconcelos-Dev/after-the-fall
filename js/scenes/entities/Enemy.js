// ============================================================
// ENEMY.JS — Entidade de inimigo do After The Fall
// Depende das variáveis globais: enemies, weaponDamage,
// adicionarAlmas, player, game
// ============================================================

//=========================
// Cria um inimigo com patrulha e barra de HP
//=========================
function createEnemy(scene, x, y, patrolMinX, patrolMaxX, damage = 25) {
    let enemy = scene.add.rectangle(x, y, 50, 50, 0xe10606);
    scene.physics.add.existing(enemy);

    enemy.body.setAllowGravity(true);
    enemy.body.setCollideWorldBounds(true);
    enemy.body.setImmovable(true);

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

    // Barra de HP — fundo
    enemy.hpBarBg = scene.add.rectangle(x, y - 38, 54, 8, 0x222222);
    enemy.hpBarBg.setDepth(20);

    // Barra de HP — preenchimento
    enemy.hpBar = scene.add.rectangle(x, y - 38, 54, 8, 0x44dd44);
    enemy.hpBar.setDepth(21);
    enemy.hpBar.setOrigin(0.5, 0.5);

    enemies.add(enemy);
    enemy.setDepth(10);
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

    enemy.setFillStyle(0xffcc66);

    let scene = game.scene.scenes[1];

    if (enemy.health <= 0) {
        if (enemy.hpBar) enemy.hpBar.destroy();
        if (enemy.hpBarBg) enemy.hpBarBg.destroy();
        adicionarAlmas(50);
        enemy.destroy();
        return;
    }

    scene.time.delayedCall(150, function() {
        if (enemy.active) {
            enemy.setFillStyle(enemy.poisoned ? 0x9b59b6 : 0xe10606);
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

            // Paralisia por 3 segundos
            if (!enemy.frozen) {
                enemy.frozen = true;
                enemy.setFillStyle(0x66ccff);

                scene.time.delayedCall(3000, function() {
                    if (enemy.active) {
                        enemy.frozen = false;
                        enemy.setFillStyle(enemy.poisoned ? 0x9b59b6 : 0xe10606);
                    }
                });
            }

            // Veneno: 5 ticks de 10 de dano a cada 0.8s
            if (!enemy.poisoned) {
                enemy.poisoned = true;
                enemy.setFillStyle(0x9b59b6);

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
                                enemy.setFillStyle(enemy.frozen ? 0x66ccff : 0xe10606);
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