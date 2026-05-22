let player; //player
let cursors;
let ground; //chão
let jumpKey; // pular com espaço
let inventory = []; //inventario
let inventoryText;
let inventoryBox; //borda do inventario
let inventoryOverlay;
let inventoryOpen = false;
let inventoryKey; //tecla do inventario
let items;
let inventorySlots = [];
let inventoryTitle;
let inventoryContainer;
let pauseMenu;
let pauseTitle;
let continueButton;
let mainMenuButton;
let escKey;
let gamePaused = false;
let jumpCount = 0;
let maxJumps = 2;
let enemies; // grupo de inimigos
let playerHealth = 3; // vida do jogador
let playerHealthText; // texto da vida na tela
let playerCanTakeDamage = true; // evita tomar dano várias vezes seguidas
let playerDirection = 1; // 1 = direita, -1 = esquerda
let playerCanAttack = true;
let attackRange = 90;
let attackCooldown = 450;
let attackBox;
console.log("JS FUNCIONANDO");
const config = {  //Configurações do jogo
    type: Phaser.AUTO, //Significa: Phaser escolhe automaticamente a melhor renderização

    //Tamanho da tela
scale: {
    mode: Phaser.Scale.RESIZE,
    autoCenter: Phaser.Scale.CENTER_BOTH
},
    backgroundColor: "#000000",

    //Física do jogo
    physics: {
        default: "arcade",
        arcade: {
            gravity: { y: 1000 },
            debug: true //debug
        }
    },

    //Cérebro do jogo
    scene: {
        preload: preload,
        create: create,
        update: update
    }
};

const game = new Phaser.Game(config);

