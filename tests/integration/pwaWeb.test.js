'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { ROOT } = require('../helpers/sandbox');

const VERSAO = '20261129o';

function read(relativePath) {
    return fs.readFileSync(path.join(ROOT, relativePath), 'utf8');
}

function exists(relativePath) {
    return fs.existsSync(path.join(ROOT, relativePath));
}

function tamanhoPng(relativePath) {
    const buffer = fs.readFileSync(path.join(ROOT, relativePath));
    assert.equal(buffer.subarray(1, 4).toString(), 'PNG', `${relativePath} deve ser PNG`);
    return { largura: buffer.readUInt32BE(16), altura: buffer.readUInt32BE(20) };
}

const PAGINAS = [
    { arquivo: 'index.html', prefixo: './' },
    { arquivo: 'html/Pg_inicial.html', prefixo: '../' },
    { arquivo: 'html/jogo.html', prefixo: '../' },
    { arquivo: 'html/saves.html', prefixo: '../' },
    { arquivo: 'html/controles.html', prefixo: '../' },
    { arquivo: 'html/creditos.html', prefixo: '../' }
];

test('PWA: manifesto declara instalacao em modo standalone', () => {
    assert.equal(exists('manifest.webmanifest'), true);
    const manifesto = JSON.parse(read('manifest.webmanifest'));

    assert.equal(manifesto.name, 'After The Fall');
    assert.equal(manifesto.short_name, 'After The Fall');
    assert.equal(manifesto.display, 'standalone');
    assert.equal(manifesto.start_url, `./index.html?v=${VERSAO}`);
    assert.equal(manifesto.scope, './');
    assert.equal(manifesto.theme_color, '#0b0d11');
});

test('PWA: icones de 192 e 512 existem e batem com os tamanhos declarados', () => {
    const manifesto = JSON.parse(read('manifest.webmanifest'));
    const declarados = manifesto.icons.map((icone) => icone.sizes);
    assert.ok(declarados.includes('192x192'));
    assert.ok(declarados.includes('512x512'));
    manifesto.icons.forEach((icone) => {
        assert.match(icone.purpose, /maskable/);
        const arquivo = `assets/icons/icon-${icone.sizes.split('x')[0]}.png`;
        assert.equal(exists(arquivo), true, arquivo);
        const tamanho = tamanhoPng(arquivo);
        assert.equal(`${tamanho.largura}x${tamanho.altura}`, icone.sizes);
    });

    const apple = tamanhoPng('assets/icons/icon-180.png');
    assert.equal(`${apple.largura}x${apple.altura}`, '180x180');
});

test('PWA: paginas registram manifesto, tema, icone iOS e service worker', () => {
    PAGINAS.forEach(({ arquivo, prefixo }) => {
        const html = read(arquivo);
        assert.match(html, new RegExp(`<link rel="manifest" href="${prefixo.replace('.', '\\.')}manifest\\.webmanifest\\?v=${VERSAO}">`), arquivo);
        assert.match(html, /<meta name="theme-color" content="#0b0d11">/, arquivo);
        assert.match(html, /<meta name="apple-mobile-web-app-capable" content="yes">/, arquivo);
        assert.match(html, /<meta name="mobile-web-app-capable" content="yes">/, arquivo);
        assert.match(html, /<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">/, arquivo);
        assert.match(html, /<meta name="apple-mobile-web-app-title" content="After The Fall">/, arquivo);
        assert.match(html, new RegExp(`<link rel="apple-touch-icon" href="${prefixo.replace('.', '\\.')}assets/icons/icon-180\\.png">`), arquivo);
        assert.match(html, new RegExp(`navigator\\.serviceWorker\\.register\\('${prefixo.replace('.', '\\.')}sw\\.js'\\)`), arquivo);
        assert.match(html, /registro\.update\(\)\.catch\(function \(\) \{\}\)/, arquivo);
        assert.match(html, /registro\.addEventListener\('updatefound'/, arquivo);
        assert.match(html, /navigator\.serviceWorker\.addEventListener\('controllerchange'/, arquivo);
        assert.match(html, /atf_sw_update/, arquivo);
        assert.match(html, /location\.reload\(\)/, arquivo);
    });
});

test('PWA: service worker nao registra em file:// usado pelo Electron', () => {
    PAGINAS.forEach(({ arquivo }) => {
        const html = read(arquivo);
        assert.match(
            html,
            /if \('serviceWorker' in navigator && \(location\.protocol === 'http:' \|\| location\.protocol === 'https:'\)\) \{/,
            arquivo
        );
        assert.doesNotMatch(html, /if \('serviceWorker' in navigator\) \{/, arquivo);
    });
});

test('PWA: service worker e network-first e limpa versoes antigas', () => {
    const source = read('sw.js');

    assert.match(source, /self\.addEventListener\('install'/);
    assert.match(source, /self\.addEventListener\('activate'/);
    assert.match(source, /self\.addEventListener\('fetch'/);
    assert.match(source, /self\.skipWaiting\(\)/);
    assert.match(source, /self\.clients\.claim\(\)/);
    assert.match(source, /const VERSAO_CACHE = 'atf-v20261129o'/);
    assert.match(source, /fetch\(requisicao, \{ cache: 'reload' \}\)/);
    assert.match(source, /caches\.delete\(chave\)/);
    assert.match(source, /cache\.put\(requisicao, resposta\.clone\(\)\)/);
    assert.match(source, /cache\.match\(requisicao\)/);

    const indiceRede = source.indexOf("await fetch(requisicao, { cache: 'reload' })");
    const indiceCache = source.indexOf('await cache.match(requisicao)');
    assert.ok(indiceRede >= 0 && indiceCache > indiceRede, 'rede deve ser tentada antes do cache');
    assert.doesNotMatch(source, /self\.addEventListener\('install'[\s\S]{0,200}caches\.open/, 'install nao deve_precarregar assets versionados');
});

test('PWA: menu oferece instalacao e instrucao para iOS', () => {
    const html = read('html/Pg_inicial.html');

    assert.match(html, /id="btn-instalar"[^>]*style="display:none;"/);
    assert.match(html, /beforeinstallprompt/);
    assert.match(html, /eventoInstalacao\.prompt\(\)/);
    assert.match(html, /appinstalled/);
    assert.match(html, /navigator\.standalone/);
    assert.match(html, /Adicionar à Tela de Início/);
});

test('PWA: versao de cache atualizada sem alterar historico do README', () => {
    PAGINAS.forEach(({ arquivo }) => {
        const html = read(arquivo);
        assert.doesNotMatch(html, /v=20261129f/, arquivo);
    });
    assert.match(read('README.txt'), /\?v=20261130a/);
});
