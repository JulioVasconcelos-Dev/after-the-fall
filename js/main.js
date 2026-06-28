let player; //player
let voicesText = null; // 10%: texto acima da cabeça do player (segue o jogador)
// =========================
// LOUCURA (System)
// =========================
let cursors;
let ground; //chão
let jumpKey; // pular com espaço
let pauseMenu;
let pauseTitle;
let controlesbutton
let continueButton;
let mainMenuButton;
let escKey;
let gamePaused = false;
let jumpCount = 0;
let maxJumps = 2;
let enemies; // grupo de inimigos

// =========================
// DODGE / ESQUIVA
// =========================
let isDodging = false;
let dodgeCooldown = false;
let perfectDodgeWindowAtiva = false;
let counterAttackPronto = false;
let _counterAttackNextHit = false;
let counterAttackExpiryTimer = null;
let counterAttackTargetEnemy = null; // inimigo que disparou a esquiva perfeita

const DODGE_VELOCIDADE = 500;
const DODGE_DURACAO_MS = 280;
const DODGE_COOLDOWN_MS = 750;
const DODGE_STAMINA_CUSTO = 30;
const PERFECT_DODGE_JANELA_MS = 1200;
const COUNTER_ATTACK_DURACAO_MS = 1800;
const COUNTER_ATTACK_MULTIPLICADOR = 2.5;

// =========================
// DEFESA / BLOCK
// =========================
let isDefending = false;
let isDefesaRelease = false;
let teclaL;
const BLOCK_STAMINA_COST = 10;

// =========================
// FÚRIA DO APOCALIPSE
// =========================
let furyAtiva = false;
let furyOverlay = null;
let furyGlow = null;

const FURY_LIMIAR = 0.20;
const FURY_DANO_MULTIPLICADOR = 1.5;

// =========================
// SISTEMA DE REFORÇOS (Fase 1)
// 25 mobs no total: 15 fixos no mapa + 10 neste "pool",
// que spawnam perto do player a cada inimigo morto até esgotar.
// =========================
let enemySpawnPoolRemaining = 0;
const REFORCO_CHANCE = 0.5; // 50% de chance de spawnar reforço a cada mob morto
const REFORCO_DISTANCIA_MIN = 220;
const REFORCO_DISTANCIA_MAX = 380;
const REFORCO_Y = 560;
const REFORCO_LIMITE_MAPA_MIN = 90;
const REFORCO_LIMITE_MAPA_MAX = 8150;
let playerHealth = 100; // vida do jogador (0 a 100)
let playerMaxHealth = 100; // vida do jogador
let playerHealthText; // texto da vida na tela
let playerCanTakeDamage = true; // evita tomar dano várias vezes seguidas
let playerDirection = 1; // 1 = direita, -1 = esquerda
let playerCanAttack = true;
let attackRange = 150;
let attackCooldown = 450;
let attackBox;
// =========================
// COMBO DE ATAQUE (3 golpes)
// =========================
let playerIsAttacking = false;
let comboStep = 0;          // 0 = sem combo ativo, 1/2/3 = golpe atual
let comboQueued = false;     // jogador já apertou de novo durante a animação atual
let comboResetTimer = null;  // janela de tolerância pra continuar o combo

const COMBO_DATA = [
    null, // índice 0 não usado
    { animKey: "ataque1", impactFrames: [5],    range: 150, reachY: 70, hitstop: 70,  corte: "vertical"   },
    { animKey: "ataque2", impactFrames: [6],    range: 150, reachY: 70, hitstop: 70,  corte: "horizontal" },
    { animKey: "ataque3", impactFrames: [4, 6, 9], range: 170, reachY: 80, hitstop: 110, corte: "vertical", rearImpactFrames: [6] }
];
let itemsGroup;          // grupo com os itens do chão
let itemPromptText;      // texto "[ F ] Interagir" que aparece perto do item
let nearbyItem = null;   // item que o jogador está perto no momento
let interactKey;         // tecla F
let textoTransicaoFase = null;
let transicaoFaseAtiva = false;
let nearbyTransicao = false;
let cameraMaxX = 18000;

let checkpointsGroup;
let nearbyCheckpoint = null;
let checkpointSaveMenuDOM = null;

// [ITENS NA MÃO]
let chestsGroup;
let nearbyChest = null;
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

let vignetteOverlay;
let filmGrainOverlay;
let filmGrainIntensidade = 0.03; // 0 = desligado. Valores leves: 0.03–0.08

let playerMotionBlur = null;
let motionBlurAtivo = false;

// =========================
// FPS COUNTER
// =========================
let fpsText = null;
let fpsFrameTimes = [];
const FPS_UPDATE_INTERVAL = 500;

function criarFpsCounter(scene) {
    fpsText = scene.add.text(scene.cameras.main.width - 12, scene.cameras.main.height - 12, '', {
        fontSize: '13px',
        fill: '#00ff88',
        fontFamily: 'Courier New',
        fontStyle: 'bold',
        stroke: '#000000',
        strokeThickness: 3
    }).setOrigin(1, 1).setDepth(9999).setScrollFactor(0).setVisible(false);
}

function atualizarFpsCounter() {
    if (!fpsText) return;
    const showFps = (typeof SettingsManager !== 'undefined') ? SettingsManager.get('showFps') : false;
    if (!showFps) {
        if (fpsText.visible) fpsText.setVisible(false);
        return;
    }
    if (!fpsText.visible) fpsText.setVisible(true);

    const now = performance.now();
    fpsFrameTimes.push(now);
    while (fpsFrameTimes.length > 0 && fpsFrameTimes[0] < now - 1000) {
        fpsFrameTimes.shift();
    }
    const fps = fpsFrameTimes.length;
    fpsText.setText('FPS: ' + fps);
    if (fps >= 55) fpsText.setColor('#00ff88');
    else if (fps >= 30) fpsText.setColor('#ffcc00');
    else fpsText.setColor('#ff3333');
}

window.toggleFpsDisplay = function(enabled) {
    if (fpsText) fpsText.setVisible(!!enabled);
};


// Bloqueios impostos pela Loucura (45%): flags globais
let loucuraBlockAttackAt = 0;
let loucuraBlockJumpAt = 0;
let loucuraDisableRunAt = 0;

function loucuraIsAttackBlocked() {
    return Date.now() < loucuraBlockAttackAt;
}
function loucuraIsJumpBlocked() {
    return Date.now() < loucuraBlockJumpAt;
}
function loucuraIsRunDisabled() {
    return Date.now() < loucuraDisableRunAt;
}


// [STAMINA] Variáveis do sistema de stamina
let stamina = 100;
let maxStamina = 100;
let staminaDrain = 25;       // quanto drena por segundo correndo
let staminaRegen = 10;        // quanto regenera por segundo parado/andando
let isExhausted = false;     // trava a corrida quando stamina zera
let exhaustedThreshold = 20; // stamina mínima para poder correr de novo após esgotar
let shiftKey;                // referência à tecla Shift
// =========================
// SOM DE PASSOS
// =========================
let passoTimer = 0;
const PASSO_INTERVALO_ANDANDO = 480;  // ms entre passos andando
const PASSO_INTERVALO_CORRENDO = 350; // ms entre passos correndo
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
let fundoOffsetY = 190;
let meioOffsetY = 0;
let frenteOffsetY = -440;
let nuvensOffsetY = 170;
let margemMapaResize = 300;

// ========================================================================
// VARIÁVEIS GLOBAIS DA CENA DA CUTSCENE
// ========================================================================
var frasesCutscene = [];
var indiceFraseAtual = 0;
var textoCutsceneRef = null;
var bgCutsceneRef = null; 
var mudandoDeCenaCutscene = false;

function cutscenePreload() {
    this.load.image("intro_trombeta", "../assets/cutscenes/trombeta.png");
    this.load.image("intro_montanhas", "../assets/cutscenes/montanhas.png");
    this.load.image("intro_oceanos", "../assets/cutscenes/oceanos.png");
    this.load.image("intro_imperios", "../assets/cutscenes/imperios.png");
    this.load.image("intro_fim", "../assets/cutscenes/fim.png");
    this.load.image("intro_mal", "../assets/cutscenes/mal.png");
    this.load.image("intro_escolhido", "../assets/cutscenes/escolhido.png");
    this.load.image("intro_redencao", "../assets/cutscenes/redencao.png");
    this.load.image("intro_escuridao", "../assets/cutscenes/escuridao.png");
    this.load.image("intro_principio", "../assets/cutscenes/principio.png");
    this.load.image("intro_luz", "../assets/cutscenes/luz.png");
}

function cutsceneCreate() {
    // Força o fundo a ser preto para evitar o quadrado verde de asset faltando
    this.cameras.main.setBackgroundColor('#000000');

    indiceFraseAtual = 0;
    mudandoDeCenaCutscene = false;

    frasesCutscene = [
        { texto: "Quando a Sétima Trombeta\nfoi ouvida, os céus tremeram.", imagem: "intro_trombeta" },
        { texto: "O julgamento desceu sobre a Terra.\nMontanhas caíram. Oceanos se agitaram.", imagem: "intro_montanhas" },
        { texto: "Impérios desapareceram.", imagem: "intro_imperios" },
        { texto: "Mas o verdadeiro fim\nainda não chegou.", imagem: "intro_fim" },
        { texto: "Nas profundezas deste mundo moribundo,\no último mal permanece.", imagem: "intro_mal" },
        { texto: "Você foi escolhido por Deus\npara enfrentá-lo.", imagem: "intro_escolhido" },
        { texto: "Que sua alma encontre redenção.\nQue a escuridão encontre seu fim.\nE que a criação retorne ao princípio", imagem: "intro_redencao" },
        { texto: "", imagem: "intro_luz" } // Cena 8: A explosão de luz divina
    ];

    var larg = this.cameras.main.width;
    var alt = this.cameras.main.height;

    // Componente de imagem invisível por padrão
    bgCutsceneRef = this.add.image(larg / 2, alt / 2, '');
    bgCutsceneRef.setVisible(false);
    bgCutsceneRef.setDepth(1);

    // Retângulo preto transparente de overlay para dar contraste
    var filtroEscuro = this.add.rectangle(larg / 2, alt / 2, larg, alt, 0x000000, 0.5);
    filtroEscuro.setDepth(2);

    // INSTÂNCIA DO TEXTO PRINCIPAL - Configuração limpa e direta
    textoCutsceneRef = this.add.text(larg / 2, alt / 2, '', {
        fontFamily: 'Georgia, serif',
        fontSize: '56px',
        fontStyle: 'italic',
        color: '#b0b5bc',
        align: 'center'
    });
    
    textoCutsceneRef.setOrigin(0.5);
    textoCutsceneRef.setDepth(3);
    textoCutsceneRef.setAlpha(0);
    textoCutsceneRef.setLineSpacing(22);
    textoCutsceneRef.setWordWrapWidth(larg * 0.85); // 85% da largura da tela

    // Botão invisível de pular
    var btnPular = this.add.text(larg - 40, alt - 40, 'PULAR INTRODUÇÃO [ESC]', {
        fontFamily: 'Courier New, monospace',
        fontSize: '12px',
        color: '#ffffff'
    });
    btnPular.setOrigin(1, 0.5).setAlpha(0.4).setDepth(4).setInteractive({ useHandCursor: true });

    btnPular.on('pointerover', function() { btnPular.setColor('#cc9944').setAlpha(1); });
    btnPular.on('pointerout', function() { btnPular.setColor('#ffffff').setAlpha(0.4); });
    btnPular.on('pointerdown', finalizarCutscene.bind(this));
    
    this.input.keyboard.on('keydown-ESC', finalizarCutscene.bind(this));

    // Dispara a primeira frase
    mostrarProximaFraseCutscene.call(this);
}

function cutsceneUpdate() {
    // Mantido em branco para o ciclo do Phaser
}

function mostrarProximaFraseCutscene() {
    if (indiceFraseAtual >= frasesCutscene.length) {
        finalizarCutscene.call(this);
        return;
    }

    var cenaAtual = frasesCutscene[indiceFraseAtual];
    textoCutsceneRef.setText(cenaAtual.texto);

    // Validação se a textura existe no carregamento
    if (this.textures && this.textures.exists(cenaAtual.imagem)) {
        bgCutsceneRef.setTexture(cenaAtual.imagem);
        bgCutsceneRef.setDisplaySize(this.cameras.main.width, this.cameras.main.height);
        bgCutsceneRef.setVisible(true);
        bgCutsceneRef.setAlpha(0);

        this.tweens.add({
            targets: bgCutsceneRef,
            alpha: 0.5, 
            duration: 1500,
            ease: 'Linear'
        });
    } else {
        bgCutsceneRef.setVisible(false);
    }

    // Aplicação das cores estéticas baseadas nas linhas importantes
    if (indiceFraseAtual === 5 || indiceFraseAtual === 7) {
        textoCutsceneRef.setColor('#cc9944'); // Tom de ouro
    } else {
        textoCutsceneRef.setColor('#b0b5bc'); // Cinza gótico
    }

    // Transição de Entrada (Fade In)
    this.tweens.add({
        targets: textoCutsceneRef,
        alpha: cenaAtual.texto !== "" ? 1 : 0,
        duration: 1500,
        ease: 'Linear',
        callbackScope: this,
        onComplete: function() {
            // Tempo em tela parado antes de sumir (3.5 segundos)
            this.time.delayedCall(3500, function() {
                
                // ====================================================================
                // SE FOR A CENA DA LUZ DIVINA (ÚLTIMA CENA):
                // ====================================================================
                if (indiceFraseAtual === frasesCutscene.length - 1) {
                    if (mudandoDeCenaCutscene) return;
                    mudandoDeCenaCutscene = true;

                    // Cria uma transição para o BRANCO (255, 255, 255) durando 2.5 segundos (bem mais lento e dramático)
                    this.cameras.main.fadeOut(2500, 255, 255, 255);

                    // No milissegundo exato em que o fade terminar (atingir o ápice do branco puro), muda de cena
                    this.cameras.main.once('camerafadeoutcomplete', function() {
                        this.scene.stop("CenaCutscene");
                        this.scene.start("CasaScene");
                    }, this);

                } else {
                    // COMPORTAMENTO NORMAL PARA AS OUTRAS CENAS (Fades pretos comuns)
                    var alvosTween = [];
                    if (textoCutsceneRef.alpha > 0) alvosTween.push(textoCutsceneRef);
                    if (bgCutsceneRef.visible) alvosTween.push(bgCutsceneRef);

                    if (alvosTween.length > 0) {
                        this.tweens.add({
                            targets: alvosTween,
                            alpha: 0,
                            duration: 1200,
                            ease: 'Linear',
                            callbackScope: this,
                            onComplete: function() {
                                indiceFraseAtual++;
                                mostrarProximaFraseCutscene.call(this);
                            }
                        });
                    } else {
                        indiceFraseAtual++;
                        mostrarProximaFraseCutscene.call(this);
                    }
                }

            }, [], this);
        }
    });
}

function finalizarCutscene() {
    if (mudandoDeCenaCutscene) return;
    mudandoDeCenaCutscene = true;

    this.cameras.main.fadeOut(1500, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', function() {
        this.scene.stop("CenaCutscene");
        this.scene.start("CasaScene");
    }, this);
}

// ========================================================================
// VARIÁVEIS GLOBAIS DA CENA FINAL (GÊNESE)
// ========================================================================
var frasesFinal = [];
var indiceFraseFinal = 0;
var textoFinalRef = null;
var bgFinalRef = null; 
var mudandoDeCenaFinal = false;

function finalPreload() {
    // Carrega as 6 imagens da reconstrução do mundo
    this.load.image("fim_escuridao", "../assets/cutscenes/fim_escuridao.png");
    this.load.image("fim_luz", "../assets/cutscenes/fim_luz.png");
    this.load.image("fim_relva", "../assets/cutscenes/fim_relva.png");
    this.load.image("fim_animais", "../assets/cutscenes/fim_animais.png");
    this.load.image("fim_homem", "../assets/cutscenes/fim_homem.png");
    this.load.image("fim_mulher", "../assets/cutscenes/fim_mulher.png");

    // Imagens do desfecho
    this.load.image("fim_amanhecer", "../assets/cutscenes/fim_amanhecer.png");
}

function finalCreate() {
    this.cameras.main.setBackgroundColor('#000000');

    indiceFraseFinal = 0;
    mudandoDeCenaFinal = false;

    frasesFinal = [
        { texto: "E a escuridão cobria toda a criação.\nPois o último mal havia consumido o mundo.", imagem: "fim_escuridao" },
        { texto: "Então Deus disse:\n\n\"Haja luz.\"\n\nE a luz venceu as trevas.", imagem: "fim_luz" },
        { texto: "A terra voltou a respirar.\nE dela brotaram campos, árvores\ne toda forma de vida.", imagem: "fim_relva" },
        { texto: "As águas, os céus e os campos\nforam preenchidos novamente.\nA criação floresceu uma vez mais.", imagem: "fim_animais" },
        { texto: "Então Deus formou o homem.\nE concedeu-lhe um novo começo.", imagem: "fim_homem" },
        { texto: "E da mesma criação surgiu a mulher.\nE a humanidade voltou a caminhar sobre a Terra.", imagem: "fim_mulher" },
        { texto: "O último mal foi derrotado.\nSeus pecados foram perdoados.\n\nO mundo retornou ao Gênesis.\nE uma nova era começou.", imagem: null }
    ];

    var larg = this.cameras.main.width;
    var alt = this.cameras.main.height;

    // Botão de pular (mesmo padrão da cutscene inicial)
    var btnPularFinal = this.add.text(larg - 40, 40, 'PULAR [ESC]', {
        fontFamily: 'Courier New, monospace',
        fontSize: '12px',
        color: '#ffffff'
    });
    btnPularFinal.setOrigin(1, 0.5).setAlpha(0.4).setDepth(10).setScrollFactor(0).setInteractive({ useHandCursor: true });

    btnPularFinal.on('pointerover', function() { btnPularFinal.setColor('#cc9944').setAlpha(1); });
    btnPularFinal.on('pointerout', function() { btnPularFinal.setColor('#ffffff').setAlpha(0.4); });
    btnPularFinal.on('pointerdown', () => { pularEncerramento(this); });

    this.time.delayedCall(500, () => {
        this.input.keyboard.on('keydown-ESC', () => { pularEncerramento(this); });
    });

    // Elemento visual do plano de fundo
    bgFinalRef = this.add.image(larg / 2, alt / 2, '');
    bgFinalRef.setVisible(false);
    bgFinalRef.setDepth(1);

    // Filtro para garantir contraste na leitura das letras
    var filtroVisual = this.add.rectangle(larg / 2, alt / 2, larg, alt, 0x000000, 0.4);
    filtroVisual.setDepth(2);

    // Configuração gótica/estilizada do texto
    textoFinalRef = this.add.text(larg / 2, alt / 2, '', {
        fontFamily: 'Georgia, serif',
        fontSize: '46px',
        fontStyle: 'italic',
        color: '#ffffff',
        align: 'center'
    });
    textoFinalRef.setOrigin(0.5).setDepth(3).setAlpha(0).setLineSpacing(20).setWordWrapWidth(larg * 0.85);

    // Criamos a imagem do amanhecer oculta no fundo
    this.fundoAmanhecer = this.add.image(larg / 2, alt / 2, "fim_amanhecer");
    this.fundoAmanhecer.setDisplaySize(larg, alt);
    this.fundoAmanhecer.setAlpha(0).setVisible(false).setDepth(4);

    // Mantive a marca d'água do Windows no cantinho de baixo
    this.marcaWindows = this.add.image(larg - 30, alt - 30, "ativar_windows");
    this.marcaWindows.setOrigin(1, 1);
    this.marcaWindows.setAlpha(0).setVisible(false).setDepth(5);

    // Piano final com fade in
    if (this.cache.audio.has("piano_final")) {
        let piano = this.sound.add("piano_final", { volume: 0, loop: false });
        piano.play();
        this.tweens.add({
            targets: piano,
            volume: 0.55,
            duration: 2500,
            ease: "Linear"
        });
    }
    // Inicia a exibição poética
    mostrarProximaFraseFinal.call(this);
}

function finalUpdate() {
    // Mantido para compatibilidade de ciclo do Phaser
}

function pularEncerramento(cena) {
    if (mudandoDeCenaFinal) return;
    mudandoDeCenaFinal = true;

    cena.cameras.main.fadeOut(600, 0, 0, 0);
    cena.cameras.main.once('camerafadeoutcomplete', function() {
        window.location.href = "Pg_inicial.html";
    });
}

