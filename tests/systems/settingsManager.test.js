'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createSandbox } = require('../helpers/sandbox');
const { createElement } = require('../helpers/fakeDom');

function setup(seed = {}) {
    const sandbox = createSandbox({ localStorage: seed });
    sandbox.load('js/systems/SettingsManager.js');
    return sandbox;
}

test('SettingsManager: get usa valor padrao quando nao ha save', () => {
    const sandbox = setup();
    assert.equal(sandbox.evaluate('SettingsManager.get("volume")'), 0.7);
    assert.equal(sandbox.evaluate('SettingsManager.get("showFps")'), false);
});

test('SettingsManager: get retorna padrao para chave desconhecida', () => {
    const sandbox = setup();
    assert.equal(sandbox.evaluate('SettingsManager.get("inexistente")'), undefined);
});

test('SettingsManager: get le valor persistido', () => {
    const sandbox = setup({ atf_settings: JSON.stringify({ volume: 0.25 }) });
    assert.equal(sandbox.evaluate('SettingsManager.get("volume")'), 0.25);
});

test('SettingsManager: getAll mistura padroes com save', () => {
    const sandbox = setup({ atf_settings: JSON.stringify({ showFps: true }) });
    const all = sandbox.evaluate('SettingsManager.getAll()');
    assert.equal(all.volume, 0.7);
    assert.equal(all.fullscreen, true);
    assert.equal(all.showFps, true);
});

test('SettingsManager: set persiste configuracao', () => {
    const sandbox = setup();
    sandbox.evaluate('SettingsManager.set("volume", 0.4)');
    const saved = JSON.parse(sandbox.localStorage.getItem('atf_settings'));
    assert.equal(saved.volume, 0.4);
});

test('SettingsManager: onChange recebe chave e valor', () => {
    const sandbox = setup();
    sandbox.evaluate('__recebido = null; SettingsManager.onChange((k, v) => { __recebido = [k, v]; }); SettingsManager.set("showFps", true)');
    assert.deepEqual(sandbox.evaluate('__recebido'), ['showFps', true]);
});

test('SettingsManager: erro em listener nao interrompe outros listeners', () => {
    const sandbox = setup();
    sandbox.evaluate(`
        __contador = 0;
        SettingsManager.onChange(() => { throw new Error("falhou"); });
        SettingsManager.onChange(() => { __contador++; });
        SettingsManager.set("volume", 0.2);
    `);
    assert.equal(sandbox.evaluate('__contador'), 1);
});

test('SettingsManager: brightness padrao nao cria filtro CSS', () => {
    const sandbox = setup();
    const canvas = createElement('canvas');
    sandbox.document._set('game-canvas', canvas);

    sandbox.evaluate('SettingsManager._applyBrightness()');
    assert.equal(canvas.style.filter, 'none');

    sandbox.evaluate('SettingsManager.setBrightness(0.8)');
    assert.equal(canvas.style.filter, 'brightness(0.8)');
});

test('SettingsManager: setVolume limita valor abaixo de zero', () => {
    const sandbox = setup();
    sandbox.evaluate('SettingsManager.setVolume(-3)');
    assert.equal(sandbox.evaluate('SettingsManager.get("volume")'), 0);
});

test('SettingsManager: setVolume limita valor acima de um', () => {
    const sandbox = setup();
    sandbox.evaluate('SettingsManager.setVolume(4)');
    assert.equal(sandbox.evaluate('SettingsManager.get("volume")'), 1);
});

test('SettingsManager: setVolume atualiza volume do jogo e audio do menu', () => {
    const sandbox = setup();
    const menuAudio = createElement('audio');
    sandbox.document._set('som-hover-menu', menuAudio);
    sandbox.set('game', { sound: { volume: 1 } });
    sandbox.evaluate('SettingsManager.setVolume(0.5)');
    assert.equal(sandbox.evaluate('game.sound.volume'), 0.5);
    assert.equal(menuAudio.volume, 0.05);
});

