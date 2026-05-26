let player; //player
let cursors;
let ground; //chão
let jumpKey; // pular com espaço
let pauseMenu;
let pauseTitle;
let continueButton;
let mainMenuButton;
let escKey;
let gamePaused = false;
let jumpCount = 0;
let maxJumps = 2;
let enemies; // grupo de inimigos
let playerHealth = 100; // vida do jogador (0 a 100)
let playerMaxHealth = 100; // vida do jogador
let playerHealthText; // texto da vida na tela
let playerCanTakeDamage = true; // evita tomar dano várias vezes seguidas
let playerDirection = 1; // 1 = direita, -1 = esquerda
let playerCanAttack = true;
let attackRange = 150;
let attackCooldown = 450;
let attackBox;
let itemsGroup;          // grupo com os itens do chão
let itemPromptText;      // texto "[ F ] Interagir" que aparece perto do item
let nearbyItem = null;   // item que o jogador está perto no momento
let interactKey;         // tecla F
// [ITENS NA MÃO]
let slotKeys;
let selectedHandItem = "espada";
let selectedItemText;

const ITEM_DATA = {
    espada: {
        name: "A Palavra de Deus",
        consumable: false
    },
    agua_benta: {
        name: "Água Benta",
        consumable: true
    },
    cruz: {
        name: "Cruz",
        consumable: true,
        healAmount: 40
    }
};
let handHudContainer;
let handHudSlots = {};
let handHudMessageText;

let handHudWidth = 390;
let handHudHeight = 155;
let handHudMargin = 22;
// [STAMINA] Variáveis do sistema de stamina
let stamina = 100;
let maxStamina = 100;
let staminaDrain = 25;       // quanto drena por segundo correndo
let staminaRegen = 10;        // quanto regenera por segundo parado/andando
let isExhausted = false;     // trava a corrida quando stamina zera
let exhaustedThreshold = 20; // stamina mínima para poder correr de novo após esgotar
let shiftKey;                // referência à tecla Shift
let staminaBar;              // gráfico da barra preenchida
let staminaBarBg;            // gráfico do fundo da barra
let staminaBarContainer;     // container fixo na HUD
// [MAPA] Camadas do mapa com paralaxe
let mapaFundo;
let mapaMeio;
let mapaFrente;
let nuvens;

let mapWorldWidth = 18000;
let mapWorldHeight = 720;

// Velocidade do paralaxe
let fundoParalaxeX = 0.15;
let fundoParalaxeY = 0.10;

let meioParalaxeX = 1;
let meioParalaxeY = 1;

let frenteParalaxeX = 1.40;
let frenteParalaxeY = 1.25;

let nuvensParalaxeX = 0.08;
let nuvensParalaxeY = 0.03;
let ventoNuvens = 0.25;

// Tamanho das imagens do mapa
let fundoEscala = 1.6;
let meioEscala = 1.4;
let frenteEscala = 1.9;
let nuvensEscala = 1.8;

// Ajuste fino vertical das camadas
let fundoOffsetY = 200;
let meioOffsetY = 150;
let frenteOffsetY = 290;
let nuvensOffsetY = 150;
let margemMapaResize = 300;
console.log("JS FUNCIONANDO");

//========================================================================
// NOVA PARTE: CONFIGURAÇÃO DE CENAS ADAPTADA (Preload primeiro, Game depois)
//========================================================================
const config = {  //Configurações do jogo
    type: Phaser.AUTO, //Significa: Phaser escolhe automaticamente a melhor renderização

    pixelArt: true,
    roundPixels: true,

    //Tamanho da tela
    scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.CENTER_BOTH
    },
    backgroundColor: "#0b0d11", // Cor escura do menu no fundo do loading

    //Física do jogo
    physics: {
        default: "arcade",
        arcade: {
            gravity: { y: 1000 },
            debug: false //debug
        }
    },

    // Definimos duas cenas baseadas em objetos de funções
    scene: [
        {
            key: 'CenaLoading',
            preload: loadingPreload,
            create: loadingCreate
        },
        {
            key: 'CenaJogo',
            preload: preload, // A sua função preload original (agora vazia de carregamentos pesados)
            create: create,   // A sua função create original
            update: update    // A sua função update original
        }
    ]
};

const game = new Phaser.Game(config);

//========================================================================
// NOVA PARTE: FUNÇÕES DA TELA DE LOADING (100% Phaser, sem HTML/CSS)
//========================================================================

    // ========================================================================
