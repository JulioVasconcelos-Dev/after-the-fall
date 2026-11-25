'use strict';

/**
 * GroundBackgroundSystem.js - Sistema unificado de chão e background
 * 
 * Fornece:
 * - Chão contínuo com textura procedural pedra/terra escura
 * - Background em camadas com parallax (estrelas, lua, montanhas)
 * - Sombras ovais sob entidades
 * - Depth sorting por posição Y
 * - Configuração responsiva para caber na tela
 */

const GROUND_BG_CONFIG = {
    // Linha do chão (Y onde os pés ficam)
    GROUND_LINE_Y: 700,
    
    // Espessura visual do chão (abaixo da linha)
    GROUND_THICKNESS: 60,
    
    // Cores do chão
    GROUND_BASE_COLOR: 0x0a0806,
    GROUND_MID_COLOR: 0x12100e,
    GROUND_LIGHT_COLOR: 0x1a1814,
    GROUND_HIGHLIGHT_COLOR: 0x2a2620,
    GROUND_CRACK_COLOR: 0x060504,
    GROUND_DEBRIS_COLOR: 0x181410,
    GROUND_MOSS_COLOR: 0x0f1a0f,
    GROUND_PUDDLE_COLOR: 0x051018,
    
    // Background layers
    SKY_COLOR: 0x050510,
    STAR_COLORS: [0xffffff, 0xaaccff, 0xfff0cc, 0xffddaa],
    MOON_COLOR: 0xf0e0b0,
    MOON_GLOW_COLOR: 0xf0e0b0,
    MOUNTAIN_COLOR: 0x080818,
    MOUNTAIN_DETAIL_COLOR: 0x101020,
    
    // Sombbras
    SHADOW_COLOR: 0x000000,
    SHADOW_ALPHA: 0.35,
    SHADOW_WIDTH_MULT: 1.2,
    SHADOW_HEIGHT_MULT: 0.25,
    
    // Parallax factors
    PARALLAX: {
        STARS_FAR: 0.03,
        STARS_MID: 0.1,
        STARS_NEAR: 0.25,
        MOON: 0.08,
        MOUNTAINS: 0.35,
        FOG: 0.7,
        GROUND_DETAIL: 1.0
    },
    
    // Depth layers (lower = behind)
    DEPTH: {
        SKY: -200,
        STARS_FAR: -180,
        STARS_MID: -160,
        STARS_NEAR: -140,
        MOON_GLOW: -120,
        MOON: -110,
        MOUNTAINS: -90,
        FOG: -30,
        GROUND_BASE: 0,
        GROUND_TEXTURE: 2,
        GROUND_DETAILS: 4,
        GROUND_HIGHLIGHT: 6,
        SHADOWS: 8,
        ENTITIES_START: 10,
        HUD_PANELS: 1000,
        HUD_TEXT: 2000
    }
};

/**
 * Cria o sistema completo de chão e background para uma cena
 * @param {Phaser.Scene} scene
 * @param {Object} options - Opções de configuração
 * @returns {Object} Objeto com referências aos elementos criados
 */