test('SettingsManager: applyShowFps notifica toggle global', () => {
    const sandbox = setup();
    let recebido = null;
    sandbox.window.toggleFpsDisplay = (value) => {
        recebido = value;
    };
    sandbox.evaluate('SettingsManager.applyShowFps(true)');
    assert.equal(recebido, true);
    assert.equal(sandbox.evaluate('SettingsManager.get("showFps")'), true);
});

test('SettingsManager: applyAll aplica volume e fps', () => {
    const sandbox = setup({ atf_settings: JSON.stringify({ volume: 0.3, showFps: true }) });
    sandbox.set('game', { sound: { volume: 1 } });
    let fpsRecebido = null;
    sandbox.window.toggleFpsDisplay = (value) => {
        fpsRecebido = value;
    };
    sandbox.evaluate('SettingsManager.applyAll()');
    assert.equal(sandbox.evaluate('game.sound.volume'), 0.3);
    assert.equal(fpsRecebido, true);
});

test('SettingsManager: applyFullscreen ativa fullscreen do navegador', () => {
    const sandbox = setup();
    let pediuFullscreen = false;
    sandbox.document.documentElement.requestFullscreen = () => {
        pediuFullscreen = true;
        return Promise.resolve();
    };
    sandbox.evaluate('SettingsManager.applyFullscreen(true)');
    assert.equal(pediuFullscreen, true);
    assert.equal(sandbox.evaluate('SettingsManager.get("fullscreen")'), true);
});

test('SettingsManager: applyFullscreen desativa quando esta em fullscreen', () => {
    const sandbox = setup();
    let saiuFullscreen = false;
    sandbox.document.fullscreenElement = {};
    sandbox.document.exitFullscreen = () => {
        saiuFullscreen = true;
        return Promise.resolve();
    };
    sandbox.evaluate('SettingsManager.applyFullscreen(false)');
    assert.equal(saiuFullscreen, true);
    assert.equal(sandbox.evaluate('SettingsManager.get("fullscreen")'), false);
});

test('SettingsManager: migra volume legado para masterVolume', () => {
    const sandbox = setup({ atf_settings: JSON.stringify({ volume: 0.35 }) });
    assert.equal(sandbox.evaluate('SettingsManager.get("masterVolume")'), 0.35);
    assert.equal(sandbox.evaluate('SettingsManager.get("volume")'), 0.35);
});

test('SettingsManager: setMasterVolume mantem alias volume sincronizado', () => {
    const sandbox = setup();
    sandbox.evaluate('SettingsManager.setMasterVolume(0.42)');
    assert.equal(sandbox.evaluate('SettingsManager.get("volume")'), 0.42);
});

test('SettingsManager: valores invalidos caem no padrao', () => {
    const sandbox = setup({ atf_settings: JSON.stringify({ musicVolume: 'abc', brightness: 99, showFps: 'sim' }) });
    assert.equal(sandbox.evaluate('SettingsManager.get("musicVolume")'), 0.7);
    assert.equal(sandbox.evaluate('SettingsManager.get("brightness")'), 1.5);
    assert.equal(sandbox.evaluate('SettingsManager.get("showFps")'), true);
});

test('SettingsManager: reduceMotion inicia desligado e persiste', () => {
    const sandbox = setup();
    assert.equal(sandbox.evaluate('SettingsManager.get("reduceMotion")'), false);
    sandbox.evaluate('SettingsManager.setReduceMotion(true)');
    assert.equal(sandbox.evaluate('SettingsManager.get("reduceMotion")'), true);
});

test('SettingsManager: applyShake respeita screenShake desligado', () => {
    const sandbox = setup();
    const camera = { calls: 0, shake() { this.calls++; } };
    sandbox.set('__cam', camera);
    sandbox.evaluate('SettingsManager.setScreenShake(false); SettingsManager.applyShake(__cam, 100, 0.01)');
    assert.equal(camera.calls, 0);
});

test('SettingsManager: applyShake respeita reduceMotion ligado', () => {
    const sandbox = setup();
    const camera = { calls: 0, shake() { this.calls++; } };
    sandbox.set('__cam', camera);
    sandbox.evaluate('SettingsManager.setScreenShake(true); SettingsManager.setReduceMotion(true); SettingsManager.applyShake(__cam, 100, 0.01)');
    assert.equal(camera.calls, 0);
});

