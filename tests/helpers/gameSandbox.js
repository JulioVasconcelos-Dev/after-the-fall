'use strict';

const { createSandbox } = require('./sandbox');

function createGameSandbox(options = {}) {
    const sandbox = createSandbox(options);
    sandbox.loadMany([
        'js/systems/SaveManager.js',
        'js/systems/InventarioManager.js',
        'js/systems/SettingsManager.js',
        'js/systems/TextStyle.js',
        'js/ui/Shop.js',
        'js/systems/CoopSurvivalSystem.js',
        'js/scenes/CoopSurvivalScene.js',
        'js/scenes/CoopPauseScene.js'
    ]);
    sandbox.run('var CasaScene = { key: "CasaScene" }; var CorredorScene = { key: "CorredorScene" }; var Fase2Scene = { key: "Fase2Scene" };');
    sandbox.load('js/main.js');
    return sandbox;
}

module.exports = {
    createGameSandbox
};
