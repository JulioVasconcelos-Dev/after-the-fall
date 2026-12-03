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

// Valores iniciais de uma nova jornada. Centralizados para evitar que
// atributos evoluídos "vazem" de uma run anterior.
const NOVA_JORNADA = Object.freeze({
    vidaMaxima: 100,
    staminaMaxima: 100,
    danoBase: 25,
    cooldownAtaque: 450,
    regeneracaoStamina: 10,
    nivelInicial: 1,
    custoArma: 100,
    custoVida: 80,
    custoStamina: 60
});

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
let comboQueued = false;     // jogador j� apertou de novo durante a anima��o atual
let comboResetTimer = null;  // janela de toler�ncia pra continuar o combo
let attackStartTime = 0;     // timestamp do in��cio do ataque atual (para sincronizar luzes)
let usingCruz = false;       // jogador usando a cruz (para efeito de luz)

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
        key: 'espada',
        name: 'A Palavra de Deus',
        icon: 'icon_arma',
        consumable: false,
        permanent: true,
        description: 'Sua arma. Sempre equipada. Não pode ser removida.',
        lore: 'Forjada na queda. Corta a mentira e a carne. Dizem que foi a espada que guardou o Éden. Agora guarda o fim.'
    },
    agua_benta: {
        key: 'agua_benta',
        name: 'Água Benta',
        icon: 'agua_benta',
        consumable: true,
        maxStack: 5,
        description: 'Arremessável (tecla 2). Purifica corrupção em área. Dano sagrado.',
        lore: 'Benta por mãos que não tremiam. Ainda arde na pele dos ímpios. Cada frasco carrega uma prece silenciosa.'
    },
    cruz: {
        key: 'cruz',
        name: 'Cruz Sagrada',
        icon: 'cruz',
        consumable: true,
        maxStack: 3,
        curaTotal: true,
        description: 'Usável (tecla 3). Restaura toda a vida. Não funciona com vida cheia.',
        lore: 'Feita de pregos da crucificação. O peso da redenção cura. Mas a fé não se gasta à toa — só cura quem precisa.'
    },
    // FUTURO: novos itens seguem este padrão exato
};
let handHudContainer;
let handHudSlots = {};
let handHudMessageText;

let handHudWidth = 390;
let handHudHeight = 155;
let handHudMargin = 22;

// =========================
// HUD CONTROLLER (uses fade system)
// =========================
const HUD_GAMEPLAY_SCENES = new Set(["CenaJogo", "Fase2Scene", "Fase3Scene"]);

function prefixoPromptInteracao() {
    return (typeof textoInteracaoLongoMobile === "function") ? textoInteracaoLongoMobile() : "[ F ]";
}

function teclaPromptInteracao() {
    return (typeof textoInteracaoMobile === "function") ? textoInteracaoMobile() : "F";
}
const HUD_HIDDEN_SCENES = new Set(["CenaLoading", "CenaCutscene", "CasaScene", "CorredorScene", "CenaFinal", "MenuScene", "PgInicialScene", "CoopSurvivalScene", "CoopPauseScene"]);
let _hudInitialized = false;
let _hudIframeReady = false;
let _pendingHudFadeCommands = [];
let _pendingHudValueUpdates = [];
let _hudIframeCache = null;

// O iframe é estático; buscar no DOM a cada frame custa caro no celular.
// Se o elemento sair do documento, a próxima chamada faz a busca novamente.
function obterHudIframe() {
    if (_hudIframeCache && _hudIframeCache.isConnected !== false) {
        return _hudIframeCache;
    }
    _hudIframeCache = document.getElementById('hud-jogo') || null;
    return _hudIframeCache;
}

function _isGameplayScene(sceneKey) {
    return HUD_GAMEPLAY_SCENES.has(sceneKey) && !HUD_HIDDEN_SCENES.has(sceneKey);
}

function _hudFadeSend(command, data = {}) {
    if (!_hudIframeReady) {
        _pendingHudFadeCommands.push({ command, data });
        return;
    }
    try {
        const iframe = obterHudIframe();
        if (iframe && iframe.contentWindow && typeof iframe.contentWindow.hudFadeCommand === "function") {
            iframe.contentWindow.hudFadeCommand(command, data);
        }
    } catch (e) {}
}

function _flushPendingHudCommands() {
    _pendingHudFadeCommands.forEach(({ command, data }) => {
        _hudFadeSend(command, data);
    });
    _pendingHudFadeCommands = [];
}

function _flushPendingHudValueUpdates() {
    _pendingHudValueUpdates.forEach(({ fn, args }) => {
        try { fn(...args); } catch (e) {}
    });
    _pendingHudValueUpdates = [];
}

function _queueHudValueUpdate(fn, ...args) {
    if (_hudIframeReady) {
        try { fn(...args); } catch (e) {}
    } else {
        _pendingHudValueUpdates.push({ fn, args });
    }
}

function _sendHudValueUpdate(methodName, ...args) {
    _queueHudValueUpdate((iframe) => {
        if (iframe && iframe.contentWindow && typeof iframe.contentWindow[methodName] === "function") {
            iframe.contentWindow[methodName](...args);
        }
    }, obterHudIframe());
}

function _markIframeReady() {
    const iframe = obterHudIframe();
    if (iframe) {
        try { iframe.style.display = "block"; } catch (e) {}
    }
    _hudIframeReady = true;
    _initHudValues();
    _flushPendingHudCommands();
    _flushPendingHudValueUpdates();
}

function _checkIframeReady() {
    try {
        const iframe = obterHudIframe();
        if (iframe && iframe.contentDocument && iframe.contentDocument.readyState === 'complete') {
            if (iframe.contentWindow && typeof iframe.contentWindow.hudFadeCommand === "function") {
                _markIframeReady();
                return true;
            }
        }
    } catch (e) {}
    return false;
}

// Garante que o iframe seja reconhecido como pronto mesmo com a corrida de
// carregamento (HUD.html é o primeiro elemento do body; main.js é o último script).
let _hudIframeRetryTimer = null;

function _setupHudIframe() {
    try {
        const iframe = obterHudIframe();
        if (!iframe) return;

        iframe.addEventListener("load", _markIframeReady);

        if (_checkIframeReady()) return;

        if (_hudIframeRetryTimer) clearInterval(_hudIframeRetryTimer);
        _hudIframeRetryTimer = setInterval(() => {
            if (_checkIframeReady()) {
                clearInterval(_hudIframeRetryTimer);
                _hudIframeRetryTimer = null;
            }
        }, 100);
    } catch (e) {}
}

function _initHudValues() {
    try {
        const iframe = obterHudIframe();
        if (iframe && iframe.contentWindow) {
            const win = iframe.contentWindow;
            if (typeof win.atualizarVidaMaxima === "function") win.atualizarVidaMaxima(playerMaxHealth);
            if (typeof win.atualizarStaminaMaxima === "function") win.atualizarStaminaMaxima(maxStamina);
            if (typeof win.atualizarLoucuraMaxima === "function") win.atualizarLoucuraMaxima(100);
            if (typeof win.atualizarVida === "function") win.atualizarVida(playerHealth);
            if (typeof win.atualizarStamina === "function") win.atualizarStamina(maxStamina);
            if (typeof win.atualizarLoucura === "function") win.atualizarLoucura(0);
            if (typeof win.setLoucuraOverlayActive === "function") win.setLoucuraOverlayActive(false);
            if (typeof win.setMobileMode === "function" &&
                typeof MobileSupport !== "undefined" &&
                typeof MobileSupport.detectar === "function") {
                win.setMobileMode(MobileSupport.detectar());
            }
        }
    } catch (e) {}
}

function _handleHudSceneStart(sceneKey) {
    const isGameplay = _isGameplayScene(sceneKey);
    if (typeof MobileSupport !== 'undefined' && MobileSupport.cenaUsaControles) {
        MobileSupport.setVisivel(MobileSupport.cenaUsaControles(sceneKey));
    }
    if (typeof window.__hudFadeManager !== 'undefined') {
        window.__hudFadeManager.onSceneAllowsHud(isGameplay);
    }
    if (isGameplay && !_hudInitialized) {
        _hudInitialized = true;
        _initHudValues();
    } else if (isGameplay && _hudInitialized) {
        _initHudValues();
    }
}

function _handleHudSceneStop(sceneKey) {
    if (_isGameplayScene(sceneKey)) {
        const activeScenes = game.scene.getScenes(true);
        const hasOtherGameplay = activeScenes.some(s => _isGameplayScene(s.sys.settings.key));
        if (!hasOtherGameplay) {
            if (typeof window.__hudFadeManager !== 'undefined') {
                window.__hudFadeManager.onSceneAllowsHud(false);
            }
        }
    }
    if (typeof MobileSupport !== 'undefined' && MobileSupport.setVisivel) {
        const stillGameplay = game.scene.getScenes(true).some((scene) =>
            MobileSupport.cenaUsaControles(scene.sys.settings.key)
        );
        MobileSupport.setVisivel(stillGameplay);
    }
}

// Phaser emite START/SHUTDOWN no emitter de cada cena (scene.events),
// não em game.events. Escutamos em todas as cenas e fazemos um sync inicial,
// pois CenaLoading inicia antes de o listener ser registrado.
function _attachHudSceneListeners() {
    if (!game || !game.scene || !Array.isArray(game.scene.scenes)) return;

    game.scene.scenes.forEach((scene) => {
        if (!scene || !scene.events || scene.__hudHooked) return;
        scene.__hudHooked = true;
        scene.events.on("start", () => _handleHudSceneStart(scene.sys.settings.key));
        scene.events.on("shutdown", () => _handleHudSceneStop(scene.sys.settings.key));
        scene.events.on("destroy", () => _handleHudSceneStop(scene.sys.settings.key));
    });

    // Sync inicial: aplica o estado da cena já ativa no momento do hook.
    // Procura a PRIMEIRA cena ativa que seja de gameplay (CenaJogo, Fase2Scene, Fase3Scene).
    try {
        const activeScenes = game.scene.getScenes(true);
        let foundGameplay = false;
        for (const scene of activeScenes) {
            if (scene && scene.sys && _isGameplayScene(scene.sys.settings.key)) {
                _handleHudSceneStart(scene.sys.settings.key);
                foundGameplay = true;
                break;
            }
        }
        if (!foundGameplay && activeScenes.length) {
            // Fallback: se nenhuma cena de gameplay ativa, usa a última ativa
            // (mantém comportamento anterior para cenas de transição/loading)
            _handleHudSceneStart(activeScenes[activeScenes.length - 1].sys.settings.key);
        }
    } catch (e) {}
}

// Expose for iframe to call when ready
window.__hudController = {
    markIframeReady: _markIframeReady,
    setVisible: function() {} // no-op, handled by fade system
};

// Public HUD value update API - queues updates if iframe not ready,
// and triggers HUD visibility (activity) so mobile doesn't lose the HUD.
window.__hudValues = {
    atualizarVida: function(vida) {
        _sendHudValueUpdate('atualizarVida', vida);
        if (typeof window.__hudFadeManager !== 'undefined') window.__hudFadeManager.onActivity();
    },
    atualizarVidaMaxima: function(max) {
        _sendHudValueUpdate('atualizarVidaMaxima', max);
    },
    atualizarStamina: function(stamina) {
        _sendHudValueUpdate('atualizarStamina', stamina);
        if (typeof window.__hudFadeManager !== 'undefined') window.__hudFadeManager.onActivity();
    },
    atualizarStaminaMaxima: function(max) {
        _sendHudValueUpdate('atualizarStaminaMaxima', max);
    },
    atualizarLoucura: function(loucura) {
        _sendHudValueUpdate('atualizarLoucura', loucura);
        if (typeof window.__hudFadeManager !== 'undefined') window.__hudFadeManager.onActivity();
    },
    atualizarLoucuraMaxima: function(max) {
        _sendHudValueUpdate('atualizarLoucuraMaxima', max);
    },
    setLoucuraOverlayActive: function(enabled) {
        _sendHudValueUpdate('setLoucuraOverlayActive', enabled);
    },
    setMobileMode: function(enabled) {
        _sendHudValueUpdate('setMobileMode', enabled);
    }
};

// =========================
// HUD FADE SYSTEM
// =========================
const HUD_FADE_CONFIG = {
    autoHideDelayMs: 15000,
    fadeOutDurationMs: 800,
    fadeInDurationMs: 400,
    minVisibleTimeMs: 2000
};

let _hudFadeState = {
    isVisible: false,
    isFading: false,
    lastActivityTime: 0,
    autoHideTimer: null,
    forceVisible: false,
    sceneAllowsHud: false
};

function _hudFadeSetVisible(visible, immediate = false) {
    if (_hudFadeState.isVisible === visible && !immediate && _hudIframeReady) return;
    _hudFadeState.isVisible = visible;
    _hudFadeSend(visible ? 'fadeIn' : 'fadeOut', { immediate });
}