//=========================
// Sprites, áudio, imagens
//=========================
function preload() {

}
//=========================
// Cria objetos, personagem, chão, mapa
//=========================
function create() {
    //chão
    ground = this.add.rectangle(
        3000, //X
        680, //Y
        6000, //largura
        80, //altura
        0xffffff
    );

    //transforma em objeto físico (true significa objeto não se move)
    this.physics.add.existing(ground, true);

    // colisão com o mundo
    player = this.add.rectangle(
        1000,
        300,
        50,
        50,
        0xffffff
    );


    //plataformas
    let platforms = [];
    this.physics.add.existing(player);

    platforms.push(
        this.add.rectangle(1200, 550, 200, 30, 0xffffff),
        this.add.rectangle(1600, 450, 200, 30, 0xffffff),
        this.add.rectangle(2000, 350, 200, 30, 0xffffff)
    );

    platforms.forEach(p => {
        this.physics.add.existing(p, true);
        this.physics.add.collider(player, p); //colisão com player
    }); 


    player.body.setAllowGravity(true);

    player.body.setCollideWorldBounds(true);

    this.physics.world.setBounds( //define onde começa e onde termina
        0,
        0,
        6000,
        720
    );

    //=========================
    // INIMIGOS
    //=========================
    enemies = this.physics.add.group();

    createEnemy(this, 1500, 610, 1300, 1800);
    createEnemy(this, 2300, 610, 2100, 2600);

    // colisão dos inimigos com o chão
    this.physics.add.collider(enemies, ground);

    // colisão dos inimigos com as plataformas
    platforms.forEach(p => {
        this.physics.add.collider(enemies, p);
    });

    // dano ao encostar no inimigo
    this.physics.add.overlap(player, enemies, hitPlayer, null, this);

    //adiciona física
    player.allowGravity = true;
    
    //colisão com o mundo (impede de fugir da tela)
    player.body.setCollideWorldBounds(true);
    
    //camera acompanha player (bug)
    this.cameras.main.startFollow(player, true, 0.06, 0.06); //ativa smoth
    this.cameras.main.setDeadzone(300, 200); //"folga"
    this.cameras.main.setBounds(0, 0, 6000, 720); //
    this.cameras.main.roundPixels = true;
    this.cameras.main.followOffset.set(-50, 30);

    //limita a camera ao mundo 
    this.cameras.main.setBounds(
        0,
        0,
        6000,
        720
    );

    // texto da vida fixo na tela
    playerHealthText = this.add.text(
        25,
        25,
        "Vida: " + playerHealth,
        {
            fontSize: "24px",
            fill: "#ffffff",
            fontFamily: "Courier New"
        }
    );

    playerHealthText.setScrollFactor(0);
    playerHealthText.setDepth(100);

    //colisao chão
    this.physics.add.collider(player, ground)

    //teclado
    cursors = this.input.keyboard.addKeys({
        up: Phaser.Input.Keyboard.KeyCodes.W,
        left: Phaser.Input.Keyboard.KeyCodes.A,
        down: Phaser.Input.Keyboard.KeyCodes.S,
        right: Phaser.Input.Keyboard.KeyCodes.D
    });
    jumpKey = this.input.keyboard.addKey(
        Phaser.Input.Keyboard.KeyCodes.SPACE
    );

 // tecla do inventário
    inventoryKey = this.input.keyboard.addKey(
        Phaser.Input.Keyboard.KeyCodes.E
    );

    // caixa visual do ataque
    attackBox = this.add.rectangle(
        0,
        0,
        90,
        55,
        0xffcc66,
        0.35
    );

    attackBox.setVisible(false);
    attackBox.setDepth(50);

    // ataque com clique do mouse
    this.input.on("pointerdown", function() {
        playerAttack(this);
    }, this);

// container central do inventário
inventoryContainer = this.add.container(
    this.scale.width / 2,
    this.scale.height / 2
);

inventoryContainer.setScrollFactor(0);
inventoryContainer.setVisible(false);

// janela do inventário
inventoryBox = this.add.graphics();

inventoryBox.fillStyle(0x111111, 0.96);
inventoryBox.fillRoundedRect(-350, -250, 700, 500, 28);

inventoryBox.lineStyle(4, 0xffffff, 1);
inventoryBox.strokeRoundedRect(-350, -250, 700, 500, 28);

// título do inventário
inventoryTitle = this.add.text(
    0,
    -215,
    "INVENTÁRIO",
    {
        fontSize: "30px",
        fill: "#ffffff"
    }
);

inventoryTitle.setOrigin(0.5);

// texto/itens do inventário
inventoryText = this.add.text(
    -320,
    -150,
    "",
    {
        fontSize: "24px",
        fill: "#ffffff",
        align: "left",
        wordWrap: {
            width: 620
        }
    }
);

inventoryContainer.add(inventoryBox);
inventoryContainer.add(inventoryTitle);
inventoryContainer.add(inventoryText);

// mantém no centro se a tela mudar de tamanho
this.scale.on("resize", function(gameSize) {
    inventoryContainer.setPosition(
        gameSize.width / 2,
        gameSize.height / 2
    );
});
escKey = this.input.keyboard.addKey(
    Phaser.Input.Keyboard.KeyCodes.ESC
);

createPauseMenu(this);
}
//=========================
// roda 60fps, movimento, ia, controles
//=========================
function update() {
    //botao de menu de pause
    if (Phaser.Input.Keyboard.JustDown(escKey)) {
    togglePauseMenu();
}

if (gamePaused) {
    updatePauseMenuPosition(game.scene.scenes[0]);
    player.body.setVelocityX(0);
    return;
}
updateEnemies();
    // velocidade horizontal
    player.body.setVelocityX(0);

    //=========================
    // MOVIMENTO
    //=========================

    if (cursors.left.isDown) {

        player.body.setVelocityX(-300);

    }

    else if (cursors.right.isDown) {

        player.body.setVelocityX(300);

    }
    //=========================
    // PULO
    //=========================

    if (player.body.touching.down) {
    jumpCount = 0;
}

if (
    (Phaser.Input.Keyboard.JustDown(cursors.up) ||
    Phaser.Input.Keyboard.JustDown(jumpKey)) &&
    jumpCount < maxJumps
) {
    player.body.setVelocityY(-500);
    jumpCount++;
}

if (Phaser.Input.Keyboard.JustDown(inventoryKey)) {
    inventoryOpen = !inventoryOpen;

    inventoryContainer.setVisible(inventoryOpen);

    updateInventoryText();
}
}
//=========================
// Atualiza texto do inventário
//=========================
function updateInventoryText() {
    if (inventory.length === 0) {
        inventoryText.setText("Vazio");
        return;
    }

    let text = "";

    inventory.forEach(function(item, index) {
        text += (index + 1) + ". " + item + "\n";
    });

    inventoryText.setText(text);
}

