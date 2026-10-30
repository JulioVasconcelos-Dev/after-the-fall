'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createSandbox } = require('../helpers/sandbox');

function setup() {
    const sandbox = createSandbox();
    sandbox.load('js/systems/LoucuraSystem.js');
    return sandbox;
}

test('LoucuraSystem: inicia zerado com cap normal 70', () => {
    const sandbox = setup();
    assert.equal(sandbox.evaluate('new LoucuraSystem().getPercent()'), 0);
    assert.equal(sandbox.evaluate('new LoucuraSystem().cap'), 70);
});

test('LoucuraSystem: add soma valor ao percentual', () => {
    const sandbox = setup();
    assert.equal(sandbox.evaluate('(() => { const s = new LoucuraSystem(); s.add(12); return s.getPercent(); })()'), 12);
});

test('LoucuraSystem: add respeita teto normal de 70', () => {
    const sandbox = setup();
    assert.equal(sandbox.evaluate('(() => { const s = new LoucuraSystem(); s.add(500); return s.getPercent(); })()'), 70);
});

test('LoucuraSystem: modo boss final permite chegar a 100', () => {
    const sandbox = setup();
    assert.equal(sandbox.evaluate('(() => { const s = new LoucuraSystem(); s.enableBossFinalMode(); s.add(150); return s.getPercent(); })()'), 100);
});

test('LoucuraSystem: desativar modo boss volta o cap para 70', () => {
    const sandbox = setup();
    assert.equal(sandbox.evaluate(`
        (() => {
            const s = new LoucuraSystem();
            s.enableBossFinalMode();
            s.add(100);
            s.setBossFinalModeEnabled(false);
            return [s.cap, s.getPercent()];
        })()
    `).join(','), '70,70');
});

test('LoucuraSystem: add ignora valores invalidos ou negativos', () => {
    const sandbox = setup();
    assert.equal(sandbox.evaluate(`
        (() => {
            const s = new LoucuraSystem();
            s.add(-5); s.add(NaN); s.add(Infinity); s.add('10');
            return s.getPercent();
        })()
    `), 0);
});

test('LoucuraSystem: setValue limita entre zero e cap', () => {
    const sandbox = setup();
    assert.equal(sandbox.evaluate('(() => { const s = new LoucuraSystem(); s.setValue(999); return s.getPercent(); })()'), 70);
    assert.equal(sandbox.evaluate('(() => { const s = new LoucuraSystem(); s.setValue(-99); return s.getPercent(); })()'), 0);
});

test('LoucuraSystem: setValue ignora valor nao numerico', () => {
    const sandbox = setup();
    assert.equal(sandbox.evaluate('(() => { const s = new LoucuraSystem(); s.setValue("abc"); return s.getPercent(); })()'), 0);
});

test('LoucuraSystem: evento de 10 por cento dispara uma vez', () => {
    const sandbox = setup();
    assert.deepEqual(sandbox.evaluate(`
        (() => {
            __eventos = [];
            const s = new LoucuraSystem({ onEvent: (tipo) => __eventos.push(tipo) });
            s.add(10); s.add(10);
            return __eventos;
        })()
    `), ['loucura_10']);
});

test('LoucuraSystem: evento de 30 por cento ativa tremor', () => {
    const sandbox = setup();
    const result = sandbox.evaluate(`
        (() => {
            __eventos = [];
            const s = new LoucuraSystem({ onEvent: (tipo) => __eventos.push(tipo) });
            s.add(30);
            return { eventos: __eventos, shake: s.shakeActive };
        })()
    `);
    assert.deepEqual(Array.from(result.eventos), ['loucura_10', 'loucura_30']);
    assert.equal(result.shake, true);
});

test('LoucuraSystem: evento de 45 por cento dispara no limite', () => {
    const sandbox = setup();
    assert.deepEqual(sandbox.evaluate(`
        (() => {
            __eventos = [];
            const s = new LoucuraSystem({ onEvent: (tipo) => __eventos.push(tipo) });
            s.add(45);
            return __eventos;
        })()
    `), ['loucura_10', 'loucura_30', 'loucura_45']);
});

test('LoucuraSystem: nao repete eventos ja disparados', () => {
    const sandbox = setup();
    assert.deepEqual(sandbox.evaluate(`
        (() => {
            __eventos = [];
            const s = new LoucuraSystem({ onEvent: (tipo) => __eventos.push(tipo) });
            s.setValue(60); s.setValue(20); s.setValue(60);
            return __eventos;
        })()
    `), ['loucura_10', 'loucura_30', 'loucura_45']);
});

test('LoucuraSystem: sincroniza HUD com setLoucuraPercent', () => {
    const sandbox = setup();
    assert.deepEqual(sandbox.evaluate(`
        (() => {
            __hud = [];
            const s = new LoucuraSystem({ hud: { setLoucuraPercent: (p) => __hud.push(p) } });
            s.setValue(33);
            return __hud;
        })()
    `), [33]);
});

test('LoucuraSystem: sincroniza HUD com atualizarLoucura como fallback', () => {
    const sandbox = setup();
    assert.deepEqual(sandbox.evaluate(`
        (() => {
            __hud = [];
            const s = new LoucuraSystem({ hud: { atualizarLoucura: (p) => __hud.push(p) } });
            s.setValue(12);
            return __hud;
        })()
    `), [12]);
});

test('LoucuraSystem: update dispara vozes acima de 10 por cento', () => {
    const sandbox = setup();
    assert.deepEqual(sandbox.evaluate(`
        (() => {
            __eventos = [];
            const s = new LoucuraSystem({ onEvent: (tipo) => __eventos.push(tipo) });
            s._voicesIntervalMs = 0;
            s._lastVoicesAt = 0;
            s.add(10);
            s.update(0.1);
            return __eventos;
        })()
    `), ['loucura_10', 'voices_human']);
});

test('LoucuraSystem: update nao dispara vozes abaixo de 10 por cento', () => {
    const sandbox = setup();
    assert.deepEqual(sandbox.evaluate(`
        (() => {
            __eventos = [];
            const s = new LoucuraSystem({ onEvent: (tipo) => __eventos.push(tipo) });
            s._voicesIntervalMs = 0;
            s._lastVoicesAt = 0;
            s.add(9);
            s.update(0.1);
            return __eventos;
        })()
    `), []);
});

test('LoucuraSystem: getPercent nunca retorna NaN', () => {
    const sandbox = setup();
    assert.equal(sandbox.evaluate('(() => { const s = new LoucuraSystem(); s.loucura = NaN; return s.getPercent(); })()'), 0);
});
