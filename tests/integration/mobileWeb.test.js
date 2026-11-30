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
    assert.match(html, /<link rel="stylesheet" href="\.\.\/css\/mobile\.css(?:\?v=[^"]*)?">/);
    assert.match(html, /<script src="\.\.\/js\/systems\/MobileSupport\.js(?:\?v=[^"]*)?"><\/script>/);
    assert.match(html, /MobileSupport\.initInput\(\)/);
    assert.ok(html.indexOf('MobileSupport.js') < html.indexOf('main.js'));
    assert.ok(html.indexOf('MobileSupport.initInput()') < html.indexOf('main.js'));
});

test('Mobile: menu identifica o botao de coop e aplica suporte', () => {
    const html = read('html/Pg_inicial.html');
    assert.match(html, /id="btn-cooperativo"/);
    assert.match(html, /<script src="\.\.\/js\/systems\/MobileSupport\.js(?:\?v=[^"]*)?"><\/script>/);
    assert.match(html, /MobileSupport\.aplicarMenu\(\)/);
    assert.match(html, /<link rel="stylesheet" href="\.\.\/css\/mobile\.css(?:\?v=[^"]*)?">/);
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

test('Mobile: aviso de paisagem fica abaixo do HUD e dos controles', () => {
    const css = read('css/mobile.css');
    const html = read('html/jogo.html');

    assert.match(css, /\.atf-orientacao\s*\{[^}]*z-index:\s*9998/);
    assert.match(html, /id="hud-jogo"[^>]*z-index:\s*9999/);
    assert.match(css, /#controles-mobile\s*\{[^}]*z-index:\s*10000/);
});

test('Mobile: layout remove setas verticais e adiciona botao de correr toggle', () => {
    const source = read('css/mobile.css');
    assert.doesNotMatch(source, /\.atf-subir/);
    assert.doesNotMatch(source, /\.atf-descer/);
    assert.match(source, /\.atf-corrida\s*\{/);
    assert.match(source, /--atf-correr-altura:/);
});

test('Mobile: botoes de andar sao maiores e mais espacados', () => {
    const source = read('css/mobile.css');
    assert.match(source, /--atf-movimento:\s*clamp\(52px/);
    assert.match(source, /--atf-gap-movimento:\s*clamp\(28px/);
    assert.match(source, /\.atf-esquerda,\s*\.atf-direita\s*\{[^}]*width:\s*var\(--atf-movimento\)[^}]*height:\s*var\(--atf-movimento\)/);
    assert.match(source, /\.atf-direita\s*\{[^}]*left:\s*calc\(var\(--atf-margem\) \+ var\(--atf-movimento\) \+ var\(--atf-gap-movimento\)\)/);
    assert.match(source, /@media \(max-height: 380px\)[\s\S]{0,180}--atf-movimento:\s*clamp\(48px/);
});

test('Mobile: pausa usa X e fica no canto superior esquerdo', () => {
    const source = read('css/mobile.css');
    const sistema = read('js/systems/MobileSupport.js');

    assert.match(source, /\.atf-pausa\s*\{[^}]*left:\s*var\(--atf-margem\)/);
    assert.doesNotMatch(source, /\.atf-pausa\s*\{[^}]*right:/);
    assert.match(sistema, /acao:\s*"pausa",\s*rotulo:\s*"X"/);
});

function trechoClasse(source, classe) {
    const trechos = Array.from(source.matchAll(new RegExp('\\.' + classe + '\\s*\\{[^}]*\\}', 'g')));
    assert.ok(trechos.length, `css de ${classe} deve existir`);
    return trechos[trechos.length - 1][0];
}

test('Mobile: ataque redondo fica mais a direita, ao lado de esq', () => {
    const source = read('css/mobile.css');
    const ataque = trechoClasse(source, 'atf-ataque');
    const esquiva = trechoClasse(source, 'atf-esquiva');

    assert.match(ataque, /width:\s*var\(--atf-ataque\)/);
    assert.match(ataque, /height:\s*var\(--atf-ataque\)/);
    assert.match(ataque, /border-radius:\s*50%/);
    assert.match(ataque, /right:\s*calc\(var\(--atf-margem\) \+ var\(--atf-coluna2\)\)/);
    assert.match(ataque, /bottom:\s*calc\(var\(--atf-linha3\) \+ var\(--atf-elevacao-ataque\)\)/);
    assert.match(esquiva, /right:\s*var\(--atf-margem\)/);
    assert.match(esquiva, /bottom:\s*var\(--atf-linha3\)/);
});

test('Mobile: coluna vertical PULAR, DEF, ESQ e USAR', () => {
    const source = read('css/mobile.css');
    const pulo = trechoClasse(source, 'atf-pulo');
    const defesa = trechoClasse(source, 'atf-defesa');
    const esquiva = trechoClasse(source, 'atf-esquiva');
    const interagir = trechoClasse(source, 'atf-interagir');

    assert.match(pulo, /right:\s*var\(--atf-margem\)/);
    assert.match(pulo, /bottom:\s*var\(--atf-base\)/);
    assert.match(pulo, /width:\s*var\(--atf-pulo\)/);
    assert.match(defesa, /right:\s*var\(--atf-margem\)/);
    assert.match(defesa, /bottom:\s*var\(--atf-linha2\)/);
    assert.match(esquiva, /right:\s*var\(--atf-margem\)/);
    assert.match(esquiva, /bottom:\s*var\(--atf-linha3\)/);
    assert.match(interagir, /right:\s*var\(--atf-margem\)/);
    assert.match(interagir, /bottom:\s*var\(--atf-linha4\)/);
});

test('Mobile: botoes de andar ficam um pouco acima da base', () => {
    const source = read('css/mobile.css');
    assert.match(trechoClasse(source, 'atf-esquerda'), /bottom:\s*calc\(var\(--atf-base\) \+ var\(--atf-elevacao-movimento\)\)/);
    assert.match(trechoClasse(source, 'atf-direita'), /bottom:\s*calc\(var\(--atf-base\) \+ var\(--atf-elevacao-movimento\)\)/);
});

test('Mobile: 1/2/3 mostram icones, espacamento e destaque do item na mao', () => {
    const source = read('css/mobile.css');
    assert.match(source, /--atf-gap-item:\s*clamp\(12px/);
    assert.match(trechoClasse(source, 'atf-espada'), /url\("\.\.\/assets\/ui\/icon_arma\.svg"\)/);
    assert.match(trechoClasse(source, 'atf-agua-benta'), /url\("\.\.\/assets\/agua_benta\.png"\)/);
    assert.match(trechoClasse(source, 'atf-cruz'), /url\("\.\.\/assets\/cruz\.png"\)/);
    assert.match(source, /\.atf-espada,\s*\.atf-agua-benta,\s*\.atf-cruz\s*\{[^}]*background-size:\s*64%/);
    assert.match(source, /\.atf-botao\.atf-item-selecionado\s*\{[^}]*background-size:\s*72%/);
    assert.match(source, /\.atf-item-atual\s*\{[^}]*bottom:\s*calc\(var\(--atf-base\) \+ var\(--atf-tamanho\)/);
    assert.match(trechoClasse(source, 'atf-espada'), /left:\s*calc\(50% - var\(--atf-tamanho\) - var\(--atf-gap-item\)\)/);
    assert.match(trechoClasse(source, 'atf-cruz'), /left:\s*calc\(50% \+ var\(--atf-tamanho\) \+ var\(--atf-gap-item\)\)/);
    ['atf-espada', 'atf-agua-benta', 'atf-cruz'].forEach((classe) => {
        const trecho = trechoClasse(source, classe);
        assert.match(trecho, /bottom:\s*var\(--atf-base\)/);
        assert.match(trecho, /transform:\s*translateX\(-50%\)/);
    });
});

test('Mobile: botoes usam fundo transparente e tamanho reduzido', () => {
    const source = read('css/mobile.css');
    assert.match(source, /--atf-tamanho:\s*clamp\(40px/);
    assert.match(source, /background:\s*var\(--atf-fundo\)/);
    assert.match(source, /--atf-fundo:\s*rgba\(10,\s*10,\s*12,\s*0\.24\)/);
    assert.match(source, /opacity:\s*0\.82/);
});

test('Mobile: inventario cabe na viewport e rola por dentro', () => {
    const css = read('css/mobile.css');

    assert.match(css, /body\.atf-mobile #inv-overlay\s*\{[^}]*z-index:\s*10001[^}]*\}/);
    assert.match(css, /body\.atf-mobile #inv-panel\s*\{[^}]*max-height:\s*calc\(100dvh - 12px\)/);
    assert.match(css, /body\.atf-mobile #inv-body\s*\{[^}]*min-height:\s*0/);
    assert.match(css, /body\.atf-mobile #inv-body\s*\{[^}]*overflow-y:\s*auto/);
    assert.match(css, /body\.atf-mobile #inv-items-col\s*\{[^}]*width:\s*100%/);
    assert.match(css, /body\.atf-mobile #inv-slots\s*\{[^}]*grid-template-columns:\s*repeat\(4, minmax\(0, 1fr\)\)/);
    assert.match(css, /body\.atf-mobile \.inv-nodo\s*\{[^}]*position:\s*static/);
});

test('Mobile: inventario tem botao X e suporta toque', () => {
    const js = read('js/systems/inventario.js');

    assert.match(js, /id="inv-close-btn"[^>]*>X<\/button>/);
    assert.match(js, /getElementById\('inv-close-btn'\)/);
    assert.match(js, /const eventoOver = usaPointer \? 'pointerover' : 'mouseover'/);
    assert.match(js, /const eventoMove = usaPointer \? 'pointermove' : 'mousemove'/);
    assert.match(js, /const eventoOut = usaPointer \? 'pointerout' : 'mouseout'/);
});

test('GitHub Pages: assets locais sao versionados para vencer o cache', () => {
    ['html/jogo.html', 'html/Pg_inicial.html', 'html/saves.html', 'html/controles.html', 'html/creditos.html']
        .forEach((arquivo) => {
            const html = read(arquivo);
            const locais = Array.from(html.matchAll(/(?:href|src)="\.\.\/(?:css|js)\/[^"]+"/g)).map((m) => m[0]);
            assert.ok(locais.length > 0, `${arquivo} deve referenciar css/js locais`);
            locais.forEach((ref) => assert.match(ref, /\?v=/, `${arquivo}: ${ref} deve ter versao`));
        });
    assert.match(read('html/jogo.html'), /v=20261130b/);
});

test('GitHub Pages: raiz redireciona para o menu', () => {
    assert.equal(exists('index.html'), true);
    const html = read('index.html');
    assert.match(html, /html\/Pg_inicial\.html\?v=20261130b/);
    assert.match(html, /location\.replace/);
});