function mostrarProximaFraseFinal() {
    if (indiceFraseFinal >= frasesFinal.length) {
        encerrarJogoDefinitivamente.call(this);
        return;
    }

    var cenaAtual = frasesFinal[indiceFraseFinal];
    textoFinalRef.setText(cenaAtual.texto);

    if (cenaAtual.imagem && this.textures && this.textures.exists(cenaAtual.imagem)) {
        bgFinalRef.setTexture(cenaAtual.imagem);
        bgFinalRef.setDisplaySize(this.cameras.main.width, this.cameras.main.height);
        bgFinalRef.setVisible(true);
        bgFinalRef.setAlpha(0);

        this.tweens.add({
            targets: bgFinalRef,
            alpha: 0.7,
            duration: 1500,
            ease: 'Linear'
        });
    } else {
        this.tweens.add({
            targets: bgFinalRef,
            alpha: 0,
            duration: 1500,
            callbackScope: this,
            onComplete: function() { bgFinalRef.setVisible(false); }
        });
    }

    if (indiceFraseFinal === 1 || indiceFraseFinal === frasesFinal.length - 1) {
        textoFinalRef.setColor('#e0aa3e');
    } else {
        textoFinalRef.setColor('#ffffff');
    }

    this.tweens.add({
        targets: textoFinalRef,
        alpha: 1,
        duration: 1500,
        ease: 'Linear',
        callbackScope: this,
        onComplete: function() {
            this.time.delayedCall(2500, function() {
                var componentesAvanco = [textoFinalRef];
                if (bgFinalRef.visible) componentesAvanco.push(bgFinalRef);

                this.tweens.add({
                    targets: componentesAvanco,
                    alpha: 0,
                    duration: 1000,
                    ease: 'Linear',
                    callbackScope: this,
                    onComplete: function() {
                        indiceFraseFinal++;
                        mostrarProximaFraseFinal.call(this);
                    }
                });
            }, [], this);
        }
    });
}

function encerrarJogoDefinitivamente() {
    if (mudandoDeCenaFinal) return;
    mudandoDeCenaFinal = true;

    // 1. Faz o Fade In lento da imagem do amanhecer (4 segundos)
    this.fundoAmanhecer.setVisible(true);
    this.tweens.add({
        targets: this.fundoAmanhecer,
        alpha: 1,
        duration: 4000,
        ease: 'Quad.easeOut',
        callbackScope: this,
        onComplete: function() {
            
            // 2. Revela a marca d'água do Windows discretamente
            this.marcaWindows.setVisible(true);
            this.tweens.add({ targets: this.marcaWindows, alpha: 1, duration: 1500 });

            // 3. CRIAÇÃO DOS ELEMENTOS EM HTML/CSS POR CIMA DO JOGO
            
            // Injeta uma animação de pulsação suave no HTML para o aviso do Enter
            const estiloCSS = document.createElement('style');
            estiloCSS.id = 'css-efeitos-finais';
            estiloCSS.innerHTML = `
                @keyframes pulsarEnter {
                    0% { opacity: 0.2; }
                    50% { opacity: 1; }
                    100% { opacity: 0.2; }
                }
                .efeito-piscar {
                    animation: pulsarEnter 2s infinite ease-in-out;
                }
            `;
            document.head.appendChild(estiloCSS);

            // Criando o Título "AFTER THE FALL" via HTML (Posicionado igual ao seu menu original)
            const htmlTitulo = document.createElement('div');
            htmlTitulo.style.position = 'absolute';
            htmlTitulo.style.left = '7%';
            htmlTitulo.style.top = '35%';
            htmlTitulo.style.fontFamily = "'Impact', 'Arial Black', sans-serif";
            htmlTitulo.style.fontSize = '85px';
            htmlTitulo.style.color = '#ffffff';
            htmlTitulo.style.lineHeight = '0.85';
            htmlTitulo.style.letterSpacing = '3px';
            htmlTitulo.style.textShadow = '4px 4px 0px #b30000'; // Sombra projetada vermelha estilizada
            htmlTitulo.style.opacity = '0';
            htmlTitulo.style.transition = 'opacity 2.5s ease-in-out'; // Fade in nativo do navegador
            htmlTitulo.style.zIndex = '9999'; // Garante que fica na frente do Canvas
            htmlTitulo.innerHTML = 'AFTER<br>THE FALL';
            document.body.appendChild(htmlTitulo);

            // Criando o botão de ação "Aperte ENTER" via HTML
            const htmlEnter = document.createElement('div');
            htmlEnter.className = 'efeito-piscar';
            htmlEnter.style.position = 'absolute';
            htmlEnter.style.bottom = '8%';
            htmlEnter.style.left = '50%';
            htmlEnter.style.transform = 'translateX(-50%)';
            htmlEnter.style.fontFamily = "'Georgia', serif";
            htmlEnter.style.fontSize = '20px';
            htmlEnter.style.color = 'rgba(255, 255, 255, 0.75)';
            htmlEnter.style.fontStyle = 'italic';
            htmlEnter.style.letterSpacing = '1px';
            htmlEnter.style.opacity = '0';
            htmlEnter.style.transition = 'opacity 1.5s ease-in-out';
            htmlEnter.style.zIndex = '9999';
            htmlEnter.innerText = '[ Aperte ENTER para retornar ao menu ]';
            document.body.appendChild(htmlEnter);

            // Ativa o Fade In gradual dos elementos de texto HTML
            setTimeout(() => { htmlTitulo.style.opacity = '1'; }, 200);
            setTimeout(() => { htmlEnter.style.opacity = '1'; }, 1500); // Entra um pouquinho depois para dar impacto

            // 4. ESCUTA O BOTÃO ENTER PARA VOLTAR AO MENU PRINCIPAL
            this.input.keyboard.once('keydown-ENTER', function() {
                // Limpeza: Remove os elementos criados no DOM para não poluírem a página externa
                htmlTitulo.remove();
                htmlEnter.remove();
                estiloCSS.remove();

                // Efeito clássico de encerramento de câmera
                this.cameras.main.fadeOut(2000, 0, 0, 0);
                this.cameras.main.once('camerafadeoutcomplete', function() {
                    this.scene.stop("CenaFinal");
                    
                    // Retorna o jogador em definitivo para o Menu Principal estilizado
                    window.location.href = "Pg_inicial.html";
                }, this);
            }, this);

        }
    });
}

// =========================================================================
// ADICIONE AQUI: FUNÇÃO DA TELA DE MORTE (SEM SOM - PARA TESTES)
// =========================================================================
function mostrarTelaDeMorte(cena) {
    if (cena.jogadorMorto) return;
    cena.jogadorMorto = true;

    if (cena.physics && cena.physics.world) {
        cena.physics.world.pause();
    }
    
    // Altera a cor global do player para vermelho se ele existir na cena
    if (typeof player !== 'undefined' && player) {
        player.setTint(0xff0000);
        player.anims.pause();
    }

    var larg = cena.cameras.main.width;
    var alt = cena.cameras.main.height;

    // Fundo escuro avermelhado (Alpha inicial 0 para fade)
    let fundoMorte = cena.add.rectangle(larg / 2, alt / 2, larg, alt, 0x110000, 0);
    fundoMorte.setDepth(100000).setScrollFactor(0);

    cena.tweens.add({
        targets: fundoMorte,
        fillAlpha: 0.85,
        duration: 1500,
        ease: 'Linear',
        onComplete: () => {
            // Texto de Impacto
            let textoMorte = cena.add.text(larg / 2, alt / 2 - 40, 'A LOUCURA TE CONSUMIU...', {
                fontSize: '40px',
                fill: '#ff0000',
                fontFamily: 'Courier New',
                fontWeight: 'bold'
            }).setOrigin(0.5).setDepth(100001).setScrollFactor(0);

            // Instrução de retorno ao Checkpoint
            let textoRenascer = cena.add.text(larg / 2, alt / 2 + 60, 'Pressione ENTER para voltar ao Checkpoint', {
                fontSize: '18px',
                fill: '#ffffff',
                fontFamily: 'Arial',
                backgroundColor: '#000000a0',
                padding: { x: 12, y: 6 }
            }).setOrigin(0.5).setDepth(100001).setScrollFactor(0);

            cena.tweens.add({
                targets: textoRenascer,
                alpha: 0,
                duration: 800,
                yoyo: true,
                repeat: -1
            });

            // Reinicia a cena ao apertar ENTER
            cena.input.keyboard.once('keydown-ENTER', () => {
                cena.jogadorMorto = false; // Reseta a trava antes de reiniciar
                cena.scene.restart(); 
            });
        }
    });
}
// =========================================================================

// ========================================================================
// CONFIGURAÇÃO DO PHASER ATUALIZADA
// ========================================================================
const config = {  //Configurações do jogo
    type: Phaser.AUTO,
    width: 1280,
    height: 720,

    pixelArt: true,
    roundPixels: true,

    scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH
    },
    backgroundColor: "#0b0d11",

    physics: {
        default: "arcade",
        arcade: {
            gravity: { y: 1000 },
            debug: false
        }
    },

    scene: [
        {
            key: "CenaLoading",
            preload: loadingPreload,
            create: loadingCreate,
            update: loadingUpdate 
        },
        {
            key: "CenaCutscene",
            preload: cutscenePreload,
            create: cutsceneCreate,
            update: cutsceneUpdate
        },
        CasaScene,
        {
            key: "CenaJogo",
            preload: preload,
            create: create,
            update: update
        },

        // AQUI FOI ADICIONADO:
        {
            key: "CenaFinal",
            preload: finalPreload,
            create: finalCreate,
            update: finalUpdate
        },

        Fase2Scene
    ]
};

const game = new Phaser.Game(config);

game.events.once('ready', function() {
    SettingsManager.applyAll();
    let pixelArtAtivo = SettingsManager.get('pixelArtMode');
    game.canvas.style.imageRendering = pixelArtAtivo ? 'pixelated' : 'auto';
    if (vignetteOverlay) vignetteOverlay.setAlpha(SettingsManager.get('vignetteIntensity') / 100);
    filmGrainIntensidade = SettingsManager.get('filmGrainIntensity') / 100;
    if (filmGrainOverlay) filmGrainOverlay.setAlpha(filmGrainIntensidade);
});

//========================================================================
// VERSÃO CORRIGIDA: FUNÇÕES DA TELA DE LOADING (100% CENTRALIZADO)
//========================================================================

let progressoSuave = 0; 
let progressoReal = 0;
let carregamentoConcluido = false;

// Referências globais para o update modificar dinamicamente
let subTextoRef, textoPorcentagemRef, barraProgressoRef;
let larguraJogo = 1280, alturaJogo = 720;

function loadingPreload() {
    // Limpeza de possíveis elementos HTML sobrepostos
    ['loading', 'loading-screen', 'loader', 'tela-loading'].forEach(id => {
        const el = document.getElementById(id) || document.querySelector('.' + id);
        if (el) el.remove();
    });

    // Reset de variáveis de controle
    progressoSuave = 0; 
    progressoReal = 0;
    carregamentoConcluido = false;

    // Resgata os tamanhos reais dinâmicos da janela do jogo
    larguraJogo = this.cameras.main.width;
    alturaJogo = this.cameras.main.height;
    this.cameras.main.setBackgroundColor('#0b0d11'); 

    // ============================================================
    // 1. AMPLA BIBLIOTECA DE VERSÍCULOS
    // ============================================================
const bibliotecaVersiculos = [
        // --- GÊNESIS ---
        { referencia: "Gênesis 1:10", texto: '"Chamou Deus à porção seca Terra e ao ajuntamento das águas Mares. E viu Deus que isso era bom."' },
        { referencia: "Gênesis 1:3", texto: '"E disse Deus: Haja luz. E houve luz."' },
        { referencia: "Gênesis 9:13", texto: '"O meu arco tenho posto na nuvem; este será por sinal do concerto entre mim e a terra."' },
        { referencia: "Gênesis 15:1", texto: '"Não temas, Abrão, eu sou o teu escudo, o teu grandíssimo galardão."' },
        { referencia: "Gênesis 28:15", texto: '"Eis que estou contigo, e te guardarei por onde quer que fores... não te deixarei, até que haja feito o que te tenho dito."' },

        // --- APOCALIPSE ---
        { referencia: "Apocalipse 1:8", texto: '"Eu sou o Alfa e o Ômega, o princípio e o fim, diz o Senhor, que é, e que era, e que há de vir, o Todo-Poderoso."' },
        { referencia: "Apocalipse 2:10", texto: '"Sê fiel até à morte, e dar-te-ei a coroa da vida."' },
        { referencia: "Apocalipse 3:11", texto: '"Eis que venho sem demora; guarda o que tens, para que ninguém tome a tua coroa."' },
        { referencia: "Apocalipse 3:20", texto: '"Eis que estou à porta e bato; se alguém ouvir a minha voz e abrir a porta, entrarei em sua casa e com ele cearei, e ele, comigo."' },
        { referencia: "Apocalipse 21:4", texto: '"E Deus limpará de seus olhos toda a lágrima; e não haverá mais morte, nem pranto, nem clamor, nem dor; porque já as primeiras coisas são passadas."' },
        { referencia: "Apocalipse 22:13", texto: '"Eu sou o Alfa e o Ômega, o Primeiro e o Último, o Princípio e o Fim."' }
    ];;

    const versiculoSorteado = bibliotecaVersiculos[Math.floor(Math.random() * bibliotecaVersiculos.length)];

    const COR_TERMINAL = '#ffcc00'; // Amarelo Vivo
    const COR_STATUS = '#8a95a5';   // Cinza corporativo

    // ============================================================
    // 2. POSICIONAMENTO E CENTRALIZAÇÃO ABSOLUTA DOS TEXTOS
    // ============================================================
    
    // Título do Versículo (Eixo central exato x: largura/2)
    this.add.text(larguraJogo / 2, alturaJogo / 2 - 100, versiculoSorteado.referencia, {
        font: '24px "Courier New", monospace',
        fill: COR_TERMINAL, 
        fontStyle: 'bold',
        letterSpacing: 2
    }).setOrigin(0.5);

// Texto descritivo do Versículo (Nova fonte Georgia estilizada e elegante)
    this.add.text(larguraJogo / 2, alturaJogo / 2 - 20, versiculoSorteado.texto, {
        font: 'italic 32px "Georgia", serif', // Troca para Georgia (mais elegante e bonita)
        fill: COR_STATUS,
        align: 'center', 
        wordWrap: { width: 900 } 
    }).setOrigin(0.5);;

    // Porcentagem do carregamento posicionada centralizada diretamente abaixo do versículo
    textoPorcentagemRef = this.add.text(larguraJogo / 2, alturaJogo / 2 + 50, '0%', {
        font: '18px "Courier New", monospace',
        fill: COR_TERMINAL,
        fontStyle: 'bold'
    }).setOrigin(0.5);

    // Status de processos técnicos do motor gráfico
    subTextoRef = this.add.text(larguraJogo / 2, alturaJogo / 2 + 115, 'Iniciando verificação de integridade...', {
        font: '13px "Courier New", monospace',
        fill: '#6272a4',
        align: 'center'
    }).setOrigin(0.5);

    // ============================================================
    // 3. DESIGN CENTRALIZADO DA BARRA DE CARREGAMENTO
    // ============================================================
    let barraFundo = this.add.graphics();
    let barraContorno = this.add.graphics();
    barraProgressoRef = this.add.graphics();

    let larguraBarra = 400;
    let alturaBarra = 16;
    // O ponto X inicial da barra deve recuar metade do tamanho total da barra para ficar no meio
    let xInicialBarra = larguraJogo / 2 - (larguraBarra / 2);
    let yInicialBarra = alturaJogo / 2 + 75;

    // Desenho do fundo interno da barra
    barraFundo.fillStyle(0x1a1f2c, 1);
    barraFundo.fillRoundedRect(xInicialBarra, yInicialBarra, larguraBarra, alturaBarra, 4);

    // Desenho do contorno exterior protetor
    barraContorno.lineStyle(2, 0x2d3748, 1);
    barraContorno.strokeRoundedRect(xInicialBarra - 2, yInicialBarra - 2, larguraBarra + 4, alturaBarra + 4, 6);

    // Eventos nativos de escuta do carregador
    this.load.on('progress', (value) => {
        progressoReal = value;
    });

    this.load.on('complete', () => {
        progressoReal = 1;
        carregamentoConcluido = true;
    });

    // ============================================================
    // 4. CARREGAMENTO DOS SEUS ASSETS REAIS
    // ============================================================
    this.load.image("cruz", "../assets/cruz.png");
    this.load.image("agua_benta", "../assets/agua_benta.png");
    this.load.spritesheet("player_jogando_agua_benta", "../assets/sprites/player/player_jogando_agua_benta.png", { frameWidth: 80, frameHeight: 80 });
    this.load.spritesheet("aguabentajogada", "../assets/sprites/player/aguabentajogada.png", { frameWidth: 80, frameHeight: 80 });
    this.load.image("mapa_fundo", "../assets/maps/cidade_fundo.png?v=10");
    this.load.image("mapa_meio", "../assets/maps/cidade_meio.png?v=10");
    this.load.image("mapa_frente", "../assets/maps/cidade_frente.png?v=10");
    this.load.image("nuvens", "../assets/maps/nuvens.png?v=10");
    this.load.image("fantasma1", "../assets/sprites/fantasma1.png");
    this.load.image("fantasma2", "../assets/sprites/fantasma2.png");
    this.load.image("fantasma3", "../assets/sprites/fantasma3.png");
    this.load.image("fantasma4", "../assets/sprites/fantasma4.png");
    this.load.spritesheet("minotauro_idle", "../assets/sprites/minotauro/minotauro_idle.png", { frameWidth: 128, frameHeight: 128 });
    this.load.spritesheet("minotauro_walk", "../assets/sprites/minotauro/minotauro_walk.png", { frameWidth: 128, frameHeight: 128 });
    this.load.spritesheet("minotauro_attack", "../assets/sprites/minotauro/minotauro_attack.png", { frameWidth: 128, frameHeight: 128 });
    this.load.spritesheet("minotauro_dead", "../assets/sprites/minotauro/minotauro_dead.png", { frameWidth: 128, frameHeight: 128 });
    this.load.image("fase2_fundo", "../assets/maps/fase2_fundo.png?v=1");
    this.load.image("fase2_frente", "../assets/maps/fase2_frente.png?v=1"); 
    this.load.image("bau_fechado", "../assets/sprites/chests/bau_fechado.png");
    this.load.spritesheet("bau_trancado", "../assets/sprites/chests/bau_trancado.png", { frameWidth: 64, frameHeight: 64 });
    this.load.spritesheet("bau_abrindo", "../assets/sprites/chests/bau_abrindo.png", { frameWidth: 64, frameHeight: 64 });
    this.load.image("estatua_checkpoint", "../assets/sprites/checkpoints/estatua_checkpoint.png");
    this.load.spritesheet("player_ataque1", "../assets/sprites/player/ataque_1.png", { frameWidth: 80, frameHeight: 80 });
    this.load.spritesheet("player_ataque2", "../assets/sprites/player/ataque_2.png", { frameWidth: 80, frameHeight: 80 });
    this.load.spritesheet("player_ataque3", "../assets/sprites/player/ataque_3.png", { frameWidth: 80, frameHeight: 80 });
    this.load.spritesheet("player_jump",  "../assets/sprites/player/player_jump.png",  { frameWidth: 80, frameHeight: 80 });
    this.load.spritesheet("player_jump2", "../assets/sprites/player/player_jump2.png", { frameWidth: 80, frameHeight: 80 });
    this.load.audio("sfx_espada", "../assets/sounds/sword.mp3");
    this.load.audio("sfx_passo", "../assets/sounds/step.mp3");
    this.load.audio("som_vento", "../assets/sounds/vento.mp3");
    this.load.audio("piano_final", "../assets/sounds/piano.mp3");
}

// ========================================================================
// ATUALIZAÇÃO DINÂMICA DA BARRA (VELOCIDADE REDUZIDA PARA LEITURA)
// ========================================================================
function loadingUpdate() {
    // Diminuído de 0.012 para 0.003 (Ficou 4 vezes mais lento e suave!)
    if (progressoSuave < progressoReal) {
        progressoSuave += 0.003; 
    }

    // Só permite cravar 100% se o Phaser realmente terminou de baixar tudo
    if (carregamentoConcluido && progressoSuave >= 0.95) {
        progressoSuave = 1;
    }

    if (progressoSuave > 1) progressoSuave = 1;

    // Atualiza texto da porcentagem
    if (textoPorcentagemRef) {
        textoPorcentagemRef.setText(Math.floor(progressoSuave * 100) + '%');
    }

    // Atualiza as frases técnicas baseadas no tempo
    if (subTextoRef) {
        if (progressoSuave < 0.2) subTextoRef.setText('Conectando ao terminal seguro...');
        else if (progressoSuave < 0.5) subTextoRef.setText('Estabelecendo túnel de conexão...');
        else if (progressoSuave < 0.8) subTextoRef.setText('Sincronizando dados globais e mapas...');
        else if (progressoSuave < 1) subTextoRef.setText('Ajustando iluminação de ambiente e inventário...');
    }

    // Desenha a barra amarela centralizada
    if (barraProgressoRef) {
        let larguraBarraMax = 400;
        let xInicialBarra = larguraJogo / 2 - (larguraBarraMax / 2);
        let yInicialBarra = alturaJogo / 2 + 75;

        barraProgressoRef.clear();
        barraProgressoRef.fillStyle(0xffcc00, 1); 
        
        let larguraPreenchimento = (larguraBarraMax - 6) * progressoSuave;
        if (larguraPreenchimento > 0) {
            barraProgressoRef.fillRect(xInicialBarra + 3, yInicialBarra + 3, larguraPreenchimento, 10);
        }
    }

    // Quando a animação visual atingir 100%, avisa o "loadingCreate" para iniciar o cronômetro de leitura
    if (progressoSuave >= 1 && !this.prontoParaMudarCena) {
        this.prontoParaMudarCena = true;
    }
}

