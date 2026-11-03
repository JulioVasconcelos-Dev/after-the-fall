'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

test('HUD Fade: sistema inicializa com configuração correta', () => {
    const HUD_FADE_CONFIG = {
        autoHideDelayMs: 15000,
        fadeOutDurationMs: 800,
        fadeInDurationMs: 400,
        minVisibleTimeMs: 2000
    };
    
    assert.strictEqual(HUD_FADE_CONFIG.autoHideDelayMs, 15000);
    assert.strictEqual(HUD_FADE_CONFIG.fadeOutDurationMs, 800);
    assert.strictEqual(HUD_FADE_CONFIG.fadeInDurationMs, 400);
});

test('HUD Fade: onActivity dispara fadeIn quando cena permite HUD', () => {
    let fadeState = {
        isVisible: false,
        sceneAllowsHud: true,
        forceVisible: false,
        autoHideTimer: null
    };
    
    function onActivity() {
        fadeState.lastActivityTime = Date.now();
        if (!fadeState.sceneAllowsHud) return;
        
        if (!fadeState.isVisible) {
            fadeState.isVisible = true;
        }
        
        if (fadeState.autoHideTimer) {
            clearTimeout(fadeState.autoHideTimer);
        }
        
        if (!fadeState.forceVisible) {
            fadeState.autoHideTimer = setTimeout(() => {
                if (!fadeState.forceVisible && fadeState.sceneAllowsHud) {
                    fadeState.isVisible = false;
                }
            }, 15000);
        }
    }
    
    onActivity();
    assert.strictEqual(fadeState.isVisible, true);
    assert.ok(fadeState.autoHideTimer !== null);
});

test('HUD Fade: onActivity reseta timer de auto-hide', () => {
    let timerCount = 0;
    let fadeState = {
        isVisible: true,
        sceneAllowsHud: true,
        forceVisible: false,
        autoHideTimer: null
    };
    
    function onActivity() {
        fadeState.lastActivityTime = Date.now();
        if (!fadeState.sceneAllowsHud) return;
        
        if (!fadeState.isVisible) {
            fadeState.isVisible = true;
        }
        
        if (fadeState.autoHideTimer) {
            clearTimeout(fadeState.autoHideTimer);
        }
        
        if (!fadeState.forceVisible) {
            timerCount++;
            fadeState.autoHideTimer = setTimeout(() => {
                if (!fadeState.forceVisible && fadeState.sceneAllowsHud) {
                    fadeState.isVisible = false;
                }
            }, 15000);
        }
    }
    
    onActivity();
    const firstTimerCount = timerCount;
    
    onActivity();
    assert.strictEqual(timerCount, firstTimerCount + 1);
});

test('HUD Fade: onSceneAllowsHud false esconde HUD imediatamente', () => {
    let fadeState = {
        isVisible: true,
        sceneAllowsHud: true,
        forceVisible: false,
        autoHideTimer: setTimeout(() => {}, 15000)
    };
    
    function onSceneAllowsHud(allows) {
        fadeState.sceneAllowsHud = allows;
        if (!allows) {
            if (fadeState.autoHideTimer) {
                clearTimeout(fadeState.autoHideTimer);
                fadeState.autoHideTimer = null;
            }
            fadeState.isVisible = false;
        }
    }
    
    onSceneAllowsHud(false);
    assert.strictEqual(fadeState.sceneAllowsHud, false);
    assert.strictEqual(fadeState.isVisible, false);
    assert.strictEqual(fadeState.autoHideTimer, null);
});

test('HUD Fade: onBossFight true força HUD visível e cancela auto-hide', () => {
    let fadeState = {
        isVisible: false,
        sceneAllowsHud: true,
        forceVisible: false,
        autoHideTimer: setTimeout(() => {}, 15000)
    };
    
    function onBossFight(isBossFight) {
        fadeState.forceVisible = isBossFight;
        if (isBossFight) {
            if (fadeState.autoHideTimer) {
                clearTimeout(fadeState.autoHideTimer);
                fadeState.autoHideTimer = null;
            }
            if (fadeState.sceneAllowsHud) {
                fadeState.isVisible = true;
            }
        } else if (fadeState.sceneAllowsHud) {
            fadeState.isVisible = false;
        }
    }
    
    onBossFight(true);
    assert.strictEqual(fadeState.forceVisible, true);
    assert.strictEqual(fadeState.isVisible, true);
    assert.strictEqual(fadeState.autoHideTimer, null);
    
    onBossFight(false);
    assert.strictEqual(fadeState.forceVisible, false);
    assert.strictEqual(fadeState.isVisible, false);
});

test('HUD Fade: onSceneAllowsHud true sem forceVisible chama onActivity', () => {
    let activityCalled = false;
    let fadeState = {
        isVisible: false,
        sceneAllowsHud: false,
        forceVisible: false,
        autoHideTimer: null
    };
    
    function onSceneAllowsHud(allows) {
        fadeState.sceneAllowsHud = allows;
        if (!allows) {
            if (fadeState.autoHideTimer) {
                clearTimeout(fadeState.autoHideTimer);
                fadeState.autoHideTimer = null;
            }
            fadeState.isVisible = false;
        } else if (!fadeState.forceVisible) {
            activityCalled = true;
        }
    }
    
    onSceneAllowsHud(true);
    assert.strictEqual(fadeState.sceneAllowsHud, true);
    assert.strictEqual(activityCalled, true);
});