function _hudFadeOnActivity() {
    const now = Date.now();
    _hudFadeState.lastActivityTime = now;

    if (!_hudFadeState.sceneAllowsHud) return;

    if (!_hudFadeState.isVisible) {
        _hudFadeSetVisible(true);
    }

    if (_hudFadeState.autoHideTimer) {
        clearTimeout(_hudFadeState.autoHideTimer);
        _hudFadeState.autoHideTimer = null;
    }

    if (!_hudFadeState.forceVisible) {
        _hudFadeState.autoHideTimer = setTimeout(() => {
            if (!_hudFadeState.forceVisible && _hudFadeState.sceneAllowsHud) {
                _hudFadeSetVisible(false);
            }
        }, HUD_FADE_CONFIG.autoHideDelayMs);
    }
}

function _hudFadeSetSceneAllows(allows) {
    _hudFadeState.sceneAllowsHud = allows;
    if (!allows) {
        if (_hudFadeState.autoHideTimer) {
            clearTimeout(_hudFadeState.autoHideTimer);
            _hudFadeState.autoHideTimer = null;
        }
        _hudFadeSetVisible(false, true);
    } else if (!_hudFadeState.forceVisible) {
        _hudFadeOnActivity();
    }
}

function _hudFadeSetForceVisible(force) {
    _hudFadeState.forceVisible = force;
    if (force) {
        if (_hudFadeState.autoHideTimer) {
            clearTimeout(_hudFadeState.autoHideTimer);
            _hudFadeState.autoHideTimer = null;
        }
        if (_hudFadeState.sceneAllowsHud) {
            _hudFadeSetVisible(true);
        }
    } else if (_hudFadeState.sceneAllowsHud) {
        _hudFadeOnActivity();
    }
}

function _hudFadeOnBossFight(isBossFight) {
    _hudFadeSetForceVisible(isBossFight);
}

window.__hudFadeManager = {
    onActivity: _hudFadeOnActivity,
    onSceneAllowsHud: _hudFadeSetSceneAllows,
    onBossFight: _hudFadeOnBossFight,
    setForceVisible: _hudFadeSetForceVisible
};

let vignetteOverlay;
let filmGrainOverlay;
let filmGrainIntensidade = 0.03; // 0 = desligado. Valores leves: 0.03–0.08

let playerMotionBlur = null;
let motionBlurAtivo = false;
let edgeBlurPipeline = null;

const EdgeGaussianBlurPipeline = (
    typeof Phaser !== "undefined" &&
    Phaser.Renderer &&
    Phaser.Renderer.WebGL &&
    Phaser.Renderer.WebGL.Pipelines &&
    Phaser.Renderer.WebGL.Pipelines.SinglePipeline
) ? class EdgeGaussianBlurPipeline extends Phaser.Renderer.WebGL.Pipelines.SinglePipeline {
    constructor(game) {
        super({
            game: game,
            renderer: game.renderer,
            fragShader: `
                precision mediump float;

                uniform sampler2D uMainSampler;
                uniform vec2 uResolution;

                varying vec2 outTexCoord;

                void main() {
                    vec2 uv = outTexCoord;
                    vec2 center = vec2(0.5, 0.5);
                    vec2 delta = uv - center;
                    float dist = length(delta);

                    float edgeStart = 0.32;
                    float edgeEnd = 0.5;
                    float mask = smoothstep(edgeStart, edgeEnd, dist);

                    if (mask <= 0.0) {
                        gl_FragColor = texture2D(uMainSampler, uv);
                        return;
                    }

                    vec2 texel = vec2(1.0 / uResolution.x, 1.0 / uResolution.y);
                    float strength = 4.0;
                    vec4 sum = vec4(0.0);

                    // 13-tap gaussiano aproximado
                    sum += texture2D(uMainSampler, uv + vec2(-texel.x * strength, 0.0)) * 0.111111;
                    sum += texture2D(uMainSampler, uv + vec2(-texel.x * strength * 0.5, -texel.y * strength * 0.5)) * 0.111111;
                    sum += texture2D(uMainSampler, uv + vec2(0.0, -texel.y * strength)) * 0.111111;
                    sum += texture2D(uMainSampler, uv + vec2(texel.x * strength * 0.5, -texel.y * strength * 0.5)) * 0.111111;
                    sum += texture2D(uMainSampler, uv + vec2(texel.x * strength, 0.0)) * 0.111111;
                    sum += texture2D(uMainSampler, uv + vec2(texel.x * strength * 0.5, texel.y * strength * 0.5)) * 0.111111;
                    sum += texture2D(uMainSampler, uv + vec2(0.0, texel.y * strength)) * 0.111111;
                    sum += texture2D(uMainSampler, uv + vec2(-texel.x * strength * 0.5, texel.y * strength * 0.5)) * 0.111111;
                    sum += texture2D(uMainSampler, uv) * 0.111112;

                    vec4 blurred = sum;
                    vec4 original = texture2D(uMainSampler, uv);
                    gl_FragColor = mix(original, blurred, mask * 0.9);
                }
            `
        });
    }

    onPreRender() {
        if (this.renderer && this.renderer.width && this.renderer.height) {
            this.set2f('uResolution', this.renderer.width, this.renderer.height);
        }
    }
} : null;

// =========================
// FPS COUNTER
// =========================
let fpsText = null;
let fpsFrameTimes = [];
const FPS_UPDATE_INTERVAL = 500;

