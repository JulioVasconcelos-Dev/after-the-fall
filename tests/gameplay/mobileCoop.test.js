'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createGameSandbox } = require('../helpers/gameSandbox');

function cenaDeLoading(sandbox) {
    const iniciadas = [];
    sandbox.set('fakeCenaMobile', {
        scene: {
            stop() {},
            start(chave) { iniciadas.push(chave); }
        }
    });
    return { iniciadas };
}

test('Mobile: ?mode=survival redireciona para a jornada normal', () => {
    const sandbox = createGameSandbox();
    sandbox.context.location.search = '?mode=survival';
    sandbox.set('MobileSupport', { detectar: () => true });
    const { iniciadas } = cenaDeLoading(sandbox);

    sandbox.run('irParaProximaCena.call(fakeCenaMobile)');
    assert.deepEqual(iniciadas, ['CenaCutscene']);
});

test('Desktop: ?mode=survival continua iniciando o coop', () => {
    const sandbox = createGameSandbox();
    sandbox.context.location.search = '?mode=survival';
    sandbox.set('MobileSupport', { detectar: () => false });
    const { iniciadas } = cenaDeLoading(sandbox);

    sandbox.run('irParaProximaCena.call(fakeCenaMobile)');
    assert.deepEqual(iniciadas, ['CoopSurvivalScene']);
});
