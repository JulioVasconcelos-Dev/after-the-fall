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
console.log("JS FUNCIONANDO");
const config = {  //Configurações do jogo
    type: Phaser.AUTO, //Significa: Phaser escolhe automaticamente a melhor renderização

    //Tamanho da tela
    width: 1280,
    height: 720,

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

    // fundo escuro atrás do inventário
    inventoryOverlay = this.add.rectangle(
        640,
        360,
        1280,
        720,
        0x000000,
        0.55
    );

    inventoryOverlay.setScrollFactor(0);
    inventoryOverlay.setVisible(false);

    // janela do inventário
    inventoryBox = this.add.graphics();

    inventoryBox.fillStyle(0x111111, 0.95);
    inventoryBox.fillRoundedRect(390, 160, 500, 400, 24);

    inventoryBox.lineStyle(4, 0xffffff, 1);
    inventoryBox.strokeRoundedRect(390, 160, 500, 400, 24);

    inventoryBox.setScrollFactor(0);
    inventoryBox.setVisible(false);

    // texto do inventário
    inventoryText = this.add.text(
        430,
        200,
        "",
        {
            fontSize: "24px",
            fill: "#ffffff",
            wordWrap: {
                width: 420
            }
        }
    );

    inventoryText.setScrollFactor(0);
    inventoryText.setVisible(false);
}
//=========================
// roda 60fps, movimento, ia, controles
//=========================
function update() {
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

    if (
        //  W              ou  space
        (cursors.up.isDown || jumpKey.isDown) &&
        player.body.touching.down
    ) {
        player.body.setVelocityY(-500);

    }


 // abrir/fechar inventário
    if (Phaser.Input.Keyboard.JustDown(inventoryKey)) {
        inventoryOpen = !inventoryOpen;

        inventoryOverlay.setVisible(inventoryOpen);
        inventoryBox.setVisible(inventoryOpen);
        inventoryText.setVisible(inventoryOpen);

        updateInventoryText();
    }
}

//=========================
// Atualiza texto do inventário
//=========================
function updateInventoryText() {
    if (inventory.length === 0) {
        inventoryText.setText("INVENTÁRIO\n\nVazio");
        return;
    }

    let text = "INVENTÁRIO\n\n";

    inventory.forEach(function(item, index) {
        text += (index + 1) + ". " + item + "\n";
    });

    inventoryText.setText(text);
}