function criarFpsCounter(scene) {
    fpsText = scene.add.text(scene.cameras.main.width - 12, scene.cameras.main.height - 12, '', {
        fontSize: '15px',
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

    // Ensure HUD is hidden in cutscene
    if (window.__hudController && typeof window.__hudController.setVisible === 'function') {
        window.__hudController.setVisible(false);
    }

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
        fontSize: '15px',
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
var finalVoltandoAoMenu = false;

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

    // Ensure HUD is hidden in final scene
    if (window.__hudController && typeof window.__hudController.setVisible === 'function') {
        window.__hudController.setVisible(false);
    }

    indiceFraseFinal = 0;
    mudandoDeCenaFinal = false;
    finalVoltandoAoMenu = false;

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

    // Botão de pular: no celular qualquer toque também encerra a sequência.
    var btnPularFinal = this.add.text(larg - 40, 40, 'PULAR [ESC / TOQUE]', {
        fontFamily: 'Courier New, monospace',
        fontSize: '17px',
        color: '#ffffff',
        backgroundColor: '#00000099',
        padding: { x: 10, y: 6 }
    });
    btnPularFinal.setOrigin(1, 0.5).setAlpha(0.75).setDepth(10).setScrollFactor(0).setInteractive({ useHandCursor: true });

    btnPularFinal.on('pointerover', function() { btnPularFinal.setColor('#cc9944').setAlpha(1); });
    btnPularFinal.on('pointerout', function() { btnPularFinal.setColor('#ffffff').setAlpha(0.75); });
    btnPularFinal.on('pointerdown', () => { pularEncerramento(this); });

    this.time.delayedCall(500, () => {
        this.input.keyboard.on('keydown-ESC', () => { pularEncerramento(this); });
    });
    if (this.input && typeof this.input.on === 'function') {
        this.input.on('pointerdown', () => { pularEncerramento(this); });
    }

    // Elemento visual do plano de fundo (nunca usar chave vazia: falha em alguns navegadores mobile)
    bgFinalRef = this.add.image(larg / 2, alt / 2, "__WHITE");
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
    const chaveAmanhecer = this.textures && this.textures.exists("fim_amanhecer") ? "fim_amanhecer" : "__WHITE";
    this.fundoAmanhecer = this.add.image(larg / 2, alt / 2, chaveAmanhecer);
    this.fundoAmanhecer.setDisplaySize(larg, alt);
    this.fundoAmanhecer.setAlpha(0).setVisible(false).setDepth(4);

    // Marca d'água opcional: some em devices onde o asset não existe.
    this._marcaWindowsDisponivel = !!(this.textures && this.textures.exists("ativar_windows"));
    this.marcaWindows = this.add.image(larg - 30, alt - 30, this._marcaWindowsDisponivel ? "ativar_windows" : "__WHITE");
    this.marcaWindows.setOrigin(1, 1);
    this.marcaWindows.setAlpha(0).setVisible(false).setDepth(5);

    // Piano final com fade in. Áudio nunca pode impedir a cutscene de começar.
    try {
        if (this.cache && this.cache.audio && this.cache.audio.has("piano_final")) {
            let piano = this.sound.add("piano_final", { volume: 0, loop: false });
            piano.play();
            const pianoVolume = 0.55 * (typeof AudioManager !== 'undefined' ? AudioManager.getCategoryVolume('music') : 1);
            this.tweens.add({
                targets: piano,
                volume: pianoVolume,
                duration: 2500,
                ease: "Linear",
                onComplete: function () {
                    if (typeof AudioManager !== 'undefined' && AudioManager.registerPhaserSound) {
                        AudioManager.registerPhaserSound(piano, 'music', 0.55);
                    }
                }
            });
        }
    } catch (e) {}
    // Inicia a exibição poética
    mostrarProximaFraseFinal.call(this);
}

function finalUpdate() {
    // Mantido para compatibilidade de ciclo do Phaser
}

function pularEncerramento(cena) {
    if (mudandoDeCenaFinal || finalVoltandoAoMenu) return;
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
    if (mudandoDeCenaFinal || finalVoltandoAoMenu) return;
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
            const cenaFinal = this;

            // 2. Revela a marca d'água do Windows discretamente quando o asset existe
            if (this._marcaWindowsDisponivel) {
                this.marcaWindows.setVisible(true);
                this.tweens.add({ targets: this.marcaWindows, alpha: 1, duration: 1500 });
            }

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
            htmlEnter.innerText = '[ Toque ou aperte ENTER para retornar ao menu ]';
            htmlEnter.style.cursor = 'pointer';
            htmlEnter.style.padding = '12px 20px';
            document.body.appendChild(htmlEnter);

            // Ativa o Fade In gradual dos elementos de texto HTML
            setTimeout(() => { htmlTitulo.style.opacity = '1'; }, 200);
            setTimeout(() => { htmlEnter.style.opacity = '1'; }, 1500); // Entra um pouquinho depois para dar impacto

            // 4. ENTER, toque na tela ou toque no texto retornam ao menu.
            const voltarAoMenuFinal = () => {
                if (finalVoltandoAoMenu) return;
                finalVoltandoAoMenu = true;

                // Limpeza: Remove os elementos criados no DOM para não poluírem a página externa
                htmlTitulo.remove();
                htmlEnter.remove();
                estiloCSS.remove();

                try {
                    cenaFinal.cameras.main.fadeOut(2000, 0, 0, 0);
                    cenaFinal.cameras.main.once('camerafadeoutcomplete', () => {
                        cenaFinal.scene.stop("CenaFinal");
                        window.location.href = "Pg_inicial.html";
                    });
                } catch (e) {
                    window.location.href = "Pg_inicial.html";
                }
            };

            htmlEnter.onclick = voltarAoMenuFinal;
            this.input.keyboard.once('keydown-ENTER', voltarAoMenuFinal, this);
            if (this.input && typeof this.input.once === 'function') {
                this.input.once('pointerdown', voltarAoMenuFinal);
            }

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
                fontSize: '22px',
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
        CorredorScene,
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

        Fase2Scene,
        CoopSurvivalScene,
        CoopPauseScene
    ]
};

const game = new Phaser.Game(config);

try {
} catch (e) {}

if (typeof TextoManager !== "undefined" && TextoManager.instalarJogo) {
    TextoManager.instalarJogo(game);
}

// HUD visibility management
// Phaser emite start/shutdown no emitter de cada cena (scene.events), não em game.events.
// Anexamos os listeners quando o jogo termina de inicializar as cenas.
game.events.once('ready', _attachHudSceneListeners);

// Garante que o iframe do HUD seja reconhecido como pronto (sem corrida de carregamento).
_setupHudIframe();
_checkIframeReady();

game.events.once('ready', function() {
    try {
        if (game.canvas && !game.canvas.id) game.canvas.id = 'game-canvas';
    } catch (e) {}
    SettingsManager.applyAll();
});

//========================================================================
// VERSÃO CORRIGIDA: FUNÇÕES DA TELA DE LOADING (100% CENTRALIZADO)
//========================================================================
// TELA DE LOADING — pixel art, centralizada, barra segmentada, pulável
//========================================================================

let progressoSuave = 0;
let progressoReal = 0;
let carregamentoConcluido = false;
let loadingPodePular = false;

let textoVersiculoRef, textoPorcentagemRef, barraProgressoRef, textoDicaRef;
let barraConfig = null;
let barraFundoGfx = null;
let larguraJogo = 1280, alturaJogo = 720;
const DESLOCAMENTO_VERTICAL_LOADING = 26;

const VERSICULOS_LOADING = [
    { ref: "Gênesis 1:3", texto: "E disse Deus: Haja luz. E houve luz." },
    { ref: "Gênesis 15:1", texto: "Não temas, eu sou o teu escudo." },
    { ref: "Salmo 23:4", texto: "Ainda que eu ande pelo vale da sombra da morte, não temerei mal algum." },
    { ref: "Isaías 41:10", texto: "Não temas, porque eu sou contigo." },
    { ref: "Apocalipse 21:5", texto: "Eis que faço novas todas as coisas." },
    { ref: "Apocalipse 22:13", texto: "Eu sou o Alfa e o Ômega, o Princípio e o Fim." }
];

function loadingPreload() {
    ['loading', 'loading-screen', 'loader', 'tela-loading'].forEach(id => {
        const el = document.getElementById(id) || document.querySelector('.' + id);
        if (el) el.remove();
    });

    progressoSuave = 0;
    progressoReal = 0;
    carregamentoConcluido = false;
    loadingPodePular = false;
    this._jaMudou = false;

    larguraJogo = this.cameras.main.width;
    alturaJogo = this.cameras.main.height;
    this.cameras.main.setBackgroundColor('#0a0a0a');

    const v = VERSICULOS_LOADING[Math.floor(Math.random() * VERSICULOS_LOADING.length)];
    const COR_OURO = '#c89733';
    const COR_CLARA = '#e0e0e0';
    const centroX = larguraJogo / 2;
    const centroY = alturaJogo / 2 + DESLOCAMENTO_VERTICAL_LOADING;

    // Referência do versículo
    this.add.text(centroX, centroY - 105, v.ref, {
        fontSize: '16px',
        fontFamily: '"Courier New", monospace',
        fill: COR_OURO,
        fontStyle: 'bold',
        letterSpacing: 1
    }).setOrigin(0.5).setDepth(10);

    // Texto do versículo
    textoVersiculoRef = this.add.text(centroX, centroY - 45, v.texto, {
        fontSize: '22px',
        fontFamily: '"Courier New", monospace',
        fill: COR_CLARA,
        align: 'center',
        wordWrap: { width: 820 },
        lineSpacing: 8
    }).setOrigin(0.5).setDepth(10);

    // Porcentagem
    textoPorcentagemRef = this.add.text(centroX, centroY + 55, '0%', {
        fontSize: '18px',
        fontFamily: '"Courier New", monospace',
        fill: COR_OURO,
        fontStyle: 'bold'
    }).setOrigin(0.5).setDepth(10);

    // Dica de pular
    textoDicaRef = this.add.text(centroX, centroY + 125, '', {
        fontSize: '12px',
        fontFamily: '"Courier New", monospace',
        fill: '#4a4a4a',
        align: 'center'
    }).setOrigin(0.5).setDepth(10);

    // Barra segmentada (20 blocos)
    const segmentos = 20;
    const larguraBarra = 400;
    const alturaBarra = 8;
    const gap = 2;
    barraConfig = {
        x: centroX - larguraBarra / 2,
        y: centroY + 85,
        w: larguraBarra,
        h: alturaBarra,
        segmentos: segmentos,
        gap: gap
    };

    barraFundoGfx = this.add.graphics().setDepth(9);
    barraFundoGfx.fillStyle(0x1a1a1a, 1);
    const larguraSegmento = (larguraBarra - gap * (segmentos - 1)) / segmentos;
    for (let i = 0; i < segmentos; i++) {
        const sx = barraConfig.x + i * (larguraSegmento + gap);
        barraFundoGfx.fillRect(sx, barraConfig.y, larguraSegmento, alturaBarra);
    }

    barraProgressoRef = this.add.graphics().setDepth(10);

    this.load.on('progress', (value) => {
        progressoReal = value;
        desenharProgressoLoading(value);
    });
    this.load.on('complete', () => {
        progressoReal = 1;
        carregamentoConcluido = true;
        desenharProgressoLoading(1);
        this.time.delayedCall(300, () => { loadingPodePular = true; });
    });

    // Assets do jogo
    this.load.image("cruz", "../assets/cruz.png");
    this.load.image("agua_benta", "../assets/agua_benta.png");
    // Ícones de progressão (inventário)
    this.load.image("icon_arma", "../assets/ui/icon_arma.svg");
    this.load.image("icon_vida", "../assets/ui/icon_vida.svg");
    this.load.image("icon_stamina", "../assets/ui/icon_stamina.svg");
    this.load.spritesheet("player_jogando_agua_benta", "../assets/sprites/player/player_jogando_agua_benta.png", { frameWidth: 80, frameHeight: 80 });
    this.load.spritesheet("aguabentajogada", "../assets/sprites/player/aguabentajogada.png", { frameWidth: 80, frameHeight: 80 });
    this.load.image("mapa_fundo", "../assets/maps/cidade_fundo.png?v=10");
    this.load.image("mapa_meio", "../assets/maps/cidade_meio.png?v=10");
    this.load.image("mapa_frente", "../assets/maps/cidade_frente.png?v=10");
    this.load.image("nuvens", "../assets/maps/nuvens.png?v=10");
    this.load.image("corredor_fundo", "../assets/maps/Corredor.png");
    this.load.image("fantasma1", "../assets/sprites/fantasma1.png");
    this.load.image("fantasma2", "../assets/sprites/fantasma2.png");
    this.load.image("fantasma3", "../assets/sprites/fantasma3.png");
    this.load.image("fantasma4", "../assets/sprites/fantasma4.png");
    this.load.spritesheet("minotauro_idle", "../assets/sprites/minotauro/minotauro_idle.png", { frameWidth: 128, frameHeight: 128 });
    this.load.spritesheet("minotauro_walk", "../assets/sprites/minotauro/minotauro_walk.png", { frameWidth: 128, frameHeight: 128 });
    this.load.spritesheet("minotauro_attack", "../assets/sprites/minotauro/minotauro_attack.png", { frameWidth: 128, frameHeight: 128 });
    this.load.spritesheet("minotauro_dead", "../assets/sprites/minotauro/minotauro_dead.png", { frameWidth: 128, frameHeight: 128 });
    this.load.image("bau_fechado", "../assets/sprites/chests/bau_fechado.png");
    this.load.spritesheet("bau_trancado", "../assets/sprites/chests/bau_trancado.png", { frameWidth: 64, frameHeight: 64 });
    this.load.spritesheet("bau_abrindo", "../assets/sprites/chests/bau_abrindo.png", { frameWidth: 64, frameHeight: 64 });
    this.load.image("estatua_checkpoint", "../assets/sprites/checkpoints/estatua_checkpoint.png");
    this.load.spritesheet("player_ataque1", "../assets/sprites/player/ataque_1.png", { frameWidth: 80, frameHeight: 80 });
    this.load.spritesheet("player_ataque2", "../assets/sprites/player/ataque_2.png", { frameWidth: 80, frameHeight: 80 });
    this.load.spritesheet("player_ataque3", "../assets/sprites/player/ataque_3.png", { frameWidth: 80, frameHeight: 80 });
    this.load.spritesheet("player_jump",  "../assets/sprites/player/player_jump.png",  { frameWidth: 80, frameHeight: 80 });
    this.load.spritesheet("player_jump2", "../assets/sprites/player/player_jump2.png", { frameWidth: 80, frameHeight: 80 });
    this.load.spritesheet("fx_blood", "../assets/sprites/FX/FX blood Roxo.png", { frameWidth: 110, frameHeight: 93 });
    this.load.spritesheet("fx_poeira", "../assets/sprites/FX/PoeiraCaminhar.png", { frameWidth: 32, frameHeight: 32 });
    this.load.audio("sfx_espada", "../assets/sounds/sword.mp3");
    this.load.audio("sfx_passo", "../assets/sounds/step.mp3");
    this.load.audio("som_vento", "../assets/sounds/vento.mp3");
    this.load.audio("piano_final", "../assets/sounds/piano.mp3");
}

function desenharProgressoLoading(valor) {
    const pct = Math.max(0, Math.min(1, valor));

    if (textoPorcentagemRef) {
        textoPorcentagemRef.setText(Math.floor(pct * 100) + '%');
    }

    if (barraProgressoRef && barraConfig) {
        const c = barraConfig;
        const segW = (c.w - c.gap * (c.segmentos - 1)) / c.segmentos;
        const preenchidos = Math.floor(pct * c.segmentos);
        barraProgressoRef.clear();
        barraProgressoRef.fillStyle(0xc89733, 1);
        for (let i = 0; i < preenchidos; i++) {
            const sx = c.x + i * (segW + c.gap);
            barraProgressoRef.fillRect(sx, c.y, segW, c.h);
        }
    }
}

function loadingUpdate() {
    if (progressoSuave < progressoReal) {
        progressoSuave += 0.005;
    }
    if (carregamentoConcluido && progressoSuave >= 0.98) {
        progressoSuave = 1;
    }
    if (progressoSuave > 1) progressoSuave = 1;

    desenharProgressoLoading(progressoSuave);

    if (textoDicaRef) {
        if (carregamentoConcluido && progressoSuave >= 0.85) {
            const t = Math.floor((this.time ? this.time.now : 0) / 500) % 2;
            const msg = (typeof MobileSupport !== 'undefined' && MobileSupport.detectar && MobileSupport.detectar())
                ? 'Toque na tela para continuar'
                : 'Pressione qualquer tecla para continuar';
            textoDicaRef.setText(t === 0 ? msg : '');
        } else {
            textoDicaRef.setText('');
        }
    }

    if (progressoSuave >= 1 && !this.prontoParaMudarCena) {
        this.prontoParaMudarCena = true;
    }
}

function loadingCreate() {
    this.prontoParaMudarCena = false;
    this._jaMudou = false;

    // Ensure HUD is hidden in loading
    if (window.__hudController && typeof window.__hudController.setVisible === 'function') {
        window.__hudController.setVisible(false);
    }

    const pularLoading = () => {
        if (loadingPodePular && this.prontoParaMudarCena && !this._jaMudou) {
            this._jaMudou = true;
            this.cameras.main.fadeOut(300, 0, 0, 0);
            this.cameras.main.once('camerafadeoutcomplete', irParaProximaCena.bind(this));
        }
    };
    this.input.keyboard.on('keydown', pularLoading);
    this.input.on('pointerdown', pularLoading);

    const verificar = this.time.addEvent({
        delay: 100,
        callback: () => {
            if (this.prontoParaMudarCena && !this._jaMudou) {
                this._jaMudou = true;
                verificar.destroy();
                if (textoDicaRef) textoDicaRef.setText('');
                this.cameras.main.fadeOut(400, 0, 0, 0);
                this.cameras.main.once('camerafadeoutcomplete', irParaProximaCena.bind(this));
            }
        },
        loop: true
    });
}

function resetarEstadoNovaJornada() {
    // A progressao fica em atf_save (fonte: InventarioManager). Sem limpar
    // esse estado, uma nova jornada herdaria niveis e almas da run anterior.
    if (typeof InventarioManager !== "undefined" && typeof InventarioManager.resetar === "function") {
        InventarioManager.resetar();
    } else {
        localStorage.removeItem("atf_save");
    }

    playerHealth = NOVA_JORNADA.vidaMaxima;
    playerMaxHealth = NOVA_JORNADA.vidaMaxima;
    stamina = NOVA_JORNADA.staminaMaxima;
    maxStamina = NOVA_JORNADA.staminaMaxima;
    staminaRegen = NOVA_JORNADA.regeneracaoStamina;
    isExhausted = false;

    weaponDamage = NOVA_JORNADA.danoBase;
    weaponLevel = NOVA_JORNADA.nivelInicial;
    weaponUpgradeCost = NOVA_JORNADA.custoArma;
    attackCooldown = NOVA_JORNADA.cooldownAtaque;

    hpLevel = NOVA_JORNADA.nivelInicial;
    hpMax = NOVA_JORNADA.vidaMaxima;
    hpUpgradeCost = NOVA_JORNADA.custoVida;

    spLevel = NOVA_JORNADA.nivelInicial;
    spMax = NOVA_JORNADA.staminaMaxima;
    spUpgradeCost = NOVA_JORNADA.custoStamina;

    souls = 0;
    if (typeof inventory !== "undefined" && Array.isArray(inventory)) {
        inventory.length = 0;
    }
    selectedHandItem = "espada";

    playerCanTakeDamage = true;
    playerCanAttack = true;
    playerIsAttacking = false;
    comboStep = 0;
    comboQueued = false;
    attackStartTime = 0;

    isDodging = false;
    dodgeCooldown = false;
    perfectDodgeWindowAtiva = false;
    counterAttackPronto = false;
    _counterAttackNextHit = false;
    counterAttackTargetEnemy = null;
    if (counterAttackExpiryTimer) {
        clearTimeout(counterAttackExpiryTimer);
        counterAttackExpiryTimer = null;
    }

    isDefending = false;
    isDefesaRelease = false;
    usingCruz = false;
    furyAtiva = false;
    jumpCount = 0;
    enemySpawnPoolRemaining = 0;

    if (typeof SaveManager !== "undefined") {
        SaveManager.estadoAtual = { openedChests: {}, deadEnemies: {}, checkpoint: null };
        SaveManager.estadoPendente = null;
        SaveManager.deletarAutosave();
    } else {
        localStorage.removeItem("atf_autosave");
    }

    if (window.loucuraSystem && typeof window.loucuraSystem.setValue === "function") {
        window.loucuraSystem.setBossFinalModeEnabled(false);
        window.loucuraSystem.setValue(0);
    }
}

function irParaProximaCena() {
    const params = new URLSearchParams(window.location.search);
    const slot = params.get("slot");
    const loadMode = params.get("load");
    const gameMode = params.get("mode");

    try {
        // Modo sobrevivência cooperativa: inicia direto na cena de co-op.
        // No celular o modo é ignorado e o jogo segue a jornada normal.
        if (gameMode === "survival") {
            const emMobile = typeof MobileSupport !== 'undefined' && MobileSupport.detectar && MobileSupport.detectar();
            if (!emMobile) {
                this.scene.stop("CenaLoading");
                this.scene.start("CoopSurvivalScene");
                return;
            }
        }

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
        // Nova jornada: zera progresso e atributos, mas preserva configuracoes
        // (atf_settings) e os slots de checkpoint existentes.
        resetarEstadoNovaJornada();
        this.scene.stop("CenaLoading");
        this.scene.start("CenaCutscene");
    } catch (erro) {
        console.error("Erro ao mudar de cena:", erro);
        this.scene.stop("CenaLoading");
        this.scene.start("CenaCutscene");
    }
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
        if (typeof AudioManager !== 'undefined' && AudioManager.registerPhaserSound) {
            AudioManager.registerPhaserSound(this.ventoAmbiente, 'sfx', 0.07);
        }
        this.ventoAmbiente.play();
    }

    let hudFrame = obterHudIframe();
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

    nuvens = criarNuvensComFallback(this, -100);

    // Fundos da cidade - usa utilitários compatíveis com Canvas/Samsung Internet
    mapaFundo = criarFundoTileSprite(this, "mapa_fundo", -50, fundoEscala, fundoEscala, 0x886644);
    mapaMeio = criarFundoImagem(this, "mapa_meio", -10, 0, -200, meioEscala, 0x886644);
    mapaMeio.setScrollFactor(1);
    mapaFrente = criarFundoTileSprite(this, "mapa_frente", 60, frenteEscala, frenteEscala, 0x664422);

    // ── Chão da Fase 1 ──────────────────────────────────────────
    // O fundo procedural do coop pertence apenas à CoopSurvivalScene.
    // A cidade usa as camadas de cidade_fundo/cidade_meio/cidade_frente.
    ground = this.add.rectangle(mapWorldWidth / 2, 680, mapWorldWidth, 80, 0xffffff, 0);
    this.physics.add.existing(ground, true);

    // Resize — usa a resolução lógica do jogo (sempre 1280x720 com FIT)
    this.scale.on("resize", function() {
        redimensionarTelaDoJogo(this, this.scale.width, this.scale.height);
    }, this);

    redimensionarTelaDoJogo(this, this.scale.width, this.scale.height);

    // ── Mundo físico ─────────────────────────────────────────
    this.physics.world.setBounds(0, 0, mapWorldWidth, mapWorldHeight);

// ── Player ───────────────────────────────────────────────
// Se existir um estado pendente (save carregado), nasce na posição salva

// ==================== INVENTÁRIO ====================
// Inicializa o gerenciador de inventário e a view HTML
if (typeof InventarioManager === 'undefined') {
    console.error("InventarioManager não carregado!");
} else {
    InventarioManager.carregar(); // Carrega dados salvos
    criarInventario(this); // Cria a view do inventário
}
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
    // Limites, follow, deadzone e enquadramento inicial centralizados.
    configurarCameraDeMundo(this, player, LARGURA_FASE1_VISUAL, mapWorldHeight, { arredondar: false });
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
    // Tab key para mostrar HUD temporariamente
    let tabKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.TAB);
    tabKey.on("down", () => {
        if (typeof window.__hudFadeManager !== 'undefined') {
            window.__hudFadeManager.onActivity();
        }
    });
    // Libera o F9 para o debug.js conseguir capturar
    this.input.keyboard.removeCapture(Phaser.Input.Keyboard.KeyCodes.F9);

    this.input.keyboard.on("keydown-F11", function (event) {
        event.preventDefault();
        try {
            SettingsManager.applyFullscreen(!SettingsManager.get('fullscreen'));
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

    itemPromptText = this.add.text(0, 0, prefixoPromptInteracao() + " Interagir", {
        fontSize: "18px",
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
        if (cenaJogo.jogadorMorto || gamePaused || inventoryOpen) return;
        if (pointer && pointer.wasTouch && typeof MobileSupport !== 'undefined' && MobileSupport.detectar && MobileSupport.detectar()) return;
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
    createSoulOrbTexture(this);

    if (typeof LightingSystem !== "undefined") {
        LightingSystem.init(this);
        registrarIluminacaoCena(this);
    }

    // Inicializa o sistema de FX
    if (typeof FXSystem !== 'undefined') {
        FXSystem.init(this);
        FXSystem.createDustAnimations(this);
    }

    SaveManager.aplicarEstadoPendente();

    // Espelha itens/almas do save para o InventarioManager e aplica bônus
    if (typeof sincronizarInventarioManager === "function") {
        sincronizarInventarioManager();
    }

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
            fontSize: "16px",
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
                    let hudFrame = obterHudIframe();
                    if (!hudFrame || !hudFrame.contentWindow) {
                        try {
                            window.setTimeout(() => {
                                let hf = obterHudIframe();
                                if (hf && hf.contentWindow && typeof hf.contentWindow.atualizarLoucura === "function") {
                                    hf.contentWindow.atualizarLoucura(percent);
                                }
                            }, 50);
                        } catch (e) {}
                        return;
                    }

                    if (typeof window.__hudValues !== 'undefined') {
                        window.__hudValues.atualizarLoucura(percent);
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
                            const sussurroBus = function () {
                                return (typeof AudioManager !== 'undefined') ? AudioManager.getHtmlVolume('sfx') : 1;
                            };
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
                                            try { a.volume = Math.max(0.0001, vol * sussurroBus()); } catch (e) {}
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
                                                    a.volume = Math.max(0.0001, vol * sussurroBus());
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

    textoTransicaoFase = this.add.text(0, 0, prefixoPromptInteracao() + "  Ir para igreja", {
        fontSize: "20px",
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



    this.jogoIniciado = true;
    // =========================================================================
}


//=========================
// roda 60fps, movimento, ia, controles
//=========================
function update() {
    atualizarFpsCounter();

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


    if (Phaser.Input.Keyboard.JustDown(escKey)) {
        togglePauseMenu();
    }

    if (gamePaused) {
        updatePauseMenuPosition(getCenaGameplayAtiva() || this);
        handlePauseInput(this);
        if (player && player.body) player.body.setVelocityX(0);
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

    if (Phaser.Input.Keyboard.JustDown(inventoryKey)) {
        if (inventoryOpen) {
            fecharInventario();
        } else {
            abrirInventario();
        }
    }

    if (!gamePaused) {
        updateEnemies();
        if (typeof updateSoulOrbs === 'function') {
            updateSoulOrbs(this, game.loop.delta);
        }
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
                if (typeof window.__hudValues !== 'undefined') {
                    window.__hudValues.atualizarLoucura(p);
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

    // ── FX de poeira ao correr ─────────────────────────────
    if (typeof FXSystem !== 'undefined' && canRun && estaAndandoNoChao) {
        FXSystem.updateDust(player, delta, true, true);
    }



    if (typeof update._lastHudStamina === 'undefined') update._lastHudStamina = -1;
    if (Math.round(stamina) !== update._lastHudStamina) {
        update._lastHudStamina = Math.round(stamina);
        if (typeof window.__hudValues !== 'undefined') {
            window.__hudValues.atualizarStamina(stamina);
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
        itemPromptText.setPosition(nearbyChest.x - 12, nearbyChest.y - 70);
        itemPromptText.setOrigin(0.5, 0.5);
        itemPromptText.setText(teclaPromptInteracao());
        itemPromptText.setVisible(true);
    } else if (nearbyCheckpoint) {
        itemPromptText.setPosition(
            nearbyCheckpoint.x,
            nearbyCheckpoint.y - 170
        );
        itemPromptText.setOrigin(0.5, 0.5);
        itemPromptText.setText(prefixoPromptInteracao() + " Salvar checkpoint");
        itemPromptText.setVisible(true);
    } else if (nearbyItem) {
        itemPromptText.setPosition(nearbyItem.x, nearbyItem.y - 70);
        itemPromptText.setOrigin(0.5, 0.5);
        itemPromptText.setText(prefixoPromptInteracao() + " Interagir");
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

    if (typeof LightingSystem !== "undefined") {
        LightingSystem.update(this, game.loop.delta);
    }

    let hudFrameInicial = obterHudIframe();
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

    if (typeof TextoGameplay !== "undefined" && typeof TextoGameplay.criarIndicadorBau === "function") {
        chest.indicadorBau = TextoGameplay.criarIndicadorBau(scene);
        TextoGameplay.atualizarIndicadorBau(chest.indicadorBau, chest.remainingOpens, chest.opensAfter, chest.x, chest.y - 50, true);
    } else {
        chest.counterText = scene.add.text(
            chest.x,
            chest.y - 70,
            "",
            {
                fontFamily: "Courier New",
                fontSize: "14px",
                fontStyle: "bold",
                fill: "#ffffff",
                stroke: "#000000",
                strokeThickness: 1,
                padding: { x: 4, y: 2 }
            }
        );
        chest.counterText.setOrigin(0.5);
        chest.counterText.setDepth(210);
    }

    return chest;
}

function interactWithChest(chest) {
    if (!chest || chest.opened || chest.isAnimating) {
        return;
    }

    chest.remainingOpens--;

    if (chest.remainingOpens > 0) {
        if (chest.indicadorBau && typeof TextoGameplay !== "undefined" && typeof TextoGameplay.atualizarIndicadorBau === "function") {
            TextoGameplay.atualizarIndicadorBau(chest.indicadorBau, chest.remainingOpens, chest.opensAfter, chest.x, chest.y - 50, true);
        }
        updateSelectedItemText("Selo rompido.");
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

    if (chest.indicadorBau && typeof TextoGameplay !== "undefined" && typeof TextoGameplay.atualizarIndicadorBau === "function") {
        TextoGameplay.atualizarIndicadorBau(chest.indicadorBau, 0, chest.opensAfter, chest.x, chest.y - 50, false);
    }
    if (chest.counterText) {
        chest.counterText.setText("Abrindo baú...");
    }

    chest.setTexture("bau_abrindo");
    chest.play("bau_abrindo_anim");

    chest.once("animationcomplete", function() {
        chest.isAnimating = false;

        if (chest.saveId) {
            SaveManager.marcarBauAberto(chest.saveId);
        }

        giveChestRewards(chest);
        SaveManager.salvarAuto();

        if (chest.indicadorBau && typeof TextoGameplay !== "undefined" && typeof TextoGameplay.destruirIndicadorBau === "function") {
            TextoGameplay.destruirIndicadorBau(chest.indicadorBau);
            chest.indicadorBau = null;
        }
        if (chest.counterText) {
            chest.counterText.destroy();
            chest.counterText = null;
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

    if (typeof spawnSoulOrbs === 'function' && chest && chest.x !== undefined) {
        spawnSoulOrbs(game.scene.getScene("CenaJogo"), chest.x, chest.y - 30, soulsGained);
    } else {
        adicionarAlmas(soulsGained);
    }

    let cruzGained = Phaser.Math.Between(0, rewards.maxCruz);
    let aguaGained = Phaser.Math.Between(0, rewards.maxAguaBenta);

    if (cruzGained > 0) {
        const antes = InventarioManager.quantidade("cruz");
        InventarioManager.adicionarItem("cruz", cruzGained);
        const add = InventarioManager.quantidade("cruz") - antes;
        for (let i = 0; i < add; i++) inventory.push("cruz");
    }
    if (aguaGained > 0) {
        const antes = InventarioManager.quantidade("agua_benta");
        InventarioManager.adicionarItem("agua_benta", aguaGained);
        const add = InventarioManager.quantidade("agua_benta") - antes;
        for (let i = 0; i < add; i++) inventory.push("agua_benta");
    }

    let partes = [soulsGained + (soulsGained === 1 ? " alma" : " almas")];
    if (cruzGained > 0) {
        partes.push(cruzGained + (cruzGained === 1 ? " cruz" : " cruzes"));
    }
    if (aguaGained > 0) {
        partes.push(aguaGained + (aguaGained === 1 ? " água benta" : " águas bentas"));
    }

    let mensagem = partes.join(" · ");
    updateSelectedItemText(mensagem);

    if (typeof TextoGameplay !== "undefined" && typeof TextoGameplay.mostrarToast === "function" && chest.scene) {
        TextoGameplay.mostrarToast(chest.scene, "Baú aberto", mensagem, 2300);
    }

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

    if (InventarioManager.adicionarItem(itemKey)) {
        inventory.push(itemKey);
        updateSelectedItemText("+" + ITEM_DATA[itemKey].name);

        if (typeof debugLog === "function") {
            debugLog("Item coletado: " + ITEM_DATA[itemKey].name);
        }

        item.destroy();
        nearbyItem = null;
    }
}

const HAND_SLOT_CELL = 64;
const HAND_SLOT_GAP = 8;
const HAND_SLOT_MARGIN = 18;
const HAND_SLOT_COUNT = 3;

function createHandHud(scene) {
    handHudContainer = scene.add.container(0, 0);
    handHudContainer.setScrollFactor(0);
    handHudContainer.setDepth(600);

    handHudSlots = {};

    createHandHudSlot(scene, "espada", 1, 0);
    createHandHudSlot(scene, "agua_benta", 2, 1);
    createHandHudSlot(scene, "cruz", 3, 2);

    const larguraTotalSlots = HAND_SLOT_COUNT * HAND_SLOT_CELL + (HAND_SLOT_COUNT - 1) * HAND_SLOT_GAP;

    handHudMessageText = scene.add.text(larguraTotalSlots / 2, -16, "", {
        fontSize: "13px",
        fill: "#e6d3a3",
        fontFamily: "Courier New",
        align: "center"
    }).setOrigin(0.5, 1);

    handHudContainer.add(handHudMessageText);

    // No celular os botoes 1/2/3 ja mostram os icones e o item em uso.
    if (jogoUsaControlesMobile()) handHudContainer.setVisible(false);

    updateHandHudPosition(scene.scale.width, scene.scale.height);
    updateSelectedItemText();
}

function updateHandHudPosition(largura, altura) {
    if (!handHudContainer) {
        return;
    }

    const total = HAND_SLOT_COUNT * HAND_SLOT_CELL + (HAND_SLOT_COUNT - 1) * HAND_SLOT_GAP;
    handHudContainer.setPosition(
        largura - total - HAND_SLOT_MARGIN,
        altura - HAND_SLOT_CELL - HAND_SLOT_MARGIN
    );
}

function createHandHudSlot(scene, itemKey, slotNumber, index) {
    let cell = scene.add.container(
        index * (HAND_SLOT_CELL + HAND_SLOT_GAP) + HAND_SLOT_CELL / 2,
        HAND_SLOT_CELL / 2
    );

    let box = scene.add.graphics();
    let icon = scene.add.graphics();

    let keyText = scene.add.text(-HAND_SLOT_CELL / 2 + 5, -HAND_SLOT_CELL / 2 + 3, String(slotNumber), {
        fontSize: "13px",
        fill: "#8a8a8a",
        fontFamily: "Courier New",
        fontStyle: "bold"
    });

    let countText = scene.add.text(HAND_SLOT_CELL / 2 - 5, HAND_SLOT_CELL / 2 - 4, "", {
        fontSize: "13px",
        fill: "#8a8a8a",
        fontFamily: "Courier New",
        fontStyle: "bold"
    }).setOrigin(1, 1);

    cell.add(box);
    cell.add(icon);
    cell.add(keyText);
    cell.add(countText);

    handHudContainer.add(cell);

    handHudSlots[itemKey] = {
        cell: cell,
        box: box,
        icon: icon,
        keyText: keyText,
        countText: countText,
        itemKey: itemKey,
        slotNumber: slotNumber
    };
}

function getInventoryCount(itemKey) {
    const doManager = InventarioManager.quantidade(itemKey);
    if (doManager > 0) return doManager;
    if (!Array.isArray(inventory)) return 0;
    return inventory.filter((item) => item === itemKey).length;
}

function updateSelectedItemText(extraMessage = "") {
    if (!handHudContainer) {
        return;
    }

    updateHandHudSlot("espada");
    updateHandHudSlot("agua_benta");
    updateHandHudSlot("cruz");

    if (jogoUsaControlesMobile() && typeof MobileSupport.atualizarItemSelecionado === "function") {
        const dadosItem = ITEM_DATA[selectedHandItem];
        MobileSupport.atualizarItemSelecionado(selectedHandItem, dadosItem ? dadosItem.name : "");
    }

    let msg = extraMessage;
    if (!msg && ITEM_DATA[selectedHandItem]) {
        msg = ITEM_DATA[selectedHandItem].name.toUpperCase();
    }
    if (handHudMessageText) {
        handHudMessageText.setText(msg || "");
    }
}

function updateHandHudSlot(itemKey) {
    let slot = handHudSlots[itemKey];

    if (!slot) {
        return;
    }

    let isSelected = selectedHandItem === itemKey;
    let count = getInventoryCount(itemKey);
    let hasItem = itemKey === "espada" || count > 0;
    let size = isSelected ? 54 : 40;
    let half = size / 2;

    slot.box.clear();

    // Fundo translúcido
    slot.box.fillStyle(0x000000, isSelected ? 0.45 : 0.30);
    slot.box.fillRect(-half, -half, size, size);

    // Borda pixel
    slot.box.lineStyle(isSelected ? 2 : 1, isSelected ? 0xc89733 : 0x444444, 1);
    slot.box.strokeRect(-half, -half, size, size);

    if (isSelected) {
        slot.box.fillStyle(0xc89733, 0.9);
        slot.box.fillRect(-half, -half, size, 2);
    }

    // Ícone
    slot.icon.clear();
    drawItemIcon(slot.icon, itemKey, hasItem, size);

    // Número da tecla
    slot.keyText.setText(String(slot.slotNumber));
    slot.keyText.setColor(isSelected ? "#ffe6a3" : "#8a8a8a");
    slot.keyText.setPosition(-half + 5, -half + 3);

    // Contagem
    slot.countText.setText(count > 1 ? ("x" + count) : "");
    slot.countText.setColor(isSelected ? "#ffe6a3" : "#8a8a8a");
    slot.countText.setPosition(half - 5, half - 4);

    slot.cell.setAlpha(hasItem ? 1 : 0.35);
}

function drawItemIcon(g, itemKey, hasItem, size) {
    const alpha = hasItem ? 1 : 0.55;
    const s = size * 0.40;

    if (itemKey === "espada") {
        // Lâmina
        g.fillStyle(0xd8d8d8, alpha);
        g.fillRect(-2, -s, 4, s * 1.35);
        // Guarda
        g.fillStyle(0xc89733, alpha);
        g.fillRect(-s * 0.55, s * 0.3, s * 1.1, 3);
        // Cabo
        g.fillStyle(0x8a5a2b, alpha);
        g.fillRect(-2, s * 0.42, 4, s * 0.55);
    } else if (itemKey === "agua_benta") {
        // Frasco
        g.fillStyle(0x3a8fd0, alpha);
        g.fillRect(-s * 0.35, -s * 0.55, s * 0.7, s * 1.3);
        // Tampa
        g.fillStyle(0xbfe3ff, alpha);
        g.fillRect(-s * 0.18, -s * 0.8, s * 0.36, s * 0.25);
        // Brilho
        g.fillStyle(0xffffff, alpha * 0.5);
        g.fillRect(-s * 0.22, -s * 0.35, 2, s * 0.7);
    } else if (itemKey === "cruz") {
        g.fillStyle(0xd8b45a, alpha);
        g.fillRect(-s * 0.12, -s * 0.8, s * 0.24, s * 1.6);
        g.fillRect(-s * 0.5, -s * 0.18, s * 1.0, s * 0.24);
    }
}

function hasInventoryItem(itemKey) {
    if (InventarioManager.temItem(itemKey)) return true;
    return Array.isArray(inventory) && inventory.includes(itemKey);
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
    const removeuManager = InventarioManager.removerItem(itemKey);
    let removeuArray = false;
    if (Array.isArray(inventory)) {
        const idx = inventory.indexOf(itemKey);
        if (idx !== -1) {
            inventory.splice(idx, 1);
            removeuArray = true;
        }
    }
    if (removeuManager || removeuArray) {
        updateSelectedItemText();
        if (selectedHandItem === itemKey && !hasInventoryItem(itemKey)) {
            selectedHandItem = "espada";
        }
        updateSelectedItemText();
        return true;
    }
    return false;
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

    playerHealth = playerMaxHealth;

    if (typeof window.__hudValues !== 'undefined') {
        window.__hudValues.atualizarVida(playerHealth);
    }

    // Efeito de luz da cruz: fade in/out
    usingCruz = true;
    const scene = getCenaGameplayAtiva();
    if (scene) {
        scene.time.delayedCall(400, () => {
            usingCruz = false;
        });
    }

    removeInventoryItem("cruz");
}

function registrarIluminacaoCena(scene) {
    if (typeof LightingSystem === "undefined") return;

    LightingSystem.addSource({
        id: "player_rig",
        getItems: function() {
            return LightingSystem.computePlayerLights({
                x: player ? player.x : 0,
                y: player ? player.y : 0,
                direction: playerDirection,
                comboStep: comboStep,
                attacking: playerIsAttacking,
                defending: isDefending,
                defendingRelease: isDefesaRelease,
                jumpCount: jumpCount,
                onGround: !!(player && player.body && player.body.blocked.down),
                attackStartTime: attackStartTime,
                usingCruz: usingCruz,
                time: game && game.loop ? game.loop.now : Date.now()
            });
        }
    });

    LightingSystem.addSource({
        id: "soul_orbs",
        color: LightingSystem.config.soulColor,
        radius: LightingSystem.config.soulRadius,
        intensity: LightingSystem.config.soulIntensity,
        flicker: 0.08,
        maxItems: LightingSystem.config.maxItemsPerSource,
        getItems: function() {
            return (typeof _soulOrbs !== "undefined" && Array.isArray(_soulOrbs)) ? _soulOrbs : [];
        }
    });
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
    // No celular a vinheta escura demais altera a paleta em telas com outro gamut.
    vignetteOverlay.setAlpha(jogoUsaControlesMobile() ? 0.22 : 0.45);
    vignetteOverlay.setDisplaySize(width, height);
}

function resizeVignette(width, height) {
    if (!vignetteOverlay) {
        return;
    }

    vignetteOverlay.setPosition(width / 2, height / 2);
    vignetteOverlay.setDisplaySize(width, height);

    // Post-processing em câmera é a causa de tela preta em GPUs mobile antigas.
    // No celular a vinheta em textura já basta; não aplicar shader na câmera.
    if (jogoUsaControlesMobile()) return;

    try {
        if (game && game.renderer && game.renderer.type === Phaser.WEBGL && game.cameras && game.cameras.main) {
            if (!game.cameras.main.getPostPipeline('EdgeGaussianBlur')) {
                if (game.renderer.pipelines.has('EdgeGaussianBlur')) {
                    game.cameras.main.setPostPipeline('EdgeGaussianBlur');
                }
            }
            var p = game.cameras.main.getPostPipeline('EdgeGaussianBlur');
            if (p && typeof p.onPreRender === 'function') {
                try { p.onPreRender(); } catch (e) {}
            }
        }
    } catch (e) {}
}

function criarFilmGrain(scene) {
    // Grão aleatório pesa na GPU mobile e muda a percepção das cores entre aparelhos.
    if (jogoUsaControlesMobile()) {
        filmGrainOverlay = null;
        return;
    }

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
    if (jogoUsaControlesMobile()) return;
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
// Câmera de mundo
// Limites menores que a viewport fazem o Phaser clampar o scrollY e deixar
// a câmera "no céu" ao entrar na cena. A altura útil é sempre a maior entre
// o mundo e a viewport lógica (1280x720 com Scale.FIT).
//=========================
const ALTURA_LOGICA_JOGO = 720;
const LARGURA_FASE1_VISUAL = 8300;

function configurarLimitesCamera(camera, larguraMundo, alturaMundo) {
    if (!camera) return null;
    const altura = Math.max(Number(alturaMundo) || 0, Number(camera.height) || ALTURA_LOGICA_JOGO);
    if (typeof camera.setBounds === "function") camera.setBounds(0, 0, larguraMundo, altura);
    return altura;
}

function configurarCameraDeMundo(cena, alvo, larguraMundo, alturaMundo, opcoes = {}) {
    const cam = cena && cena.cameras && cena.cameras.main;
    if (!cam || !alvo) return null;

    const altura = configurarLimitesCamera(cam, larguraMundo, alturaMundo);
    if (typeof cam.startFollow === "function") cam.startFollow(alvo, !!opcoes.arredondar, 1, 1);
    if (typeof cam.setDeadzone === "function") cam.setDeadzone(300, 200);
    cam.roundPixels = true;
    if (cam.followOffset && typeof cam.followOffset.set === "function") cam.followOffset.set(-50, 0);
    // Garante o enquadramento no frame de entrada, antes do primeiro update.
    if (typeof cam.centerOn === "function") cam.centerOn(alvo.x, alvo.y);
    return altura;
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

    cameraMaxX = LARGURA_FASE1_VISUAL;
    scene.cameras.main.setViewport(0, 0, larguraFinal, alturaFinal);
    configurarLimitesCamera(scene.cameras.main, cameraMaxX, mapWorldHeight);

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

function jogoUsaControlesMobile() {
    return typeof MobileSupport !== "undefined" && MobileSupport &&
        typeof MobileSupport.detectar === "function" && !!MobileSupport.detectar();
}

function isSamsungInternet() {
    return typeof navigator !== "undefined" &&
        navigator.userAgent && /SamsungBrowser/i.test(navigator.userAgent);
}

function isProblematicRenderer(scene) {
    // Detecta Samsung Internet OU Canvas renderer (Phaser.AUTO pode cair em Canvas)
    const samsung = isSamsungInternet();
    const canvasRenderer = scene && scene.renderer && 
        typeof Phaser !== "undefined" && Phaser.CANVAS !== undefined &&
        scene.renderer.type === Phaser.CANVAS;
    // Também verifica o game global se scene não tem renderer
    const gameCanvasRenderer = !scene && typeof game !== "undefined" && game && game.renderer &&
        typeof Phaser !== "undefined" && Phaser.CANVAS !== undefined &&
        game.renderer.type === Phaser.CANVAS;
    return samsung || canvasRenderer || gameCanvasRenderer;
}

function criarFundoTileSprite(scene, key, depth, scaleX, scaleY, tintColor) {
    // Cria tileSprite compatível com ambos renderers
    // No Samsung Internet/Canvas: NÃO usa setTint (causa render preto)
    const problematic = isProblematicRenderer(scene);
    try {
        const ts = scene.add.tileSprite(0, 0, scene.scale.width, scene.scale.height, key);
        ts.setOrigin(0, 0).setScrollFactor(0).setDepth(depth);
        if (scaleX || scaleY) ts.setTileScale(scaleX || 1, scaleY || 1);
        if (!problematic && tintColor !== undefined) ts.setTint(tintColor);
        return ts;
    } catch (e) {
        // Fallback: retângulo colorido simples
        const g = scene.add.graphics({ x: 0, y: 0 });
        g.setDepth(depth);
        g.setScrollFactor(0);
        const color = problematic ? (tintColor || 0x332211) : 0x332211;
        g.fillStyle(color, 1);
        g.fillRect(0, 0, scene.scale.width, scene.scale.height);
        return g;
    }
}

function criarFundoImagem(scene, key, depth, x, y, scale, tintColor) {
    // Cria imagem compatível com ambos renderers
    const problematic = isProblematicRenderer(scene);
    try {
        const img = scene.add.image(x, y, key);
        img.setOrigin(0, 0).setDepth(depth);
        if (scale) img.setScale(scale);
        if (!problematic && tintColor !== undefined) img.setTint(tintColor);
        return img;
    } catch (e) {
        // Fallback: retângulo colorido
        const g = scene.add.graphics({ x: 0, y: 0 });
        g.setDepth(depth);
        g.setScrollFactor(0);
        const color = problematic ? (tintColor || 0x332211) : 0x332211;
        g.fillStyle(color, 1);
        g.fillRect(0, 0, scene.scale.width, scene.scale.height);
        return g;
    }
}

function criarCenarioCidade(scene, depth, tintColor) {
    // Cria cenário de cidade simples (Graphics) para renderizadores problemáticos
    const problematic = isProblematicRenderer(scene);
    const W = scene.scale.width;
    const H = scene.scale.height;
    const g = scene.add.graphics({ x: 0, y: 0 });
    g.setDepth(depth);
    g.setScrollFactor(0);
    
    if (problematic) {
        // Céu gradiente
        const gradient = [
            { color: 0x1a1020, alpha: 1 },
            { color: 0x2d1b3d, alpha: 1 },
            { color: 0x4a2c5a, alpha: 1 },
            { color: 0x6b3f6b, alpha: 1 },
        ];
        const steps = 60;
        for (let i = 0; i < steps; i++) {
            const t = i / (steps - 1);
            const idx = t * (gradient.length - 1);
            const i0 = Math.floor(idx);
            const i1 = Math.min(i0 + 1, gradient.length - 1);
            const localT = idx - i0;
            const c0 = gradient[i0].color;
            const c1 = gradient[i1].color;
            const r = ((c0 >> 16) & 0xff) + (((c1 >> 16) & 0xff) - ((c0 >> 16) & 0xff)) * localT;
            const g_ = ((c0 >> 8) & 0xff) + (((c1 >> 8) & 0xff) - ((c0 >> 8) & 0xff)) * localT;
            const b = (c0 & 0xff) + (((c1 & 0xff) - (c0 & 0xff)) * localT);
            const color = (Math.round(r) << 16) | (Math.round(g_) << 8) | Math.round(b);
            const y = (H / steps) * i;
            const h = H / steps + 1;
            g.fillStyle(color, 1);
            g.fillRect(0, y, W, h);
        }
        // Silhueta de prédios simples no horizonte
        g.fillStyle(0x0a0810, 1);
        for (let i = 0; i < 12; i++) {
            const bx = (W / 12) * i + Math.random() * 20;
            const bw = 60 + Math.random() * 80;
            const bh = 150 + Math.random() * 200;
            const by = H - bh;
            g.fillRect(bx, by, bw, bh);
        }
    } else {
        // No WebGL normal, usa cor sólida base (o tileSprite por cima dará o detalhe)
        g.fillStyle(tintColor || 0x332211, 1);
        g.fillRect(0, 0, W, H);
    }
    return g;
}

function criarCeuFallback(scene, depth) {
    // Céu gradiente simples como fallback para Samsung Internet e falhas de textura
    const W = scene.scale.width;
    const H = scene.scale.height;
    const graphics = scene.add.graphics({ x: 0, y: 0 });
    graphics.setDepth(depth);
    graphics.setScrollFactor(0);
    // Gradiente do topo (escuro) para o horizonte (mais claro/avermelhado)
    const gradient = [
        { color: 0x1a1020, alpha: 1 },   // Topo - noite profunda
        { color: 0x2d1b3d, alpha: 1 },   // Meio superior
        { color: 0x4a2c5a, alpha: 1 },   // Meio
        { color: 0x6b3f6b, alpha: 1 },   // Horizonte - avermelhado sutil
    ];
    const steps = 60;
    for (let i = 0; i < steps; i++) {
        const t = i / (steps - 1);
        const idx = t * (gradient.length - 1);
        const i0 = Math.floor(idx);
        const i1 = Math.min(i0 + 1, gradient.length - 1);
        const localT = idx - i0;
        const c0 = gradient[i0].color;
        const c1 = gradient[i1].color;
        const r = ((c0 >> 16) & 0xff) + (((c1 >> 16) & 0xff) - ((c0 >> 16) & 0xff)) * localT;
        const g = ((c0 >> 8) & 0xff) + (((c1 >> 8) & 0xff) - ((c0 >> 8) & 0xff)) * localT;
        const b = (c0 & 0xff) + (((c1 & 0xff) - (c0 & 0xff)) * localT);
        const color = (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(b);
        const y = (H / steps) * i;
        const h = H / steps + 1;
        graphics.fillStyle(color, 1);
        graphics.fillRect(0, y, W, h);
    }
    return graphics;
}

function criarNuvensComFallback(scene, depth) {
    // Tenta usar textura de nuvens; se falhar ou for Samsung Internet, usa fallback
    const useFallback = isSamsungInternet() || !scene.textures.exists("nuvens");
    
    if (useFallback) {
        return criarCeuFallback(scene, depth);
    }
    
    try {
        const nuvens = scene.add.tileSprite(0, 0, scene.scale.width, scene.scale.height, "nuvens");
        nuvens.setOrigin(0, 0).setScrollFactor(0).setDepth(depth);
        nuvens.setTileScale(1.8, 1.8);
        // Sem tint no Samsung Internet - pode causar renderização preta
        if (!isSamsungInternet()) {
            nuvens.setTint(0xaa8866);
        }
        return nuvens;
    } catch (e) {
        // Falha ao criar tileSprite (textura corrompida, etc.) -> fallback
        return criarCeuFallback(scene, depth);
    }
}

function pauseMenuUsaToque() {
    return jogoUsaControlesMobile();
}

// Area invisível de toque: o texto sozinho tem hitbox pequena demais no celular.
function criarAreaCliquePause(scene, x, y, largura, altura, aoClicar, aoEntrar, aoSair) {
    // Phaser aplica o scroll da câmera no hit test dos filhos do container.
    // Sem scrollFactor 0 aqui, os botões ficam deslocados quando a câmera anda.
    const area = scene.add.rectangle(x, y, largura, altura, 0xc89733, 0.001)
        .setInteractive({ useHandCursor: true })
        .setScrollFactor(0);
    if (aoEntrar) area.on("pointerover", aoEntrar);
    if (aoSair) area.on("pointerout", aoSair);
    if (aoClicar) area.on("pointerdown", aoClicar);
    return area;
}

// Cria o menu de pausa, mas deixa ele invisível no começo.
function createPauseMenu(scene) {
    const mobile = pauseMenuUsaToque();
    const W = mobile ? 420 : 300;
    const H = mobile ? 300 : 240;
    const fonteOpcao = mobile ? 22 : 17;
    const passoOpcao = mobile ? 62 : 44;
    const yOpcao = mobile ? -52 : -42;
    const alturaArea = mobile ? 56 : 34;
    const larguraArea = W - (mobile ? 36 : 30);

    pauseMenu = scene.add.container(0, 0);
    pauseMenu.setDepth(1000);
    pauseMenu.setScrollFactor(0);
    pauseMenu.setVisible(false);

    pauseMenu._scene = scene;
    pauseMenu._configOpen = false;
    pauseMenu._configEls = [];
    pauseMenu._mobile = mobile;
    pauseMenu._largura = W;
    pauseMenu._fonteOpcao = fonteOpcao;
    pauseMenu._passoOpcao = passoOpcao;
    pauseMenu._yOpcao = yOpcao;
    pauseMenu._cursorX = mobile ? -170 : -110;
    pauseMenu._opcaoHits = [];

    updatePauseMenuPosition(scene);

    const bg = scene.add.graphics();
    bg.fillStyle(0x0a0a0a, 0.92);
    bg.fillRect(-W / 2, -H / 2, W, H);
    bg.lineStyle(2, 0xc89733, 1);
    bg.strokeRect(-W / 2, -H / 2, W, H);
    bg.lineStyle(1, 0x2a2a2a, 1);
    bg.strokeRect(-W / 2 + 4, -H / 2 + 4, W - 8, H - 8);
    pauseMenu.add(bg);
    pauseMenu._bg = bg;

    const title = scene.add.text(0, -H / 2 + (mobile ? 30 : 22), "PAUSADO", {
        fontFamily: "Courier New",
        fontSize: (mobile ? 28 : 22) + "px",
        fill: "#c89733",
        fontStyle: "bold"
    }).setOrigin(0.5);
    pauseMenu.add(title);
    pauseMenu._title = title;

    const opcoes = [
        { label: "CONTINUAR", action: function () { closePauseMenu(); } },
        { label: "CONFIGURAÇÕES", action: function () { openPauseConfig(scene); } },
        { label: "MENU PRINCIPAL", action: function () {
            const cena = getCenaGameplayAtiva();
            if (cena && cena.physics) cena.physics.resume();
            const cam = cena ? cena.cameras.main : null;
            if (cam) {
                cam.fadeOut(400, 0, 0, 0);
                cam.once('camerafadeoutcomplete', function () {
                    window.location.href = "Pg_inicial.html";
                });
            } else {
                window.location.href = "Pg_inicial.html";
            }
        } }
    ];

    pauseMenu._options = opcoes;
    pauseMenu._optionTexts = [];
    pauseMenu._selectedIndex = 0;

    opcoes.forEach(function (opcao, indice) {
        const y = yOpcao + indice * passoOpcao;
        const texto = scene.add.text(0, y, opcao.label, {
            fontFamily: "Courier New",
            fontSize: fonteOpcao + "px",
            fill: "#999999",
            fontStyle: "bold"
        }).setOrigin(0.5);

        const area = criarAreaCliquePause(
            scene,
            0,
            y,
            larguraArea,
            alturaArea,
            function () { opcao.action(); },
            function () {
                pauseMenu._selectedIndex = indice;
                atualizarSelecaoPause();
            },
            function () {
                if (!pauseMenu._configOpen) texto.setColor("#999999");
            }
        );

        pauseMenu.add(area);
        pauseMenu.add(texto);
        pauseMenu._optionTexts.push(texto);
        pauseMenu._opcaoHits.push(area);
    });

    const cursor = scene.add.text(mobile ? -170 : -110, yOpcao, ">", {
        fontFamily: "Courier New",
        fontSize: fonteOpcao + "px",
        fill: "#c89733",
        fontStyle: "bold"
    }).setOrigin(0.5);
    pauseMenu.add(cursor);
    pauseMenu._cursor = cursor;

    pauseMenu._upKey = scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.UP);
    pauseMenu._downKey = scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.DOWN);
    pauseMenu._leftKey = scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.LEFT);
    pauseMenu._rightKey = scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT);
    pauseMenu._wKey = scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W);
    pauseMenu._sKey = scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S);
    pauseMenu._aKey = scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A);
    pauseMenu._dKey = scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D);
    pauseMenu._enterKey = scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER);
    pauseMenu._configItems = [];
    pauseMenu._configIndex = 0;

    atualizarSelecaoPause();
}

function atualizarSelecaoPause() {
    if (!pauseMenu) return;

    const indice = pauseMenu._selectedIndex || 0;

    if (pauseMenu._cursor) {
        pauseMenu._cursor.setPosition(
            pauseMenu._cursorX !== undefined ? pauseMenu._cursorX : -110,
            (pauseMenu._yOpcao !== undefined ? pauseMenu._yOpcao : -42) +
                indice * (pauseMenu._passoOpcao !== undefined ? pauseMenu._passoOpcao : 44)
        );
    }

    (pauseMenu._optionTexts || []).forEach(function (texto, i) {
        texto.setColor(i === indice ? "#ffe6a3" : "#999999");
    });
}

function handlePauseInput(scene) {
    if (!pauseMenu || !pauseMenu.visible) return;

    if (pauseMenu._configOpen) {
        handlePauseConfigInput();
        return;
    }

    const total = pauseMenu._options.length;
    let indice = pauseMenu._selectedIndex || 0;
    let mudou = false;

    if (Phaser.Input.Keyboard.JustDown(pauseMenu._upKey) || Phaser.Input.Keyboard.JustDown(pauseMenu._wKey)) {
        indice = (indice + total - 1) % total;
        mudou = true;
    }
    if (Phaser.Input.Keyboard.JustDown(pauseMenu._downKey) || Phaser.Input.Keyboard.JustDown(pauseMenu._sKey)) {
        indice = (indice + 1) % total;
        mudou = true;
    }

    if (mudou) {
        pauseMenu._selectedIndex = indice;
        atualizarSelecaoPause();
    }

    if (Phaser.Input.Keyboard.JustDown(pauseMenu._enterKey)) {
        const opcao = pauseMenu._options[pauseMenu._selectedIndex];
        if (opcao && typeof opcao.action === 'function') {
            opcao.action();
        }
    }
}

function updatePauseMenuPosition(scene) {
    if (!scene || !scene.sys || !scene.sys.isActive()) {
        return;
    }
    if (!pauseMenu) {
        return;
    }
    pauseMenu.setPosition(
        (scene.cameras.main.x || 0) + scene.cameras.main.width / 2,
        (scene.cameras.main.y || 0) + scene.cameras.main.height / 2
    );
}

function togglePauseMenu() {
    if (gamePaused) {
        if (pauseMenu && pauseMenu._configOpen) {
            closePauseConfig();
            return;
        }
        closePauseMenu();
        return;
    }

    const cenaGameplay = getCenaGameplayAtiva();
    if (!cenaGameplay || cenaGameplay.jogadorMorto) {
        return;
    }
    openPauseMenu();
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
    const scene = getCenaGameplayAtiva();

    if (!scene || !scene.physics || !pauseMenu) {
        return;
    }

    gamePaused = true;

    if (pauseMenu._configOpen) {
        closePauseConfig();
    }

    pauseMenu._selectedIndex = 0;
    atualizarSelecaoPause();

    updatePauseMenuPosition(scene);
    pauseMenu.setVisible(true);
    pauseMenu.setDepth(1000);

    if (typeof MobileSupport !== 'undefined' && MobileSupport.setVisivel) {
        MobileSupport.setVisivel(false);
    }

    scene.physics.pause();
}

function closePauseMenu() {
    gamePaused = false;

    if (pauseMenu) {
        if (pauseMenu._configOpen) {
            closePauseConfig();
        }
        pauseMenu.setVisible(false);
    }

    const scene = getCenaGameplayAtiva();
    if (scene && scene.physics) {
        scene.physics.resume();
    }

    if (typeof MobileSupport !== 'undefined' && MobileSupport.setVisivel) {
        const cenaAtiva = scene || getCenaGameplayAtiva();
        const cenaKey = cenaAtiva && cenaAtiva.sys && cenaAtiva.sys.settings ? cenaAtiva.sys.settings.key : null;
        MobileSupport.setVisivel(!!(cenaKey && MobileSupport.cenaUsaControles(cenaKey)));
    }
}

function openPauseConfig(scene) {
    if (!pauseMenu || pauseMenu._configOpen) return;

    pauseMenu._configOpen = true;
    pauseMenu._selectedIndex = 0;
    pauseMenu._configIndex = 0;

    pauseMenu._optionTexts.forEach(function (texto) { texto.setVisible(false); });
    setPauseOptionsInteractive(false);
    pauseMenu._cursor.setVisible(false);
    pauseMenu._title.setVisible(false);

    pauseMenu._configEls = [];
    pauseMenu._configItems = [];

    function adicionar(obj) {
        pauseMenu.add(obj);
        pauseMenu._configEls.push(obj);
        return obj;
    }

    function registrarItem(labelObj, opts) {
        const options = opts || {};
        const item = {
            label: labelObj,
            activate: options.activate || null,
            adjust: options.adjust || null,
            refresh: options.refresh || null,
            baseColor: options.baseColor || '#cccccc'
        };
        pauseMenu._configItems.push(item);
        return item;
    }

    const mobile = pauseMenuUsaToque();
    const W = 300;
    const H = mobile ? 560 : 520;
    const fonteConfig = mobile ? 17 : 15;
    const alturaHit = mobile ? 42 : 26;
    const alturaHitTexto = mobile ? 52 : 34;
    pauseMenu._largura = W;
    desenharPauseBg(H);

    // Titulo e fechamento rapido (o botao X funciona com toque).
    const botaoFecharX = W / 2 - 22;
    const botaoFecharY = -H / 2 + 24;
    adicionar(criarAreaCliquePause(
        scene, botaoFecharX, botaoFecharY,
        mobile ? 56 : 40, mobile ? 56 : 40,
        closePauseConfig
    ));
    adicionar(scene.add.text(botaoFecharX, botaoFecharY, "X", {
        fontFamily: "Courier New", fontSize: (mobile ? 22 : 18) + "px", fill: "#c89733", fontStyle: "bold"
    }).setOrigin(0.5));

    adicionar(scene.add.text(0, -H / 2 + 22, "CONFIGURAÇÕES", {
        fontFamily: "Courier New", fontSize: (mobile ? 23 : 20) + "px", fill: "#c89733", fontStyle: "bold"
    }).setOrigin(0.5));

    // Seção VÍDEO
    adicionar(scene.add.text(0, -H / 2 + 55, "VÍDEO", {
        fontFamily: "Courier New", fontSize: "14px", fill: "#c89733", fontStyle: "bold"
    }).setOrigin(0.5));

    let yPos = -H / 2 + 75;

    // Helper: cria toggle (label + caixa com LIGADO/DESLIGADO)
    function desenharToggle(box, y, ativo) {
        const altura = mobile ? 22 : 16;
        box.clear();
        box.fillStyle(0x1a1a1a, 1);
        box.fillRect(W / 2 - 72, y - altura / 2, 48, altura);
        box.lineStyle(1, ativo ? 0x4a7a4a : 0x333333, 1);
        box.strokeRect(W / 2 - 72, y - altura / 2, 48, altura);
        if (ativo) {
            box.fillStyle(0xc89733, 1);
            box.fillRect(W / 2 - 70, y - altura / 2 + 2, 22, altura - 4);
        }
    }

    function criarToggle(label, y, getter, setter) {
        const labelObj = adicionar(scene.add.text(-W / 2 + 24, y, label, {
            fontFamily: "Courier New", fontSize: fonteConfig + "px", fill: "#cccccc"
        }).setOrigin(0, 0.5));

        const valueText = adicionar(scene.add.text(W / 2 - 24, y, getter() ? "LIGADO" : "DESLIGADO", {
            fontFamily: "Courier New", fontSize: fonteConfig + "px", fill: "#c89733", fontStyle: "bold"
        }).setOrigin(1, 0.5));

        const box = adicionar(scene.add.graphics());
        desenharToggle(box, y, getter());

        function aplicar(novo) {
            setter(novo);
            valueText.setText(novo ? "LIGADO" : "DESLIGADO");
            desenharToggle(box, y, novo);
        }

        function alternar() { aplicar(!getter()); }

        const hit = adicionar(criarAreaCliquePause(
            scene, W / 2 - 48, y, mobile ? 120 : 90, alturaHit,
            alternar,
            function () { desenharToggle(box, y, true); },
            function () { desenharToggle(box, y, getter()); }
        ));

        return registrarItem(labelObj, {
            activate: alternar,
            refresh: function () {
                valueText.setText(getter() ? "LIGADO" : "DESLIGADO");
                desenharToggle(box, y, getter());
            }
        });
    }

    // Tela cheia
    criarToggle("TELA CHEIA", yPos,
        () => SettingsManager.get('fullscreen'),
        (v) => SettingsManager.applyFullscreen(v),
        function(box, y, ativo) {
            box.clear();
            box.fillStyle(0x1a1a1a, 1);
            box.fillRect(W / 2 - 72, y - 8, 48, 16);
            box.lineStyle(1, ativo ? 0x4a7a4a : 0x333333, 1);
            box.strokeRect(W / 2 - 72, y - 8, 48, 16);
            if (ativo) {
                box.fillStyle(0xc89733, 1);
                box.fillRect(W / 2 - 70, y - 6, 22, 12);
            }
        }
    );

    // Brilho (slider)
    yPos += 35;
    const brightLabel = adicionar(scene.add.text(-W / 2 + 24, yPos, "BRILHO", {
        fontFamily: "Courier New", fontSize: fonteConfig + "px", fill: "#cccccc"
    }).setOrigin(0, 0.5));

    const brightValue = adicionar(scene.add.text(W / 2 - 24, yPos, Math.round(SettingsManager.get('brightness') * 100) + "%", {
        fontFamily: "Courier New", fontSize: fonteConfig + "px", fill: "#c89733", fontStyle: "bold"
    }).setOrigin(1, 0.5));

    const brightBg = adicionar(scene.add.graphics());
    const brightBarX = -W / 2 + 24;
    const brightBarW = 170;
    const brightBarY = yPos + 8;
    brightBg.fillStyle(0x1a1a1a, 1);
    brightBg.fillRect(brightBarX, brightBarY, brightBarW, 8);
    brightBg.lineStyle(1, 0x333333, 1);
    brightBg.strokeRect(brightBarX, brightBarY, brightBarW, 8);

    const brightFill = adicionar(scene.add.graphics());
    function desenharBrilho(brightness) {
        const p = Phaser.Math.Clamp((brightness - 0.3) / 1.2, 0, 1);
        brightFill.clear();
        brightFill.fillStyle(0xc89733, 1);
        brightFill.fillRect(brightBarX + 1, brightBarY + 1, Math.floor((brightBarW - 2) * p), 6);
        brightValue.setText(Math.round(brightness * 100) + "%");
    }
    desenharBrilho(SettingsManager.get('brightness'));

    function setBrilho(brightness) {
        SettingsManager.setBrightness(brightness);
        desenharBrilho(SettingsManager.get('brightness'));
    }

    function atualizarBrilho(pointer) {
        const localX = pointer.x - pauseMenu.x - brightBarX;
        const pct = Phaser.Math.Clamp(localX / brightBarW, 0, 1);
        setBrilho(0.3 + pct * 1.2);
    }
    const brightHit = adicionar(criarAreaCliquePause(
        scene, brightBarX + brightBarW / 2, brightBarY + 4,
        brightBarW + (mobile ? 30 : 10), alturaHit,
        function (pointer) { atualizarBrilho(pointer); },
        function () { brightBg.lineStyle(2, 0x555555, 1); brightBg.strokeRect(brightBarX, brightBarY, brightBarW, 8); },
        function () { brightBg.lineStyle(1, 0x333333, 1); brightBg.strokeRect(brightBarX, brightBarY, brightBarW, 8); }
    ));
    brightHit.on('pointermove', function (pointer) { if (pointer.isDown) atualizarBrilho(pointer); });

    registrarItem(brightLabel, {
        adjust: function (dir) { setBrilho(SettingsManager.get('brightness') + dir * 0.05); },
        refresh: function () { desenharBrilho(SettingsManager.get('brightness')); }
    });

    // Mostrar FPS
    yPos += 45;
    criarToggle("MOSTRAR FPS", yPos,
        () => SettingsManager.get('showFps'),
        (v) => SettingsManager.applyShowFps(v),
        function(box, y, ativo) {
            box.clear();
            box.fillStyle(0x1a1a1a, 1);
            box.fillRect(W / 2 - 72, y - 8, 48, 16);
            box.lineStyle(1, ativo ? 0x4a7a4a : 0x333333, 1);
            box.strokeRect(W / 2 - 72, y - 8, 48, 16);
            if (ativo) {
                box.fillStyle(0xc89733, 1);
                box.fillRect(W / 2 - 70, y - 6, 22, 12);
            }
        }
    );

    // Seção ÁUDIO
    yPos += 40;
    adicionar(scene.add.text(0, yPos, "ÁUDIO", {
        fontFamily: "Courier New", fontSize: "14px", fill: "#c89733", fontStyle: "bold"
    }).setOrigin(0.5));

    // Helper: cria slider de volume
    function criarSlider(label, y, getter, setter) {
        const labelObj = adicionar(scene.add.text(-W / 2 + 24, y, label, {
            fontFamily: "Courier New", fontSize: fonteConfig + "px", fill: "#cccccc"
        }).setOrigin(0, 0.5));

        const valueText = adicionar(scene.add.text(W / 2 - 24, y, Math.round(getter() * 100) + "%", {
            fontFamily: "Courier New", fontSize: fonteConfig + "px", fill: "#c89733", fontStyle: "bold"
        }).setOrigin(1, 0.5));

        const bg = adicionar(scene.add.graphics());
        const barX = -W / 2 + 24;
        const barW = 170;
        const barY = y + 8;
        bg.fillStyle(0x1a1a1a, 1);
        bg.fillRect(barX, barY, barW, 8);
        bg.lineStyle(1, 0x333333, 1);
        bg.strokeRect(barX, barY, barW, 8);

        const fill = adicionar(scene.add.graphics());
        function desenhar() {
            const value = getter();
            const p = Math.max(0, Math.min(1, value));
            fill.clear();
            fill.fillStyle(0xc89733, 1);
            fill.fillRect(barX + 1, barY + 1, Math.floor((barW - 2) * p), 6);
            valueText.setText(Math.round(value * 100) + "%");
        }
        desenhar();

        function aplicar(value) {
            setter(value);
            desenhar();
        }

        function atualizar(pointer) {
            const localX = pointer.x - pauseMenu.x - barX;
            const pct = Phaser.Math.Clamp(localX / barW, 0, 1);
            aplicar(pct);
        }
        const hit = adicionar(criarAreaCliquePause(
            scene, barX + barW / 2, barY + 4,
            barW + (mobile ? 30 : 10), alturaHit,
            function (pointer) { atualizar(pointer); },
            function () { bg.lineStyle(2, 0x555555, 1); bg.strokeRect(barX, barY, barW, 8); },
            function () { bg.lineStyle(1, 0x333333, 1); bg.strokeRect(barX, barY, barW, 8); }
        ));
        hit.on('pointermove', function (pointer) { if (pointer.isDown) atualizar(pointer); });

        return registrarItem(labelObj, {
            adjust: function (dir) { aplicar(Math.max(0, Math.min(1, getter() + dir * 0.05))); },
            refresh: desenhar
        });
    }

    // Volume Geral
    yPos += 30;
    criarSlider("VOLUME GERAL", yPos,
        () => SettingsManager.get('masterVolume'),
        (v) => SettingsManager.setMasterVolume(v)
    );

    // Volume Música
    yPos += 35;
    criarSlider("MÚSICA", yPos,
        () => SettingsManager.get('musicVolume'),
        (v) => SettingsManager.setMusicVolume(v)
    );

    // Volume Efeitos
    yPos += 35;
    criarSlider("EFEITOS", yPos,
        () => SettingsManager.get('sfxVolume'),
        (v) => SettingsManager.setSfxVolume(v)
    );

    // Seção JOGO
    yPos += 40;
    adicionar(scene.add.text(0, yPos, "JOGO", {
        fontFamily: "Courier New", fontSize: "14px", fill: "#c89733", fontStyle: "bold"
    }).setOrigin(0.5));

    // Tremor de tela
    yPos += 30;
    criarToggle("TREMOR DE TELA", yPos,
        () => SettingsManager.get('screenShake'),
        (v) => SettingsManager.setScreenShake(v)
    );

    // Reduzir movimento
    yPos += 35;
    criarToggle("REDUZIR MOVIMENTO", yPos,
        () => SettingsManager.get('reduceMotion'),
        (v) => SettingsManager.setReduceMotion(v)
    );

    // Restaurar padrões
    yPos += 40;
    function restaurarPadroes() {
        SettingsManager.resetDefaults();
        (pauseMenu._configItems || []).forEach(function (item) {
            if (item && typeof item.refresh === 'function') item.refresh();
        });
    }

    const resetar = adicionar(scene.add.text(0, yPos, "RESTAURAR PADRÕES", {
        fontFamily: "Courier New", fontSize: (mobile ? 18 : 14) + "px", fill: "#cccccc", fontStyle: "bold"
    }).setOrigin(0.5));
    adicionar(criarAreaCliquePause(scene, 0, yPos, 250, alturaHitTexto, restaurarPadroes));
    registrarItem(resetar, { activate: restaurarPadroes });

    // Voltar
    yPos += 35;
    const voltar = adicionar(scene.add.text(0, yPos, mobile ? "VOLTAR" : "VOLTAR [ESC]", {
        fontFamily: "Courier New", fontSize: (mobile ? 18 : 15) + "px", fill: "#888888", fontStyle: "bold"
    }).setOrigin(0.5));
    adicionar(criarAreaCliquePause(scene, 0, yPos, 250, alturaHitTexto, closePauseConfig));
    registrarItem(voltar, { activate: closePauseConfig, baseColor: '#888888' });

    destacarConfigItem();
}

function closePauseConfig() {
    if (!pauseMenu || !pauseMenu._configOpen) return;

    pauseMenu._configOpen = false;

    (pauseMenu._configEls || []).forEach(function (obj) {
        if (obj && typeof obj.destroy === 'function') obj.destroy();
    });
    pauseMenu._configEls = [];
    pauseMenu._configItems = [];
    pauseMenu._configIndex = 0;

    pauseMenu._largura = pauseMenu._mobile ? 420 : 300;
    desenharPauseBg(pauseMenu._mobile ? 300 : 240);

    pauseMenu._optionTexts.forEach(function (texto) { texto.setVisible(true); });
    setPauseOptionsInteractive(true);
    pauseMenu._cursor.setVisible(true);
    pauseMenu._title.setVisible(true);

    pauseMenu._selectedIndex = 0;
    atualizarSelecaoPause();
}

function desenharPauseBg(H) {
    if (!pauseMenu || !pauseMenu._bg) return;
    const W = pauseMenu._largura || 300;
    pauseMenu._bg.clear();
    pauseMenu._bg.fillStyle(0x0a0a0a, 0.92);
    pauseMenu._bg.fillRect(-W / 2, -H / 2, W, H);
    pauseMenu._bg.lineStyle(2, 0xc89733, 1);
    pauseMenu._bg.strokeRect(-W / 2, -H / 2, W, H);
    pauseMenu._bg.lineStyle(1, 0x2a2a2a, 1);
    pauseMenu._bg.strokeRect(-W / 2 + 4, -H / 2 + 4, W - 8, H - 8);
}

function setPauseOptionsInteractive(enabled) {
    if (!pauseMenu) return;
    (pauseMenu._opcaoHits || []).forEach(function (area) {
        if (!area) return;
        if (enabled) {
            if (typeof area.setInteractive === 'function') area.setInteractive({ useHandCursor: true });
        } else if (typeof area.disableInteractive === 'function') {
            area.disableInteractive();
        }
    });
}

function destacarConfigItem() {
    if (!pauseMenu) return;
    const indice = pauseMenu._configIndex || 0;
    (pauseMenu._configItems || []).forEach(function (item, i) {
        if (item && item.label && typeof item.label.setColor === 'function') {
            item.label.setColor(i === indice ? '#ffe6a3' : (item.baseColor || '#cccccc'));
        }
    });
}

function handlePauseConfigInput() {
    if (!pauseMenu || !pauseMenu._configOpen) return;

    const items = pauseMenu._configItems || [];
    if (!items.length) return;

    const total = items.length;
    let indice = pauseMenu._configIndex || 0;
    let mudou = false;

    if (Phaser.Input.Keyboard.JustDown(pauseMenu._upKey) || Phaser.Input.Keyboard.JustDown(pauseMenu._wKey)) {
        indice = (indice + total - 1) % total;
        mudou = true;
    }
    if (Phaser.Input.Keyboard.JustDown(pauseMenu._downKey) || Phaser.Input.Keyboard.JustDown(pauseMenu._sKey)) {
        indice = (indice + 1) % total;
        mudou = true;
    }

    const item = items[indice];

    if (Phaser.Input.Keyboard.JustDown(pauseMenu._leftKey) || Phaser.Input.Keyboard.JustDown(pauseMenu._aKey)) {
        if (item && typeof item.adjust === 'function') item.adjust(-1);
    }
    if (Phaser.Input.Keyboard.JustDown(pauseMenu._rightKey) || Phaser.Input.Keyboard.JustDown(pauseMenu._dKey)) {
        if (item && typeof item.adjust === 'function') item.adjust(1);
    }
    if (Phaser.Input.Keyboard.JustDown(pauseMenu._enterKey)) {
        if (item && typeof item.activate === 'function') item.activate();
    }

    if (mudou) {
        pauseMenu._configIndex = indice;
        destacarConfigItem();
    }
}

//=========================
// Reinicia o jogador ao morrer (Com Delay para Futura Animação)
//=========================
function respawnPlayer() {
    if (typeof coopEstado !== "undefined" && coopEstado && coopEstado.ativo) return;

    // 1. Localiza a cena de gameplay que está ativa no momento
    let cenaAtual = null;
    try {
        if (game && game.scene) {
            cenaAtual = game.scene.getScenes(true).find(s =>
                s.sys.settings.key === "CenaJogo" ||
                s.sys.settings.key === "Fase2Scene" ||
                s.sys.settings.key === "Fase3Scene");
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

            if (typeof MobileSupport !== 'undefined' && MobileSupport.setVisivel) {
                MobileSupport.setVisivel(false);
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

            const usaToque = typeof MobileSupport !== 'undefined' && MobileSupport.detectar && MobileSupport.detectar();
            const instrucaoRespawn = usaToque
                ? 'Toque na tela para voltar ao Checkpoint'
                : 'Clique na tela ou pressione ENTER para voltar ao Checkpoint';

            let textoRenascer = cenaAtual.add.text(larg / 2, alt / 2 + 60, instrucaoRespawn, {
                fontSize: '22px',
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

            // 3. AGUARDA CLIQUE, TOQUE OU ENTER PARA RENASCER
            let respawnDisparado = false;
            const voltarAoCheckpoint = () => {
                if (respawnDisparado || !cenaAtual.jogadorMorto || playerHealth > 0) return;
                respawnDisparado = true;

                if (cenaAtual.input && typeof cenaAtual.input.off === 'function') {
                    cenaAtual.input.off('pointerdown', voltarAoCheckpoint);
                }
                if (cenaAtual.input && cenaAtual.input.keyboard && typeof cenaAtual.input.keyboard.off === 'function') {
                    cenaAtual.input.keyboard.off('keydown-ENTER', voltarAoCheckpoint);
                }
                if (cenaAtual.tweens && typeof cenaAtual.tweens.killTweensOf === 'function') {
                    cenaAtual.tweens.killTweensOf([textoMorte, textoRenascer]);
                }

                fundoMorte.destroy();
                textoMorte.destroy();
                textoRenascer.destroy();

                cenaAtual.jogadorMorto = false;

                if (cenaAtual.physics && cenaAtual.physics.world) {
                    cenaAtual.physics.world.resume();
                }

                if (typeof MobileSupport !== 'undefined' && MobileSupport.setVisivel &&
                    typeof MobileSupport.cenaUsaControles === 'function' &&
                    cenaAtual.sys && cenaAtual.sys.settings) {
                    MobileSupport.setVisivel(MobileSupport.cenaUsaControles(cenaAtual.sys.settings.key));
                }

                // Move o jogador e cura
                executarLogicaDeRespawnReal();
            };

            if (cenaAtual.input && typeof cenaAtual.input.once === 'function') {
                cenaAtual.input.once('pointerdown', voltarAoCheckpoint);
            }
            if (cenaAtual.input && cenaAtual.input.keyboard && typeof cenaAtual.input.keyboard.once === 'function') {
                cenaAtual.input.keyboard.once('keydown-ENTER', voltarAoCheckpoint);
            }

        }, [], this);

    } else if (!cenaAtual) {
        executarLogicaDeRespawnReal();
    }
}

// Suas regras nativas de checkpoint e HUD permanecem aqui embaixo intocadas
function executarLogicaDeRespawnReal() {
    if (typeof coopEstado !== "undefined" && coopEstado && coopEstado.ativo) return;

    playerIsAttacking = false;
    isDefending = false;
    isDefesaRelease = false;
    comboStep = 0;
    comboQueued = false;
    isDodging = false;
    dodgeCooldown = false;
    perfectDodgeWindowAtiva = false;
    _counterAttackNextHit = false;
    counterAttackTargetEnemy = null;
    isExhausted = false;
    if (comboResetTimer) {
        clearTimeout(comboResetTimer);
        comboResetTimer = null;
    }
    if (player.anims) {
        player.anims.stop();
        player.anims.timeScale = 1;
    }
    player.play("idle");

    if (typeof clearAllSoulOrbs === 'function') {
        clearAllSoulOrbs();
    }

    playerHealth = (typeof playerMaxHealth === "number" && playerMaxHealth > 0) ? playerMaxHealth : 100;
    stamina = (typeof maxStamina === "number" && maxStamina > 0) ? maxStamina : 100;

    if (typeof window.__hudValues !== 'undefined') {
        window.__hudValues.atualizarVidaMaxima(playerMaxHealth);
        window.__hudValues.atualizarVida(playerHealth);
        window.__hudValues.atualizarStaminaMaxima(maxStamina);
        window.__hudValues.atualizarStamina(stamina);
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
    attackStartTime = game && game.loop ? game.loop.now : Date.now();

    if (typeof window.__hudFadeManager !== 'undefined') {
        window.__hudFadeManager.onActivity();
    }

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
        volume: 0.5 * (typeof AudioManager !== 'undefined' ? AudioManager.getCategoryVolume('sfx') : 1),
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
        SettingsManager.applyShake(scene.cameras.main, 80, 0.0025);
        aplicarHitStop(scene, inimigosAtingidos, dadosGolpe.hitstop);

        // Mostra blood FX em cada inimigo atingido
        if (typeof FXSystem !== 'undefined') {
            inimigosAtingidos.forEach(enemy => {
                FXSystem.showBloodHit(enemy, comboStep);
            });
        }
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
            volume: 0.4 * (typeof AudioManager !== 'undefined' ? AudioManager.getCategoryVolume('sfx') : 1),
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

            let hud = obterHudIframe();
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
