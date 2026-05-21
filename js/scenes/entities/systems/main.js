let player;
let cursors;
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
            gravity: { y: 0 },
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
    
}
//=========================
// roda 60fps, movimento, ia, controles
//=========================
function update() {

}