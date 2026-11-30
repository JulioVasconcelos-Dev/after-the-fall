'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { ROOT } = require('../helpers/sandbox');

function read(relativePath) {
    return fs.readFileSync(path.join(ROOT, relativePath), 'utf8');
}

function exists(relativePath) {
    return fs.existsSync(path.join(ROOT, relativePath));
}

test('Estrutura: package.json define entrada Electron e scripts', () => {
    const pkg = JSON.parse(read('package.json'));
    assert.equal(pkg.name, 'after-the-fall');
    assert.equal(pkg.main, 'electron.js');
    assert.equal(pkg.scripts.start, '.\\node_modules\\.bin\\electron.cmd .');
    assert.equal(pkg.scripts.build, 'electron-builder');
    assert.equal(pkg.scripts.test, 'node --test');
});

test('Estrutura: electron carrega a pagina inicial', () => {
    const source = read('electron.js');
    assert.match(source, /loadFile\(path\.join\(__dirname, "html", "Pg_inicial\.html"\)\)/);
});

test('Estrutura: electron abre em 1280x720 e tela cheia', () => {
    const source = read('electron.js');
    assert.match(source, /width:\s*1280/);
    assert.match(source, /height:\s*720/);
    assert.match(source, /setFullScreen\(true\)/);
});