// FUNÇÕES DA TELA DE LOADING CONFIGURADAS PARA SEREM MAIS BONITAS E LENTAS
// ========================================================================
let progressoSuave = 0; // Variável global interna para controlar a animação da barra

function loadingPreload() {
    const largura = this.cameras.main.width;
    const altura = this.cameras.main.height;

    // 1. FUNDO DA TELA DE LOADING
    // Um retângulo preto cobrindo tudo para garantir que nada vaze ao fundo
    let fundoLoading = this.add.graphics();
    fundoLoading.fillStyle(0x0b0d11, 1);
    fundoLoading.fillRect(0, 0, largura, altura);

    // 2. TEXTO PRINCIPAL (Efeito estilo terminal de sobrevivência)
    let textoLoading = this.make.text({
        x: largura / 2,
        y: altura / 2 - 60,
        text: 'CONECTANDO AO SISTEMA...',
        style: {
            font: '20px "Courier New", monospace',
            fill: '#e10606', // Vermelho vivo
            fontStyle: 'bold',
            letterSpacing: 3
        }
    });
    textoLoading.setOrigin(0.5);

    // Subtexto dinâmico para dar mais detalhes ao jogador
    let subTexto = this.add.text(largura / 2, altura / 2 - 30, 'Carregando mapas e texturas...', {
        font: '13px "Courier New", monospace',
        fill: '#8a95a5'
    }).setOrigin(0.5);

    // Texto da porcentagem do lado direito da barra
    let textoPorcentagem = this.add.text(largura / 2 + 180, altura / 2 + 10, '0%', {
        font: '16px "Courier New", monospace',
        fill: '#e10606',
        fontStyle: 'bold'
    }).setOrigin(0, 0.5);

    // 3. DESIGN DA BARRA DE CARREGAMENTO (Mais moderna/robusta)
    let barraFundo = this.add.graphics();
    let barraContorno = this.add.graphics();
    let barraProgresso = this.add.graphics();

    // Fundo interno da barra (onde o vermelho vai preencher)
    barraFundo.fillStyle(0x1a1f2c, 1);
    barraFundo.fillRoundedRect(largura / 2 - 180, altura / 2, 340, 20, 4);

    // Borda estilizada com brilho simulado (linha vermelha escura)
    barraContorno.lineStyle(2, 0x3d0b0b, 1);
    barraContorno.strokeRoundedRect(largura / 2 - 182, altura / 2 - 2, 344, 24, 6);

    // 4. LÓGICA DE ATRAZO DO CARREGAMENTO (Simular lentidão)
    let progressoReal = 0;

    this.load.on('progress', (value) => {
        progressoReal = value;
        
        // Mudar o subtexto dependendo da porcentagem para ficar mais realista
        if (value > 0.3 && value < 0.7) {
            subTexto.setText('Estabelecendo conexão segura...');
        } else if (value >= 0.7 && value < 0.9) {
            subTexto.setText('Sincronizando inventário e itens...');
        } else if (value >= 0.9) {
            subTexto.setText('Pronto para iniciar.');
        }
    });

    // Evento de atualização quadro a quadro (Update da própria cena de loading)
    // Faz a barra subir devagar em vez de dar saltos rápidos
    this.events.on('update', () => {
        // Altere o número '0.005' para valores menores se quiser que demore AINDA MAIS
        if (progressoSuave < progressoReal) {
            progressoSuave += 0.005; 
        }

        // Garante que não passe de 100% na animação
        if (progressoSuave > 1) {
            progressoSuave = 1;
        }

        // Atualiza o texto visual de porcentagem
        textoPorcentagem.setText(Math.floor(progressoSuave * 100) + '%');

        // Desenha a barra preenchendo suavemente
        barraProgresso.clear();
        barraProgresso.fillStyle(0xe10606, 1); // Vermelho principal
        
        // Só desenha se o tamanho for maior que 0 para não dar erro gráfico
        if (progressoSuave > 0) {
            barraProgresso.fillRoundedRect(
                largura / 2 - 177, 
                altura / 2 + 3, 
                334 * progressoSuave, 
                14, 
                2
            );
        }
    });

    // 5. SEUS ASSETS REAIS (O Phaser vai carregá-los em segundo plano)
    this.load.image("cruz", "../assets/cruz.png");
    this.load.image("agua_benta", "../assets/agua_benta.png");
    this.load.image("mapa_fundo", "../assets/maps/cidade_fundo.png?v=10");
    this.load.image("mapa_meio", "../assets/maps/cidade_meio.png?v=10");
    this.load.image("mapa_frente", "../assets/maps/cidade_frente.png?v=10");
    this.load.image("nuvens", "../assets/maps/nuvens.png?v=10");
}