function loadingCreate() {
    this.prontoParaMudarCena = false;

    // Cronômetro que roda em segundo plano monitorando o fim do carregamento
    let verificarConclusao = this.time.addEvent({
        delay: 100,
        callback: () => {
            // Se a barra chegou a 100% na tela
            if (this.prontoParaMudarCena) {
                verificarConclusao.destroy(); // Para o loop

                if (subTextoRef) subTextoRef.setText('Protocolo concluído. Iniciando em instantes...');

                // ⏳ Tempo de leitura do versículo (3 segundos)
                this.time.delayedCall(3000, () => {
                    
                    // Inicia o efeito de sumiço da tela (Fade Out)
                    this.cameras.main.fadeOut(500, 0, 0, 0);
                    this.cameras.main.once('camerafadeoutcomplete', () => {
                        
                        let parametros = new URLSearchParams(window.location.search);
                        let slot = parametros.get("slot");
                        let loadMode = parametros.get("load");

                        try {
                            // SE FOR CARREGAMENTO DE SAVE: Vai direto para onde o save mandar (CenaJogo, etc)
                            if (typeof SaveManager !== "undefined" && slot && SaveManager.carregarCheckpoint(slot)) {
                                let destino = SaveManager.estadoPendente && SaveManager.estadoPendente.scene ? SaveManager.estadoPendente.scene : "CenaJogo";
                                if (destino === "Fase3Scene") destino = "CenaJogo";
                                this.scene.stop("CenaLoading");
                                this.scene.start(destino);
                                return;
                            }
                            if (typeof SaveManager !== "undefined" && loadMode === "auto" && SaveManager.carregarAuto()) {
                                let destino = SaveManager.estadoPendente && SaveManager.estadoPendente.scene ? SaveManager.estadoPendente.scene : "CenaJogo";
                                if (destino === "Fase3Scene") destino = "CenaJogo";
                                this.scene.stop("CenaLoading");
                                this.scene.start(destino);
                                return;
                            }
                            
                            // SE FOR NOVO JOGO (Sem parâmetros de load na URL): Reseta estado e vai para a Cutscene!
                            localStorage.clear();
                            SaveManager.estadoAtual = { openedChests: {}, deadEnemies: {}, checkpoint: null };
                            SaveManager.estadoPendente = null;
                            this.scene.stop("CenaLoading");
                            this.scene.start("CenaCutscene");

                        } catch (erro) {
                            console.error("Erro ao mudar de cena, direcionando para a cutscene:", erro);
                            this.scene.stop("CenaLoading");
                            this.scene.start("CenaCutscene");
                        }
                    });

                });
            }
        },
        loop: true
    });
}






//========================================================================
// SEU PRELOAD ORIGINAL (Modificado: agora limpo para não duplicar memória)
function preload() {
    // Vazio — assets carregados na CenaLoading
    // Spritesheets do player carregados aqui pois são usados só na CenaJogo
    this.load.spritesheet("player_idle", "../assets/sprites/player/idle.png", {
        frameWidth: 80,
        frameHeight: 80
    });
    this.load.spritesheet("player_walk", "../assets/sprites/player/walk.png", {
        frameWidth: 80,
        frameHeight: 80
    });
    this.load.spritesheet("player_run", "../assets/sprites/player/run.png", {
        frameWidth: 80,
        frameHeight: 80
    });
    this.load.spritesheet("player_morte", "../assets/sprites/player/morte.png", {
        frameWidth: 80,
        frameHeight: 80
    });
    this.load.spritesheet("player_defesa", "../assets/sprites/player/defesa.png", {
        frameWidth: 80,
        frameHeight: 80
    });
    this.load.image("tela_controles", "../assets/sprites/mapeamento_controles.png");
}
//========================================================================
function create() {
    // Garante que o jogo não começa pausado
    gamePaused = false;

    if (!this.ventoAmbiente) { // Previne tocar duplicado caso a cena reinicie
        this.ventoAmbiente = this.sound.add("som_vento", {
            loop: true,
            volume: 0.07
        });
        this.ventoAmbiente.play();
    }

    let hudFrame = document.getElementById("hud-jogo");
    if (hudFrame) {
        hudFrame.style.display = InventarioManager.hudVisivel ? "block" : "none";
    }

    // ── Animações do player ──────────────────────────────────
    this.anims.create({
        key: "idle",
        frames: this.anims.generateFrameNumbers("player_idle", { start: 0, end: 5 }),
        frameRate: 6,
        repeat: -1
    });

    this.anims.create({
        key: "walk",
        frames: this.anims.generateFrameNumbers("player_walk", { start: 0, end: 3 }),
        frameRate: 8,
        repeat: -1
    });

    this.anims.create({
        key: "run",
        frames: this.anims.generateFrameNumbers("player_run", { start: 0, end: 9 }),
        frameRate: 14,
        repeat: -1
    });

    this.anims.create({
        key: "jump_subindo",
        frames: this.anims.generateFrameNumbers("player_jump", { start: 0, end: 3 }),
        frameRate: 12,
        repeat: 0
    });
    this.anims.create({
        key: "jump_caindo",
        frames: this.anims.generateFrameNumbers("player_jump", { start: 4, end: 7 }),
        frameRate: 10,
        repeat: 0
    });
    this.anims.create({
        key: "jump2_subindo",
        frames: this.anims.generateFrameNumbers("player_jump2", { start: 0, end: 4 }),
        frameRate: 14,
        repeat: 0
    });
    this.anims.create({
        key: "jump2_caindo",
        frames: this.anims.generateFrameNumbers("player_jump2", { start: 5, end: 8 }),
        frameRate: 10,
        repeat: 0
    });

    this.anims.create({
        key: "morte",
        frames: this.anims.generateFrameNumbers("player_morte", { start: 0, end: 4 }),
        frameRate: 3,
        repeat: 0
    });

    this.anims.create({
        key: "defesa_hold",
        frames: this.anims.generateFrameNumbers("player_defesa", { start: 0, end: 3 }),
        frameRate: 10,
        repeat: 0
    });

    this.anims.create({
        key: "defesa_release",
        frames: this.anims.generateFrameNumbers("player_defesa", { start: 4, end: 7 }),
        frameRate: 10,
        repeat: 0
    });

    if (!this.anims.exists("jogar_agua_benta")) {
        this.anims.create({
            key: "jogar_agua_benta",
            frames: this.anims.generateFrameNumbers("player_jogando_agua_benta", { start: 0, end: 5 }),
            frameRate: 12,
            repeat: 0
        });
    }

    if (!this.anims.exists("agua_benta_voo")) {
        this.anims.create({
            key: "agua_benta_voo",
            frames: this.anims.generateFrameNumbers("aguabentajogada", { start: 0, end: 7 }),
            frameRate: 14,
            repeat: -1
        });
    }

    // ── Animações dos inimigos ───────────────────────────────

    // ── Animações dos inimigos ───────────────────────────────
    this.anims.create({
        key: "fantasma_andar",
        frames: [
            { key: "fantasma1" }, { key: "fantasma2" },
            { key: "fantasma3" }, { key: "fantasma4" }
        ],
        frameRate: 3,
        repeat: -1
    });

    this.anims.create({
        key: "fantasma_ataque",
        frames: [{ key: "fantasma4" }, { key: "fantasma3" }, { key: "fantasma4" }],
        frameRate: 6,
        repeat: 0
    });

    this.anims.create({
        key: "fantasma_hit",
        frames: [{ key: "fantasma4" }],
        frameRate: 1,
        repeat: 0
    });

    // ── Mapa em camadas ──────────────────────────────────────
    this.anims.create({
        key: "minotauro_idle_anim",
        frames: this.anims.generateFrameNumbers("minotauro_idle", { start: 0, end: 9 }),
        frameRate: 6,
        repeat: -1
    });

    this.anims.create({
        key: "minotauro_walk_anim",
        frames: this.anims.generateFrameNumbers("minotauro_walk", { start: 0, end: 11 }),
        frameRate: 6,
        repeat: -1
    });

    this.anims.create({
        key: "minotauro_attack_anim",
        frames: this.anims.generateFrameNumbers("minotauro_attack", { start: 0, end: 4 }),
        frameRate: 4,
        repeat: 0
    });

    this.anims.create({
        key: "minotauro_dead_anim",
        frames: this.anims.generateFrameNumbers("minotauro_dead", { start: 0, end: 4 }),
        frameRate: 5,
        repeat: 0
    });

    nuvens = this.add.tileSprite(0, 0, this.scale.width, this.scale.height, "nuvens");
    nuvens.setOrigin(0, 0).setScrollFactor(0).setDepth(-60);
    nuvens.setTileScale(nuvensEscala, nuvensEscala).setTint(0xaa8866);

    mapaFundo = this.add.tileSprite(0, 0, this.scale.width, this.scale.height, "mapa_fundo");
    mapaFundo.setOrigin(0, 0).setScrollFactor(0).setDepth(-50);
    mapaFundo.setTileScale(fundoEscala, fundoEscala).setTint(0x886644);

    mapaMeio = this.add.image(0, -200, "mapa_meio");
    mapaMeio.setOrigin(0, 0);
    mapaMeio.setScrollFactor(1);
    mapaMeio.setDepth(-10);
    mapaMeio.setScale(meioEscala);
    mapaMeio.setTint(0x886644);

    mapaFrente = this.add.tileSprite(0, 0, this.scale.width, this.scale.height, "mapa_frente");
    mapaFrente.setOrigin(0, 0).setScrollFactor(0).setDepth(60);
    mapaFrente.setTileScale(frenteEscala, frenteEscala).setTint(0x664422);

    // Resize — usa a resolução lógica do jogo (sempre 1280x720 com FIT)
    this.scale.on("resize", function() {
        redimensionarTelaDoJogo(this, this.scale.width, this.scale.height);
    }, this);

    redimensionarTelaDoJogo(this, this.scale.width, this.scale.height);

    // ── Mundo físico ─────────────────────────────────────────
    this.physics.world.setBounds(0, 0, mapWorldWidth, mapWorldHeight);

    // ── Chão ─────────────────────────────────────────────────
    ground = this.add.rectangle(mapWorldWidth / 2, 680, mapWorldWidth, 80, 0xffffff, 0);
    this.physics.add.existing(ground, true);

    // ── Player ───────────────────────────────────────────────
    // Se existir um estado pendente (save carregado), nasce na posição salva
    var _posInicial = { x: 120, y: 560 };
    if (
        typeof SaveManager !== "undefined" &&
        SaveManager.estadoPendente &&
        SaveManager.estadoPendente.player
    ) {
        _posInicial.x = SaveManager.estadoPendente.player.x;
        _posInicial.y = SaveManager.estadoPendente.player.y;
    }

    player = this.physics.add.sprite(_posInicial.x, _posInicial.y, "player_idle", 0);
    player.setDepth(10);
    player.setScale(2);
    player.body.setSize(40, 72);
    player.body.setOffset(20, 8);
    player.body.setAllowGravity(true);
    player.body.setCollideWorldBounds(true);
    player.play("idle");
    criarAnimacoesAtaque(this);
    registrarListenersDeAtaque(this);
    criarFpsCounter(this);

    // ── Plataformas ──────────────────────────────────────────
    // Primeira fase: sem plataformas flutuantes no início do mapa.
    let platforms = [];

    this.physics.add.collider(player, ground);

    // ── Inimigos ─────────────────────────────────────────────
    enemies = this.physics.add.group();

    // ── HORDA 1 — x=1900 ────────────────────────────────────────
    // Quantidade de fantasmas: altere o 3º parâmetro (atual: 3)
    createEnemyHorde(this, 1900, 560, 5, 140);

    // ── ENTRE HORDA 1 E HORDA 2 — Minotauro padrão ──────────────
    // (inimigo existente, saveId mantido para não quebrar saves)
    if (!SaveManager.inimigoMorto("minotauro_teste_01")) {
        createMinotauro(this, 2850, 548, 2700, 3000, "minotauro_teste_01");
    }

    // ── HORDA 2 — x=4500 ────────────────────────────────────────
    // Quantidade de fantasmas: altere o 3º parâmetro (atual: 3)
    createEnemyHorde(this, 4500, 560, 5, 140);

    // ── FINAL DA HORDA 2 — Minotauro especial (HP +100) ─────────
    if (!SaveManager.inimigoMorto("minotauro_h2_chefe")) {
        let minoH2 = createMinotauro(this, 5300, 548, 5150, 5450, "minotauro_h2_chefe");
        minoH2.maxHealth = MINOTAURO_CONFIG.maxHealth + 100; // HP extra — altere o +100
        minoH2.health    = MINOTAURO_CONFIG.maxHealth + 100;
    }

    // ── HORDA 3 — x=6900 ────────────────────────────────────────
    // Quantidade de fantasmas: altere o 3º parâmetro (atual: 5)
    createEnemyHorde(this, 6900, 560, 5, 140);

    // ── FINAL DA HORDA 3 — 2 Minotauros especiais (HP+100, Dano+10)
    if (!SaveManager.inimigoMorto("minotauro_h3_chefe_01")) {
        let minoH3a = createMinotauro(this, 7500, 548, 7350, 7650, "minotauro_h3_chefe_01");
        minoH3a.maxHealth = MINOTAURO_CONFIG.maxHealth + 100; // HP extra — altere o +100
        minoH3a.health    = MINOTAURO_CONFIG.maxHealth + 100;
        minoH3a.damage    = MINOTAURO_CONFIG.damage + 10;     // Dano extra — altere o +10
    }
    if (!SaveManager.inimigoMorto("minotauro_h3_chefe_02")) {
        let minoH3b = createMinotauro(this, 7700, 548, 7550, 7850, "minotauro_h3_chefe_02");
        minoH3b.maxHealth = MINOTAURO_CONFIG.maxHealth + 100; // HP extra — altere o +100
        minoH3b.health    = MINOTAURO_CONFIG.maxHealth + 100;
        minoH3b.damage    = MINOTAURO_CONFIG.damage + 10;     // Dano extra — altere o +10
    }

    this.physics.add.collider(enemies, ground);
    platforms.forEach(p => this.physics.add.collider(enemies, p));
    this.physics.add.collider(player, enemies);

    // ── Animações do baú ─────────────────────────────────────
    this.anims.create({
        key: "bau_trancado_anim",
        frames: this.anims.generateFrameNumbers("bau_trancado", { start: 0, end: 4 }),
        frameRate: 10,
        repeat: 0
    });

    this.anims.create({
        key: "bau_abrindo_anim",
        frames: this.anims.generateFrameNumbers("bau_abrindo", { start: 0, end: 12 }),
        frameRate: 15,
        repeat: 0
    });

    // ── Câmera ───────────────────────────────────────────────
    this.cameras.main.startFollow(player, false);
    this.cameras.main.setDeadzone(300, 200);
    const FASE1_LARGURA_VISUAL = 8300; // ajuste fino conforme a imagem de fundo
    this.cameras.main.setBounds(0, 0, FASE1_LARGURA_VISUAL, 640);
    this.cameras.main.roundPixels = true;
    this.cameras.main.followOffset.set(-50, 30);
    // ─────────────────────────────────────────────────────────────────

    // ── Teclado ──────────────────────────────────────────────
    cursors = this.input.keyboard.addKeys({
        up:    Phaser.Input.Keyboard.KeyCodes.W,
        left:  Phaser.Input.Keyboard.KeyCodes.A,
        down:  Phaser.Input.Keyboard.KeyCodes.S,
        right: Phaser.Input.Keyboard.KeyCodes.D,

        arrowUp:    Phaser.Input.Keyboard.KeyCodes.UP,
        arrowLeft:  Phaser.Input.Keyboard.KeyCodes.LEFT,
        arrowDown:  Phaser.Input.Keyboard.KeyCodes.DOWN,
        arrowRight: Phaser.Input.Keyboard.KeyCodes.RIGHT
    });

    jumpKey    = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
    shiftKey   = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT);
    interactKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.F);
    inventoryKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E);
    escKey     = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);
    // Libera o F9 para o debug.js conseguir capturar
    this.input.keyboard.removeCapture(Phaser.Input.Keyboard.KeyCodes.F9);

    this.input.keyboard.on("keydown-F11", function (event) {
        event.preventDefault();
        try {
            if (typeof require !== "undefined") {
                require("electron").ipcRenderer.send("toggle-fullscreen");
            } else if (document.fullscreenElement) {
                document.exitFullscreen();
            } else {
                document.documentElement.requestFullscreen();
            }
        } catch (e) {}
    });

    slotKeys = this.input.keyboard.addKeys({
        espada:    Phaser.Input.Keyboard.KeyCodes.ONE,
        aguaBenta: Phaser.Input.Keyboard.KeyCodes.TWO,
        cruz:      Phaser.Input.Keyboard.KeyCodes.THREE
    });
    let teclaQ = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.Q);
    teclaQ.on("down", () => {
        if (gamePaused || inventoryOpen) return;
        executarEsquiva(this);
    });

    teclaL = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.L);
    teclaL.on("down", () => {
        if (gamePaused || inventoryOpen || this.jogadorMorto) return;
        isDefending = true;
        isDefesaRelease = false;
        if (playerIsAttacking) {
            playerIsAttacking = false;
            comboStep = 0;
            comboQueued = false;
            if (player) player.anims.stop();
        }
    });
    teclaL.on("up", () => {
        isDefending = false;
        if (player && player.anims.currentAnim?.key === "defesa_hold") {
            isDefesaRelease = true;
            player.play("defesa_release");
            player.once("animationcomplete-defesa_release", () => { isDefesaRelease = false; });
        }
    });

    this.input.on("pointerdown", (pointer) => {
        if (pointer.rightButtonDown()) {
            if (gamePaused || inventoryOpen || this.jogadorMorto) return;
            isDefending = true;
            isDefesaRelease = false;
            if (playerIsAttacking) {
                playerIsAttacking = false;
                comboStep = 0;
                comboQueued = false;
                if (player) player.anims.stop();
            }
        }
    });
    this.input.on("pointerup", (pointer) => {
        if (pointer.button === 2) {
            isDefending = false;
            if (player && player.anims.currentAnim?.key === "defesa_hold") {
                isDefesaRelease = true;
                player.play("defesa_release");
                player.once("animationcomplete-defesa_release", () => { isDefesaRelease = false; });
            }
        }
    });
    this.input.mouse.disableContextMenu();

    // ── Itens no chão ────────────────────────────────────────
    itemsGroup = this.physics.add.staticGroup();
    // Primeira fase: itens soltos removidos por enquanto.
    // Os itens agora podem vir de baús, drops ou eventos.

    // ── Baús ─────────────────────────────────────────────────
    chestsGroup = this.physics.add.staticGroup();

    // ── 6 baús distribuídos pelo mapa ─────────────────────────
    createChest(this, {
        id: "bau_01",
        x: 900, // logo na frente do spawn do player (x≈728)
        y: 570,
        opensAfter: 3,
        soulsMin: 50,
        soulsMax: 200,
        maxCruz: 5,
        maxAguaBenta: 5
    });

    createChest(this, {
        id: "bau_02",
        x: 2300,
        y: 570,
        opensAfter: 3,
        soulsMin: 50,
        soulsMax: 200,
        maxCruz: 5,
        maxAguaBenta: 5
    });

    createChest(this, {
        id: "bau_03",
        x: 3700,
        y: 570,
        opensAfter: 3,
        soulsMin: 50,
        soulsMax: 200,
        maxCruz: 5,
        maxAguaBenta: 5
    });

    createChest(this, {
        id: "bau_04",
        x: 5100,
        y: 570,
        opensAfter: 3,
        soulsMin: 80,
        soulsMax: 250,
        maxCruz: 5,
        maxAguaBenta: 5
    });

    createChest(this, {
        id: "bau_05",
        x: 6400,
        y: 570,
        opensAfter: 3,
        soulsMin: 80,
        soulsMax: 250,
        maxCruz: 5,
        maxAguaBenta: 5
    });

    createChest(this, {
        id: "bau_06",
        x: 7700,
        y: 570,
        opensAfter: 3,
        soulsMin: 80,
        soulsMax: 250,
        maxCruz: 5,
        maxAguaBenta: 5
    });

    checkpointsGroup = this.physics.add.staticGroup();

    // ── 3 checkpoints distribuídos pelo mapa ──────────────────
    createCheckpoint(this, {
        id: "checkpoint_01",
        x: 2700,
        y: 620,
        scale: 0.5
    });

    createCheckpoint(this, {
        id: "checkpoint_02",
        x: 5000,
        y: 620,
        scale: 0.5
    });

    createCheckpoint(this, {
        id: "checkpoint_03",
        x: 7500,
        y: 620,
        scale: 0.5
    });

    createCheckpointSaveMenu();

    itemPromptText = this.add.text(0, 0, "[ F ] Interagir", {
        fontSize: "16px",
        fill: "#ffffff",
        backgroundColor: "#000000",
        padding: { x: 8, y: 4 }
    }).setDepth(200).setVisible(false);

    // ── HUD de equipamento ───────────────────────────────────
    createHandHud(this);
    updateSelectedItemText();

    // ── Caixa de ataque ──────────────────────────────────────
    attackBox = this.add.rectangle(0, 0, 150, 55, 0xffcc66, 0.35);
    attackBox.setVisible(false).setDepth(50);

    let cenaJogo = this;
    this.input.on("pointerdown", (pointer) => {
        // garante áudio destravado no primeiro click (Chrome)
        try { ensureAudioEnabled && ensureAudioEnabled(); } catch (e) {}
        if (pointer.button === 2) return;
        useSelectedHandItem(cenaJogo);
    });

    // garante também em teclado (caso o jogador não clique)
    this.input.keyboard.on("keydown", function() {
        try { ensureAudioEnabled && ensureAudioEnabled(); } catch (e) {}
    });

    // Teclas J (esquerda) e K (direita) para usar o item selecionado
    let teclaK = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.K);

    teclaK.on("down", function () {
        if (gamePaused || inventoryOpen) return;
        useSelectedHandItem(cenaJogo);
    });

    this.input.on("wheel", function (pointer, currentlyOver, deltaX, deltaY, deltaZ) {
        if (gamePaused || inventoryOpen) return;
        if (pointer && pointer.event && typeof pointer.event.preventDefault === "function") {
            pointer.event.preventDefault();
        }
        cycleSelectedHandItem(deltaY);
    });

    // ── Menus e sistemas ─────────────────────────────────────
    createPauseMenu(this);
    criarInventario(this);
    criarDebug(this);
    createVignette(this);
    criarFilmGrain(this);
    criarMotionBlurPlayer(this);
    criarParticulasPoeira(this); // partículas só na Fase 1

    SaveManager.aplicarEstadoPendente();

    // =========================
    // LOUCURA 10%: frases acima da cabeça + som fake (sem assets)
    // =========================
    const voicesFrases = [
        "Eu ouvi…",
        "Não… olha!",
        "Corre… corre!",
        "Eles estão aqui…",
        "Não foge!",
        "Vem… pra dentro!",
        "Eu sinto…",
        "Escuta a voz!",
        "De novo…",
        "Deus não responde…"
    ];

    try {
        // player existe logo antes, então podemos criar o texto aqui
        voicesText = this.add.text(player.x, player.y - 95, "", {
            fontSize: "14px",
            fill: "#ffcc66",
            fontFamily: "Courier New",
            backgroundColor: "rgba(0,0,0,0.55)",
            padding: { x: 10, y: 6 }
        })
        .setDepth(300)
        .setOrigin(0.5)
        .setVisible(false);

        // Importante: texto em "HUD/câmera", pra não ficar pra trás quando a câmera se move
        voicesText.setScrollFactor(0);
    } catch (e) {}

    let audioCtx = null;

    function ensureAudioEnabled() {
        // Chrome: WebAudio só toca depois de interação do usuário.
        try {
            if (!audioCtx) {
                audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            }
            if (audioCtx && audioCtx.state === "suspended" && audioCtx.resume) {
                audioCtx.resume().catch(function () {});
            }
        } catch (e) {}
    }

    function playVoicesHumanFake() {
        // WebAudio simples pra simular "vozes" sem assets
        try {
            ensureAudioEnabled();

            if (!audioCtx) {
                return;
            }

            const now = audioCtx.currentTime;

            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            const filter = audioCtx.createBiquadFilter();

            osc.type = "sawtooth";
            osc.frequency.setValueAtTime(90 + Math.random() * 60, now);

            filter.type = "bandpass";
            filter.frequency.setValueAtTime(420 + Math.random() * 300, now);
            filter.Q.setValueAtTime(6 + Math.random() * 6, now);

            gain.gain.setValueAtTime(0.0001, now);
            gain.gain.exponentialRampToValueAtTime(0.22, now + 0.015);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);

            osc.connect(filter);
            filter.connect(gain);
            gain.connect(audioCtx.destination);

            osc.start(now);
            osc.stop(now + 0.30);
        } catch (e) {}
    }

    // =========================
    // Inicializa o sistema de Loucura
    // =========================
    try {
        window.loucuraSystem = new LoucuraSystem({
            hud: {
                setLoucuraPercent: function (percent) {
                    let hudFrame = document.getElementById("hud-jogo");
                    if (!hudFrame || !hudFrame.contentWindow) {
                        try {
                            window.setTimeout(() => {
                                let hf = document.getElementById("hud-jogo");
                                if (hf && hf.contentWindow && typeof hf.contentWindow.atualizarLoucura === "function") {
                                    hf.contentWindow.atualizarLoucura(percent);
                                }
                            }, 50);
                        } catch (e) {}
                        return;
                    }

                    if (
                        hudFrame &&
                        hudFrame.contentWindow &&
                        hudFrame.contentWindow.atualizarLoucura
                    ) {
                        hudFrame.contentWindow.atualizarLoucura(percent);
                    }
                }
            },
            getScene: () => this,
            onEvent: (type, payload) => {
                if (type === "loucura_45_block_attack") {
                    loucuraBlockAttackAt = Date.now() + (payload && payload.durationMs ? payload.durationMs : 650);
                    return;
                }
                if (type === "loucura_45_disable_run") {
                    loucuraDisableRunAt = Date.now() + (payload && payload.durationMs ? payload.durationMs : 900);
                    return;
                }
                if (type === "loucura_45_cancel_jump") {
                    loucuraBlockJumpAt = Date.now() + 250;
                    jumpCount = 0;
                    return;
                }

                if (type === "voices_human") {
                    try {
                        const CHANCE_APARECER = 1.0;
                        const COOLDOWN_MS = 50000 + Math.random() * 30000;

                        if (window.__loucaVoicesHumanNextAllowedTimeMs == null) {
                            window.__loucaVoicesHumanNextAllowedTimeMs = 0;
                        }
                        if (window.__loucaSussuroStopAtMs == null) {
                            window.__loucaSussuroStopAtMs = 0;
                        }

                        const nowMs = Date.now();
                        if (nowMs < window.__loucaVoicesHumanNextAllowedTimeMs) {
                            return;
                        }

                        if (Math.random() > CHANCE_APARECER) {
                            return;
                        }

                        window.__loucaVoicesHumanNextAllowedTimeMs = nowMs + COOLDOWN_MS;

                        if (voicesText) {
                            const frase = voicesFrases[Math.floor(Math.random() * voicesFrases.length)];
                            voicesText.setText(frase);
                            voicesText.setVisible(true);
                        }

                        try {
                            const src = '../assets/sprites/Sussuro.mp3?v=1';

                            if (!window.__loucaSussuroAudio) {
                                window.__loucaSussuroAudio = new Audio(src);
                                window.__loucaSussuroAudio.preload = 'auto';
                                window.__loucaSussuroAudio.load();
                            }

                            const a = window.__loucaSussuroAudio;
                            const PLAY_MS = 2600 + Math.random() * 900;
                            const FADE_OUT_MS = 550 + Math.random() * 350;

                            const now = Date.now();
                            window.__loucaSussuroStopAtMs = now + PLAY_MS;
                            window.__loucaSussuroFadeOutAtMs = now + Math.max(0, PLAY_MS - FADE_OUT_MS);

                            const START_RANGE_SEC = 5.0;

                            try { a.pause(); } catch (e) {}
                            a.currentTime = 0;

                            const targetVol = 0.27 + Math.random() * 0.08;
                            a.volume = 0.0001;

                            const tryPlay = () => {
                                const startAt = Math.random() * START_RANGE_SEC;
                                try { a.currentTime = startAt; } catch (e) {}

                                a.play().catch((err) => {
                                    console.warn('[LOUCURA] Sussuro bloqueado:', err);
                                });

                                try {
                                    const rampSteps = 10;
                                    for (let i = 0; i <= rampSteps; i++) {
                                        const t = i / rampSteps;
                                        const vol = 0.0001 + (targetVol - 0.0001) * t;
                                        setTimeout(() => {
                                            try { a.volume = vol; } catch (e) {}
                                        }, 20 + i * 20);
                                    }

                                    const fadeOutDelay = Math.max(0, PLAY_MS - 1200);
                                    const fadeOutSteps = 24;
                                    const fadeOutStepTime = 1200 / fadeOutSteps;
                                    setTimeout(() => {
                                        for (let i = 0; i <= fadeOutSteps; i++) {
                                            setTimeout(() => {
                                                try {
                                                    const vol = targetVol * (1 - i / fadeOutSteps);
                                                    a.volume = Math.max(0.0001, vol);
                                                } catch (e) {}
                                            }, i * fadeOutStepTime);
                                        }
                                    }, fadeOutDelay);
                                } catch (e) {}
                            };

                            if (a.readyState >= 2) {
                                tryPlay();
                            } else {
                                a.oncanplay = () => {
                                    a.oncanplay = null;
                                    tryPlay();
                                };
                            }
                        } catch (e) {}

                        try {
                            this.time.delayedCall(
                                3000 + Math.random() * 500,
                                () => { if (voicesText) voicesText.setVisible(false); }
                            );
                        } catch (e) {}

                    } catch (e) {}
                    return;
                }
            }
        });

        if (window.loucuraSystem && typeof window.loucuraSystem.getPercent === "function") {
            window.loucuraSystem.setValue(window.loucuraSystem.getPercent());
        }
    } catch (e) {
        console.warn("[LOUCURA] Falha ao inicializar LoucuraSystem:", e);
    }

    // Pré-carrega o áudio do terremoto na primeira interação (desbloqueio do browser)
    this.input.once('pointerdown', function() {
        if (window.loucuraSystem && !window.loucuraSystem._shakeSfxPlayer) {
            window.loucuraSystem._shakeSfxPlayer = new Audio('../assets/sprites/SomDeTerremoto.mp3');
            window.loucuraSystem._shakeSfxPlayer.preload = 'auto';
            window.loucuraSystem._shakeSfxPlayer.load();
        }
    });

    // ── Barreira e transição no fim do mapa ──────────────────
    let barreiraFim = this.add.rectangle(
        8250,
        mapWorldHeight / 2,
        30, mapWorldHeight,
        0x000000, 0
    );
    this.physics.add.existing(barreiraFim, true);
    this.physics.add.collider(player, barreiraFim);

    // Parede preta após o fim do mapa
    let paredeEscura = this.add.rectangle(
        8250 + 5000, mapWorldHeight / 2,
        10000, mapWorldHeight + 200,
        0x000000
    );
    paredeEscura.setDepth(70);
    paredeEscura.setScrollFactor(1);

    textoTransicaoFase = this.add.text(0, 0, "[ F ]  Ir para igreja", {
        fontSize: "18px",
        fill: "#cc9944",
        backgroundColor: "#00000099",
        padding: { x: 12, y: 6 }
    }).setDepth(300).setVisible(false);

    this.time.addEvent({ 
        delay: 2000,
        loop: true,
        callback: function() {
            SaveManager.salvarAuto();
        }
    });



    this.jogoIniciado = false; // Define que o jogo está esperando a tela fechar

    // Pausa a física logo no nascimento do mapa
    if (this.physics && this.physics.world) {
        this.physics.world.pause();
    }

    var larg = this.cameras.main.width;
    var alt = this.cameras.main.height;

    // 1. Cria um filtro escuro cobrindo o jogo de fundo
    this.filtroControles = this.add.rectangle(larg / 2, alt / 2, larg, alt, 0x000000, 0.75);
    this.filtroControles.setDepth(99999).setScrollFactor(0);

    // 2. Desenha a imagem carregada na tela centralizada
    this.imagemControles = this.add.image(larg / 2, alt / 2, "tela_controles");
    this.imagemControles.setDepth(100000).setScrollFactor(0);
    
    // ── MUDANÇA AQUI: Reduz o tamanho da imagem para 50% do tamanho original ──
    this.imagemControles.setScale(0.8); 

    // ── NOVO: Adiciona o texto piscando abaixo da imagem dos controles ──
    // O 'alt / 2 + 180' joga o texto um pouco para baixo da imagem centralizada
    this.textoSair = this.add.text(larg / 2, alt / 2 + 240, 'Pressione ENTER para iniciar', {
        fontSize: '18px',
        fill: '#ffffff',
        fontFamily: 'Arial',
        fontWeight: 'bold',
        backgroundColor: '#000000a0', // Fundo preto semi-transparente para dar leitura
        padding: { x: 12, y: 2 }
    });
    this.textoSair.setOrigin(0.5).setDepth(100001).setScrollFactor(0);

    // Efeito para fazer o texto piscar suavemente
    this.tweens.add({
        targets: this.textoSair,
        alpha: 0,
        duration: 800,
        yoyo: true,
        repeat: -1
    });

    // 3. Aguarda o clique de 'ENTER' uma única vez para liberar o gameplay
    this.input.keyboard.once('keydown-ENTER', function () {
        this.filtroControles.destroy();
        this.imagemControles.destroy();
        this.textoSair.destroy(); // ── NOVO: Apaga o texto quando o jogador sai ──

        if (this.physics && this.physics.world) {
            this.physics.world.resume(); // Destrava a gravidade e colisões
        }
        this.jogoIniciado = true; // Permite a execução normal no update()
    }, this);
    // =========================================================================
}


