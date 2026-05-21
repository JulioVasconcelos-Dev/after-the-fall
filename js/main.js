let player;
let cursors;
let ground;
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
            debug: false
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
        640, //X
        680, //Y
        1280, //largura
        80, //altura
        0xffffff
    );

    //transforma em objeto físico (true significa objeto não se move)
    this.physics.add.existing(ground, true);

    // colisão com o mundo
    player = this.add.rectangle(
        200,
        300,
        50,
        50,
        0xffffff
    );

    //adiciona física
    this.physics.add.existing(player);

    //colisão com o mundo (impede de fugir da tela)
    player.body.setCollideWorldBounds(true);

    //colisao chão
    this.physics.add.collider(player, ground)

    //teclado
    cursors = this.input.keyboard.createCursorKeys();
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
        cursors.up.isDown &&
        player.body.touching.down //(pergunta se ta no)
    ) {

        player.body.setVelocityY(-500);

    }
}