function loadingCreate() {
    // 6. ADICIONA UM SEGUNDO ATRASO APÓS OS 100% (Efeito de finalização)
    // Mesmo após os arquivos baixarem e a animação chegar ao fim, ele espera 1.5 segundos extras
    let verificarConclusao = this.time.addEvent({
        delay: 50,
        callback: () => {
            if (progressoSuave >= 1) {
                verificarConclusao.destroy();
                
                // Transição suave piscando antes de iniciar o jogo
                this.cameras.main.fadeOut(500, 0, 0, 0);
                this.cameras.main.once('camerafadeoutcomplete', () => {
                    this.scene.start('CenaJogo');
                });
            }
        },
        loop: true
    });
}





//========================================================================
// SEU PRELOAD ORIGINAL (Modificado: agora limpo para não duplicar memória)
//========================================================================
function preload() {
    // Fica vazio porque tudo já foi puxado e guardado na memória pela CenaLoading!
}

//=========================
// Cria objetos, personagem, chão, mapa
//=========================
function create() {
    //=========================
    // MAPA EM CAMADAS
    //=========================
    nuvens = this.add.tileSprite(
        0,
        0,
        this.scale.width,
        this.scale.height,
        "nuvens"
    );
    nuvens.setOrigin(0, 0);
    nuvens.setScrollFactor(0);
    nuvens.setDepth(-60);
    nuvens.setTileScale(nuvensEscala, nuvensEscala);

    mapaFundo = this.add.tileSprite(
        0,
        0,
        this.scale.width,
        this.scale.height,
        "mapa_fundo"
    );
    mapaFundo.setOrigin(0, 0);
    mapaFundo.setScrollFactor(0);
    mapaFundo.setDepth(-50);
    mapaFundo.setTileScale(fundoEscala, fundoEscala);


    mapaMeio = this.add.tileSprite(
        0,
        0,
        this.scale.width,
        this.scale.height,
        "mapa_meio"
    );
    mapaMeio.setOrigin(0, 0);
    mapaMeio.setScrollFactor(0);
    mapaMeio.setDepth(-10);
    mapaMeio.setTileScale(meioEscala, meioEscala);

    mapaFrente = this.add.tileSprite(
        0,
        0,
        this.scale.width,
        this.scale.height,
        "mapa_frente"
    );
    mapaFrente.setOrigin(0, 0);
    mapaFrente.setScrollFactor(0);
    mapaFrente.setDepth(60);
    mapaFrente.setTileScale(frenteEscala, frenteEscala);

    this.scale.on("resize", function(gameSize) {
        redimensionarTelaDoJogo(this, gameSize.width, gameSize.height);
    }, this);

    window.addEventListener("resize", () => {
    setTimeout(() => {
        redimensionarTelaDoJogo(this, window.innerWidth, window.innerHeight);
    }, 80);
    });

    redimensionarTelaDoJogo(this, this.scale.width, this.scale.height);
    //=========================
    // Ajusta as camadas quando a tela muda de tamanho
    //=========================
    function redimensionarTelaDoJogo(scene, largura, altura) {
        scene.cameras.main.setViewport(0, 0, largura, altura);
        scene.cameras.main.setBounds(0, 0, mapWorldWidth, mapWorldHeight);

        if (nuvens) {
            nuvens.setPosition(0, 0);
            nuvens.setSize(largura, altura);
        }

        if (mapaFundo) {
            mapaFundo.setPosition(0, 0);
            mapaFundo.setSize(largura, altura);
        }

        if (mapaMeio) {
            mapaMeio.setPosition(0, 0);
            mapaMeio.setSize(largura, altura);
        }

        if (mapaFrente) {
            mapaFrente.setPosition(0, 0);
            mapaFrente.setSize(largura, altura);
        }

        if (pauseMenu) {
            updatePauseMenuPosition(scene);
        }
    }


    //chão
    ground = this.add.rectangle(
        mapWorldWidth / 2,
        680,
        mapWorldWidth,
        80,
        0xffffff,
        0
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
    player.setDepth(10);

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

    this.physics.add.collider(player, ground); // Corrigido ponto e vírgula esquecido

    this.physics.world.setBounds( //limites do mundo
        0,
        0,
        mapWorldWidth,
        mapWorldHeight
    );
    //=========================
    // INIMIGOS
    //=========================
    enemies = this.physics.add.group();

    createEnemy(this, 1500, 610, 1300, 1800, 5);
    createEnemy(this, 2300, 610, 2100, 2600);

    // colisão dos inimigos com o chão
    this.physics.add.collider(enemies, ground);

    // colisão dos inimigos com as plataformas
    platforms.forEach(p => {
        this.physics.add.collider(enemies, p);
    });

    // dano ao encostar no inimigo
    this.physics.add.collider(player, enemies, hitPlayer, null, this);

    //adiciona física
    player.allowGravity = true;
    
    //colisão com o mundo (impede de fugir da tela)
    player.body.setCollideWorldBounds(true);
    
    //camera acompanha player (bug)
    this.cameras.main.startFollow(player, false); //ativa smoth
    this.cameras.main.setDeadzone(300, 200); //"folga"
    this.cameras.main.setBounds(0, 0, mapWorldWidth, mapWorldHeight); //ate onde a camera vai
    this.cameras.main.roundPixels = true;
    this.cameras.main.followOffset.set(-50, 30);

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
// [STAMINA] Registra a tecla Shift para correr
shiftKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT);

// Tecla de interação
interactKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.F);