//=========================
// roda 60fps, movimento, ia, controles
//=========================
function update() {
    atualizarFpsCounter();

    if (!InventarioManager.hudVisivel) {
        InventarioManager.hudVisivel = true;
        let hud = document.getElementById("hud-jogo");
        if (hud) hud.style.display = "block";
    }

    // LOUCURA 10%: fade out + stop suave do sussurro
    try {
        if (window.__loucaSussuroAudio && window.__loucaSussuroStopAtMs) {
            const a = window.__loucaSussuroAudio;
            const nowMs = Date.now();

            // Fade out (volume vai diminuindo antes de pausar)
            if (window.__loucaSussuroFadeOutAtMs && nowMs >= window.__loucaSussuroFadeOutAtMs) {
                if (!window.__loucaSussuroDidFadeOut) {
                    window.__loucaSussuroDidFadeOut = true;

                    const steps = 16;
                    const startVol = Math.max(0.0001, a.volume || 0.0001);
                    for (let i = 0; i <= steps; i++) {
                        const t = i / steps;
                        const vol = startVol * (1 - t);
                        setTimeout(() => {
                            try {
                                a.volume = Math.max(0.0001, vol);
                            } catch (e) {}
                        }, 12 + i * 18);
                    }
                }
            }

            // Stop no final
            if (nowMs >= window.__loucaSussuroStopAtMs) {
                if (!a.paused) {
                    a.pause();
                }
                window.__loucaSussuroStopAtMs = 0;
                window.__loucaSussuroFadeOutAtMs = 0;
                window.__loucaSussuroDidFadeOut = false;
            }
        }
    } catch (e) {}


    if (gamePaused) {
        updatePauseMenuPosition(game.scene.scenes[2]); // Mudado para scenes[] pois a do jogo virou a segunda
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

    atualizarFilmGrain();
    atualizarMotionBlurPlayer();
    verificarFuria(this);

    let camX = Math.round(this.cameras.main.scrollX);
    let camY = Math.round(this.cameras.main.scrollY);

    if (nuvens) {
        nuvens.tilePositionX = camX * nuvensParalaxeX + (this.time.now * ventoNuvens * 0.005 | 0);
        nuvens.tilePositionY = camY * nuvensParalaxeY + nuvensOffsetY;
    }

    if (mapaFundo) {
        mapaFundo.tilePositionX = camX * fundoParalaxeX;
        mapaFundo.tilePositionY = camY * fundoParalaxeY + fundoOffsetY;
    }

    if (mapaFrente) {
        mapaFrente.tilePositionX = camX * frenteParalaxeX;
        mapaFrente.tilePositionY = camY * frenteParalaxeY + frenteOffsetY;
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

    if (!gamePaused) {
        updateEnemies();
    }

    // =========================
    // Atualiza Loucura (efeitos por tick)
    // =========================
    try {
        if (window.loucuraSystem && typeof window.loucuraSystem.update === "function") {
            let delta = game.loop.delta / 1000;
            window.loucuraSystem.update(delta);
        }
    } catch (e) {}

    // 10%: manter frase acima da cabeça "presa na tela" (scrollFactor 0), seguindo a câmera
    try {
        if (voicesText && voicesText.visible) {
            const cam = this.cameras.main;
            const screenX = player.x - cam.scrollX;
            const screenY = player.y - cam.scrollY - 95;
            voicesText.setPosition(screenX, screenY);
        }
    } catch (e) {}

    try {
        if (
            window.loucuraSystem &&
            typeof window.loucuraSystem.getPercent === "function" &&
            window.loucuraSystem.opts &&
            window.loucuraSystem.opts.hud
        ) {
            if (typeof update._lastLoucuraSync === 'undefined') update._lastLoucuraSync = -1;
            const p = window.loucuraSystem.getPercent();
            if (Math.round(p) !== update._lastLoucuraSync) {
                update._lastLoucuraSync = Math.round(p);
                const hudFrame = document.getElementById("hud-jogo");
                if (hudFrame && hudFrame.contentWindow && typeof hudFrame.contentWindow.atualizarLoucura === "function") {
                    hudFrame.contentWindow.atualizarLoucura(p);
                }
            }
        }
    } catch (e) {}


    // velocidade horizontal
    //=========================
    // MOVIMENTO
    //=========================
    if (this.jogadorMorto) return;
    let delta = game.loop.delta / 1000;

    let wantsToRun = shiftKey.isDown;
    let isMoving = cursors.left.isDown || cursors.right.isDown || cursors.arrowLeft.isDown || cursors.arrowRight.isDown;
    let canRun = wantsToRun && !loucuraIsRunDisabled() && isMoving && stamina > 0 && !isExhausted;

    let speed = canRun ? 320 : 200;

if (!isDodging) player.body.setVelocityX(0);

    let movingLeft = cursors.left.isDown || cursors.arrowLeft.isDown;
    let movingRight = cursors.right.isDown || cursors.arrowRight.isDown;

    if (isDefesaRelease) {
        // Durante o release da defesa: só trava, não mexe nada
    } else if (isDodging) {
        // Durante a esquiva: permite trocar de direção mas não move
        if (movingLeft) { player.setFlipX(true); playerDirection = -1; }
        else if (movingRight) { player.setFlipX(false); playerDirection = 1; }
    } else if (isDefending) {
        // Durante a defesa: trava movimento e toca animação de defesa
        if (player.body.blocked.down) {
            if (player.anims.currentAnim?.key !== "defesa_hold") player.play("defesa_hold", true);
        }
        // Safety: se a tecla/botão não está mais pressionado, cancela defesa
        if (!teclaL.isDown && !this.input.activePointer.rightButtonDown()) {
            isDefending = false;
        }
    } else if (playerIsAttacking) {
        // Trava movimento mas permite trocar de lado (resolve o "nervoso")
        if (movingLeft) { player.setFlipX(true); playerDirection = -1; }
        else if (movingRight) { player.setFlipX(false); playerDirection = 1; }
        stamina = Math.min(maxStamina, stamina + staminaRegen * delta);
        if (isExhausted && stamina >= exhaustedThreshold) isExhausted = false;
    } else if (movingLeft) {
        player.body.setVelocityX(-speed);
        player.setFlipX(true);
        playerDirection = -1;
        if (player.body.blocked.down) {
            if (canRun) player.play("run", true);
            else player.play("walk", true);
        }
    } else if (movingRight) {
        player.body.setVelocityX(speed);
        player.setFlipX(false);
        playerDirection = 1;
        if (player.body.blocked.down) {
            if (canRun) player.play("run", true);
            else player.play("walk", true);
        }
    } else {
        if (player.body.blocked.down) {
            if (player.anims.currentAnim?.key !== "idle" && player.anims.currentAnim?.key !== "jogar_agua_benta") player.play("idle", true);
        }
    }

    // Animação de pulo — sobrescreve idle/walk/run quando player está no ar
    if (!playerIsAttacking && !isDodging && !isDefending && !player.body.blocked.down) {
        const velY = player.body.velocity.y;
        if (jumpCount === 2) {
            if (velY < 0) {
                if (player.anims.currentAnim?.key !== "jump2_subindo") player.play("jump2_subindo");
            } else {
                if (player.anims.currentAnim?.key !== "jump2_caindo") player.play("jump2_caindo");
            }
        } else {
            if (velY < 0) {
                if (player.anims.currentAnim?.key !== "jump_subindo") player.play("jump_subindo");
            } else {
                if (player.anims.currentAnim?.key !== "jump_caindo") player.play("jump_caindo");
            }
        }
    }

    if (isDefending) {
        stamina = Math.max(0, stamina - BLOCK_STAMINA_COST * delta);
        if (stamina === 0) {
            isDefending = false;
            isExhausted = true;
        }
    } else if (!playerIsAttacking && !isDefesaRelease) {
        if (canRun) {
            stamina = Math.max(0, stamina - staminaDrain * delta);
            if (stamina === 0) isExhausted = true;
        } else {
            stamina = Math.min(maxStamina, stamina + staminaRegen * delta);
            if (isExhausted && stamina >= exhaustedThreshold) isExhausted = false;
        }
    } else if (isDefesaRelease) {
        stamina = Math.min(maxStamina, stamina + staminaRegen * delta);
        if (isExhausted && stamina >= exhaustedThreshold) isExhausted = false;
    }

    // ── Som de passos ─────────────────────────────────────
    let estaAndandoNoChao = !playerIsAttacking && (movingLeft || movingRight) && player.body.blocked.down;
    let intervaloPasso = canRun ? PASSO_INTERVALO_CORRENDO : PASSO_INTERVALO_ANDANDO;
    atualizarSomDePasso(this, estaAndandoNoChao, intervaloPasso, delta);



    var hudFrame = document.getElementById("hud-jogo");
    if (hudFrame && hudFrame.contentDocument &&
        hudFrame.contentDocument.readyState === "complete" &&
        hudFrame.contentWindow.atualizarStamina) {
        if (typeof update._lastHudStamina === 'undefined') update._lastHudStamina = -1;
        if (Math.round(stamina) !== update._lastHudStamina) {
            update._lastHudStamina = Math.round(stamina);
            hudFrame.contentWindow.atualizarStamina(stamina);
        }
    }


    // Reset ANTES de detectar — nunca depois
    nearbyChest = null;
    nearbyCheckpoint = null;
    nearbyItem = null;

    if (chestsGroup) {
        chestsGroup.children.iterate(function(chest) {
            if (!chest || !chest.active || chest.opened) return;

            let dist = Phaser.Math.Distance.Between(
                player.x, player.y,
                chest.x, chest.y
            );

            if (dist < 120) {
                nearbyChest = chest;
            }
        });
    }

    if (checkpointsGroup) {
        checkpointsGroup.children.iterate(function(checkpoint) {
            if (!checkpoint || !checkpoint.active) return;

            let dist = Phaser.Math.Distance.Between(
                player.x, player.y,
                checkpoint.x, checkpoint.y
            );

            if (dist < 130) {
                nearbyCheckpoint = checkpoint;
            }
        });
    }

    itemsGroup.children.iterate(function(item) {
        if (!item || !item.active) return;

        let dist = Phaser.Math.Distance.Between(
            player.x, player.y,
            item.x, item.y
        );

        if (dist < 100) {
            nearbyItem = item;
        }
    });

    // Zona de transição no fim do mapa
    nearbyTransicao = false;
    if (!transicaoFaseAtiva && player.x > 7950) {
        nearbyTransicao = true;
    }

    if (textoTransicaoFase) {
        if (nearbyTransicao) {
            textoTransicaoFase.setPosition(player.x - 55, player.y - 115);
            textoTransicaoFase.setVisible(true);
        } else {
            textoTransicaoFase.setVisible(false);
        }
    }

    // Prompts de interação
    if (nearbyTransicao) {
        itemPromptText.setVisible(false);
    } else if (nearbyChest) {
        itemPromptText.setPosition(nearbyChest.x - 70, nearbyChest.y - 95);
        itemPromptText.setText("[ F ] Abrir baú");
        itemPromptText.setVisible(true);
    } else if (nearbyCheckpoint) {
        itemPromptText.setPosition(
            nearbyCheckpoint.x - 95,
            nearbyCheckpoint.y - 170
        );
        itemPromptText.setText("[ F ] Salvar checkpoint");
        itemPromptText.setVisible(true);
    } else if (nearbyItem) {
        itemPromptText.setPosition(nearbyItem.x - 60, nearbyItem.y - 70);
        itemPromptText.setText("[ F ] Interagir");
        itemPromptText.setVisible(true);
    } else {
        itemPromptText.setVisible(false);
    }

    // Interação com tecla F
    if (Phaser.Input.Keyboard.JustDown(interactKey)) {
        if (nearbyTransicao) {
            iniciarTransicaoFase(this);
        } else if (nearbyChest) {
            interactWithChest(nearbyChest);
        } else if (nearbyCheckpoint) {
            openCheckpointSaveMenu(nearbyCheckpoint);
        } else if (nearbyItem) {
            collectItem(nearbyItem);
        }
    }


    //=========================
    // PULO
    //=========================
    if (player.body.blocked.down) {
        jumpCount = 0;
    }

    if (
        !loucuraIsJumpBlocked() &&
        (((Phaser.Input.Keyboard.JustDown(cursors.up) || Phaser.Input.Keyboard.JustDown(cursors.arrowUp)) ||
        Phaser.Input.Keyboard.JustDown(jumpKey)) &&
        jumpCount < maxJumps)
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
        if (typeof update._lastHudHealth === 'undefined') update._lastHudHealth = -1;
        if (playerHealth !== update._lastHudHealth) {
            update._lastHudHealth = playerHealth;
            hudFrameInicial.contentWindow.atualizarVida(playerHealth);
        }
    }
}

function createChest(scene, config) {
    if (!chestsGroup) {
        console.log("ERRO: chestsGroup ainda não foi criado.");
        return null;
    }

    if (
        typeof SaveManager !== "undefined" &&
        config.id &&
        SaveManager.bauAberto(config.id)
    ) {
        return null;
    }

    let chest = chestsGroup.create(config.x, config.y, "bau_fechado");
    if (config.id && SaveManager.bauAberto(config.id)) {
        return null;
    }

    chest.setDepth(9);
    chest.setScale(config.scale || 1.5);

    chest.body.setSize(50, 45);
    chest.body.setOffset(7, 15);
    chest.refreshBody();

    chest.opensAfter = config.opensAfter || 3;
    chest.remainingOpens = chest.opensAfter;
    chest.opened = false;
    chest.isAnimating = false;
    chest.saveId = config.id || null;

    chest.rewards = {
        soulsMin: config.soulsMin || 50,
        soulsMax: config.soulsMax || 200,
        maxCruz: config.maxCruz || 5,
        maxAguaBenta: config.maxAguaBenta || 5
    };

    chest.counterText = scene.add.text(
        chest.x,
        chest.y - 70,
        "Faltam: " + chest.remainingOpens,
        {
            fontSize: "14px",
            fill: "#ffcc66",
            backgroundColor: "#000000",
            padding: { x: 6, y: 3 }
        }
    );

    chest.counterText.setOrigin(0.5);
    chest.counterText.setDepth(210);

    return chest;
}

function interactWithChest(chest) {
    if (!chest || chest.opened || chest.isAnimating) {
        return;
    }

    chest.remainingOpens--;

    if (chest.remainingOpens > 0) {
        chest.counterText.setText("Faltam: " + chest.remainingOpens);
        playLockedChestAnimation(chest);
        return;
    }

    openChest(chest);
}

function playLockedChestAnimation(chest) {
    chest.isAnimating = true;

    chest.setTexture("bau_trancado");
    chest.play("bau_trancado_anim");

    chest.once("animationcomplete", function() {
        if (!chest.opened) {
            chest.setTexture("bau_fechado");
        }

        chest.isAnimating = false;
    });
}

function openChest(chest) {
    chest.opened = true;
    chest.isAnimating = true;

    chest.counterText.setText("Abrindo...");

    chest.setTexture("bau_abrindo");
    chest.play("bau_abrindo_anim");

    chest.once("animationcomplete", function() {
        chest.isAnimating = false;

        if (chest.saveId) {
            SaveManager.marcarBauAberto(chest.saveId);
        }

        giveChestRewards(chest);
        SaveManager.salvarAuto();

        if (chest.counterText) {
            chest.counterText.destroy();
        }

        chest.destroy();
    });
}

function giveChestRewards(chest) {
    let rewards = chest.rewards;

    let soulsGained = Phaser.Math.Between(
        rewards.soulsMin,
        rewards.soulsMax
    );

    adicionarAlmas(soulsGained);

    let cruzGained = Phaser.Math.Between(0, rewards.maxCruz);
    let aguaGained = Phaser.Math.Between(0, rewards.maxAguaBenta);

    for (let i = 0; i < cruzGained; i++) {
        inventory.push("cruz");
    }

    for (let i = 0; i < aguaGained; i++) {
        inventory.push("agua_benta");
    }

    updateSelectedItemText();

    let mensagem = "+" + soulsGained + " almas";

    if (cruzGained > 0) {
        mensagem += " | +" + cruzGained + " cruz";
    }

    if (aguaGained > 0) {
        mensagem += " | +" + aguaGained + " água benta";
    }

    updateSelectedItemText(mensagem);

    if (typeof debugLog === "function") {
        debugLog("Baú aberto: " + mensagem);
    }
}

function createCheckpoint(scene, config) {
    if (!checkpointsGroup) {
        console.log("ERRO: checkpointsGroup ainda não foi criado.");
        return null;
    }

    let checkpoint = checkpointsGroup.create(
        config.x,
        config.y,
        "estatua_checkpoint"
    );

    checkpoint.clearTint();

    checkpoint.setOrigin(0.5, 1);
    checkpoint.setScale(config.scale || 0.5); // menor
    checkpoint.setDepth(8);

    checkpoint.checkpointId = config.id;
    checkpoint.activated = false;

    checkpoint.body.setSize(70, 120);
    checkpoint.body.setOffset(
        checkpoint.width / 2 - 35,
        checkpoint.height - 120
    );

    checkpoint.refreshBody();

    return checkpoint;
}

function createCheckpointSaveMenu() {
    checkpointSaveMenuDOM = document.createElement("div");
    checkpointSaveMenuDOM.style.cssText = `
        display:none;
        position:fixed;
        inset:0;
        z-index:10000;
        background:rgba(0,0,0,0.70);
        align-items:center;
        justify-content:center;
        font-family:'Courier New', monospace;
    `;

    checkpointSaveMenuDOM.innerHTML = `
        <div style="
            width:360px;
            background:#0d0f14;
            border:1px solid #ffcc6655;
            border-radius:12px;
            padding:22px;
            box-shadow:0 0 35px #000;
        ">
            <h2 style="color:#ffcc66;font-size:18px;margin:0 0 18px;text-align:center;">
                SALVAR CHECKPOINT
            </h2>

            <button onclick="saveCheckpointSlot(1)" style="${checkpointButtonStyle()}">Salvar no Slot 1</button>
            <button onclick="saveCheckpointSlot(2)" style="${checkpointButtonStyle()}">Salvar no Slot 2</button>
            <button onclick="saveCheckpointSlot(3)" style="${checkpointButtonStyle()}">Salvar no Slot 3</button>

            <button onclick="closeCheckpointSaveMenu()" style="
                width:100%;
                margin-top:14px;
                padding:10px;
                background:#11151b;
                border:1px solid #333;
                color:#aaa;
                cursor:pointer;
                font-family:'Courier New', monospace;
            ">Cancelar</button>
        </div>
    `;

    document.body.appendChild(checkpointSaveMenuDOM);
}

function checkpointButtonStyle() {
    return `
        width:100%;
        margin-bottom:10px;
        padding:12px;
        background:#1a1c22;
        border:1px solid #ffcc6655;
        color:#ffcc66;
        cursor:pointer;
        font-family:'Courier New', monospace;
        letter-spacing:1px;
    `;
}

function openCheckpointSaveMenu(checkpoint) {
    nearbyCheckpoint = checkpoint;
    gamePaused = true;
    game.scene.getScene("CenaJogo").physics.pause();

    // Reconstrói o conteúdo toda vez que abre (para ler os slots atuais)
    checkpointSaveMenuDOM.innerHTML = "";

    let box = document.createElement("div");
    box.style.cssText =
        "width:360px;" +
        "background:#0d0f14;" +
        "border:1px solid #cc994455;" +
        "border-radius:12px;" +
        "padding:22px;" +
        "box-shadow:0 0 35px #000;";

    let titulo = document.createElement("h2");
    titulo.style.cssText =
        "color:#cc9944;font-size:16px;letter-spacing:4px;" +
        "margin:0 0 20px;text-align:center;font-weight:normal;";
    titulo.textContent = "SALVAR CHECKPOINT";
    box.appendChild(titulo);

    // Cria os 3 botões de slot
    [1, 2, 3].forEach(function (slot) {
        let temSave = false;
        try {
            let dado = localStorage.getItem("atf_checkpoint_slot_" + slot);
            temSave = dado !== null;
        } catch (e) {}

        let btn = document.createElement("button");
        btn.id = "checkpoint-slot-btn-" + slot;
        btn.style.cssText =
            "width:100%;" +
            "margin-bottom:10px;" +
            "padding:12px;" +
            "background:#1a1c22;" +
            "border:1px solid #cc994455;" +
            "color:#cc9944;" +
            "cursor:pointer;" +
            "font-family:'Courier New',monospace;" +
            "letter-spacing:1px;" +
            "font-size:13px;" +
            "text-align:left;" +
            "display:flex;" +
            "justify-content:space-between;" +
            "align-items:center;";

        let labelEsq = document.createElement("span");
        labelEsq.textContent = "Slot " + slot;

        let labelDir = document.createElement("span");
        labelDir.style.cssText =
            "font-size:10px;letter-spacing:2px;" +
            (temSave ? "color:#886622;" : "color:#333;");
        labelDir.textContent = temSave ? "EM USO" : "VAZIO";

        btn.appendChild(labelEsq);
        btn.appendChild(labelDir);

        btn.onmouseover = function () {
            btn.style.background = "#2a2c32";
            btn.style.borderColor = "#cc9944";
        };
        btn.onmouseout = function () {
            btn.style.background = "#1a1c22";
            btn.style.borderColor = "#cc994455";
        };
        btn.onclick = function () {
            saveCheckpointSlot(slot);
        };

        box.appendChild(btn);
    });

    // Botão cancelar
    let btnCancelar = document.createElement("button");
    btnCancelar.style.cssText =
        "width:100%;" +
        "margin-top:4px;" +
        "padding:10px;" +
        "background:#11151b;" +
        "border:1px solid #333;" +
        "color:#666;" +
        "cursor:pointer;" +
        "font-family:'Courier New',monospace;" +
        "letter-spacing:1px;";
    btnCancelar.textContent = "Cancelar";
    btnCancelar.onclick = function () {
        closeCheckpointSaveMenu();
    };
    box.appendChild(btnCancelar);

    checkpointSaveMenuDOM.appendChild(box);
    checkpointSaveMenuDOM.style.display = "flex";
}

function closeCheckpointSaveMenu() {
    checkpointSaveMenuDOM.style.display = "none";
    gamePaused = false;
    game.scene.getScene("CenaJogo").physics.resume();
}

function saveCheckpointSlot(slot) {
    if (!nearbyCheckpoint) return;

    SaveManager.salvarCheckpoint(slot, nearbyCheckpoint.checkpointId);
    nearbyCheckpoint.activated = true;
    nearbyCheckpoint.clearTint();

    // Atualiza o botão daquele slot para mostrar confirmação
    let btn = document.getElementById("checkpoint-slot-btn-" + slot);
    if (btn) {
        btn.style.background = "#1a2010";
        btn.style.borderColor = "#6a9944";
        btn.style.cursor = "default";
        btn.onclick = null;

        btn.innerHTML =
            "<span style='color:#aad066;letter-spacing:1px;'>Slot " + slot + "</span>" +
            "<span style='font-size:10px;letter-spacing:3px;color:#6a9944;'>✓  SALVO</span>";
    }

    // Notificação embaixo da tela
    let notif = document.createElement("div");
    notif.style.cssText =
        "position:fixed;" +
        "bottom:80px;left:50%;" +
        "transform:translateX(-50%);" +
        "z-index:20000;" +
        "background:#0a0c10;" +
        "border:1px solid #cc994460;" +
        "color:#cc9944;" +
        "font-family:'Courier New',monospace;" +
        "font-size:12px;" +
        "letter-spacing:4px;" +
        "padding:12px 28px;" +
        "opacity:0;" +
        "transition:opacity 0.4s ease;" +
        "pointer-events:none;";
    notif.textContent = "✦  SLOT " + slot + "  SALVO  ✦";
    document.body.appendChild(notif);

    void notif.offsetWidth;
    notif.style.opacity = "1";

    setTimeout(function () {
        notif.style.transition = "opacity 0.6s ease";
        notif.style.opacity = "0";
        setTimeout(function () { notif.remove(); }, 600);
    }, 2500);

    // Fecha o menu após 1.2s
    setTimeout(function () {
        closeCheckpointSaveMenu();
    }, 1200);

    if (typeof debugLog === "function") {
        debugLog("Checkpoint salvo no slot " + slot);
    }
}


//=========================
// Cria um item no chão com sprite
//=========================
function createItem(scene, x, y, itemKey) {
    let item = itemsGroup.create(x, y, itemKey);

    // 1. AUMENTA O TAMANHO DO ITEM (Deixando ele grande no cenário)
    item.setDisplaySize(100, 100); 
    item.setDepth(12);

    item.itemKey = itemKey;
    item.itemName = ITEM_DATA[itemKey].name;

    // 2. AJUSTA A HITBOX (O quadrado azul agora acompanha o tamanho do escudo)
    item.body.setSize(55, 55); 
    
    // Centraliza o quadrado azul perfeitamente baseado no tamanho da imagem original
    item.body.setOffset((item.width - 55) / 2, (item.height - 55) / 2);
    
    item.refreshBody();

    // Animação de flutuar
    scene.tweens.add({
        targets: item,
        y: y - 6,               
        duration: 1200,         
        yoyo: true,             
        loop: -1,               
        ease: 'Sine.easeInOut'  
    });

    return item;
}

function collectItem(item) {
    if (!item || !item.active) return;

    let itemKey = item.itemKey;

    if (!itemKey || !ITEM_DATA[itemKey]) {
        console.log("Item sem chave válida:", item);
        return;
    }

    inventory.push(itemKey);
    updateSelectedItemText("+" + ITEM_DATA[itemKey].name);

    if (typeof debugLog === "function") {
        debugLog("Item coletado: " + ITEM_DATA[itemKey].name);
    }

    item.destroy();
    nearbyItem = null;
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
        handHudMargin  // margem do topo em vez da base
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

function cycleSelectedHandItem(direction) {
    direction = Math.sign(direction);
    if (direction === 0) return;

    const order = ["espada", "agua_benta", "cruz"];
    let currentIndex = order.indexOf(selectedHandItem);
    if (currentIndex === -1) currentIndex = 0;

    for (let i = 1; i <= order.length; i++) {
        const candidate = order[(currentIndex + direction * i + order.length) % order.length];
        if (candidate === "espada" || hasInventoryItem(candidate)) {
            selectHandItem(candidate);
            return;
        }
    }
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
    if (gamePaused || isDefending) return;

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

function createVignette(scene) {
    let width = scene.scale.width;
    let height = scene.scale.height;

    let textureKey = "vignette_texture";

    if (!scene.textures.exists(textureKey)) {
        let canvasTexture = scene.textures.createCanvas(textureKey, 512, 512);
        let ctx = canvasTexture.getContext();

        let gradient = ctx.createRadialGradient(
            256,
            256,
            80,
            256,
            256,
            256
        );

        gradient.addColorStop(0, "rgba(0, 0, 0, 0)");
        gradient.addColorStop(0.55, "rgba(0, 0, 0, 0.05)");
        gradient.addColorStop(1, "rgba(0, 0, 0, 0.72)");

        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, 512, 512);

        canvasTexture.refresh();
    }

    vignetteOverlay = scene.add.image(width / 2, height / 2, textureKey);
    vignetteOverlay.setScrollFactor(0);
    vignetteOverlay.setDepth(850);
    vignetteOverlay.setAlpha(0.45);
    vignetteOverlay.setDisplaySize(width, height);
}

function resizeVignette(width, height) {
    if (!vignetteOverlay) {
        return;
    }

    vignetteOverlay.setPosition(width / 2, height / 2);
    vignetteOverlay.setDisplaySize(width, height);
}

function criarFilmGrain(scene) {
    if (!scene.textures.exists("grain_texture")) {
        let grainCanvas = scene.textures.createCanvas("grain_texture", 128, 128);
        let ctx = grainCanvas.getContext();
        let imageData = ctx.createImageData(128, 128);

        for (let i = 0; i < imageData.data.length; i += 4) {
            let v = Math.floor(Math.random() * 256);
            imageData.data[i] = v;
            imageData.data[i + 1] = v;
            imageData.data[i + 2] = v;
            imageData.data[i + 3] = 255;
        }

        ctx.putImageData(imageData, 0, 0);
        grainCanvas.refresh();
    }

    let largura = scene.scale.width;
    let altura = scene.scale.height;

    filmGrainOverlay = scene.add.tileSprite(0, 0, largura, altura, "grain_texture");
    filmGrainOverlay.setOrigin(0, 0);
    filmGrainOverlay.setScrollFactor(0);
    filmGrainOverlay.setDepth(900); // acima da vinheta (850), abaixo do menu de pausa (1000)
    filmGrainOverlay.setAlpha(filmGrainIntensidade);
}

function redimensionarFilmGrain(largura, altura) {
    if (!filmGrainOverlay) return;
    filmGrainOverlay.setSize(largura, altura);
}

function atualizarFilmGrain() {
    if (!filmGrainOverlay || filmGrainIntensidade === 0) return;
    filmGrainOverlay.tilePositionX = Math.random() * 128;
    filmGrainOverlay.tilePositionY = Math.random() * 128;
}

function criarMotionBlurPlayer(scene) {
    playerMotionBlur = null;

    if (!motionBlurAtivo) return;
    if (scene.renderer.type !== Phaser.WEBGL) return; // Blur FX exige WebGL
    if (!player.preFX) return;

    playerMotionBlur = player.preFX.addBlur(0, 2, 0, 0, 0xffffff, 3);
}

function atualizarMotionBlurPlayer() {
    if (!motionBlurAtivo || !playerMotionBlur) return;

    let velocidadeX = Math.abs(player.body.velocity.x);

    // Só aparece correndo (velocidade > 200), cresce suavemente até a velocidade máxima
    let intensidade = Phaser.Math.Clamp((velocidadeX - 200) / 120, 0, 1);

    playerMotionBlur.strength = intensidade * 0.6;
    playerMotionBlur.x = intensidade * 2;
}

function criarParticulasPoeira(scene) {
    if (!scene.textures.exists("particula_poeira")) {
        let poeiraCanvas = scene.textures.createCanvas("particula_poeira", 16, 16);
        let ctx = poeiraCanvas.getContext();
        let gradiente = ctx.createRadialGradient(8, 8, 0, 8, 8, 8);
        gradiente.addColorStop(0, "rgba(214, 198, 158, 0.9)");
        gradiente.addColorStop(1, "rgba(214, 198, 158, 0)");
        ctx.fillStyle = gradiente;
        ctx.fillRect(0, 0, 16, 16);
        poeiraCanvas.refresh();
    }

    let emitter = scene.add.particles(0, 0, "particula_poeira", {
        x: { min: 0, max: 1280 },
        y: { min: 0, max: 720 },
        lifespan: 9000,
        speedX: { min: -8, max: 8 },
        speedY: { min: -6, max: -1 },
        scale: { start: 0.4, end: 0.9 },
        alpha: { start: 0.25, end: 0 },
        frequency: 600,
        quantity: 1
    });

    emitter.setScrollFactor(0);
    emitter.setDepth(45);
}

//=========================
// Ajusta as camadas quando a tela muda de tamanho
//=========================
function redimensionarTelaDoJogo(scene, largura, altura) {
    if (!scene || !scene.sys || !scene.sys.isActive() || !scene.cameras || !scene.cameras.main) {
        return;
    }

    let larguraFinal = largura || 1280;
    let alturaFinal = altura || 720;

    cameraMaxX = 8300;
    scene.cameras.main.setViewport(0, 0, larguraFinal, alturaFinal);
    scene.cameras.main.setBounds(0, 0, cameraMaxX, mapWorldHeight);

    if (nuvens) {
        nuvens.setPosition(0, 0);
        nuvens.setSize(larguraFinal, alturaFinal);
    }

    if (mapaFundo) {
        mapaFundo.setPosition(0, 0);
        mapaFundo.setSize(larguraFinal, alturaFinal);
    }

    if (mapaFrente) {
        mapaFrente.setPosition(0, 0);
        mapaFrente.setSize(larguraFinal, alturaFinal);
    }

    updateHandHudPosition(larguraFinal, alturaFinal);
    resizeVignette(larguraFinal, alturaFinal);
    redimensionarFilmGrain(larguraFinal, alturaFinal);

    if (pauseMenu) {
        updatePauseMenuPosition(scene);
    }
}

// Cria o menu de pausa, mas deixa ele invisível no começo.
// Cria o menu de pausa, mas deixa ele invisível no começo.
// Cria o menu de pausa e gerencia as abas internas (Botões e Controles)
// Cria o menu de pausa e gerencia as abas internas (Botões e Controles)
// Cria o menu de pausa e gerencia as abas internas (Botões e Controles)
// Cria o menu de pausa e gerencia as abas internas com design estético calibrado
function createPauseMenu(scene) {
    pauseMenu = scene.add.container(0, 0);

    updatePauseMenuPosition(scene);
    pauseMenu.setVisible(false);

    let _txtRes = Math.max(2, window.devicePixelRatio || 1) * 2;
    function txt(x, y, str, style) {
        let t = scene.add.text(x, y, str, Object.assign({ resolution: _txtRes }, style));
        return t;
    }

    let background = scene.add.graphics();
    background.fillStyle(0x080808, 0.98);
    background.fillRoundedRect(-300, -240, 600, 480, 28);

    background.lineStyle(4, 0xffcc66, 1);
    background.strokeRoundedRect(-300, -240, 600, 480, 28);

    let innerLine = scene.add.graphics();
    innerLine.lineStyle(1, 0xffffff, 0.15);
    innerLine.strokeRoundedRect(-275, -215, 550, 430, 22);

    pauseMenu.add(background);
    pauseMenu.add(innerLine);

    // ========================================================================
    // ABA 1: MENU PRINCIPAL DE PAUSE
    // ========================================================================
    let abaMenuPrincipal = scene.add.container(0, 0);
    pauseMenu.add(abaMenuPrincipal);

    pauseTitle = txt(0, -165, "PAUSADO", { 
        fontSize: "42px", 
        fill: "#ffcc66",
        fontFamily: "Courier New",
        fontStyle: "bold",
        align: "center" 
    });
    pauseTitle.setOrigin(0.5);
    abaMenuPrincipal.add(pauseTitle);

    let subtitle = txt(0, -122, "After The Fall", { 
        fontSize: "18px", 
        fill: "#888888",
        fontFamily: "Courier New"
    });
    subtitle.setOrigin(0.5);
    abaMenuPrincipal.add(subtitle);

    continueButton = createMenuButton(scene, 0, -50, "Continuar", function() {
        closePauseMenu();
    });

    let controlesButton = createMenuButton(scene, 0, 10, "Controles", function() {
        abaMenuPrincipal.setVisible(false);
        abaControles.setVisible(true);
        if (typeof atualizarSliderRange_Pause === 'function') atualizarSliderRange_Pause();
    });

    let configButton = createMenuButton(scene, 0, 70, "Configurações", function() {
        abaMenuPrincipal.setVisible(false);
        abaConfiguracoes.setVisible(true);
        atualizarVisualFS_Pause();
        atualizarSliderVolume_Pause();
        if (typeof atualizarSliderRange_Pause === 'function') atualizarSliderRange_Pause();
    });

    mainMenuButton = createMenuButton(scene, 0, 130, "Menu Principal", function() {
        scene.physics.resume();
        scene.cameras.main.fadeOut(500, 0, 0, 0);
        scene.cameras.main.once('camerafadeoutcomplete', () => {
            window.location.href = "Pg_inicial.html";
        });
    });

    continueButton.setScale(0.85);
    controlesButton.setScale(0.85);
    configButton.setScale(0.85);
    mainMenuButton.setScale(0.85);

    abaMenuPrincipal.add([continueButton, controlesButton, configButton, mainMenuButton]);

    // ========================================================================
    // ABA 2: TELA DE CONTROLES
    // ========================================================================
    let abaControles = scene.add.container(0, 0);
    abaControles.setVisible(false);
    pauseMenu.add(abaControles);

    let tituloControles = txt(0, -165, "CONTROLES", { 
        fontSize: "38px", 
        fill: "#ffcc66", 
        fontFamily: "Courier New", 
        fontStyle: "bold" 
    });
    tituloControles.setOrigin(0.5);
    abaControles.add(tituloControles);

    let estiloLista = { 
        fontSize: "14px", 
        fill: "#ffffff", 
        fontFamily: "Courier New", 
        fontStyle: "bold" 
    };
    
    let txtMovimento = txt(-210, -110, "W, A, S, D OU SETAS  - Movimentar Personagem", estiloLista).setOrigin(0, 0.5);
    let txtPulo      = txt(-210, -82, "ESPAÇO OU SETA PARA CIMA  - Pular (Pulo duplo gasta Stamina)", estiloLista).setOrigin(0, 0.5);
    let txtCorrida   = txt(-210, -54, "SHIFT      - Correr (Consome Stamina)", estiloLista).setOrigin(0, 0.5);
    let txtAtaque    = txt(-210, -26, "CLIQUE ESQ - Atacar com o item equipado", estiloLista).setOrigin(0, 0.5);
    let txtInteragir = txt(-210, 2,   "F          - Coletar / Interagir com itens", estiloLista).setOrigin(0, 0.5);
    let txtSlots     = txt(-210, 30,  "1, 2, 3    - Selecionar item equipado", estiloLista).setOrigin(0, 0.5);
    let txtSair      = txt(-210, 58,  "ESC        - Fechar Menu / Abrir Menu", estiloLista).setOrigin(0, 0.5);

    abaControles.add([txtMovimento, txtPulo, txtCorrida, txtAtaque, txtInteragir, txtSlots, txtSair]);

    let volverButton = createMenuButton(scene, 0, 150, "Voltar", function() {
        abaControles.setVisible(false);
        abaMenuPrincipal.setVisible(true);
    });
    volverButton.setScale(0.85);
    abaControles.add(volverButton);

    // ========================================================================
    // ABA 3: CONFIGURAÇÕES
    // ========================================================================
    let abaConfiguracoes = scene.add.container(0, 0);
    abaConfiguracoes.setVisible(false);
    pauseMenu.add(abaConfiguracoes);

    let tituloConfig = txt(0, -165, "CONFIGURAÇÕES", { 
        fontSize: "36px", 
        fill: "#ffcc66", 
        fontFamily: "Courier New", 
        fontStyle: "bold" 
    });
    tituloConfig.setOrigin(0.5);
    abaConfiguracoes.add(tituloConfig);

    // --- Modo de Tela ---
    let labelTela = txt(-210, -125, "MODO DE TELA", { 
        fontSize: "16px", fill: "#d1d5db", fontFamily: "Courier New", fontStyle: "bold" 
    }).setOrigin(0, 0.5);
    abaConfiguracoes.add(labelTela);

    let toggleTrack = scene.add.graphics();
    let toggleThumb = scene.add.graphics();
    let toggleLabel = txt(130, -125, "Tela Cheia", { 
        fontSize: "13px", fill: "#66bb6a", fontFamily: "Courier New", fontStyle: "bold" 
    }).setOrigin(0, 0.5);
    abaConfiguracoes.add([toggleTrack, toggleThumb, toggleLabel]);

    function desenharToggleFS() {
        let ativo = SettingsManager.get('fullscreen');
        toggleTrack.clear();
        toggleTrack.fillStyle(ativo ? 0x1a2a1a : 0x1a1f2c, 1);
        toggleTrack.lineStyle(1, ativo ? 0x4a7a4a : 0x3f4756, 1);
        toggleTrack.fillRoundedRect(70, -137, 44, 22, 11);
        toggleTrack.strokeRoundedRect(70, -137, 44, 22, 11);

        toggleThumb.clear();
        toggleThumb.fillStyle(ativo ? 0x66bb6a : 0x727b8c, 1);
        toggleThumb.fillCircle(ativo ? 103 : 81, -126, 8);

        toggleLabel.setText(ativo ? "Tela Cheia" : "Modo Janela");
        toggleLabel.setColor(ativo ? "#66bb6a" : "#727b8c");
    }

    desenharToggleFS();

    let toggleHitArea = scene.add.rectangle(92, -126, 80, 30, 0x000000, 0.01);
    toggleHitArea.setInteractive({ useHandCursor: true });
    toggleHitArea.on('pointerdown', function() {
        let atual = SettingsManager.get('fullscreen');
        SettingsManager.applyFullscreen(!atual);
        desenharToggleFS();
    });
    abaConfiguracoes.add(toggleHitArea);

    window.atualizarVisualFS_Pause = desenharToggleFS;

    // --- Modo Pixel Art ---
    let labelPA = txt(-210, -85, "MODO PIXEL ART", { 
        fontSize: "16px", fill: "#d1d5db", fontFamily: "Courier New", fontStyle: "bold" 
    }).setOrigin(0, 0.5);
    abaConfiguracoes.add(labelPA);

    let togglePATrack = scene.add.graphics();
    let togglePAThumb = scene.add.graphics();
    let togglePALabel = txt(130, -85, "Ativado", { 
        fontSize: "13px", fill: "#66bb6a", fontFamily: "Courier New", fontStyle: "bold" 
    }).setOrigin(0, 0.5);
    abaConfiguracoes.add([togglePATrack, togglePAThumb, togglePALabel]);

    function desenharTogglePA() {
        let ativo = SettingsManager.get('pixelArtMode');
        togglePATrack.clear();
        togglePATrack.fillStyle(ativo ? 0x1a2a1a : 0x1a1f2c, 1);
        togglePATrack.lineStyle(1, ativo ? 0x4a7a4a : 0x3f4756, 1);
        togglePATrack.fillRoundedRect(70, -97, 44, 22, 11);
        togglePATrack.strokeRoundedRect(70, -97, 44, 22, 11);

        togglePAThumb.clear();
        togglePAThumb.fillStyle(ativo ? 0x66bb6a : 0x727b8c, 1);
        togglePAThumb.fillCircle(ativo ? 103 : 81, -86, 8);

        togglePALabel.setText(ativo ? "Ativado" : "Desativado");
        togglePALabel.setColor(ativo ? "#66bb6a" : "#727b8c");
    }

    desenharTogglePA();

    let togglePAHitArea = scene.add.rectangle(92, -86, 80, 30, 0x000000, 0.01);
    togglePAHitArea.setInteractive({ useHandCursor: true });
    togglePAHitArea.on('pointerdown', function() {
        let atual = SettingsManager.get('pixelArtMode');
        SettingsManager.set('pixelArtMode', !atual);
        desenharTogglePA();
        let canvasEl2 = scene.game.canvas;
        canvasEl2.style.imageRendering = !atual ? 'pixelated' : 'auto';
    });
    abaConfiguracoes.add(togglePAHitArea);

    // --- Volume ---
    let labelVolume = txt(-210, -45, "VOLUME GERAL", { 
        fontSize: "16px", fill: "#d1d5db", fontFamily: "Courier New", fontStyle: "bold" 
    }).setOrigin(0, 0.5);
    abaConfiguracoes.add(labelVolume);

    let sliderX = 50;
    let sliderW = 200;
    let sliderY = -45;

    let sliderTrack = scene.add.graphics();
    sliderTrack.fillStyle(0x1a1f2c, 1);
    sliderTrack.lineStyle(1, 0x3f4756, 1);
    sliderTrack.fillRoundedRect(sliderX, sliderY - 5, sliderW, 10, 3);
    sliderTrack.strokeRoundedRect(sliderX, sliderY - 5, sliderW, 10, 3);
    abaConfiguracoes.add(sliderTrack);

    let sliderFill = scene.add.graphics();
    abaConfiguracoes.add(sliderFill);

    let sliderThumb = scene.add.graphics();
    abaConfiguracoes.add(sliderThumb);

    let volumeTexto = txt(sliderX + sliderW + 15, sliderY, "70%", { 
        fontSize: "14px", fill: "#ffcc66", fontFamily: "Courier New", fontStyle: "bold" 
    }).setOrigin(0, 0.5);
    abaConfiguracoes.add(volumeTexto);

    function desenharSliderVolume() {
        let vol = SettingsManager.get('volume');
        let pct = Math.max(0, Math.min(1, vol));
        let fillW = Math.max(0, (sliderW - 6) * pct);

        sliderFill.clear();
        if (fillW > 0) {
            sliderFill.fillStyle(0xcc9944, 1);
            sliderFill.fillRoundedRect(sliderX + 3, sliderY - 3, fillW, 6, 2);
        }

        let thumbX = sliderX + 3 + fillW;
        sliderThumb.clear();
        sliderThumb.fillStyle(0xcc9944, 1);
        sliderThumb.fillCircle(thumbX, sliderY, 8);
        sliderThumb.lineStyle(2, 0x080808, 1);
        sliderThumb.strokeCircle(thumbX, sliderY, 8);

        volumeTexto.setText(Math.round(pct * 100) + '%');
    }

    desenharSliderVolume();

    window.atualizarSliderVolume_Pause = desenharSliderVolume;

    let canvasEl = scene.game.canvas;
    let rangeEl = document.createElement('input');
    rangeEl.type = 'range';
    rangeEl.min = '0';
    rangeEl.max = '100';
    rangeEl.value = String(Math.round(SettingsManager.get('volume') * 100));
    rangeEl.style.cssText = 'position:fixed;z-index:99999;opacity:0;cursor:pointer;width:200px;height:30px;margin:0;padding:0;';
    rangeEl.style.pointerEvents = 'auto';
    document.body.appendChild(rangeEl);

    function posicionarRange() {
        let rect = canvasEl.getBoundingClientRect();
        let scaleX = rect.width / scene.cameras.main.width;
        let scaleY = rect.height / scene.cameras.main.height;
        let centerX = rect.left + rect.width / 2;
        let centerY = rect.top + rect.height / 2;
        rangeEl.style.left = (centerX + sliderX * scaleX - 10) + 'px';
        rangeEl.style.top = (centerY + sliderY * scaleY - 15) + 'px';
        rangeEl.style.width = (sliderW * scaleX + 20) + 'px';
        rangeEl.style.height = '30px';
    }

    // --- Vinheta ---
    let labelVinheta = txt(-210, 5, "VINHETA", { 
        fontSize: "16px", fill: "#d1d5db", fontFamily: "Courier New", fontStyle: "bold" 
    }).setOrigin(0, 0.5);
    abaConfiguracoes.add(labelVinheta);

    let vinhetaX = 50, vinhetaW = 200, vinhetaY = 5;

    let vinhetaTrackGfx = scene.add.graphics();
    vinhetaTrackGfx.fillStyle(0x1a1f2c, 1);
    vinhetaTrackGfx.lineStyle(1, 0x3f4756, 1);
    vinhetaTrackGfx.fillRoundedRect(vinhetaX, vinhetaY - 5, vinhetaW, 10, 3);
    vinhetaTrackGfx.strokeRoundedRect(vinhetaX, vinhetaY - 5, vinhetaW, 10, 3);
    abaConfiguracoes.add(vinhetaTrackGfx);

    let vinhetaFillGfx = scene.add.graphics();
    abaConfiguracoes.add(vinhetaFillGfx);

    let vinhetaThumbGfx = scene.add.graphics();
    abaConfiguracoes.add(vinhetaThumbGfx);

    let vinhetaTexto = txt(vinhetaX + vinhetaW + 15, vinhetaY, "45%", { 
        fontSize: "14px", fill: "#ffcc66", fontFamily: "Courier New", fontStyle: "bold" 
    }).setOrigin(0, 0.5);
    abaConfiguracoes.add(vinhetaTexto);

    function desenharSliderVinheta() {
        let val = SettingsManager.get('vignetteIntensity');
        let pct = Math.max(0, Math.min(100, val)) / 100;
        let fillW = Math.max(0, (vinhetaW - 6) * pct);
        vinhetaFillGfx.clear();
        if (fillW > 0) {
            vinhetaFillGfx.fillStyle(0xcc9944, 1);
            vinhetaFillGfx.fillRoundedRect(vinhetaX + 3, vinhetaY - 3, fillW, 6, 2);
        }
        let thumbX = vinhetaX + 3 + fillW;
        vinhetaThumbGfx.clear();
        vinhetaThumbGfx.fillStyle(0xcc9944, 1);
        vinhetaThumbGfx.fillCircle(thumbX, vinhetaY, 8);
        vinhetaThumbGfx.lineStyle(2, 0x080808, 1);
        vinhetaThumbGfx.strokeCircle(thumbX, vinhetaY, 8);
        vinhetaTexto.setText(Math.round(pct * 100) + '%');
    }
    desenharSliderVinheta();

    let vinhetaRangeEl = document.createElement('input');
    vinhetaRangeEl.type = 'range';
    vinhetaRangeEl.min = '0';
    vinhetaRangeEl.max = '100';
    vinhetaRangeEl.value = String(SettingsManager.get('vignetteIntensity'));
    vinhetaRangeEl.style.cssText = 'position:fixed;z-index:99999;opacity:0;cursor:pointer;width:200px;height:30px;margin:0;padding:0;pointer-events:auto;';
    document.body.appendChild(vinhetaRangeEl);

    vinhetaRangeEl.addEventListener('input', function() {
        SettingsManager.set('vignetteIntensity', Number(this.value));
        desenharSliderVinheta();
        if (vignetteOverlay) vignetteOverlay.setAlpha(Number(this.value) / 100);
    });

    function posicionarVinhetaRange() {
        let rect = canvasEl.getBoundingClientRect();
        let scX = rect.width / scene.cameras.main.width;
        let scY = rect.height / scene.cameras.main.height;
        let cX = rect.left + rect.width / 2;
        let cY = rect.top + rect.height / 2;
        vinhetaRangeEl.style.left = (cX + vinhetaX * scX - 10) + 'px';
        vinhetaRangeEl.style.top = (cY + vinhetaY * scY - 15) + 'px';
        vinhetaRangeEl.style.width = (vinhetaW * scX + 20) + 'px';
        vinhetaRangeEl.style.height = '30px';
    }

    // --- Grão de Filme ---
    let labelGrain = txt(-210, 45, "GRÃO DE FILME", { 
        fontSize: "16px", fill: "#d1d5db", fontFamily: "Courier New", fontStyle: "bold" 
    }).setOrigin(0, 0.5);
    abaConfiguracoes.add(labelGrain);

    let grainX = 50, grainW = 200, grainY = 45;

    let grainTrackGfx = scene.add.graphics();
    grainTrackGfx.fillStyle(0x1a1f2c, 1);
    grainTrackGfx.lineStyle(1, 0x3f4756, 1);
    grainTrackGfx.fillRoundedRect(grainX, grainY - 5, grainW, 10, 3);
    grainTrackGfx.strokeRoundedRect(grainX, grainY - 5, grainW, 10, 3);
    abaConfiguracoes.add(grainTrackGfx);

    let grainFillGfx = scene.add.graphics();
    abaConfiguracoes.add(grainFillGfx);

    let grainThumbGfx = scene.add.graphics();
    abaConfiguracoes.add(grainThumbGfx);

    let grainTexto = txt(grainX + grainW + 15, grainY, "3%", { 
        fontSize: "14px", fill: "#ffcc66", fontFamily: "Courier New", fontStyle: "bold" 
    }).setOrigin(0, 0.5);
    abaConfiguracoes.add(grainTexto);

    function desenharSliderGrain() {
        let val = SettingsManager.get('filmGrainIntensity');
        let pct = Math.max(0, Math.min(20, val)) / 20;
        let fillW = Math.max(0, (grainW - 6) * pct);
        grainFillGfx.clear();
        if (fillW > 0) {
            grainFillGfx.fillStyle(0xcc9944, 1);
            grainFillGfx.fillRoundedRect(grainX + 3, grainY - 3, fillW, 6, 2);
        }
        let thumbX = grainX + 3 + fillW;
        grainThumbGfx.clear();
        grainThumbGfx.fillStyle(0xcc9944, 1);
        grainThumbGfx.fillCircle(thumbX, grainY, 8);
        grainThumbGfx.lineStyle(2, 0x080808, 1);
        grainThumbGfx.strokeCircle(thumbX, grainY, 8);
        grainTexto.setText(Math.round(val) + '%');
    }
    desenharSliderGrain();

    let grainRangeEl = document.createElement('input');
    grainRangeEl.type = 'range';
    grainRangeEl.min = '0';
    grainRangeEl.max = '20';
    grainRangeEl.value = String(SettingsManager.get('filmGrainIntensity'));
    grainRangeEl.style.cssText = 'position:fixed;z-index:99999;opacity:0;cursor:pointer;width:200px;height:30px;margin:0;padding:0;pointer-events:auto;';
    document.body.appendChild(grainRangeEl);

    grainRangeEl.addEventListener('input', function() {
        SettingsManager.set('filmGrainIntensity', Number(this.value));
        filmGrainIntensidade = Number(this.value) / 100;
        desenharSliderGrain();
        if (filmGrainOverlay) filmGrainOverlay.setAlpha(filmGrainIntensidade);
    });

    function posicionarGrainRange() {
        let rect = canvasEl.getBoundingClientRect();
        let scX = rect.width / scene.cameras.main.width;
        let scY = rect.height / scene.cameras.main.height;
        let cX = rect.left + rect.width / 2;
        let cY = rect.top + rect.height / 2;
        grainRangeEl.style.left = (cX + grainX * scX - 10) + 'px';
        grainRangeEl.style.top = (cY + grainY * scY - 15) + 'px';
        grainRangeEl.style.width = (grainW * scX + 20) + 'px';
        grainRangeEl.style.height = '30px';
    }

    function aplicarRangeVisivel() {
        if (pauseMenu.visible && abaConfiguracoes.visible) {
            posicionarRange();
            rangeEl.style.display = 'block';
            rangeEl.value = String(Math.round(SettingsManager.get('volume') * 100));
            posicionarVinhetaRange();
            vinhetaRangeEl.style.display = 'block';
            vinhetaRangeEl.value = String(SettingsManager.get('vignetteIntensity'));
            posicionarGrainRange();
            grainRangeEl.style.display = 'block';
            grainRangeEl.value = String(SettingsManager.get('filmGrainIntensity'));
        } else {
            rangeEl.style.display = 'none';
            vinhetaRangeEl.style.display = 'none';
            grainRangeEl.style.display = 'none';
        }
    }

    rangeEl.addEventListener('input', function() {
        let vol = Number(this.value) / 100;
        SettingsManager.setVolume(vol);
        desenharSliderVolume();
    });

    let onResizeRepos = function() {
        if (rangeEl.parentNode) posicionarRange();
        if (vinhetaRangeEl.parentNode) posicionarVinhetaRange();
        if (grainRangeEl.parentNode) posicionarGrainRange();
    };
    window.addEventListener('resize', onResizeRepos);

    window.atualizarSliderRange_Pause = aplicarRangeVisivel;

    scene.events.once('shutdown', function() {
        window.removeEventListener('resize', onResizeRepos);
        if (rangeEl.parentNode) rangeEl.parentNode.removeChild(rangeEl);
        if (vinhetaRangeEl.parentNode) vinhetaRangeEl.parentNode.removeChild(vinhetaRangeEl);
        if (grainRangeEl.parentNode) grainRangeEl.parentNode.removeChild(grainRangeEl);
    });

    // --- Itens futuros (em breve) ---
    let estiloFuturo = { fontSize: "13px", fill: "#566175", fontFamily: "Courier New", fontStyle: "bold", resolution: _txtRes };
    let estiloBadge = { fontSize: "10px", fill: "#cc9944", fontFamily: "Courier New", fontStyle: "bold", resolution: _txtRes };

    let futuros = ["Efeitos Sonoros", "Música", "Brilho", "Idioma", "Screen Shake"];
    futuros.forEach((nome, i) => {
        let fy = 85 + (i * 25);
        let lbl = txt(-210, fy, nome, estiloFuturo).setOrigin(0, 0.5).setAlpha(0.5);
        let badge = txt(210, fy, "Em breve", estiloBadge).setOrigin(1, 0.5).setAlpha(0.5);
        abaConfiguracoes.add([lbl, badge]);
    });

    // --- Mostrar FPS (funcional) ---
    let labelFps = txt(-210, -10 + futuros.length * 28, "Mostrar FPS", {
        fontSize: "13px", fill: "#d1d5db", fontFamily: "Courier New", fontStyle: "bold"
    }).setOrigin(0, 0.5);
    abaConfiguracoes.add(labelFps);

    let fpsTrack = scene.add.graphics();
    let fpsThumb = scene.add.graphics();
    let fpsY = -10 + futuros.length * 28;
    let fpsLabel = txt(210, fpsY, "Desligado", {
        fontSize: "10px", fill: "#727b8c", fontFamily: "Courier New", fontStyle: "bold"
    }).setOrigin(1, 0.5);
    abaConfiguracoes.add([fpsTrack, fpsThumb, fpsLabel]);

    function desenharToggleFps() {
        let ativo = SettingsManager.get('showFps');
        fpsTrack.clear();
        fpsTrack.fillStyle(ativo ? 0x1a2a1a : 0x1a1f2c, 1);
        fpsTrack.lineStyle(1, ativo ? 0x4a7a4a : 0x3f4756, 1);
        fpsTrack.fillRoundedRect(70, fpsY - 12, 44, 22, 11);
        fpsTrack.strokeRoundedRect(70, fpsY - 12, 44, 22, 11);

        fpsThumb.clear();
        fpsThumb.fillStyle(ativo ? 0x66bb6a : 0x727b8c, 1);
        fpsThumb.fillCircle(ativo ? 103 : 81, fpsY - 1, 8);

        fpsLabel.setText(ativo ? "Ligado" : "Desligado");
        fpsLabel.setColor(ativo ? "#66bb6a" : "#727b8c");
    }

    desenharToggleFps();

    let fpsHitArea = scene.add.rectangle(92, fpsY - 1, 80, 30, 0x000000, 0.01);
    fpsHitArea.setInteractive({ useHandCursor: true });
    fpsHitArea.on('pointerdown', function() {
        let atual = SettingsManager.get('showFps');
        SettingsManager.applyShowFps(!atual);
        desenharToggleFps();
    });
    abaConfiguracoes.add(fpsHitArea);

    let volverConfig = createMenuButton(scene, 0, 150, "Voltar", function() {
        abaConfiguracoes.setVisible(false);
        abaMenuPrincipal.setVisible(true);
        if (typeof atualizarSliderRange_Pause === 'function') atualizarSliderRange_Pause();
    });
    volverConfig.setScale(0.85);
    abaConfiguracoes.add(volverConfig);

    pauseMenu.setData('resetMenu', function() {
        abaControles.setVisible(false);
        abaConfiguracoes.setVisible(false);
        abaMenuPrincipal.setVisible(true);
    });
}


function updatePauseMenuPosition(scene) {
    // Verifica se a cena ainda está ativa antes de mover o menu
    // Isso evita erros quando a cena foi destruída ou substituída
    if (!scene || !scene.sys || !scene.sys.isActive()) {
        return;
    }
    if (!pauseMenu) {
        return;
    }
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
            fill: "#ffffff",
            resolution: Math.max(2, window.devicePixelRatio || 1) * 2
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
    // Se não houver cena ativa para pausar, não faz nada
    let scene = getCenaGameplayAtiva();
    if (!scene && !gamePaused) {
        return;
    }

    if (gamePaused) {
        closePauseMenu();
    } else {
        openPauseMenu();
    }
}

function getCenaGameplayAtiva() {
    let fase3 = game.scene.getScene("Fase3Scene");
    if (fase3 && fase3.sys && fase3.sys.isActive()) {
        return fase3;
    }

    let fase2 = game.scene.getScene("Fase2Scene");
    if (fase2 && fase2.sys && fase2.sys.isActive()) {
        return fase2;
    }

    let fase1 = game.scene.getScene("CenaJogo");
    if (fase1 && fase1.sys && fase1.sys.isActive()) {
        return fase1;
    }

    return null;
}

function openPauseMenu() {
    let scene = getCenaGameplayAtiva();

    if (!scene || !scene.physics) {
        return;
    }

    gamePaused = true;

    updatePauseMenuPosition(scene);

    pauseMenu.setVisible(true);
    pauseMenu.setDepth(1000);

    scene.physics.pause();
}


// Fecha o menu de pausa.
function closePauseMenu() {
    gamePaused = false;

    if (pauseMenu) {
        if (typeof pauseMenu.getData === 'function') {
            let reset = pauseMenu.getData('resetMenu');
            if (typeof reset === 'function') reset();
        }
        pauseMenu.setVisible(false);
    }

    if (typeof atualizarSliderRange_Pause === 'function') atualizarSliderRange_Pause();

    let scene = getCenaGameplayAtiva();

    if (scene && scene.physics) {
        scene.physics.resume();
    }
}



//=========================
// Reinicia o jogador ao morrer (Com Delay para Futura Animação)
//=========================
function respawnPlayer() {
    // 1. Localiza a cena de gameplay que está ativa no momento
    let cenaAtual = null;
    try {
        if (game && game.scene) {
            cenaAtual = game.scene.getScenes(true).find(s => s.sys.settings.key === "CenaJogo" || s.sys.settings.key === "Fase2Scene");
        }
    } catch(e) { console.error(e); }

    // 2. Se encontrou a cena, inicia os preparativos de morte NO ATO do impacto
    if (cenaAtual && !cenaAtual.jogadorMorto) {
        cenaAtual.jogadorMorto = true;

        // Trava os comandos físicos imediatos para o jogador não andar durante a animação
        if (player) {
            if (player.body) player.body.setVelocity(0, 0);
            
            // Impede que inimigos apliquem dano/knockback durante a animação de morte
            playerCanTakeDamage = false;

            // Toca a animação de morte
            player.clearTint();
            player.play("morte");
        }

        // =====================================================================
        // Delay = duração da animação (~1667ms) + 1 segundo de espera = ~2667ms
        // =====================================================================
        cenaAtual.time.delayedCall(2667, () => {
            
            // Pausa a física do mundo apenas DEPOIS que a animação acabou
            if (cenaAtual.physics && cenaAtual.physics.world) {
                cenaAtual.physics.world.pause();
            }

            var larg = cenaAtual.cameras.main.width;
            var alt = cenaAtual.cameras.main.height;

            // Corta para o fundo PRETO ABSOLUTO cobrindo tudo
            let fundoMorte = cenaAtual.add.rectangle(larg / 2, alt / 2, larg, alt, 0x000000, 1);
            fundoMorte.setDepth(200000).setScrollFactor(0);

            // Cria os textos de Game Over por cima do breu
            let textoMorte = cenaAtual.add.text(larg / 2, alt / 2 - 40, 'A LOUCURA TE CONSUMIU...', {
                fontSize: '40px',
                fill: '#ff0000',
                fontFamily: 'Courier New',
                fontWeight: 'bold'
            }).setOrigin(0.5).setDepth(200001).setScrollFactor(0);

            let textoRenascer = cenaAtual.add.text(larg / 2, alt / 2 + 60, 'Pressione ENTER para voltar ao Checkpoint', {
                fontSize: '18px',
                fill: '#ffffff',
                fontFamily: 'Arial',
                backgroundColor: '#111111',
                padding: { x: 12, y: 6 }
            }).setOrigin(0.5).setDepth(200001).setScrollFactor(0);

            // Transição suave apenas nas letras
            textoMorte.setAlpha(0);
            textoRenascer.setAlpha(0);

            cenaAtual.tweens.add({
                targets: [textoMorte, textoRenascer],
                alpha: 1,
                duration: 500,
                ease: 'Linear',
                onComplete: () => {
                    cenaAtual.tweens.add({
                        targets: textoRenascer,
                        alpha: 0.2,
                        duration: 800,
                        yoyo: true,
                        repeat: -1
                    });
                }
            });

            // 3. AGUARDA O ENTER PARA RENASCER
            cenaAtual.input.keyboard.once('keydown-ENTER', () => {
                fundoMorte.destroy();
                textoMorte.destroy();
                textoRenascer.destroy();
                
                cenaAtual.jogadorMorto = false;

                if (cenaAtual.physics && cenaAtual.physics.world) {
                    cenaAtual.physics.world.resume();
                }

                // Move o jogador e cura
                executarLogicaDeRespawnReal();
            });

        }, [], this);

    } else if (!cenaAtual) {
        executarLogicaDeRespawnReal();
    }
}

// Suas regras nativas de checkpoint e HUD permanecem aqui embaixo intocadas
function executarLogicaDeRespawnReal() {
    playerIsAttacking = false;
    isDefending = false;
    isDefesaRelease = false;
    comboStep = 0;
    comboQueued = false;
    if (comboResetTimer) {
        clearTimeout(comboResetTimer);
        comboResetTimer = null;
    }
    if (player.anims) player.anims.stop();
    player.play("idle");

    playerHealth = 100;

    let hudFrame = document.getElementById("hud-jogo");
    if (hudFrame && hudFrame.contentWindow && hudFrame.contentWindow.atualizarVida) {
        hudFrame.contentWindow.atualizarVida(playerHealth);
    }

    let respawn = SaveManager.getRespawnPoint();

    try {
        const fase2 = game && game.scene ? game.scene.getScene("Fase2Scene") : null;
        if (fase2 && fase2.sys && fase2.sys.isActive && fase2.sys.isActive()) {
            const x = typeof fase2.playerSpawnX === "number" ? fase2.playerSpawnX : respawn.x;
            const y = typeof fase2.playerSpawnY === "number" ? fase2.playerSpawnY : respawn.y;
            player.setPosition(x, y);
            if (player.body) player.body.setVelocity(0, 0);
        } else {
            player.setPosition(respawn.x, respawn.y);
        }
    } catch (e) {
        player.setPosition(respawn.x, respawn.y);
    }

    player.body.setVelocity(0, 0);

    try {
        const fase2 = game && game.scene ? game.scene.getScene("Fase2Scene") : null;
        if (fase2 && fase2.sys && fase2.sys.isActive && fase2.sys.isActive()) {
            if (window.__bossFase2 && typeof window.__bossFase2.resetToSpawn === "function") {
                const sp = window.__bossFase2Spawn;
                if (sp && typeof sp.x === "number" && typeof sp.y === "number") {
                    window.__bossFase2.resetToSpawn(sp.x, sp.y);
                } else {
                    window.__bossFase2.resetToSpawn();
                }

                let snapshotFase = "fase1";
                if (window.__bossFase2._immunityPhaseCompleted) {
                    snapshotFase = "fase3";
                } else if (window.__bossFase2.phase === 2) {
                    snapshotFase = "fase2";
                }
                if (typeof SaveManager !== "undefined") {
                    SaveManager.restaurarSnapshotBoss(snapshotFase);
                    if (typeof updateSelectedItemText === "function") {
                        updateSelectedItemText();
                    }
                }
            }
        }
    } catch (e) {
        console.warn("[respawnPlayer] Falha ao resetar boss da Fase 2:", e);
    }

    playerCanTakeDamage = true;
    player.clearTint();
}

//=========================
// Ataque do jogador
//=========================
function playerAttack(scene) {
    if (gamePaused) return;
    if (loucuraIsAttackBlocked()) return;

    if (playerIsAttacking) {
        comboQueued = true;
        return;
    }

    if (comboResetTimer) {
        clearTimeout(comboResetTimer);
        comboResetTimer = null;
    }

    comboStep = comboStep >= 3 ? 1 : comboStep + 1;
    iniciarGolpeCombo(scene);
}

function iniciarGolpeCombo(scene) {
    playerIsAttacking = true;
    comboQueued = false;
    isDefending = false;
    isDefesaRelease = false;

    let dadosGolpe = COMBO_DATA[comboStep];
    player.play(dadosGolpe.animKey, true);

    // Fúria: animação de ataque 50% mais rápida
    player.anims.timeScale = furyAtiva ? 1.5 : 1.0;
}

function aplicarDanoCombo(scene, dadosGolpe, frameIndex) {
    let direcaoAtual = player.flipX ? -1 : 1;

    // CONTRA-ATAQUE: teleporta o player para perto do alvo
    // O teleporte atualiza direcaoAtual para apontar ao alvo — calculado antes do hitbox traseiro
    if (_counterAttackNextHit && counterAttackTargetEnemy && counterAttackTargetEnemy.active) {
        let target = counterAttackTargetEnemy;
        let offset = 55;
        let newX = player.x < target.x ? target.x - offset : target.x + offset;
        for (let i = 0; i < 4; i++) {
            let trail = scene.add.circle(
                player.x + (Math.random() - 0.5) * 20,
                player.y + (Math.random() - 0.5) * 30,
                6 + Math.random() * 7,
                0xffcc44,
                0.75
            );
            trail.setDepth(12);
            trail.setBlendMode(Phaser.BlendModes.ADD);
            scene.tweens.add({
                targets: trail,
                alpha: 0,
                scaleX: 3,
                scaleY: 3,
                duration: 200 + i * 35,
                ease: "Power2",
                onComplete: () => trail.destroy()
            });
        }
        player.setPosition(newX, player.y);
        if (newX < target.x) {
            player.setFlipX(false);
            playerDirection = 1;
            direcaoAtual = 1;
        } else {
            player.setFlipX(true);
            playerDirection = -1;
            direcaoAtual = -1;
        }
    }

    // Direção efetiva do hitbox:
    // frames traseiros (rearImpactFrames) invertem a direção para acertar atrás do player
    // calculado após o teleporte do contra-ataque para usar a direcaoAtual correta
    let ehImpactoTraseiro = dadosGolpe.rearImpactFrames &&
                            dadosGolpe.rearImpactFrames.includes(frameIndex);
    let direcaoHitbox = ehImpactoTraseiro ? (direcaoAtual * -1) : direcaoAtual;

    let attackX = player.x + (direcaoHitbox * 85);

    scene.sound.play("sfx_espada", {
        volume: 0.5,
        rate: 0.95 + Math.random() * 0.08
    });

    criarEfeitoCorte(scene, attackX, player.y, dadosGolpe.corte, direcaoHitbox);

    let inimigosAtingidos = [];

    enemies.children.iterate(function(enemy) {
        if (!enemy || !enemy.active) return;

        let distanceX = Math.abs(enemy.x - player.x);
        let distanceY = Math.abs(enemy.y - player.y);

        let enemyNaZona =
            (direcaoHitbox === 1 && enemy.x >= player.x) ||
            (direcaoHitbox === -1 && enemy.x <= player.x);

        if (enemyNaZona && distanceX <= dadosGolpe.range && distanceY <= dadosGolpe.reachY) {
            inimigosAtingidos.push(enemy);
        }
    });

    if (inimigosAtingidos.length > 0) {
        scene.cameras.main.shake(80, 0.0025);
        aplicarHitStop(scene, inimigosAtingidos, dadosGolpe.hitstop);
    }
}

function atualizarSomDePasso(scene, estaAndandoNoChao, intervaloMs, deltaSegundos) {
    if (!estaAndandoNoChao) {
        passoTimer = 0;
        return;
    }

    passoTimer += deltaSegundos * 1000;

    if (passoTimer >= intervaloMs) {
        passoTimer = 0;
        scene.sound.play("sfx_passo", {
            volume: 0.4,
            rate: 0.95 + Math.random() * 0.08
        });
    }
}

function aplicarHitStop(scene, inimigosAtingidos, duracaoMs) {
    if (gamePaused) return;

    let visualOnlyHitFreeze = inimigosAtingidos.length > 0 &&
        inimigosAtingidos.every(enemy => enemy && enemy.visualOnlyHitFreeze);

    if (visualOnlyHitFreeze) {
        if (player.anims) player.anims.pause();

        inimigosAtingidos.forEach(function(enemy) {
            if (enemy && enemy.active && enemy.anims) enemy.anims.pause();
        });

        setTimeout(function() {
            if (!gamePaused && player.anims) player.anims.resume();

            inimigosAtingidos.forEach(function(enemy) {
                if (enemy && enemy.active && enemy.anims && !gamePaused) {
                    enemy.anims.resume();
                }
            });

            inimigosAtingidos.forEach(function(enemy) {
                if (enemy && enemy.active) {
                    damageEnemy(enemy);
                }
            });
        }, duracaoMs);
        return;
    }

    scene.physics.pause();
    if (player.anims) player.anims.pause();

    enemies.children.iterate(function(enemy) {
        if (enemy && enemy.anims) enemy.anims.pause();
    });

    setTimeout(function() {
        // Sempre libera o que o hit-stop pausou, ANTES de aplicar o dano —
        // se o dano disparar a transformação do boss (gamePaused = true),
        // ela gerencia seu próprio "freeze" via update(), independente
        // do physics.world.isPaused.
        scene.physics.resume();
        if (player.anims) player.anims.resume();

        enemies.children.iterate(function(enemy) {
            if (enemy && enemy.anims) enemy.anims.resume();
        });

        // Caso o jogador tenha aberto o menu de pausa durante o hit-stop
        // (gamePaused virou true por causa do ESC, não da transformação),
        // re-pausa imediatamente — closePauseMenu() cuida de liberar depois.
        if (gamePaused) {
            scene.physics.pause();
            if (player.anims) player.anims.pause();
            enemies.children.iterate(function(enemy) {
                if (enemy && enemy.anims) enemy.anims.pause();
            });
        }

        inimigosAtingidos.forEach(function(enemy) {
            if (enemy && enemy.active) {
                damageEnemy(enemy);
            }
        });
    }, duracaoMs);
}

function registrarListenersDeAtaque(scene) {
    playerIsAttacking = false;
    comboStep = 0;
    comboQueued = false;
    if (comboResetTimer) {
        clearTimeout(comboResetTimer);
        comboResetTimer = null;
    }

    player.on("animationupdate", function(anim, frame) {
        if (!playerIsAttacking) return;
        let dadosGolpe = COMBO_DATA[comboStep];
        if (!dadosGolpe) return;
        if (anim.key === dadosGolpe.animKey && dadosGolpe.impactFrames.includes(frame.index)) {
            aplicarDanoCombo(scene, dadosGolpe, frame.index);
        }
    });

    player.on("animationcomplete", function(anim) {
        let dadosGolpe = COMBO_DATA[comboStep];
        if (!dadosGolpe || anim.key !== dadosGolpe.animKey) return;
        player.anims.timeScale = 1.0; // reset após cada golpe (fúria reaplica no próximo)

        if (comboQueued) {
            comboStep = comboStep >= 3 ? 1 : comboStep + 1;
            iniciarGolpeCombo(scene);
        } else {
            playerIsAttacking = false;
            comboResetTimer = setTimeout(function() {
                comboStep = 0;
                comboResetTimer = null;
            }, 700);
        }
    });
}

// =========================
// ESQUIVA
// =========================
function executarEsquiva(scene) {
    // 1. Removemos a restrição 'playerIsAttacking'
    if (isDodging || dodgeCooldown) return;
    if (stamina < DODGE_STAMINA_CUSTO) return;
    if (!player.body.blocked.down) return;

    isDefending = false;
    isDefesaRelease = false;

    // 2. Interrupção imediata do ataque atual (Cancelamento Limpo)
    if (playerIsAttacking) {
        playerIsAttacking = false;
        comboStep = 0;
        comboQueued = false;
        
        if (comboResetTimer) {
            clearTimeout(comboResetTimer);
            comboResetTimer = null;
        }
        
        // Restaura a velocidade da animação (evita bugs caso a Fúria estivesse ativa)
        player.anims.timeScale = 1.0; 
        
        // Tira o personagem da pose de ataque para que ele deslize na esquiva de forma natural
        player.play("idle", true); 
    }

    isDodging = true;
    perfectDodgeWindowAtiva = true;
    dodgeCooldown = true;

    stamina = Math.max(0, stamina - DODGE_STAMINA_CUSTO);
    if (stamina === 0) isExhausted = true;

    let dirEsquiva = playerDirection * -1;
    player.body.setVelocityX(dirEsquiva * DODGE_VELOCIDADE);

    scene.tweens.add({
        targets: player,
        alpha: { from: 0.4, to: 1 },
        duration: DODGE_DURACAO_MS,
        ease: "Linear"
    });

    // Poeira nos pés
    let po = scene.add.circle(player.x, player.y + 30, 7, 0xc8b880, 0.85);
    po.setDepth(45);
    scene.tweens.add({
        targets: po,
        x: po.x + dirEsquiva * 35,
        y: po.y - 18,
        alpha: 0,
        scaleX: 3.5,
        scaleY: 3.5,
        duration: 340,
        ease: "Power2",
        onComplete: () => po.destroy()
    });

    // Fim do movimento de esquiva
    scene.time.delayedCall(DODGE_DURACAO_MS, () => {
        isDodging = false;
        scene.time.delayedCall(PERFECT_DODGE_JANELA_MS - DODGE_DURACAO_MS, () => {
            perfectDodgeWindowAtiva = false;
        });
    });

    // Fim do cooldown
    scene.time.delayedCall(DODGE_COOLDOWN_MS, () => {
        dodgeCooldown = false;
    });
}

function triggerPerfectDodge(scene) {
    perfectDodgeWindowAtiva = false;

    stamina = Math.min(maxStamina, stamina + 35);
    if (isExhausted && stamina >= exhaustedThreshold) isExhausted = false;

    // Flash dourado
    scene.cameras.main.flash(220, 255, 210, 60, true);

    // Burst radial ao redor do player
    for (let i = 0; i < 6; i++) {
        let angulo = (i / 6) * Math.PI * 2;
        let burst = scene.add.circle(player.x, player.y, 6, 0xffcc44, 0.9);
        burst.setDepth(500);
        burst.setBlendMode(Phaser.BlendModes.ADD);
        scene.tweens.add({
            targets: burst,
            x: player.x + Math.cos(angulo) * 55,
            y: player.y + Math.sin(angulo) * 55,
            alpha: 0,
            scaleX: 2,
            scaleY: 2,
            duration: 380,
            ease: "Power2",
            onComplete: () => burst.destroy()
        });
    }

    // Slow-mo visual nos inimigos (bullet time de 320ms)
    enemies.children.iterate(enemy => {
        if (enemy && enemy.active && enemy.anims) enemy.anims.timeScale = 0.1;
    });
    scene.time.delayedCall(320, () => {
        enemies.children.iterate(enemy => {
            if (enemy && enemy.active && enemy.anims) enemy.anims.timeScale = 1.0;
        });
    });

    // Texto flutuante
    let aviso = scene.add.text(player.x, player.y - 80, "✦ ESQUIVA PERFEITA ✦", {
        fontSize: "16px",
        fill: "#ffcc44",
        fontFamily: "Courier New",
        fontStyle: "bold",
        stroke: "#000000",
        strokeThickness: 3
    });
    aviso.setOrigin(0.5).setDepth(500);
    scene.tweens.add({
        targets: aviso,
        y: aviso.y - 35,
        alpha: 0,
        duration: 900,
        ease: "Power2",
        onComplete: () => aviso.destroy()
    });

    counterAttackPronto = true;
    _counterAttackNextHit = true;

    if (counterAttackExpiryTimer) clearTimeout(counterAttackExpiryTimer);
    counterAttackExpiryTimer = setTimeout(() => {
        counterAttackPronto = false;
        _counterAttackNextHit = false;
        counterAttackTargetEnemy = null;
        counterAttackExpiryTimer = null;
    }, COUNTER_ATTACK_DURACAO_MS);
}

// =========================
// FÚRIA DO APOCALIPSE
// =========================
function verificarFuria(scene) {
    let vidaRatio = playerHealth / playerMaxHealth;
    let deveFury = vidaRatio <= FURY_LIMIAR && vidaRatio > 0;

    // Reconstrói os overlays se mudou de cena
    if (furyAtiva) {
        if (!furyOverlay || !furyOverlay.scene || furyOverlay.scene !== scene) {
            furyOverlay = null;
            furyGlow = null;
            furyAtiva = false;
        }
    }

    if (deveFury && !furyAtiva) {
        ativarFuria(scene);
    } else if (!deveFury && furyAtiva) {
        desativarFuria(scene);
    }

    if (furyAtiva && furyGlow && player) {
        furyGlow.setPosition(player.x, player.y - 10);
        let pulse = 0.12 + Math.sin(Date.now() * 0.007) * 0.07;
        furyGlow.setAlpha(pulse);
    }
}

function ativarFuria(scene) {
    furyAtiva = true;

    if (!furyOverlay) {
        furyOverlay = scene.add.rectangle(0, 0, scene.scale.width, scene.scale.height, 0x1a0000);
        furyOverlay.setOrigin(0, 0).setScrollFactor(0).setDepth(840).setAlpha(0);
    }

    furyOverlay.setVisible(true);
    scene.tweens.killTweensOf(furyOverlay);
    scene.tweens.add({
        targets: furyOverlay,
        alpha: 0.30,
        duration: 800,
        ease: "Power2",
        onComplete: () => {
            scene.tweens.add({
                targets: furyOverlay,
                alpha: { from: 0.22, to: 0.38 },
                duration: 1100,
                yoyo: true,
                repeat: -1,
                ease: "Sine.easeInOut"
            });
        }
    });

    if (!furyGlow) {
        furyGlow = scene.add.circle(player.x, player.y - 10, 44, 0xff2200, 0);
        furyGlow.setBlendMode(Phaser.BlendModes.ADD).setDepth(9);
    }
    furyGlow.setVisible(true);

    let aviso = scene.add.text(scene.scale.width / 2, scene.scale.height / 2 - 80,
        "✦ FÚRIA DO APOCALIPSE ✦", {
        fontSize: "24px",
        fill: "#cc2200",
        fontFamily: "Courier New",
        fontStyle: "bold",
        stroke: "#000000",
        strokeThickness: 4
    });
    aviso.setOrigin(0.5).setScrollFactor(0).setDepth(1100).setAlpha(0);
    scene.tweens.add({
        targets: aviso,
        alpha: { from: 0, to: 1 },
        duration: 300,
        yoyo: true,
        hold: 1200,
        ease: "Power2",
        onComplete: () => aviso.destroy()
    });
}

function desativarFuria(scene) {
    furyAtiva = false;
    player.anims.timeScale = 1.0;

    if (furyOverlay) {
        scene.tweens.killTweensOf(furyOverlay);
        scene.tweens.add({
            targets: furyOverlay,
            alpha: 0,
            duration: 600,
            ease: "Power2",
            onComplete: () => { if (furyOverlay) furyOverlay.setVisible(false); }
        });
    }

    if (furyGlow) {
        furyGlow.setVisible(false);
        furyGlow.setAlpha(0);
    }
}

function criarEfeitoCorte(scene, x, y, tipo, direcao) {
    let corte = scene.add.graphics();
    corte.setDepth(55);
    corte.lineStyle(3, 0xffffff, 0.7);

    if (tipo === "vertical") {
        corte.beginPath();
        corte.moveTo(0, -45);
        corte.lineTo(0, 45);
        corte.strokePath();
        corte.setRotation(direcao === 1 ? 0.3 : -0.3);
    } else { // horizontal
        corte.beginPath();
        corte.moveTo(-45, 0);
        corte.lineTo(45, 0);
        corte.strokePath();
        corte.setRotation(0.15 * direcao);
    }

    corte.setPosition(x, y);
    corte.setScale(1.5);

    scene.tweens.add({
        targets: corte,
        alpha: 0,
        scaleX: 2.5,
        scaleY: 2.5,
        duration: 150,
        ease: "Cubic.easeOut",
        onComplete: function() {
            corte.destroy();
        }
    });
}

function criarAnimacoesAtaque(scene) {
    if (!scene.anims.exists("ataque1")) {
        let framesAtaque1 = scene.anims.generateFrameNumbers("player_ataque1", { start: 0, end: 10 });

        scene.anims.create({
            key: "ataque1",
            frames: framesAtaque1,
            frameRate: 14,
            repeat: 0
        });
    }

    if (!scene.anims.exists("ataque2")) {
        let framesAtaque2 = scene.anims.generateFrameNumbers("player_ataque2", { start: 0, end: 8 });

        scene.anims.create({
            key: "ataque2",
            frames: framesAtaque2,
            frameRate: 18,
            repeat: 0
        });
    }

    if (!scene.anims.exists("ataque3")) {
        let framesAtaque3 = scene.anims.generateFrameNumbers("player_ataque3", { start: 0, end: 12 }); // 13 de 16 (3 últimas inexistentes)

        scene.anims.create({
            key: "ataque3",
            frames: framesAtaque3,
            frameRate: 12,
            repeat: 0
        });
    }
}

function iniciarTransicaoFase(scene) {
    if (transicaoFaseAtiva) return;
    transicaoFaseAtiva = true;

    // ── PARA O PLAYER IMEDIATAMENTE ──────────────────────────────────────────
    player.body.setVelocity(0, 0);
    player.body.setAllowGravity(false);
    player.body.enable = false;
    player.play("idle", true);
    if (typeof textoTransicaoFase !== 'undefined' && textoTransicaoFase) textoTransicaoFase.setVisible(false);

    // ── OVERLAY DOM PRETO ────────────────────────────────────────────────────
    let overlay = document.createElement("div");
    overlay.style.cssText =
        "position:fixed;top:0;left:0;width:100vw;height:100vh;" +
        "background:#000;opacity:0;transition:opacity 2s ease;" +
        "z-index:99999;pointer-events:all;";
    document.body.appendChild(overlay);

    void overlay.offsetWidth;
    overlay.style.opacity = "1";

    // ── APÓS 2s (TELA TOTALMENTE PRETA) ──────────────────────────────────────
    setTimeout(function () {
        gamePaused = true;
        if (scene && scene.physics) scene.physics.pause();

        // Container central da tela final
        let centro = document.createElement("div");
        centro.style.cssText =
            "position:absolute;top:50%;left:50%;" +
            "transform:translate(-50%,-55%);" +
            "text-align:center;" +
            "font-family:'Courier New',monospace;" +
            "user-select:none;";
        overlay.appendChild(centro);

        // ── 1. BIBLIOTECA DE VERSÍCULOS (GÊNESIS E APOCALIPSE) ─────────────────
        const bibliotecaVersiculos = [
            // --- GÊNESIS ---
            { referencia: "Gênesis 1:1", texto: '"No princípio, criou Deus os céus e a terra."' },
            { referencia: "Gênesis 1:3", texto: '"E disse Deus: Haja luz. E houve luz."' },
            { referencia: "Gênesis 9:13", texto: '"O meu arco tenho posto na nuvem; este será por sinal do concerto entre mim e a terra."' },
            { referencia: "Gênesis 15:1", texto: '"Não temas, Abrão, eu sou o teu escudo, o teu grandíssimo galardão."' },
            { referencia: "Gênesis 28:15", texto: '"Eis que estou contigo, e te guardarei por onde quer que fores... não te deixarei, até que haja feito o que te tenho dito."' },

            // --- APOCALIPSE ---
            { referencia: "Apocalipse 1:8", texto: '"Eu sou o Alfa e o Ômega, o princípio e o fim, diz o Senhor, que é, e que era, e que há de vir, o Todo-Poderoso."' },
            { referencia: "Apocalipse 2:10", texto: '"Sê fiel até à morte, e dar-te-ei a coroa da vida."' },
            { referencia: "Apocalipse 3:11", texto: '"Eis que venho sem demora; guarda o que tens, para que ninguém tome a tua coroa."' },
            { referencia: "Apocalipse 3:20", texto: '"Eis que estou à porta e bato; se alguém ouvir a minha voz e abrir a porta, entrarei em sua casa e com ele cearei, e ele, comigo."' },
            { referencia: "Apocalipse 21:4", texto: '"E Deus limpará de seus olhos toda a lágrima; e não haverá mais morte, nem pranto, nem clamor, nem dor; porque já as primeiras coisas são passadas."' },
            { referencia: "Apocalipse 22:13", texto: '"Eu sou o Alfa e o Ômega, o Primeiro e o Último, o Princípio e o Fim."' }
        ];

        // Sorteia um versículo aleatório da lista para esta transição
        const versiculoSorteado = bibliotecaVersiculos[Math.floor(Math.random() * bibliotecaVersiculos.length)];

        // ── CRIAÇÃO DOS ELEMENTOS VISUAIS ─────────────────────────────────────

        let eTitulo = document.createElement("p");
        eTitulo.style.cssText = "color:#cc9944;font-size:11px;letter-spacing:10px;margin:0 0 22px;";
        eTitulo.textContent = "AFTER  THE  FALL";

        let eLinha1 = document.createElement("div");
        eLinha1.style.cssText = "width:260px;height:1px;background:#cc994440;margin:0 auto 30px;";

        let eFase = document.createElement("p");
        eFase.style.cssText = "color:#ffffff;font-size:56px;letter-spacing:10px;margin:0 0 6px;font-weight:bold;";
        eFase.textContent = "ATO  I";

        let eConcluida = document.createElement("p");
        eConcluida.style.cssText = "color:#cc9944;font-size:11px;letter-spacing:8px;margin:0 0 30px;";
        eConcluida.textContent = "\u2014  CONCLU\u00CDDA  \u2014";

        let eLinha2 = document.createElement("div");
        eLinha2.style.cssText = "width:260px;height:1px;background:#cc994440;margin:0 auto 34px;";

        // ── TEXTO DO VERSÍCULO (Atualizado para buscar do sorteio + Fonte Georgia)
        let eCitacao = document.createElement("p");
        eCitacao.style.cssText = "color:#8a95a5;font-family:'Georgia',serif;font-size:18px;font-style:italic;line-height:1.6;max-width:600px;margin:0 auto 12px;";
        eCitacao.innerHTML = versiculoSorteado.texto;

        // ── REFERÊNCIA DO VERSÍCULO (Atualizado para buscar do sorteio)
        let eVersiculo = document.createElement("p");
        eVersiculo.style.cssText = "color:#cc9944;font-size:12px;letter-spacing:4px;margin:0 0 52px;font-weight:bold;";
        eVersiculo.textContent = versiculoSorteado.referencia;

        // ── BOTÃO CONTINUAR ─────────────────────────────────────────────
        let continuarBtn = document.createElement("button");
        continuarBtn.textContent = "CONTINUAR";
        continuarBtn.style.cssText =
            "background:transparent;border:1px solid #cc994450;color:#cc9944;" +
            "font-family:'Courier New',monospace;font-size:11px;letter-spacing:5px;" +
            "padding:14px 36px;cursor:pointer;transition:background 0.3s,border-color 0.3s,color 0.3s;" +
            "display:block;margin:0 auto 15px;";

        continuarBtn.onmouseover = function() {
            continuarBtn.style.background = "#cc994422";
            continuarBtn.style.borderColor = "#cc9944";
            continuarBtn.style.color = "#ffcc66";
        };

        continuarBtn.onmouseout = function() {
            continuarBtn.style.background = "transparent";
            continuarBtn.style.borderColor = "#cc994450";
            continuarBtn.style.color = "#cc9944";
        };

        continuarBtn.onclick = function() {
            if (typeof SaveManager !== "undefined") {
                SaveManager.salvarAuto();
            }

            overlay.remove(); 

            let hud = document.getElementById("hud-jogo");
            if (hud) {
                hud.style.display = "block";
            }

            gamePaused = false;
            let cenaAtual = game.scene.getScene("CenaJogo");
            if (cenaAtual && cenaAtual.physics) {
                cenaAtual.physics.resume();
            }
            


            if (voicesText) {
        voicesText.destroy();
        voicesText = null;
    }

    
            game.scene.stop("CenaJogo");
            game.scene.start("Fase2Scene");
        };
        
        // ── BOTÃO VOLTAR AO MENU ─────────────────────────────────────────────
        let eBtn = document.createElement("button");
        eBtn.textContent = "VOLTAR AO MENU";
        eBtn.style.cssText =
            "background:transparent;border:1px solid #cc994450;color:#cc9944;" +
            "font-family:'Courier New',monospace;font-size:11px;letter-spacing:5px;" +
            "padding:14px 36px;cursor:pointer;transition:background 0.3s,border-color 0.3s,color 0.3s;" +
            "display:block;margin:0 auto;";

        eBtn.onmouseover = function () {
            eBtn.style.background    = "#cc994415";
            eBtn.style.borderColor   = "#cc9944";
            eBtn.style.color         = "#ffdd99";
        };
        eBtn.onmouseout = function () {
            eBtn.style.background    = "transparent";
            eBtn.style.borderColor   = "#cc994450";
            eBtn.style.color         = "#cc9944";
        };
        eBtn.onclick = function () {
            window.location.href = "Pg_inicial.html";
        };

        // ── ADICIONA TUDO NO DOM COM OPACITY 0 ───────────────────────────────
        let elementos = [
            eTitulo, eLinha1,
            eFase, eConcluida,
            eLinha2,
            eCitacao, eVersiculo,
            continuarBtn,
            eBtn
        ];

        elementos.forEach(function (el) {
            el.style.opacity   = "0";
            el.style.transition = "opacity 1.2s ease";
            centro.appendChild(el);
        });

        void centro.offsetWidth;

        // ── REVELAÇÃO EM CASCATA ─────────────────────────────────────────────
        elementos.forEach(function (el, i) {
            setTimeout(function () {
                el.style.opacity = "1";
            }, 200 + i * 300);
        });

    }, 2000);
}
