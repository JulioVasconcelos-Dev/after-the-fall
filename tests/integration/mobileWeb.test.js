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

test('Mobile: css e sistema de suporte existem', () => {
    assert.equal(exists('css/mobile.css'), true);
    assert.equal(exists('js/systems/MobileSupport.js'), true);
});

test('Mobile: jogo.html carrega css e script antes de main.js', () => {
    const html = read('html/jogo.html');
    assert.match(html, /<link rel="stylesheet" href="\.\.\/css\/mobile\.css">/);
    assert.match(html, /<script src="\.\.\/js\/systems\/MobileSupport\.js"><\/script>/);
    assert.match(html, /MobileSupport\.initInput\(\)/);
    assert.ok(html.indexOf('MobileSupport.js') < html.indexOf('main.js'));
    assert.ok(html.indexOf('MobileSupport.initInput()') < html.indexOf('main.js'));
});

test('Mobile: menu identifica o botao de coop e aplica suporte', () => {
    const html = read('html/Pg_inicial.html');
    assert.match(html, /id="btn-cooperativo"/);
    assert.match(html, /<script src="\.\.\/js\/systems\/MobileSupport\.js"><\/script>/);
    assert.match(html, /MobileSupport\.aplicarMenu\(\)/);
    assert.match(html, /<link rel="stylesheet" href="\.\.\/css\/mobile\.css">/);
});

test('Mobile: main.js integra o suporte as trocas de cena', () => {
    const source = read('js/main.js');
    assert.match(source, /MobileSupport\.cenaUsaControles\(sceneKey\)/);
    assert.match(source, /MobileSupport\.setVisivel\(stillGameplay\)/);
    assert.match(source, /MobileSupport\.detectar\(\)/);
});

test('Mobile: css define area de toque e aviso de paisagem', () => {
    const source = read('css/mobile.css');
    assert.match(source, /#controles-mobile/);
    assert.match(source, /touch-action:\s*none/);
    assert.match(source, /\.atf-orientacao/);
    assert.match(source, /@media\s*\(orientation:\s*portrait\)/);
});

test('Mobile: layout remove setas verticais e botao de correr', () => {
    const source = read('css/mobile.css');
    assert.doesNotMatch(source, /\.atf-subir/);
    assert.doesNotMatch(source, /\.atf-descer/);
    assert.doesNotMatch(source, /\.atf-corrida\s*\{/);
});

test('Mobile: usar fica acima de atacar e itens ficam na faixa inferior', () => {
    const source = read('css/mobile.css');
    assert.match(source, /\.atf-interagir\s*\{[^}]*bottom:\s*calc\(var\(--atf-base\) \+ var\(--atf-coluna2\)\)/);
    assert.match(source, /\.atf-ataque\s*\{[^}]*bottom:\s*var\(--atf-base\)/);
    ['atf-espada', 'atf-agua-benta', 'atf-cruz'].forEach((classe) => {
        const trecho = source.match(new RegExp('\\.' + classe + '\\s*\\{[^}]*\\}'));
        assert.ok(trecho, `css de ${classe} deve existir`);
        assert.match(trecho[0], /bottom:\s*var\(--atf-base\)/);
    });
});

test('Mobile: botoes usam fundo transparente e tamanho reduzido', () => {
    const source = read('css/mobile.css');
    assert.match(source, /--atf-tamanho:\s*clamp\(40px/);
    assert.match(source, /background:\s*var\(--atf-fundo\)/);
    assert.match(source, /--atf-fundo:\s*rgba\(10,\s*10,\s*12,\s*0\.24\)/);
    assert.match(source, /opacity:\s*0\.82/);
});