function createGroundBackground(scene, options = {}) {
    const config = { ...GROUND_BG_CONFIG, ...options };
    const mapWidth = options.mapWidth || scene.physics.world.bounds.width || scene.scale.width;
    const mapHeight = options.mapHeight || scene.physics.world.bounds.height || scene.scale.height;
    const groundLineY = options.groundLineY || config.GROUND_LINE_Y;
    
    const result = {
        groundLineY,
        mapWidth,
        mapHeight,
        elements: {},
        shadows: new Map(),
        entityDepths: new Map()
    };
    
    // ============================================================
    // BACKGROUND LAYERS (Container principal)
    // ============================================================
    const bgContainer = scene.add.container(0, 0).setDepth(config.DEPTH.SKY);
    result.elements.bgContainer = bgContainer;
    
    // Céu base (cor sólida)
    scene.cameras.main.setBackgroundColor(Phaser.Display.Color.IntegerToColor(config.SKY_COLOR).rgba);
    
    // Estrelas distantes (parallax muito lento)
    result.elements.starsFar = createStarLayer(scene, mapWidth, mapHeight * 0.5, config.DEPTH.STARS_FAR, config.PARALLAX.STARS_FAR, 300, { 
        minSize: 0.3, maxSize: 1, 
        color: 0xffffff, 
        alphaRange: [0.15, 0.5],
        twinkleDuration: [3000, 8000]
    });
    bgContainer.add(result.elements.starsFar);
    
    // Estrelas médias
    result.elements.starsMid = createStarLayer(scene, mapWidth, mapHeight * 0.65, config.DEPTH.STARS_MID, config.PARALLAX.STARS_MID, 150, { 
        minSize: 0.5, maxSize: 1.5, 
        color: 0xaaccff, 
        alphaRange: [0.3, 0.7],
        twinkleDuration: [2000, 5000]
    });
    bgContainer.add(result.elements.starsMid);
    
    // Estrelas próximas
    result.elements.starsNear = createStarLayer(scene, mapWidth, mapHeight * 0.75, config.DEPTH.STARS_NEAR, config.PARALLAX.STARS_NEAR, 80, { 
        minSize: 1, maxSize: 2, 
        color: 0xfff0cc, 
        alphaRange: [0.5, 0.9],
        twinkleDuration: [1500, 3500]
    });
    bgContainer.add(result.elements.starsNear);
    
    // Lua
    const moonX = mapWidth * 0.85;
    const moonY = mapHeight * 0.15;
    const moonRadius = 120;
    
    result.elements.moonGlow = scene.add.circle(moonX, moonY, moonRadius * 1.4, config.MOON_GLOW_COLOR, 0.12);
    result.elements.moonGlow.setDepth(config.DEPTH.MOON_GLOW).setScrollFactor(config.PARALLAX.MOON);
    bgContainer.add(result.elements.moonGlow);
    
    // Animação de brilho da lua
    scene.tweens.add({
        targets: result.elements.moonGlow,
        alpha: { from: 0.08, to: 0.2 },
        scale: { from: 1, to: 1.15 },
        duration: 5000,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut'
    });
    
    result.elements.moon = scene.add.circle(moonX, moonY, moonRadius, config.MOON_COLOR, 0.95);
    result.elements.moon.setDepth(config.DEPTH.MOON).setScrollFactor(config.PARALLAX.MOON);
    result.elements.moon.setStrokeStyle(3, 0xf0d080, 0.5);
    bgContainer.add(result.elements.moon);
    
    // Montanhas/silhuetas
    result.elements.mountains = createMountainLayer(scene, mapWidth, mapHeight, groundLineY, config.DEPTH.MOUNTAINS, config.PARALLAX.MOUNTAINS);
    bgContainer.add(result.elements.mountains);
    
    // Névoa no chão
    result.elements.fog = scene.add.graphics();
    result.elements.fog.setDepth(config.DEPTH.FOG).setScrollFactor(config.PARALLAX.FOG);
    bgContainer.add(result.elements.fog);
    drawProceduralFog(scene, result.elements.fog, mapWidth, groundLineY);
    
    // Atualiza névoa ao rolar câmera
    scene.cameras.main.on('cameraupdate', () => {
        if (result.elements.fog && result.elements.fog.clear) {
            drawProceduralFog(scene, result.elements.fog, mapWidth, groundLineY);
        }
    });
    
    // ============================================================
    // CHÃO VISUAL (Container separado, depth acima do background)
    // ============================================================
    const groundContainer = scene.add.container(0, 0);
    result.elements.groundContainer = groundContainer;
    
    // Base do chão (retângulo sólido)
    const groundBase = scene.add.graphics();
    groundBase.fillStyle(config.GROUND_BASE_COLOR, 1);
    groundBase.fillRect(0, groundLineY, mapWidth, config.GROUND_THICKNESS);
    groundBase.setDepth(config.DEPTH.GROUND_BASE);
    groundContainer.add(groundBase);
    result.elements.groundBase = groundBase;
    
    // Textura do chão (camadas de ruído/procedural)
    const groundTexture = createGroundTexture(scene, mapWidth, groundLineY, config.GROUND_THICKNESS, config);
    groundTexture.setDepth(config.DEPTH.GROUND_TEXTURE);
    groundContainer.add(groundTexture);
    result.elements.groundTexture = groundTexture;
    
    // Detalhes procedurais (rachaduras, pedras, musgo, poças)
    const groundDetails = createGroundDetails(scene, mapWidth, groundLineY, config.GROUND_THICKNESS, config);
    groundDetails.setDepth(config.DEPTH.GROUND_DETAILS);
    groundContainer.add(groundDetails);
    result.elements.groundDetails = groundDetails;
    
    // Linha de destaque no topo do chão
    const groundHighlight = scene.add.graphics();
    groundHighlight.lineStyle(2, config.GROUND_HIGHLIGHT_COLOR, 0.6);
    groundHighlight.beginPath();
    groundHighlight.moveTo(0, groundLineY);
    groundHighlight.lineTo(mapWidth, groundLineY);
    groundHighlight.strokePath();
    groundHighlight.setDepth(config.DEPTH.GROUND_HIGHLIGHT);
    groundContainer.add(groundHighlight);
    result.elements.groundHighlight = groundHighlight;
    
    // Brilho sutil acima da linha
    const groundGlow = scene.add.graphics();
    groundGlow.lineStyle(1, config.GROUND_HIGHLIGHT_COLOR, 0.2);
    groundGlow.beginPath();
    groundGlow.moveTo(0, groundLineY - 1);
    groundGlow.lineTo(mapWidth, groundLineY - 1);
    groundGlow.strokePath();
    groundGlow.setDepth(config.DEPTH.GROUND_HIGHLIGHT + 1);
    groundContainer.add(groundGlow);
    
    // ============================================================
    // CHÃO FÍSICO (para colisão)
    // ============================================================
    const groundBody = scene.add.rectangle(mapWidth / 2, groundLineY + config.GROUND_THICKNESS / 2, mapWidth, config.GROUND_THICKNESS, 0xffffff, 0);
    scene.physics.add.existing(groundBody, true);
    result.elements.groundBody = groundBody;
    
    // ============================================================
    // FUNÇÕES DE SOMBRA E DEPTH SORTING
    // ============================================================
    
    /**
     * Cria/atualiza sombra oval sob uma entidade
     */
    function createOrUpdateShadow(entity, customWidth, customHeight) {
        if (!entity || !entity.active) return;
        
        let shadow = result.shadows.get(entity);
        const spriteWidth = customWidth || entity.displayWidth || entity.width || 64;
        const spriteHeight = customHeight || entity.displayHeight || entity.height || 64;
        const shadowWidth = spriteWidth * config.SHADOW_WIDTH_MULT;
        const shadowHeight = Math.max(8, spriteHeight * config.SHADOW_HEIGHT_MULT);
        
        if (!shadow) {
            shadow = scene.add.ellipse(entity.x, groundLineY + 2, shadowWidth, shadowHeight, config.SHADOW_COLOR, config.SHADOW_ALPHA);
            shadow.setDepth(config.DEPTH.SHADOWS);
            shadow.setScrollFactor(1);
            result.shadows.set(entity, shadow);
        } else {
            shadow.setPosition(entity.x, groundLineY + 2);
            shadow.setSize(shadowWidth, shadowHeight);
            shadow.setVisible(entity.visible && entity.active);
        }
        
        // Ajusta alpha baseado na altura da entidade (pulo)
        if (entity.y < groundLineY - 20) {
            const heightFactor = Phaser.Math.Clamp(1 - (groundLineY - entity.y) / 200, 0, 1);
            shadow.setAlpha(config.SHADOW_ALPHA * heightFactor);
            shadow.setScale(heightFactor);
        } else {
            shadow.setAlpha(config.SHADOW_ALPHA);
            shadow.setScale(1);
        }
        
        return shadow;
    }
    
    /**
     * Remove sombra de uma entidade
     */
    function removeShadow(entity) {
        const shadow = result.shadows.get(entity);
        if (shadow) {
            shadow.destroy();
            result.shadows.delete(entity);
        }
    }
    
    /**
     * Atualiza depth de todas as entidades baseado na posição Y
     * Entidades com Y maior (mais embaixo) ficam na frente
     */
    function updateEntityDepths(entities) {
        if (!entities || !entities.length) return;
        
        // Ordena por Y (maior Y = mais embaixo = depth maior = na frente)
        const sorted = [...entities].filter(e => e && e.active && e.sprite ? e.sprite : e).map(e => e.sprite || e);
        sorted.sort((a, b) => (a.y || 0) - (b.y || 0));
        
        sorted.forEach((entity, index) => {
            const baseDepth = config.DEPTH.ENTITIES_START;
            entity.setDepth(baseDepth + index);
            
            // Atualiza sombra se existir
            createOrUpdateShadow(entity);
        });
    }
    
    /**
     * Atualiza sombras de todas as entidades
     */
    function updateAllShadows(entities) {
        if (!entities) return;
        entities.forEach(e => {
            const sprite = e.sprite || e;
            if (sprite && sprite.active) {
                createOrUpdateShadow(sprite);
            }
        });
    }
    
    // Adiciona métodos ao resultado
    result.createOrUpdateShadow = createOrUpdateShadow;
    result.removeShadow = removeShadow;
    result.updateEntityDepths = updateEntityDepths;
    result.updateAllShadows = updateAllShadows;
    result.drawProceduralFog = () => drawProceduralFog(scene, result.elements.fog, mapWidth, groundLineY);
    
    // Cleanup
    result.destroy = () => {
        result.shadows.forEach(shadow => shadow.destroy());
        result.shadows.clear();
        bgContainer.destroy();
        groundContainer.destroy();
        groundBody.destroy();
    };
    
    return result;
}