// Teclas para selecionar item na mão
slotKeys = this.input.keyboard.addKeys({
    espada: Phaser.Input.Keyboard.KeyCodes.ONE,
    aguaBenta: Phaser.Input.Keyboard.KeyCodes.TWO,
    cruz: Phaser.Input.Keyboard.KeyCodes.THREE
});

// Grupo de itens do chão
itemsGroup = this.physics.add.staticGroup();

// Cria os dois itens (com imagem carregada no preload)
createItem(this, 1350, 635, "cruz");
createItem(this, 1900, 635, "agua_benta");

// Texto de prompt — aparece perto do item
itemPromptText = this.add.text(0, 0, "[ F ] Interagir", {
    fontSize: "16px",
    fill: "#ffffff",
    backgroundColor: "#000000",
    padding: { x: 8, y: 4 }
});
itemPromptText.setDepth(200);
itemPromptText.setVisible(false);

// Texto mostrando o item equipado
createHandHud(this);
updateSelectedItemText();



    // caixa visual do ataque
    attackBox = this.add.rectangle(
        0,
        0,
        150,
        55,
        0xffcc66,
        0.35
    );

    attackBox.setVisible(false);
    attackBox.setDepth(50);

    // ataque com clique do mouse
    this.input.on("pointerdown", function() {
        useSelectedHandItem(this);
    }, this);

escKey = this.input.keyboard.addKey(
    Phaser.Input.Keyboard.KeyCodes.ESC
);

createPauseMenu(this);

criarInventario(this);

}
//final do create==========================================================