test('SettingsManager: applyShake aplica quando permitido', () => {
    const sandbox = setup();
    const camera = { calls: 0, shake() { this.calls++; } };
    sandbox.set('__cam', camera);
    sandbox.evaluate('SettingsManager.setScreenShake(true); SettingsManager.setReduceMotion(false); SettingsManager.applyShake(__cam, 100, 0.01)');
    assert.equal(camera.calls, 1);
});

test('SettingsManager: offChange remove listener', () => {
    const sandbox = setup();
    sandbox.evaluate(`
        __contador = 0;
        const unsubscribe = SettingsManager.onChange(() => { __contador++; });
        unsubscribe();
        SettingsManager.set('showFps', true);
    `);
    assert.equal(sandbox.evaluate('__contador'), 0);
});

test('SettingsManager: resetDefaults restaura valores padrao', () => {
    const sandbox = setup();
    sandbox.evaluate('SettingsManager.setMasterVolume(0.1); SettingsManager.setScreenShake(false); SettingsManager.resetDefaults()');
    assert.equal(sandbox.evaluate('SettingsManager.get("masterVolume")'), 0.7);
    assert.equal(sandbox.evaluate('SettingsManager.get("screenShake")'), true);
});

test('SettingsManager: getCoopP1Keys retorna keycodes Phaser padrao', () => {
    const sandbox = setup();
    // Mock Phaser.KeyCodes
    sandbox.set('Phaser', {
        Input: {
            Keyboard: {
                KeyCodes: {
                    A: 65, D: 68, W: 87, S: 83, K: 75, Q: 81,
                    SPACE: 32, SHIFT: 16, L: 76, E: 69,
                    ONE: 49, TWO: 50, THREE: 51
                }
            }
        }
    });
    const keys = sandbox.evaluate('SettingsManager.getCoopP1Keys()');
    assert.equal(keys.esquerda, 65);  // A
    assert.equal(keys.direita, 68);   // D
    assert.equal(keys.cima, 87);      // W
    assert.equal(keys.baixo, 83);     // S
    assert.equal(keys.ataque, 75);    // K
    assert.equal(keys.esquiva, 81);   // Q
    assert.equal(keys.pular, 32);     // SPACE
    assert.equal(keys.corrida, 16);   // SHIFT
    assert.equal(keys.defesa, 76);    // L
    assert.equal(keys.item, 69);      // E
    assert.equal(keys.slot1, 49);     // 1
    assert.equal(keys.slot2, 50);     // 2
    assert.equal(keys.slot3, 51);     // 3
});

test('SettingsManager: getCoopP2Keys retorna keycodes Phaser padrao', () => {
    const sandbox = setup();
    sandbox.set('Phaser', {
        Input: {
            Keyboard: {
                KeyCodes: {
                    LEFT: 37, RIGHT: 39, UP: 38, DOWN: 40,
                    ENTER: 13
                }
            }
        }
    });
    const keys = sandbox.evaluate('SettingsManager.getCoopP2Keys()');
    assert.equal(keys.esquerda, 37);   // LEFT
    assert.equal(keys.direita, 39);    // RIGHT
    assert.equal(keys.cima, 38);       // UP
    assert.equal(keys.baixo, 40);      // DOWN
    assert.equal(keys.esquiva, 40);    // DOWN
    assert.equal(keys.pular, 38);      // UP
    assert.equal(keys.comprar, 13);    // ENTER
});

test('SettingsManager: getCoopP1KeyStrings retorna strings de codigo padrao', () => {
    const sandbox = setup();
    const strings = sandbox.evaluate('SettingsManager.getCoopP1KeyStrings()');
    assert.equal(strings.esquerda, 'KeyA');
    assert.equal(strings.direita, 'KeyD');
    assert.equal(strings.cima, 'KeyW');
    assert.equal(strings.baixo, 'KeyS');
    assert.equal(strings.ataque, 'KeyK');
    assert.equal(strings.esquiva, 'KeyQ');
    assert.equal(strings.pular, 'Space');
    assert.equal(strings.corrida, 'ShiftLeft');
    assert.equal(strings.defesa, 'KeyL');
    assert.equal(strings.item, 'KeyE');
    assert.equal(strings.slot1, 'Digit1');
    assert.equal(strings.slot2, 'Digit2');
    assert.equal(strings.slot3, 'Digit3');
});