/**
 * Cria uma camada de estrelas com parallax e twinkle
 */
function createStarLayer(scene, mapWidth, maxY, depth, scrollFactor, count, options) {
    const container = scene.add.container(0, 0).setDepth(depth).setScrollFactor(scrollFactor);
    const { minSize, maxSize, color, alphaRange, twinkleDuration } = options;
    
    for (let i = 0; i < count; i++) {
        const x = Phaser.Math.Between(0, mapWidth);
        const y = Phaser.Math.Between(0, maxY);
        const size = Phaser.Math.FloatBetween(minSize, maxSize);
        const alpha = Phaser.Math.FloatBetween(alphaRange[0], alphaRange[1]);
        
        const star = scene.add.circle(x, y, size, color, alpha);
        container.add(star);
        
        // Animação de twinkle
        scene.tweens.add({
            targets: star,
            alpha: alphaRange[0] * 0.3,
            duration: Phaser.Math.Between(twinkleDuration[0], twinkleDuration[1]),
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut',
            delay: Phaser.Math.Between(0, 2000)
        });
    }
    
    return container;
}

/**
 * Cria camada de montanhas/silhuetas procedurais
 */
function createMountainLayer(scene, mapWidth, mapHeight, groundLineY, depth, scrollFactor) {
    const container = scene.add.container(0, 0).setDepth(depth).setScrollFactor(scrollFactor);
    const baseY = groundLineY;
    const mountainCount = Math.ceil(mapWidth / 300) + 5;
    
    for (let i = 0; i < mountainCount; i++) {
        const x = i * 300 + Phaser.Math.Between(-100, 100);
        const width = Phaser.Math.Between(300, 600);
        const height = Phaser.Math.Between(180, 350);
        const peakCount = Phaser.Math.Between(3, 6);
        
        const gfx = scene.add.graphics();
        gfx.fillStyle(0x080818, 0.95);
        
        gfx.beginPath();
        gfx.moveTo(x, baseY);
        
        let currentX = x;
        for (let p = 0; p < peakCount; p++) {
            const peakX = currentX + Phaser.Math.Between(60, width / peakCount);
            const peakY = baseY - Phaser.Math.Between(height * 0.5, height);
            gfx.lineTo(peakX, peakY);
            currentX = peakX;
        }
        
        gfx.lineTo(x + width, baseY);
        gfx.closePath();
        gfx.fillPath();
        
        // Detalhes (ruínas/janelas)
        gfx.fillStyle(0x101020, 0.4);
        for (let d = 0; d < 8; d++) {
            const dx = x + Phaser.Math.Between(30, width - 30);
            const dy = baseY - Phaser.Math.Between(40, height * 0.6);
            const dw = Phaser.Math.Between(8, 25);
            const dh = Phaser.Math.Between(8, 25);
            gfx.fillRect(dx, dy, dw, dh);
        }
        
        container.add(gfx);
    }
    
    return container;
}