//=========================
// roda 60fps, movimento, ia, controles
//=========================
function update() {
    if (gamePaused) {
        updatePauseMenuPosition(game.scene.scenes[1]); // Mudado para scenes[1] pois a do jogo virou a segunda
        player.body.setVelocityX(0);
        return;
    }

    if (gamePaused) {
        updatePauseMenuPosition(game.scene.scenes[0]);
        player.body.setVelocityX(0);
        return;
    }

    // Seleção de item na mão
    if (Phaser.Input.Keyboard.JustDown(slotKeys.espada)) {
        selectHandItem("espada");
    }

    if (Phaser.Input.Keyboard.JustDown(slotKeys.aguaBenta)) {
        selectHandItem("agua_benta");
    }

    if (Phaser.Input.Keyboard.JustDown(slotKeys.cruz)) {
        selectHandItem("cruz");
    }

    //=========================
    // PARALAXE DO MAPA
    //=========================
    let camera = this.cameras.main;

    if (nuvens) {
        nuvens.tilePositionX = Math.round(
            camera.scrollX * nuvensParalaxeX +
            game.loop.time * ventoNuvens * 0.01
        );

        nuvens.tilePositionY = Math.round(
            camera.scrollY * nuvensParalaxeY +
            nuvensOffsetY
        );
    }

    if (mapaFundo) {
        mapaFundo.tilePositionX = Math.round(camera.scrollX * fundoParalaxeX);
        mapaFundo.tilePositionY = Math.round(camera.scrollY * fundoParalaxeY + fundoOffsetY);
    }

    if (mapaMeio) {
        mapaMeio.tilePositionX = Math.round(camera.scrollX * meioParalaxeX);
        mapaMeio.tilePositionY = Math.round(camera.scrollY * meioParalaxeY + meioOffsetY);
    }

    if (mapaFrente) {
        mapaFrente.tilePositionX = Math.round(camera.scrollX * frenteParalaxeX);
        mapaFrente.tilePositionY = Math.round(camera.scrollY * frenteParalaxeY + frenteOffsetY);
    }

    // botão de menu de pause
    if (Phaser.Input.Keyboard.JustDown(escKey)) {
        togglePauseMenu();
    }

if (Phaser.Input.Keyboard.JustDown(inventoryKey)) {
    if (inventoryOpen) {
        fecharInventario();
    } else {
        abrirInventario();
    }
}

    updateEnemies();

    // velocidade horizontal
    player.body.setVelocityX(0);

    //=========================
    // MOVIMENTO
    //=========================
    let delta = game.loop.delta / 1000;

    let wantsToRun = shiftKey.isDown;
    let isMoving = cursors.left.isDown || cursors.right.isDown;
    let canRun = wantsToRun && isMoving && stamina > 0 && !isExhausted;

    let speed = canRun ? 400 : 160;

    if (cursors.left.isDown) {
        player.body.setVelocityX(-speed);
        playerDirection = -1;
    } else if (cursors.right.isDown) {
        player.body.setVelocityX(speed);
        playerDirection = 1;
    }

    if (canRun) {
        stamina = Math.max(0, stamina - staminaDrain * delta);
        if (stamina === 0) isExhausted = true;
    } else {
        stamina = Math.min(maxStamina, stamina + staminaRegen * delta);
        if (isExhausted && stamina >= exhaustedThreshold) isExhausted = false;
    }

    let hudFrame = document.getElementById("hud-jogo");
    if (
        hudFrame &&
        hudFrame.contentDocument &&
        hudFrame.contentDocument.readyState === "complete" &&
        hudFrame.contentWindow.atualizarStamina
    ) {
        hudFrame.contentWindow.atualizarStamina(stamina);
    }

    // Verifica se o jogador está perto de algum item
    nearbyItem = null;
    itemsGroup.children.iterate(function(item) {
        if (!item || !item.active) return;

        let dist = Phaser.Math.Distance.Between(
            player.x,
            player.y,
            item.x,
            item.y
        );

        if (dist < 100) {
            nearbyItem = item;
        }
    });

    if (nearbyItem) {
        itemPromptText.setPosition(nearbyItem.x - 60, nearbyItem.y - 70);
        itemPromptText.setVisible(true);
    } else {
        itemPromptText.setVisible(false);
    }

    if (Phaser.Input.Keyboard.JustDown(interactKey) && nearbyItem) {
        collectItem(nearbyItem);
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

        if (jumpCount === 2) {
            stamina = Math.max(0, stamina - 20);
            if (stamina === 0) isExhausted = true;
        }
    }


    let hudFrameInicial = document.getElementById("hud-jogo");
    if (hudFrameInicial && hudFrameInicial.contentWindow) {
        hudFrameInicial.contentWindow.atualizarVida(playerHealth);
    }
}


//=========================
// Cria um item no chão com sprite
//=========================
function createItem(scene, x, y, itemKey) {
    let item = itemsGroup.create(x, y, itemKey);

    item.setDisplaySize(40, 40);
    item.setDepth(12);

    item.itemKey = itemKey;
    item.itemName = ITEM_DATA[itemKey].name;

    item.body.setSize(40, 40);
    item.refreshBody();

    return item;
}


