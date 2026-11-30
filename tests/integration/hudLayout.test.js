'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { ROOT } = require('../helpers/sandbox');

function read(relativePath) {
    return fs.readFileSync(path.join(ROOT, relativePath), 'utf8');
}

test('HUD mobile: painel e barras sao compactos', () => {
    const html = read('html/HUD.html');

    assert.match(html, /body\.atf-hud-mobile #hud-root\s*\{[^}]*top:\s*calc\(40px \+ env\(safe-area-inset-top, 0px\)\)/);
    assert.match(html, /body\.atf-hud-mobile #hud-root\s*\{[^}]*left:\s*calc\(8px \+ env\(safe-area-inset-left, 0px\)\)/);
    assert.match(html, /body\.atf-hud-mobile \.hud-panel\s*\{[^}]*width:\s*min\(210px, 60vw\)/);
    assert.match(html, /body\.atf-hud-mobile \.hud-panel\s*\{[^}]*padding:\s*7px 9px/);
    assert.match(html, /body\.atf-hud-mobile \.hud-header\s*\{[^}]*display:\s*none/);
    assert.match(html, /body\.atf-hud-mobile \.hud-label\s*\{[^}]*width:\s*40px/);
    assert.match(html, /body\.atf-hud-mobile \.barra-wrapper\s*\{[^}]*height:\s*9px/);
    assert.match(html, /body\.atf-hud-mobile \.hud-valores\s*\{[^}]*min-width:\s*38px/);
    assert.match(html, /body\.atf-hud-mobile \.stat-icon\s*\{[^}]*display:\s*none/);
});

test('HUD desktop: dimensoes originais permanecem', () => {
    const html = read('html/HUD.html');

    assert.match(html, /#hud-root\s*\{[^}]*top:\s*16px/);
    assert.match(html, /#hud-root\s*\{[^}]*left:\s*16px/);
    assert.match(html, /\.hud-panel\s*\{[^}]*padding:\s*12px 14px/);
    assert.match(html, /\.hud-panel\s*\{[^}]*min-width:\s*260px/);
    assert.match(html, /\.hud-panel\s*\{[^}]*max-width:\s*320px/);
    assert.match(html, /\.barra-wrapper\s*\{[^}]*height:\s*14px/);
});

test('HUD mobile: modo e detectado no iframe e no jogo', () => {
    const hud = read('html/HUD.html');
    const main = read('js/main.js');

    assert.match(hud, /window\.setMobileMode = function \(ativo\)/);
    assert.match(hud, /document\.body\.classList\.toggle\('atf-hud-mobile', !!ativo\)/);
    assert.match(hud, /corpoPai\.classList\.contains\('atf-mobile'\)/);
    assert.match(main, /typeof win\.setMobileMode === "function"/);
    assert.match(main, /win\.setMobileMode\(MobileSupport\.detectar\(\)\)/);
});

test('HUD mobile: iframe cobre a viewport e usa versao atual', () => {
    const html = read('html/jogo.html');

    assert.match(html, /src="HUD\.html\?v=20261129o"/);
    assert.match(html, /id="hud-jogo"[^>]*inset:\s*0/);
    assert.match(read('html/HUD.html'), /name="viewport"[^>]*viewport-fit=cover/);
});

test('HUD: painel compacto nao esconde as barras e fadeIn mostra o painel', () => {
    const html = read('html/HUD.html');
    const blocoMobile = html.match(/body\.atf-hud-mobile \.hud-panel\s*\{([^}]*)\}/);

    assert.ok(blocoMobile);
    assert.doesNotMatch(blocoMobile[1], /display:\s*none|visibility:\s*hidden|opacity:\s*0/);
    assert.match(html, /command === 'fadeIn'[\s\S]{0,300}panel\.style\.display = 'block'/);
});

test('HUD: comandos e modo mobile sao sincronizados quando o iframe fica pronto', () => {
    const source = read('js/main.js');

    assert.match(source, /function _markIframeReady\(\)[\s\S]{0,300}_initHudValues\(\)/);
    assert.match(source, /win\.setLoucuraOverlayActive\(false\)/);
    assert.match(source, /typeof win\.setMobileMode === "function"/);
});