/**
 * Cria textura procedural do chão (camadas de ruído visual)
 */
function createGroundTexture(scene, mapWidth, groundLineY, thickness, config) {
    const gfx = scene.add.graphics();
    
    // Camada 1: Ruído base (linhas horizontais variadas)
    for (let y = groundLineY + 2; y < groundLineY + thickness; y += 2) {
        const alpha = Phaser.Math.FloatBetween(0.1, 0.3);
        const color = Phaser.Math.Between(0, 1) ? config.GROUND_MID_COLOR : config.GROUND_LIGHT_COLOR;
        gfx.lineStyle(1, color, alpha);
        gfx.beginPath();
        gfx.moveTo(0, y);
        
        // Linha com leve variação (simula textura de pedra)
        for (let x = 0; x < mapWidth; x += 20) {
            const offset = Phaser.Math.FloatBetween(-1, 1);
            gfx.lineTo(x, y + offset);
        }
        gfx.lineTo(mapWidth, y);
        gfx.strokePath();
    }
    
    // Camada 2: Pinceladas verticais (veios de pedra)
    for (let i = 0; i < 50; i++) {
        const x = Phaser.Math.Between(0, mapWidth);
        const yStart = groundLineY + Phaser.Math.Between(0, thickness * 0.3);
        const yEnd = groundLineY + thickness - Phaser.Math.Between(0, thickness * 0.2);
        const alpha = Phaser.Math.FloatBetween(0.05, 0.15);
        
        gfx.lineStyle(1, config.GROUND_CRACK_COLOR, alpha);
        gfx.beginPath();
        gfx.moveTo(x, yStart);
        
        // Linha torta
        let currY = yStart;
        let currX = x;
        while (currY < yEnd) {
            currY += Phaser.Math.Between(10, 30);
            currX += Phaser.Math.Between(-8, 8);
            gfx.lineTo(Phaser.Math.Clamp(currX, 0, mapWidth), currY);
        }
        gfx.strokePath();
    }
    
    return gfx;
}

