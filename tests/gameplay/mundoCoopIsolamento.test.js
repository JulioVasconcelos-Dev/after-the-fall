'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { ROOT } = require('../helpers/sandbox');

function read(relativePath) {
    return fs.readFileSync(path.join(ROOT, relativePath), 'utf8');
}

test('Fase 1 nao cria o fundo procedural do coop', () => {
    const source = read('js/main.js');

    assert.doesNotMatch(source, /GroundBackgroundSystem\.createGroundBackground/);
    assert.doesNotMatch(source, /this\.groundBgSystem/);
    assert.match(source, /ground = this\.add\.rectangle\(mapWorldWidth \/ 2, 680, mapWorldWidth, 80, 0xffffff, 0\)/);
});

test('Fase 1 mantem a camera corrigida apos remover o fundo do coop', () => {
    const source = read('js/main.js');

    assert.match(source, /configurarCameraDeMundo\(this, player, LARGURA_FASE1_VISUAL, mapWorldHeight/);
    assert.match(source, /const LARGURA_FASE1_VISUAL = 8300/);
    assert.doesNotMatch(source, /setBounds\(0, 0, FASE1_LARGURA_VISUAL, 640\)/);
});

test('Coop continua com seu proprio fundo e resolucao logica fixa', () => {
    const source = read('js/scenes/CoopSurvivalScene.js');

    assert.match(source, /GroundBackgroundSystem\.createGroundBackground/);
    assert.match(source, /mapWidth: COOP_CONFIG\.mapaLargura/);
    assert.match(source, /this\.cameras\.main\.setBounds\(0, 0, COOP_CONFIG\.mapaLargura, 720\)/);
    assert.doesNotMatch(source, /setupResponsiveScale/);
    assert.doesNotMatch(source, /_onResize/);
});

test('GroundBackgroundSystem nao altera mais o tamanho logico do jogo', () => {
    const source = read('js/systems/GroundBackgroundSystem.js');

    assert.doesNotMatch(source, /function setupResponsiveScale/);
    assert.doesNotMatch(source, /setupResponsiveScale,/);
    assert.doesNotMatch(source, /scaleManager\.resize/);
    assert.doesNotMatch(source, /window\.innerWidth/);
    assert.doesNotMatch(source, /window\.innerHeight/);
});

test('Configuracao do Phaser preserva 1280x720 com Scale.FIT', () => {
    const source = read('js/main.js');

    assert.match(source, /width:\s*1280/);
    assert.match(source, /height:\s*720/);
    assert.match(source, /mode:\s*Phaser\.Scale\.FIT/);
    assert.match(source, /autoCenter:\s*Phaser\.Scale\.CENTER_BOTH/);
});