function createHandHud(scene) {
    handHudContainer = scene.add.container(0, 0);
    handHudContainer.setScrollFactor(0);
    handHudContainer.setDepth(500);

    let background = scene.add.graphics();

    background.fillStyle(0x080a0d, 0.30);
    background.fillRoundedRect(0, 0, handHudWidth, handHudHeight, 6);

    background.lineStyle(2, 0x2d333f, 1);
    background.strokeRoundedRect(0, 0, handHudWidth, handHudHeight, 6);

    let title = scene.add.text(14, 10, "EQUIPAMENTO", {
        fontSize: "13px",
        fill: "#a3aed0",
        fontFamily: "Courier New"
    });

    handHudContainer.add(background);
    handHudContainer.add(title);

    createHandHudSlot(scene, "espada", 1, 14, 34);
    createHandHudSlot(scene, "agua_benta", 2, 14, 70);
    createHandHudSlot(scene, "cruz", 3, 14, 106);

    handHudMessageText = scene.add.text(14, 134, "", {
        fontSize: "12px",
        fill: "#ffcc66",
        fontFamily: "Courier New"
    });

    handHudContainer.add(handHudMessageText);

    updateHandHudPosition(scene.scale.width, scene.scale.height);
}
function updateHandHudPosition(largura, altura) {
    if (!handHudContainer) {
        return;
    }

    handHudContainer.setPosition(
        largura - handHudWidth - handHudMargin,
        altura - handHudHeight - handHudMargin
    );
}
function createHandHudSlot(scene, itemKey, slotNumber, x, y) {
    let slotContainer = scene.add.container(x, y);

    let box = scene.add.graphics();

    let numberText = scene.add.text(10, 6, String(slotNumber), {
        fontSize: "14px",
        fill: "#d1d5db",
        fontFamily: "Courier New"
    });

    let nameText = scene.add.text(38, 5, "", {
        fontSize: "13px",
        fill: "#ffffff",
        fontFamily: "Courier New"
    });

    let countText = scene.add.text(285, 6, "", {
        fontSize: "13px",
        fill: "#a3aed0",
        fontFamily: "Courier New"
    });

    slotContainer.add(box);
    slotContainer.add(numberText);
    slotContainer.add(nameText);
    slotContainer.add(countText);

    handHudContainer.add(slotContainer);

    handHudSlots[itemKey] = {
        box: box,
        numberText: numberText,
        nameText: nameText,
        countText: countText,
        itemKey: itemKey
    };
}


function getInventoryCount(itemKey) {
    let count = 0;
    inventory.forEach(function(item) {
        if (item === itemKey) count++;
    });
    return count;
}

function updateSelectedItemText(extraMessage = "") {
    if (!handHudContainer) {
        return;
    }

    updateHandHudSlot("espada");
    updateHandHudSlot("agua_benta");
    updateHandHudSlot("cruz");

    handHudMessageText.setText(extraMessage);
}

function updateHandHudSlot(itemKey) {
    let slot = handHudSlots[itemKey];

    if (!slot) {
        return;
    }

    let isSelected = selectedHandItem === itemKey;
    let count = getInventoryCount(itemKey);
    let hasItem = itemKey === "espada" || count > 0;

    slot.box.clear();

    if (isSelected) {
        slot.box.fillStyle(0x3a2f15, 0.95);
        slot.box.lineStyle(2, 0xffcc66, 1);
    } else {
        slot.box.fillStyle(0x11151b, 0.92);
        slot.box.lineStyle(1, 0x2d333f, 1);
    }

    if (!hasItem) {
        slot.box.fillStyle(0x07090c, 0.75);
        slot.box.lineStyle(1, 0x20242c, 1);
    }

    slot.box.fillRoundedRect(0, 0, 272, 28, 4);
    slot.box.strokeRoundedRect(0, 0, 272, 28, 4);

    slot.numberText.setColor(isSelected ? "#ffcc66" : "#d1d5db");

    if (itemKey === "espada") {
        slot.nameText.setText("A PALAVRA DE DEUS");
        slot.nameText.setColor("#ffffff");
        slot.countText.setText("PADRÃO");
        slot.countText.setColor("#a3aed0");
        return;
    }

    if (!hasItem) {
        slot.nameText.setText("VAZIO");
        slot.nameText.setColor("#606875");
        slot.countText.setText(ITEM_DATA[itemKey].name.toUpperCase());
        slot.countText.setColor("#505866");
        return;
    }

    slot.nameText.setText(ITEM_DATA[itemKey].name.toUpperCase());
    slot.nameText.setColor("#ffffff");
    slot.countText.setText("x" + count);
    slot.countText.setColor("#ffcc66");
}

function hasInventoryItem(itemKey) {
    return inventory.includes(itemKey);
}

function selectHandItem(itemKey) {
    if (itemKey === "espada") {
        selectedHandItem = "espada";
        updateSelectedItemText();
        return;
    }

    if (!hasInventoryItem(itemKey)) {
        updateSelectedItemText("Você não tem " + ITEM_DATA[itemKey].name);
        return;
    }

    selectedHandItem = itemKey;
    updateSelectedItemText();
}