/**
 * Cria detalhes procedurais no chão (rachaduras, pedras, musgo, poças)
 */
function createGroundDetails(scene, mapWidth, groundLineY, thickness, config) {
    const gfx = scene.add.graphics();
    const detailCount = Math.ceil(mapWidth / 80);
    
    for (let i = 0; i < detailCount; i++) {
        const baseX = i * 80 + Phaser.Math.Between(-30, 30);
        const numDetails = Phaser.Math.Between(1, 3);
        
        for (let d = 0; d < numDetails; d++) {
            const x = Phaser.Math.Clamp(baseX + Phaser.Math.Between(-20, 20), 0, mapWidth);
            const tipo = Phaser.Math.Between(0, 5);
            const yBase = groundLineY + 2;
            
            switch (tipo) {
                case 0: // Rachadura principal
                    gfx.lineStyle(Phaser.Math.FloatBetween(1.5, 2.5), config.GROUND_CRACK_COLOR, 0.7);
                    gfx.beginPath();
                    gfx.moveTo(x, yBase);
                    let cx = x;
                    let cy = yBase;
                    for (let s = 0; s < Phaser.Math.Between(3, 6); s++) {
                        cx += Phaser.Math.Between(-15, 15);
                        cy += Phaser.Math.Between(15, 35);
                        cx = Phaser.Math.Clamp(cx, 0, mapWidth);
                        cy = Math.min(cy, groundLineY + thickness);
                        gfx.lineTo(cx, cy);
                    }
                    gfx.strokePath();
                    break;
                    
                case 1: // Pedra/destroço
                    const stoneSize = Phaser.Math.Between(8, 28);
                    gfx.fillStyle(config.GROUND_DEBRIS_COLOR, Phaser.Math.FloatBetween(0.6, 0.9));
                    gfx.fillRect(x - stoneSize/2, yBase - stoneSize/2 + Phaser.Math.Between(0, 10), stoneSize, stoneSize);
                    // Sombra da pedra
                    gfx.fillStyle(config.GROUND_CRACK_COLOR, 0.3);
                    gfx.fillEllipse(x, yBase + 2, stoneSize * 0.8, 4);
                    break;
                    
                case 2: // Poça
                    const puddleW = Phaser.Math.Between(25, 70);
                    const puddleH = Phaser.Math.Between(4, 10);
                    gfx.fillStyle(config.GROUND_PUDDLE_COLOR, Phaser.Math.FloatBetween(0.25, 0.45));
                    gfx.fillEllipse(x, yBase + Phaser.Math.Between(0, 5), puddleW, puddleH);
                    // Reflexo
                    gfx.fillStyle(config.MOON_COLOR, 0.08);
                    gfx.fillEllipse(x, yBase + Phaser.Math.Between(0, 5), puddleW * 0.6, puddleH * 0.4);
                    break;
                    
                case 3: // Musgo/verde escuro
                    const mossSize = Phaser.Math.Between(4, 14);
                    gfx.fillStyle(config.GROUND_MOSS_COLOR, Phaser.Math.FloatBetween(0.2, 0.4));
                    gfx.fillCircle(x, yBase + Phaser.Math.Between(0, thickness - 5), mossSize);
                    break;
                    
                case 4: // Raiz/galho
                    gfx.lineStyle(1, config.GROUND_DEBRIS_COLOR, 0.4);
                    gfx.beginPath();
                    gfx.moveTo(x, yBase);
                    let rx = x;
                    let ry = yBase;
                    for (let s = 0; s < 3; s++) {
                        rx += Phaser.Math.Between(-10, 10);
                        ry += Phaser.Math.Between(5, 15);
                        gfx.lineTo(rx, ry);
                    }
                    gfx.strokePath();
                    break;
                    
                case 5: // Mancha escura (sujeira)
                    const stainW = Phaser.Math.Between(20, 50);
                    gfx.fillStyle(config.GROUND_CRACK_COLOR, Phaser.Math.FloatBetween(0.2, 0.4));
                    gfx.fillEllipse(x, yBase + Phaser.Math.Between(0, 8), stainW, Phaser.Math.Between(4, 12));
                    break;
            }
        }
    }
    
    return gfx;
}

