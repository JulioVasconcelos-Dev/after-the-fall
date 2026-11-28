'use strict';

/**
 * TextStyle.js - Sistema centralizado de estilo de texto para After The Fall
 * 
 * Todas as chamadas de criação de texto devem usar as funções deste módulo
 * para garantir consistência visual: fill branco (#FFFFFF), stroke preto 1px,
 * fonte Courier New bold. No modo cooperativo o texto é simples: branco,
 * sem contorno e sem negrito (TEXT_STYLE.COOP / estiloTextoCoop).
 *
 * Exceções permitidas fora do modo cooperativo (cores de estado):
 * - VIVO: #55FF55 (verde vibrante)
 * - CAÍDO: #FF5555 (vermelho vibrante)
 * - ALERTA/DESTAQUE: conforme necessário (ouro, ciano, etc.)
 */

// Constantes globais de estilo
const TEXT_STYLE = {
    // Estilo base do HUD - TODOS os textos padrão usam isso
    BASE: {
        fontFamily: 'Courier New',
        fontStyle: 'bold',
        fill: '#FFFFFF',
        stroke: '#000000',
        strokeThickness: 1
    },

    // Modo cooperativo: texto branco simples, sem contorno e sem negrito
    COOP: {
        fontStyle: 'normal',
        fill: '#ffffff',
        stroke: '#ffffff',
        strokeThickness: 0
    },
    
    // Cores de estado (exceções à regra do fill branco)
    STATUS: {
        VIVO: '#55FF55',
        CAIDO: '#FF5555',
        ALERTA: '#FF5555',
        POWER: '#FFFF55',
        ALMAS: '#44DDFF',
        ONDAS: '#C89733',
        DEBUG: '#00FF88'
    },
    
    // Tamanhos padrão
    SIZE: {
        TINY: '9px',
        SMALL: '11px',
        MEDIUM: '12px',
        NORMAL: '14px',
        LARGE: '18px',
        XL: '20px',
        TITLE: '24px',
        BIG: '36px',
        HUGE: '48px',
        MASSIVE: '72px'
    }
};

/**
 * Cria estilo de texto mesclando base com sobrescritas
 * @param {Object} overrides - Propriedades para sobrescrever (fontSize, fill, etc.)
 * @returns {Object} Estilo completo para Phaser add.text()
 */
function createTextStyle(overrides = {}) {
    return { ...TEXT_STYLE.BASE, ...overrides };
}

/**
 * Aplica o estilo de texto do modo cooperativo: branco, sem contorno e sem negrito.
 * As sobrescritas do chamador vêm primeiro; o estilo coop prevalece.
 */
function estiloTextoCoop(options = {}) {
    return { ...options, ...TEXT_STYLE.COOP };
}

/**
 * Função centralizada para criar texto no HUD/jogo
 * Desenha stroke preto 1px ATRÁS, fill branco (ou cor de estado) NA FRENTE
 * 
 * @param {Phaser.Scene} scene - Cena Phaser
 * @param {number} x - Posição X
 * @param {number} y - Posição Y
 * @param {string} text - Texto a exibir
 * @param {Object} options - Opções: fontSize, fill (cor), align, origin, depth, visible, etc.
 * @returns {Phaser.GameObjects.Text} Objeto de texto criado
 */
function drawText(scene, x, y, text, options = {}) {
    const {
        fontSize = TEXT_STYLE.SIZE.NORMAL,
        fill = TEXT_STYLE.BASE.fill,
        align,
        origin = [0.5, 0.5],
        depth = 1000,
        visible = true,
        fontStyle = TEXT_STYLE.BASE.fontStyle,
        fontFamily = TEXT_STYLE.BASE.fontFamily,
        stroke = TEXT_STYLE.BASE.stroke,
        strokeThickness = TEXT_STYLE.BASE.strokeThickness,
        ...rest
    } = options;
    
    const style = createTextStyle({
        fontSize,
        fill,
        fontStyle,
        fontFamily,
        stroke,
        strokeThickness,
        align,
        ...rest
    });
    
    const textObj = scene.add.text(x, y, text, style);
    
    if (origin) textObj.setOrigin(...origin);
    if (depth !== undefined) textObj.setDepth(depth);
    textObj.setVisible(visible);
    
    return textObj;
}

/**
 * Cria texto do HUD (usa profundidade alta para ficar acima de barras)
 * @param {Phaser.Scene} scene
 * @param {number} x
 * @param {number} y
 * @param {string} text
 * @param {Object} options - Opções adicionais
 */
function drawHUDText(scene, x, y, text, options = {}) {
    return drawText(scene, x, y, text, {
        ...options,
        depth: options.depth ?? 2000  // Acima de barras (1000-1003)
    });
}

/**
 * Cria texto de barra (vida/stamina) - garante profundidade acima do preenchimento
 */
function drawBarText(scene, x, y, text, options = {}) {
    return drawHUDText(scene, x, y, text, {
        ...options,
        fontSize: options.fontSize ?? TEXT_STYLE.SIZE.SMALL,
        depth: 2000
    });
}

/**
 * Cria texto de status (VIVO/CAÍDO) com cores vibrantes
 */