function removeInventoryItem(itemKey) {
    let index = inventory.indexOf(itemKey);
    if (index === -1) return false;
    inventory.splice(index, 1);
    updateSelectedItemText();
    if (selectedHandItem === itemKey && !hasInventoryItem(itemKey)) {
        selectedHandItem = "espada";
    }
    updateSelectedItemText();
    return true;
}

function useSelectedHandItem(scene) {
    if (gamePaused) return;

    if (selectedHandItem === "espada") {
        playerAttack(scene);
        return;
    }

    if (!hasInventoryItem(selectedHandItem)) {
        selectedHandItem = "espada";
        updateSelectedItemText();
        return;
    }

    if (selectedHandItem === "cruz") {
        useCruz();
        return;
    }

    if (selectedHandItem === "agua_benta") {
        useAguaBenta(scene);
        return;
    }
}

function useCruz() {
    if (playerHealth >= playerMaxHealth) {
        updateSelectedItemText("Vida cheia");
        return;
    }

    playerHealth = Math.min(
        playerMaxHealth,
        playerHealth + ITEM_DATA.cruz.healAmount
    );

    let hudFrame = document.getElementById("hud-jogo");

    if (
        hudFrame &&
        hudFrame.contentWindow &&
        hudFrame.contentWindow.atualizarVida
    ) {
        hudFrame.contentWindow.atualizarVida(playerHealth);
    }

    removeInventoryItem("cruz");
}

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

            // [DANO IMEDIATO] Água benta causa dano sagrado direto
            damageEnemy(enemy, 20);
            if (!enemy.active) return;

            // [PARALISIA] Para o inimigo por 3 segundos
            if (!enemy.frozen) {
                enemy.frozen = true;
                enemy.setFillStyle(0x66ccff); // azul claro = congelado

                scene.time.delayedCall(3000, function() {
                    if (enemy.active) {
                        enemy.frozen = false;
                        enemy.setFillStyle(enemy.poisoned ? 0x9b59b6 : 0xe10606);
                    }
                });
            }

            // [VENENO] 5 ticks de 10 de dano cada, a cada 0.8s
            if (!enemy.poisoned) {
                enemy.poisoned = true;
                enemy.setFillStyle(0x9b59b6); // roxo = envenenado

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

    // Projétil some após 1 segundo se não acertar ninguém
    scene.time.delayedCall(1000, function() {
        if (projectile.active) projectile.destroy();
    });
}

//=========================
// Ajusta as camadas quando a tela muda de tamanho
//=========================
function redimensionarTelaDoJogo(scene, largura, altura) {
    let larguraFinal = largura || window.innerWidth;
    let alturaFinal = altura || window.innerHeight;

    scene.cameras.main.setViewport(0, 0, larguraFinal, alturaFinal);
    scene.cameras.main.setBounds(0, 0, mapWorldWidth, mapWorldHeight);

    let alturaCamada = alturaFinal + margemMapaResize;
    let yCamada = -margemMapaResize / 2;

    if (nuvens) {
        nuvens.setPosition(0, yCamada);
        nuvens.setSize(larguraFinal, alturaCamada);
    }

    if (mapaFundo) {
        mapaFundo.setPosition(0, yCamada);
        mapaFundo.setSize(larguraFinal, alturaCamada);
    }

    if (mapaMeio) {
        mapaMeio.setPosition(0, yCamada);
        mapaMeio.setSize(larguraFinal, alturaCamada);
    }

    if (mapaFrente) {
        mapaFrente.setPosition(0, yCamada);
        mapaFrente.setSize(larguraFinal, alturaCamada);
    }

    updateHandHudPosition(largura, altura);

    if (pauseMenu) {
        updatePauseMenuPosition(scene);
    }
}

// Cria o menu de pausa, mas deixa ele invisível no começo.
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
        // 1. Reativa a física temporariamente para evitar travamento de comandos
        scene.physics.resume();
        
        // 2. Faz a câmera escurecer suavemente em meio segundo (500 milissegundos)
        scene.cameras.main.fadeOut(500, 0, 0, 0);
        
        // 3. Assim que a animação de escurecer terminar, ele muda de página
        scene.cameras.main.once('camerafadeoutcomplete', () => {
            window.location.href = "../html/pg_inicial.html";
        });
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

function updatePauseMenuPosition(scene) {
    pauseMenu.setPosition(
        scene.cameras.main.scrollX + scene.cameras.main.width / 2,
        scene.cameras.main.scrollY + scene.cameras.main.height / 2
    );
}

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