/**
 * Desenha névoa procedural no chão
 */
function drawProceduralFog(scene, fogGfx, mapWidth, groundLineY) {
    if (!fogGfx || !fogGfx.clear) return;
    
    const cam = scene.cameras.main;
    const camX = cam.scrollX;
    const viewW = cam.width;
    const y = groundLineY - 40;
    const h = 120;
    
    fogGfx.clear();
    
    // Várias camadas de névoa com offset de onda
    for (let layer = 0; layer < 4; layer++) {
        const alpha = 0.05 + layer * 0.03;
        fogGfx.fillStyle(0x444466, alpha);
        
        const segmentWidth = 300;
        const numSegments = Math.ceil(viewW / segmentWidth) + 3;
        const startSeg = Math.floor(camX / segmentWidth) - 1;
        const time = scene.time.now * 0.0003;
        
        for (let i = 0; i < numSegments; i++) {
            const seg = startSeg + i;
            const x = seg * segmentWidth;
            const waveOffset = Math.sin(time + seg * 1.8) * 25;
            const layerOffset = layer * 25;
            const segW = segmentWidth + Phaser.Math.Between(-20, 20);
            
            fogGfx.fillRect(x, y + waveOffset + layerOffset, segW, h / 4);
        }
    }
}

/**
 * Configura a escala do jogo para caber no monitor (evita barra de tarefas cobrindo)
 */