test('SettingsManager: getCoopP2KeyStrings retorna strings de codigo padrao', () => {
    const sandbox = setup();
    const strings = sandbox.evaluate('SettingsManager.getCoopP2KeyStrings()');
    assert.equal(strings.esquerda, 'ArrowLeft');
    assert.equal(strings.direita, 'ArrowRight');
    assert.equal(strings.cima, 'ArrowUp');
    assert.equal(strings.baixo, 'ArrowDown');
    assert.equal(strings.esquiva, 'ArrowDown');
    assert.equal(strings.pular, 'ArrowUp');
    assert.equal(strings.comprar, 'Enter');
});

test('SettingsManager: setCoopP1Key persiste nova tecla', () => {
    const sandbox = setup();
    sandbox.evaluate('SettingsManager.setCoopP1Key("ataque", "KeyJ")');
    const saved = JSON.parse(sandbox.localStorage.getItem('atf_settings'));
    assert.equal(saved.coopP1Ataque, 'KeyJ');
    const strings = sandbox.evaluate('SettingsManager.getCoopP1KeyStrings()');
    assert.equal(strings.ataque, 'KeyJ');
});

test('SettingsManager: setCoopP2Key persiste nova tecla', () => {
    const sandbox = setup();
    sandbox.evaluate('SettingsManager.setCoopP2Key("esquerda", "KeyA")');
    const saved = JSON.parse(sandbox.localStorage.getItem('atf_settings'));
    assert.equal(saved.coopP2Esquerda, 'KeyA');
    const strings = sandbox.evaluate('SettingsManager.getCoopP2KeyStrings()');
    assert.equal(strings.esquerda, 'KeyA');
});

test('SettingsManager: getCoopP1Keys usa save customizado', () => {
    const sandbox = setup({ atf_settings: JSON.stringify({ coopP1Ataque: 'KeyJ', coopP1Esquerda: 'ArrowLeft' }) });
    sandbox.set('Phaser', {
        Input: {
            Keyboard: {
                KeyCodes: {
                    KeyJ: 74, ArrowLeft: 37, KeyD: 68
                }
            }
        }
    });
    const keys = sandbox.evaluate('SettingsManager.getCoopP1Keys()');
    assert.equal(keys.ataque, 74);
    assert.equal(keys.esquerda, 37);
    // Outros permanecem padrao
    assert.equal(keys.direita, 68);
});

test('SettingsManager: getCoopP2Keys usa save customizado', () => {
    const sandbox = setup({ atf_settings: JSON.stringify({ coopP2Esquerda: 'KeyA', coopP2Comprar: 'Space' }) });
    sandbox.set('Phaser', {
        Input: {
            Keyboard: {
                KeyCodes: {
                    KeyA: 65, Space: 32, ArrowRight: 39
                }
            }
        }
    });
    const keys = sandbox.evaluate('SettingsManager.getCoopP2Keys()');
    assert.equal(keys.esquerda, 65);
    assert.equal(keys.comprar, 32);
    assert.equal(keys.direita, 39);
});

test('SettingsManager: resetDefaults remove keybinds coop', () => {
    const sandbox = setup();
    sandbox.evaluate('SettingsManager.setCoopP1Key("ataque", "KeyJ"); SettingsManager.setCoopP2Key("esquerda", "KeyA"); SettingsManager.resetDefaults()');
    const strings1 = sandbox.evaluate('SettingsManager.getCoopP1KeyStrings()');
    const strings2 = sandbox.evaluate('SettingsManager.getCoopP2KeyStrings()');
    assert.equal(strings1.ataque, 'KeyK');
    assert.equal(strings2.esquerda, 'ArrowLeft');
});