test('Estrutura: electron habilita integracao necessaria para fullscreen', () => {
    const source = read('electron.js');
    assert.match(source, /ipcMain\.on\("set-fullscreen"/);
    assert.match(source, /ipcMain\.on\("toggle-fullscreen"/);
    assert.match(source, /nodeIntegration:\s*true/);
});

test('Estrutura: electron honra fullscreen salvo apos carregar a pagina', () => {
    const source = read('electron.js');
    assert.match(source, /did-finish-load/);
    assert.match(source, /atf_settings/);
    assert.match(source, /setFullScreen\(querTelaCheia\)/);
});

test('Estrutura: electron limpa service workers locais antes de abrir a janela', () => {
    const source = read('electron.js');

    assert.match(source, /const \{ BrowserWindow, app, ipcMain, session \} = require\("electron"\)/);
    assert.match(source, /clearStorageData\(\{ storages: \["serviceworkers"\] \}\)/);
    assert.match(source, /await limparServiceWorkersLocais\(\)/);
});

test('Estrutura: electron evita processos duplicados', () => {
    const source = read('electron.js');

    assert.match(source, /app\.requestSingleInstanceLock\(\)/);
    assert.match(source, /app\.on\("second-instance"/);
});

test('Estrutura: paginas secundarias carregam SettingsManager', () => {
    ['saves.html', 'controles.html', 'creditos.html'].forEach((file) => {
        assert.match(read(path.join('html', file)), /SettingsManager\.js/, file);
    });
});

test('Estrutura: jogo e menu carregam AudioManager', () => {
    assert.match(read('html/jogo.html'), /AudioManager\.js/);
    assert.match(read('html/Pg_inicial.html'), /AudioManager\.js/);
});

test('Estrutura: todas as paginas HTML existem', () => {
    ['Pg_inicial.html', 'jogo.html', 'HUD.html', 'saves.html', 'controles.html', 'creditos.html'].forEach((file) => {
        assert.equal(exists(path.join('html', file)), true, file);
    });
});

test('Estrutura: todos os CSS existem', () => {
    ['pg_inicial.css', 'jogo.css', 'hud.css'].forEach((file) => {
        assert.equal(exists(path.join('css', file)), true, file);
    });
});

test('Estrutura: jogo.html carrega Phaser pelo CDN oficial', () => {
    const html = read('html/jogo.html');
    assert.match(html, /cdn\.jsdelivr\.net\/npm\/phaser@3\/dist\/phaser\.js/);
});

test('Estrutura: jogo.css deixa o ScaleManager centralizar o canvas', () => {
    const source = read('css/jogo.css');
    assert.doesNotMatch(source, /justify-content\s*:\s*center/);
    assert.match(source, /body\s*>\s*canvas\s*\{[^}]*display\s*:\s*block/);
});

test('Estrutura: todos os scripts locais de jogo.html existem', () => {
    const html = read('html/jogo.html');
    const refs = Array.from(html.matchAll(/<script[^>]+src="([^"]+)"/g))
        .map((match) => match[1].split('?')[0])
        .filter((ref) => !ref.startsWith('http'));
    refs.forEach((ref) => {
        assert.equal(exists(path.join('html', ref)), true, ref);
    });
});

test('Estrutura: scripts respeitam ordem de dependencia', () => {
    const html = read('html/jogo.html');
    const refs = Array.from(html.matchAll(/<script[^>]+src="([^"]+)"/g)).map((match) => match[1].split('?')[0]);
    const index = (name) => refs.indexOf(name);
    assert.ok(index('../js/systems/SaveManager.js') < index('../js/main.js'));
    assert.ok(index('../js/entities/Enemy.js') < index('../js/main.js'));
    assert.ok(index('../js/entities/Boss.js') < index('../js/main.js'));
    assert.ok(index('../js/systems/SoulOrbManager.js') < index('../js/systems/LightingSystem.js'));
    assert.ok(index('../js/systems/LightingSystem.js') < index('../js/scenes/Fase2Scene.js'));
    assert.ok(index('../js/systems/LightingSystem.js') < index('../js/main.js'));
    assert.ok(index('../js/systems/LoucuraSystem.js') < index('../js/main.js'));
    assert.ok(index('../js/main.js') < index('../js/systems/LoucuraOverlay.js'));
});

test('Estrutura: assets principais do jogador existem', () => {
    [
        'assets/cruz.png',
        'assets/agua_benta.png',
        'assets/sprites/player/idle.png',
        'assets/sprites/player/walk.png',
        'assets/sprites/player/run.png',
        'assets/sprites/player/morte.png',
        'assets/sprites/player/defesa.png',
        'assets/sprites/player/ataque_1.png',
        'assets/sprites/player/ataque_2.png',
        'assets/sprites/player/ataque_3.png',
        'assets/sprites/player/player_jump.png',
        'assets/sprites/player/player_jump2.png'
    ].forEach((file) => assert.equal(exists(file), true, file));
});

test('Estrutura: assets de mapa, inimigos, bau e checkpoint existem', () => {
    [
        'assets/maps/cidade_fundo.png',
        'assets/maps/cidade_meio.png',
        'assets/maps/cidade_frente.png',
        'assets/maps/nuvens.png',
        'assets/maps/Corredor.png',
        'assets/sprites/fantasma1.png',
        'assets/sprites/minotauro/minotauro_idle.png',
        'assets/sprites/chests/bau_fechado.png',
        'assets/sprites/checkpoints/estatua_checkpoint.png',
        'assets/sprites/primeiroboss/boss_1.png'
    ].forEach((file) => assert.equal(exists(file), true, file));
});

test('Estrutura: sons principais existem', () => {
    [
        'assets/sounds/sword.mp3',
        'assets/sounds/step.mp3',
        'assets/sounds/vento.mp3',
        'assets/sounds/piano.mp3'
    ].forEach((file) => assert.equal(exists(file), true, file));
});

test('Estrutura: main.js registra todas as cenas do jogo', () => {
    const source = read('js/main.js');
    ['CenaLoading', 'CenaCutscene', 'CasaScene', 'CorredorScene', 'CenaJogo', 'CenaFinal', 'Fase2Scene'].forEach((scene) => {
        assert.match(source, new RegExp(scene));
    });
});

test('Estrutura: apartamento passa pelo corredor antes do mundo exterior', () => {
    const casa = read('js/scenes/CasaScene.js');
    const corredor = read('js/scenes/CorredorScene.js');

    assert.match(casa, /TransicaoManager\.ir\(this, "CorredorScene"\)/);
    assert.match(corredor, /TransicaoManager\.ir\(this, "CenaJogo"\)/);
});

test('Estrutura: Fase2Scene inicializa inventario e tecla E', () => {
    const source = read('js/scenes/Fase2Scene.js');
    assert.match(source, /inventoryKey\s*=\s*this\.input\.keyboard\.addKey\(Phaser\.Input\.Keyboard\.KeyCodes\.E\)/);
    assert.match(source, /criarInventario\(this\)/);
    assert.match(source, /sincronizarInventarioManager\(\)/);
    assert.match(source, /_atualizarPausaInventario\(\)/);
});

test('Estrutura: tela de tutorial com ENTER foi removida', () => {
    const source = read('js/main.js');
    assert.doesNotMatch(source, /filtroControles/);
    assert.doesNotMatch(source, /Pressione ENTER para iniciar/);
    assert.match(source, /this\.jogoIniciado = true/);
});

test('Estrutura: configuracao do Phaser usa resolucao fixa e FIT', () => {
    const source = read('js/main.js');
    assert.match(source, /width:\s*1280/);
    assert.match(source, /height:\s*720/);
    assert.match(source, /mode:\s*Phaser\.Scale\.FIT/);
    assert.match(source, /autoCenter:\s*Phaser\.Scale\.CENTER_BOTH/);
});

test('Estrutura: fisica arcade usa gravidade 1000', () => {
    const source = read('js/main.js');
    assert.match(source, /default:\s*"arcade"/);
    assert.match(source, /gravity:\s*\{\s*y:\s*1000\s*\}/);
});

test('Estrutura: Projeto.txt descreve conceito, fases e sistemas', () => {
    const source = read('Projeto.txt');
    assert.match(source, /AFTER THE FALL/);
    assert.match(source, /Sistema de Loucura/);
    assert.match(source, /Cidade destruída/);
    assert.match(source, /Igreja abandonada/);
    assert.match(source, /Deserto pós-apocalíptico/);
    assert.match(source, /Gênesis 1:1/);
});

test('Estrutura: README.txt contem historico de desenvolvimento', () => {
    const source = read('README.txt');
    assert.match(source, /\[20\/05\]/);
    assert.match(source, /\[28\/06\]/);
    assert.match(source, /Orbes de almas/);
});

test('Estrutura: botao Sair exibe o overlay de confirmacao', () => {
    const html = read('html/Pg_inicial.html');
    const css = read('css/pg_inicial.css');
    assert.doesNotMatch(html, /id="exit-overlay"[^>]*style="display:\s*none/);
    assert.match(css, /\.exit-overlay\.aberto\s*\{[^}]*display:\s*flex/);
    assert.match(html, /function abrirExitConfirmacao\(\)[^{]*\{[^}]*classList\.add\(['"]aberto['"]\)/);
    assert.match(html, /function fecharExitConfirmacao\(\)[^{]*\{[^}]*classList\.remove\(['"]aberto['"]\)/);
});