// Cria o menu de pausa, mas deixa ele invisível no começo.
// Esse menu aparece quando o jogador aperta ESC.
function createPauseMenu(scene) {
    pauseMenu = scene.add.container(0, 0);

updatePauseMenuPosition(scene);
    pauseMenu.setVisible(false);

    let background = scene.add.graphics();

    background.fillStyle(0x080808, 0.97);
    background.fillRoundedRect(-300, -220, 600, 440, 28);

    background.lineStyle(4, 0xffcc66, 1);
    background.strokeRoundedRect(-300, -220, 600, 440, 28);

    let innerLine = scene.add.graphics();

    innerLine.lineStyle(1, 0xffffff, 0.25);
    innerLine.strokeRoundedRect(-275, -195, 550, 390, 22);

    pauseTitle = scene.add.text(
        0,
        -145,
        "PAUSADO",
        {
            fontSize: "42px",
            fill: "#ffcc66"
        }
    );

    pauseTitle.setOrigin(0.5);

    let subtitle = scene.add.text(
        0,
        -95,
        "After The Fall",
        {
            fontSize: "20px",
            fill: "#cccccc"
        }
    );

    subtitle.setOrigin(0.5);

    continueButton = createMenuButton(
        scene,
        0,
        10,
        "Continuar",
        function() {
            closePauseMenu();
        }
    );

    mainMenuButton = createMenuButton(
        scene,
        0,
        105,
        "Menu Principal",
        function() {
            window.location.href = "../html/pg_inicial.html";
        }
    );

    pauseMenu.add(background);
    pauseMenu.add(innerLine);
    pauseMenu.add(pauseTitle);
    pauseMenu.add(subtitle);
    pauseMenu.add(continueButton);
    pauseMenu.add(mainMenuButton);

    scene.scale.on("resize", function(gameSize) {
        pauseMenu.setPosition(
            gameSize.width / 2,
            gameSize.height / 2
        );
    });
}
// Atualiza a posição do menu para ficar no centro da câmera.
// Como a câmera segue o player, usamos scrollX e scrollY.
function updatePauseMenuPosition(scene) {
    pauseMenu.setPosition(
        scene.cameras.main.scrollX + scene.cameras.main.width / 2,
        scene.cameras.main.scrollY + scene.cameras.main.height / 2
    );
}
// Cria um botão visual e clicável para o menu.
function createMenuButton(scene, x, y, text, callback) {
    let button = scene.add.container(x, y);

    let buttonBox = scene.add.graphics();

    function drawButton(color, borderColor) {
        buttonBox.clear();

        buttonBox.fillStyle(color, 1);
        buttonBox.fillRoundedRect(-170, -35, 340, 70, 18);

        buttonBox.lineStyle(3, borderColor, 1);
        buttonBox.strokeRoundedRect(-170, -35, 340, 70, 18);
    }

    drawButton(0x1f1f1f, 0xffffff);

    let buttonText = scene.add.text(
        0,
        0,
        text,
        {
            fontSize: "26px",
            fill: "#ffffff"
        }
    );

    buttonText.setOrigin(0.5);

    let hitbox = scene.add.rectangle(
        0,
        0,
        340,
        70,
        0x000000,
        0.01
    );

    hitbox.setInteractive({ useHandCursor: true });

    hitbox.on("pointerdown", function() {
        callback();
    });

    hitbox.on("pointerover", function() {
        drawButton(0x3a3a3a, 0xffcc66);
        buttonText.setColor("#ffcc66");
    });

    hitbox.on("pointerout", function() {
        drawButton(0x1f1f1f, 0xffffff);
        buttonText.setColor("#ffffff");
    });

    button.add(buttonBox);
    button.add(buttonText);
    button.add(hitbox);

    return button;
}

// Abre ou fecha o menu, dependendo do estado atual.
function togglePauseMenu() {
    if (gamePaused) {
        closePauseMenu();
    } else {
        openPauseMenu();
    }
}
// Abre o menu de pausa.
function openPauseMenu() {
    gamePaused = true;

    let scene = game.scene.scenes[0];

    updatePauseMenuPosition(scene);

    pauseMenu.setVisible(true);
    scene.physics.pause();
}