function setupResponsiveScale(game) {
    const scaleManager = game.scale;
    
    // Força recálculo no resize
    scaleManager.on('resize', (gameSize, baseSize, displaySize, resolution) => {
        const canvas = game.canvas;
        if (!canvas) return;
        
        // Ajusta altura para deixar pequena margem (evita barra de tarefas)
        const windowHeight = window.innerHeight;
        const windowWidth = window.innerWidth;
        const gameAspect = 1280 / 720;
        const windowAspect = windowWidth / windowHeight;
        
        let displayWidth, displayHeight;
        
        if (windowAspect > gameAspect) {
            // Janela mais larga - altura limita
            displayHeight = windowHeight * 0.98; // 2% de margem
            displayWidth = displayHeight * gameAspect;
        } else {
            // Janela mais alta - largura limita
            displayWidth = windowWidth * 0.98;
            displayHeight = displayWidth / gameAspect;
        }
        
        // Aplica se diferente do atual
        if (Math.abs(canvas.width - displayWidth) > 2 || Math.abs(canvas.height - displayHeight) > 2) {
            canvas.style.width = `${displayWidth}px`;
            canvas.style.height = `${displayHeight}px`;
        }
    });
    
    // Trigger inicial
    if (game.canvas) {
        scaleManager.resize(window.innerWidth, window.innerHeight);
    }
}

/**
 * Cria painel HUD semi-transparente (para não esconder chão/inimigos atrás)
 */
function createSemiTransparentPanel(scene, x, y, width, height, options = {}) {
    const {
        bgColor = 0x0a0806,
        bgAlpha = 0.75,
        borderColor = 0x2a2620,
        borderAlpha = 0.6,
        borderWidth = 2,
        radius = 8,
        glowColor = 0x444466,
        glowAlpha = 0.3
    } = options;
    
    const container = scene.add.container(x, y);
    const gfx = scene.add.graphics();
    
    // Glow externo
    if (glowAlpha > 0) {
        gfx.fillStyle(glowColor, glowAlpha);
        gfx.fillRoundedRect(-width/2 - 4, -height/2 - 4, width + 8, height + 8, radius + 4);
    }
    
    // Fundo semi-transparente
    gfx.fillStyle(bgColor, bgAlpha);
    gfx.fillRoundedRect(-width/2, -height/2, width, height, radius);
    
    // Borda
    gfx.lineStyle(borderWidth, borderColor, borderAlpha);
    gfx.strokeRoundedRect(-width/2, -height/2, width, height, radius);
    
    // Linha de destaque no topo
    gfx.lineStyle(1, 0x446688, 0.4);
    gfx.beginPath();
    gfx.moveTo(-width/2 + radius, -height/2);
    gfx.lineTo(width/2 - radius, -height/2);
    gfx.strokePath();
    
    container.add(gfx);
    container.bgGraphics = gfx;
    
    return container;
}

// Exporta para uso global (window) e CommonJS (testes)
if (typeof window !== 'undefined') {
    window.GroundBackgroundSystem = {
        GROUND_BG_CONFIG,
        createGroundBackground,
        createSemiTransparentPanel,
        setupResponsiveScale,
        createStarLayer,
        createMountainLayer,
        createGroundTexture,
        createGroundDetails,
        drawProceduralFog
    };
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        GROUND_BG_CONFIG,
        createGroundBackground,
        createSemiTransparentPanel,
        setupResponsiveScale,
        createStarLayer,
        createMountainLayer,
        createGroundTexture,
        createGroundDetails,
        drawProceduralFog
    };
}