function drawStatusText(scene, x, y, text, options = {}) {
    const statusColors = {
        'VIVO': TEXT_STYLE.STATUS.VIVO,
        'CAÍDO': TEXT_STYLE.STATUS.CAIDO,
        'ALERTA': TEXT_STYLE.STATUS.ALERTA
    };
    
    const fill = options.fill ?? statusColors[text.toUpperCase()] ?? TEXT_STYLE.BASE.fill;
    
    return drawHUDText(scene, x, y, text, {
        ...options,
        fill,
        fontSize: options.fontSize ?? TEXT_STYLE.SIZE.NORMAL
    });
}

/**
 * Cria texto de controle (rodapé) - tamanho menor
 */
function drawControlsText(scene, x, y, text, options = {}) {
    return drawHUDText(scene, x, y, text, {
        ...options,
        fontSize: options.fontSize ?? TEXT_STYLE.SIZE.TINY,
        align: 'center',
        origin: [0.5, 1]
    });
}

/**
 * Cria texto de título grande (Game Over, menus)
 */
function drawTitleText(scene, x, y, text, options = {}) {
    return drawText(scene, x, y, text, {
        ...options,
        fontSize: options.fontSize ?? TEXT_STYLE.SIZE.MASSIVE,
        depth: options.depth ?? 5000,
        origin: options.origin ?? [0.5, 0.5]
    });
}

/**
 * Cria texto de subtítulo
 */
function drawSubtitleText(scene, x, y, text, options = {}) {
    return drawText(scene, x, y, text, {
        ...options,
        fontSize: options.fontSize ?? TEXT_STYLE.SIZE.TITLE,
        depth: options.depth ?? 5000,
        origin: options.origin ?? [0.5, 0.5],
        fill: options.fill ?? TEXT_STYLE.BASE.fill
    });
}

/**
 * Cria texto de valor de destaque (números grandes: ondas, almas)
 */
function drawHighlightValue(scene, x, y, text, options = {}) {
    return drawText(scene, x, y, text, {
        ...options,
        fontSize: options.fontSize ?? TEXT_STYLE.SIZE.HUGE,
        fill: options.fill ?? TEXT_STYLE.STATUS.ONDAS,
        depth: options.depth ?? 5000,
        origin: options.origin ?? [0.5, 0.5]
    });
}

/**
 * Cria texto de label de destaque (textos pequenos: "ONDAS SOBREVIVIDAS")
 */
function drawHighlightLabel(scene, x, y, text, options = {}) {
    return drawText(scene, x, y, text, {
        ...options,
        fontSize: options.fontSize ?? TEXT_STYLE.SIZE.NORMAL,
        fill: options.fill ?? TEXT_STYLE.BASE.fill,
        depth: options.depth ?? 5000,
        origin: options.origin ?? [0.5, 0.5]
    });
}

/**
 * Cria texto de botão de menu
 */
function drawButtonText(scene, x, y, text, options = {}) {
    return drawText(scene, x, y, text, {
        ...options,
        fontSize: options.fontSize ?? TEXT_STYLE.SIZE.LARGE,
        depth: options.depth ?? 5000,
        origin: options.origin ?? [0.5, 0.5]
    });
}

/**
 * Cria texto de debug
 */
function drawDebugText(scene, x, y, text, options = {}) {
    return drawText(scene, x, y, text, {
        ...options,
        fontSize: options.fontSize ?? TEXT_STYLE.SIZE.SMALL,
        fill: options.fill ?? TEXT_STYLE.STATUS.DEBUG,
        depth: options.depth ?? 2000,
        origin: options.origin ?? [0, 0],
        scrollFactor: 0
    });
}

/**
 * Cria texto de cutscene/narrativa
 */
function drawCutsceneText(scene, x, y, text, options = {}) {
    return drawText(scene, x, y, text, {
        ...options,
        fontSize: options.fontSize ?? TEXT_STYLE.SIZE.BIG,
        depth: options.depth ?? 2000,
        origin: options.origin ?? [0.5, 0.5],
        align: 'center'
    });
}

/**
 * Cria texto de prompt de interação ([F] Interagir)
 */
function drawPromptText(scene, x, y, text, options = {}) {
    return drawText(scene, x, y, text, {
        ...options,
        fontSize: options.fontSize ?? TEXT_STYLE.SIZE.NORMAL,
        fill: '#FFFFFF',
        depth: options.depth ?? 2000,
        origin: options.origin ?? [0.5, 0.5],
        backgroundColor: '#000000',
        padding: { x: 8, y: 4 }
    });
}

// Exportar para uso global (window) e módulo
if (typeof window !== 'undefined') {
    window.TextStyle = {
        TEXT_STYLE,
        createTextStyle,
        estiloTextoCoop,
        drawText,
        drawHUDText,
        drawBarText,
        drawStatusText,
        drawControlsText,
        drawTitleText,
        drawSubtitleText,
        drawHighlightValue,
        drawHighlightLabel,
        drawButtonText,
        drawDebugText,
        drawCutsceneText,
        drawPromptText
    };
}

// Para Node/CommonJS (testes)
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        TEXT_STYLE,
        createTextStyle,
        estiloTextoCoop,
        drawText,
        drawHUDText,
        drawBarText,
        drawStatusText,
        drawControlsText,
        drawTitleText,
        drawSubtitleText,
        drawHighlightValue,
        drawHighlightLabel,
        drawButtonText,
        drawDebugText,
        drawCutsceneText,
        drawPromptText
    };
}