// Fecha o menu de pausa.
function closePauseMenu() {
    gamePaused = false;

    pauseMenu.setVisible(false);

    game.scene.scenes[0].physics.resume();
}

//=========================
// Cria um inimigo com patrulha
//=========================
function createEnemy(scene, x, y, patrolMinX, patrolMaxX) {
    let enemy = scene.add.rectangle(
        x,
        y,
        50,
        50,
        0xe10606
    );

    scene.physics.add.existing(enemy);

    enemy.body.setAllowGravity(true);
    enemy.body.setCollideWorldBounds(true);

    enemy.speed = 90;
    enemy.patrolMinX = patrolMinX;
    enemy.patrolMaxX = patrolMaxX;
    enemy.direction = 1;
    enemy.health = 2;

    enemy.body.setVelocityX(enemy.speed);

    enemies.add(enemy);

    return enemy;
}

//=========================
// Atualiza o movimento dos inimigos
//=========================
function updateEnemies() {
    enemies.children.iterate(function(enemy) {
        if (!enemy) {
            return;
        }

        if (enemy.x <= enemy.patrolMinX) {
            enemy.direction = 1;
            enemy.body.setVelocityX(enemy.speed);
        }

        if (enemy.x >= enemy.patrolMaxX) {
            enemy.direction = -1;
            enemy.body.setVelocityX(-enemy.speed);
        }
    });
}

//=========================
// Dano ao jogador
//=========================
function hitPlayer(playerObject, enemy) {
    if (!playerCanTakeDamage) {
        return;
    }

    playerHealth--;
    playerHealthText.setText("Vida: " + playerHealth);

    playerCanTakeDamage = false;

    player.setFillStyle(0xff7777);

    if (player.x < enemy.x) {
        player.body.setVelocityX(-350);
    } else {
        player.body.setVelocityX(350);
    }

    player.body.setVelocityY(-250);

    let scene = game.scene.scenes[0];

    scene.time.delayedCall(800, function() {
        playerCanTakeDamage = true;
        player.setFillStyle(0xffffff);
    });

    if (playerHealth <= 0) {
        respawnPlayer();
    }
}

//=========================
// Reinicia o jogador ao morrer
//=========================
function respawnPlayer() {
    playerHealth = 3;
    playerHealthText.setText("Vida: " + playerHealth);

    player.setPosition(1000, 300);
    player.body.setVelocity(0, 0);

    playerCanTakeDamage = true;
    player.setFillStyle(0xffffff);
}

//=========================
// Ataque do jogador
//=========================
function playerAttack(scene) {
    if (!playerCanAttack || gamePaused) {
        return;
    }

    playerCanAttack = false;

    let attackX = player.x + (playerDirection * 65);

    attackBox.setPosition(attackX, player.y);
    attackBox.setVisible(true);

    enemies.children.iterate(function(enemy) {
        if (!enemy || !enemy.active) {
            return;
        }

        let distanceX = Math.abs(enemy.x - player.x);
        let distanceY = Math.abs(enemy.y - player.y);

        let enemyIsInFront = false;

        if (playerDirection === 1 && enemy.x >= player.x) {
            enemyIsInFront = true;
        }

        if (playerDirection === -1 && enemy.x <= player.x) {
            enemyIsInFront = true;
        }

        if (
            enemyIsInFront &&
            distanceX <= attackRange &&
            distanceY <= 70
        ) {
            damageEnemy(enemy);
        }
    });

    scene.time.delayedCall(120, function() {
        attackBox.setVisible(false);
    });

    scene.time.delayedCall(attackCooldown, function() {
        playerCanAttack = true;
    });
}

//=========================
// Dano no inimigo
//=========================
function damageEnemy(enemy) {
    enemy.health--;

    enemy.setFillStyle(0xffcc66);

    let scene = game.scene.scenes[0];

    if (enemy.health <= 0) {
        enemy.destroy();
        return;
    }

    scene.time.delayedCall(150, function() {
        if (enemy.active) {
            enemy.setFillStyle(0xe10606);
        }
    });
}