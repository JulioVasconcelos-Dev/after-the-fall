'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createSandbox } = require('../helpers/sandbox');

function setup(seed = {}) {
    const sandbox = createSandbox({ localStorage: seed });
    sandbox.load('js/systems/SettingsManager.js');
    sandbox.load('js/systems/AudioManager.js');
    return sandbox;
}

function approx(value) {
    return Math.round(Number(value) * 1000) / 1000;
}

test('AudioManager: registerPhaserSound aplica volume da categoria (sem master)', () => {
    const sandbox = setup();
    const sound = { volume: 1, destroyed: false };
    sandbox.set('__sound', sound);
    sandbox.evaluate('AudioManager.registerPhaserSound(__sound, "music", 0.5)');
    assert.equal(approx(sound.volume), 0.35);
});

test('AudioManager: applyAll atualiza som registrado ao mudar categoria', () => {
    const sandbox = setup();
    const sound = { volume: 1, destroyed: false };
    sandbox.set('__sound', sound);
    sandbox.evaluate('AudioManager.registerPhaserSound(__sound, "sfx", 0.4); SettingsManager.setSfxVolume(0.25); AudioManager.applyAll()');
    assert.equal(approx(sound.volume), 0.1);
});

test('AudioManager: registerHtmlAudio aplica master vezes categoria', () => {
    const sandbox = setup();
    const audio = { volume: 1 };
    sandbox.set('__audio', audio);
    sandbox.evaluate('AudioManager.registerHtmlAudio(__audio, "sfx", 0.5)');
    assert.equal(approx(audio.volume), 0.245);
});

test('AudioManager: getHtmlVolume combina master e categoria', () => {
    const sandbox = setup();
    sandbox.evaluate('SettingsManager.setMasterVolume(0.5); SettingsManager.setSfxVolume(0.4)');
    assert.equal(approx(sandbox.evaluate('AudioManager.getHtmlVolume("sfx")')), 0.2);
});

test('AudioManager: applyAll ignora sons destruidos', () => {
    const sandbox = setup();
    const sound = { volume: 1, destroyed: true };
    sandbox.set('__sound', sound);
    sandbox.evaluate('AudioManager.registerPhaserSound(__sound, "sfx", 0.5); AudioManager.applyAll()');
    assert.equal(sandbox.evaluate('AudioManager._phaserSounds.length'), 0);
});

test('AudioManager: clear remove todos os registros', () => {
    const sandbox = setup();
    sandbox.evaluate('AudioManager.registerPhaserSound({ volume: 1 }, "sfx", 1); AudioManager.registerHtmlAudio({ volume: 1 }, "music", 1); AudioManager.clear()');
    assert.equal(sandbox.evaluate('AudioManager._phaserSounds.length'), 0);
    assert.equal(sandbox.evaluate('AudioManager._htmlAudios.length'), 0);
});
