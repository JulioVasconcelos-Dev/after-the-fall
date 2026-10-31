'use strict';

const { createSandbox } = require('./sandbox');

function createGameSandbox(options = {}) {
    const sandbox = createSandbox(options);
    sandbox.loadMany([
        'js/systems/SaveManager.js',
        'js/systems/InventarioManager.js',
        'js/systems/SettingsManager.js'
    ]);
    sandbox.run('var CasaScene = { key: "CasaScene" }; var Fase2Scene = { key: "Fase2Scene" };');
    sandbox.load('js/main.js');
    return sandbox;
}

module.exports = {
    createGameSandbox
};
