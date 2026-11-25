'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { ROOT } = require('../helpers/sandbox');

const LOAD_RE = /load\.(?:image|spritesheet|audio|atlas|video|tilemapTiledJSON)\s*\(\s*["']([^"']+)["']\s*,\s*["']([^"']+)["']/g;

// Assets ausentes conhecidos: o codigo usa textures.exists() como protecao.
const ASSETS_OPCIONAIS = new Set([
    'assets/cutscenes/oceanos.png',
    'assets/cutscenes/fim.png',
    'assets/cutscenes/escuridao.png',
    'assets/cutscenes/principio.png',
    // Coop survival sounds - placeholders para implementacao futura
    'assets/sounds/wave_complete.mp3',
    'assets/sounds/revive.mp3',
    'assets/sounds/powerup.mp3'
]);

function listarJs(diretorio) {
    const resultado = [];
    fs.readdirSync(diretorio, { withFileTypes: true }).forEach((entrada) => {
        const completo = path.join(diretorio, entrada.name);
        if (entrada.isDirectory()) {
            resultado.push(...listarJs(completo));
        } else if (entrada.isFile() && entrada.name.endsWith('.js')) {
            resultado.push(completo);
        }
    });
    return resultado;
}

function normalizarAsset(caminho) {
    return caminho.split('?')[0].replace(/^\.\.\//, '').replace(/\\/g, '/');
}

function lerCarregamentos() {
    const entradas = [];
    listarJs(path.join(ROOT, 'js')).forEach((arquivo) => {
        const fonte = fs.readFileSync(arquivo, 'utf8');
        for (const match of fonte.matchAll(LOAD_RE)) {
            entradas.push({
                arquivo: path.relative(ROOT, arquivo).replace(/\\/g, '/'),
                chave: match[1],
                caminho: normalizarAsset(match[2])
            });
        }
    });
    return entradas;
}

test('Assets: todo arquivo carregado pelo runtime existe', () => {
    const ausentes = lerCarregamentos()
        .filter((entrada) => !ASSETS_OPCIONAIS.has(entrada.caminho))
        .filter((entrada) => !fs.existsSync(path.join(ROOT, entrada.caminho)))
        .map((entrada) => `${entrada.arquivo}: ${entrada.chave} -> ${entrada.caminho}`);

    assert.deepEqual(ausentes, [], `Assets ausentes:\n${ausentes.join('\n')}`);
});

test('Assets: uma chave de textura nao aponta para caminhos diferentes', () => {
    const porChave = new Map();
    lerCarregamentos().forEach((entrada) => {
        if (!porChave.has(entrada.chave)) porChave.set(entrada.chave, new Map());
        const caminhos = porChave.get(entrada.chave);
        if (!caminhos.has(entrada.caminho)) caminhos.set(entrada.caminho, []);
        caminhos.get(entrada.caminho).push(entrada.arquivo);
    });

    const conflitos = [];
    porChave.forEach((caminhos, chave) => {
        if (caminhos.size > 1) {
            conflitos.push(`${chave}: ${Array.from(caminhos.keys()).join(' | ')}`);
        }
    });

    assert.deepEqual(conflitos, [], `Chaves com caminhos conflitantes:\n${conflitos.join('\n')}`);
});