function togglePauseMenu() {
    if (gamePaused) {
        closePauseMenu();
    } else {
        openPauseMenu();
    }
}

function openPauseMenu() {
    gamePaused = true;
    let scene = game.scene.scenes[1]; // Mantido scenes[1] conforme a estrutura do teu projeto
    updatePauseMenuPosition(scene);
    
    // TORNA O MENU VISÍVEL E COLOCA-O À FRENTE DE TODOS OS ELEMENTOS DO JOGO
    pauseMenu.setVisible(true);
    pauseMenu.setDepth(1000); 
    
    scene.physics.pause();
}

// Fecha o menu de pausa.
function closePauseMenu() {
    gamePaused = false;
    pauseMenu.setVisible(false);
    game.scene.scenes[1].physics.resume(); // Mudado para scenes[1]
}

//=========================
// Cria um inimigo com patrulha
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

    // [VIDA] HP real agora
    enemy.maxHealth = 100;
    enemy.health = 100;
    enemy.damage = damage;
    enemy.body.setVelocityX(enemy.speed);

    // [VENENO] Controle de estado
    enemy.poisoned = false;
    enemy.frozen = false;

    // [BARRA DE HP] Fundo cinza escuro
    enemy.hpBarBg = scene.add.rectangle(
        x, y - 38,
        54, 8,
        0x222222
    );
    enemy.hpBarBg.setDepth(20);

    // [BARRA DE HP] Preenchimento verde
    enemy.hpBar = scene.add.rectangle(
        x, y - 38,
        54, 8,
        0x44dd44
    );
    enemy.hpBar.setDepth(21);
    enemy.hpBar.setOrigin(0.5, 0.5); // centralizado

    enemies.add(enemy);
    enemy.setDepth(10);
    return enemy;
}

//=========================
// Atualiza o movimento dos inimigos
//=========================
function updateEnemies() {
    enemies.children.iterate(function(enemy) {
        if (!enemy || !enemy.active) return;

        // [PARALISIA] Inimigo congelado não se move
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

        // [BARRA DE HP] Segue o inimigo
        if (enemy.hpBarBg) {
            enemy.hpBarBg.setPosition(enemy.x, enemy.y - 38);
        }

        if (enemy.hpBar) {
            let pct = enemy.health / enemy.maxHealth;
            let largura = 54 * pct;

            // Cor muda conforme HP: verde → amarelo → vermelho
            let cor;
            if (pct > 0.6) cor = 0x44dd44;
            else if (pct > 0.3) cor = 0xffcc00;
            else cor = 0xff3333;

            enemy.hpBar.setFillStyle(cor);
            enemy.hpBar.setSize(Math.max(0, largura), 8);

            // Reposiciona para crescer da esquerda
            enemy.hpBar.setPosition(
                enemy.x - 27 + largura / 2,
                enemy.y - 38
            );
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
    player.setSize(50, 50); // Mantém estabilidade visual no hitbox plano

    player.setFillStyle(0xff7777);

    if (player.x < enemy.x) {
        player.body.setVelocityX(-350);
    } else {
        player.body.setVelocityX(350);
    }

    player.body.setVelocityY(-250);

    let scene = game.scene.scenes[1]; // Mudado para scenes[1]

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
    playerHealth = 100;

    let hudFrame = document.getElementById("hud-jogo");
    if (hudFrame && hudFrame.contentWindow && hudFrame.contentWindow.atualizarVida) {
        hudFrame.contentWindow.atualizarVida(playerHealth);
    }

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
function damageEnemy(enemy, dano = null) {
    if (!enemy || !enemy.active) return;

    // Usa o dano da arma global se não passar dano específico
    let danoFinal = dano !== null ? dano : weaponDamage;
    enemy.health -= danoFinal;

    enemy.setFillStyle(0xffcc66);

    let scene = game.scene.scenes[1];

    if (enemy.health <= 0) {
        // Destrói as barras junto com o inimigo
        if (enemy.hpBar) enemy.hpBar.destroy();
        if (enemy.hpBarBg) enemy.hpBarBg.destroy();

        adicionarAlmas(50);
        enemy.destroy();
        return;
    }

    scene.time.delayedCall(150, function() {
        if (enemy.active) {
            // Cor roxa se envenenado, vermelha se normal
            enemy.setFillStyle(enemy.poisoned ? 0x9b59b6 : 0xe10606);
        }
    });
}