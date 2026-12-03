'use strict';

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { createDocument, createLocalStorage } = require('./fakeDom');
const { createPhaserStub } = require('./fakePhaser');

const ROOT = path.resolve(__dirname, '..', '..');

class FakeAudio {
    constructor(src) {
        this.src = src;
        this.paused = true;
        this.volume = 1;
        this.currentTime = 0;
        this.duration = 15;
        this.preload = '';
    }

    load() {}

    play() {
        this.paused = false;
        return Promise.resolve();
    }

    pause() {
        this.paused = true;
    }
}

function normalize(value) {
    if (Array.isArray(value)) {
        return Array.from(value, (item) => normalize(item));
    }
    if (value && typeof value === 'object') {
        const prototype = Object.getPrototypeOf(value);
        const constructorName = prototype && prototype.constructor ? prototype.constructor.name : '';
        if (prototype === null || constructorName === 'Object') {
            const result = {};
            Object.keys(value).forEach((key) => {
                result[key] = normalize(value[key]);
            });
            return result;
        }
    }
    return value;
}

function createSandbox(options = {}) {
    const localStorage = createLocalStorage(options.localStorage || {});
    const document = createDocument();
    const phaser = options.Phaser || createPhaserStub();
    const AudioClass = options.Audio || FakeAudio;

    // Create the global object that will be the vm context's global scope
    // This object also serves as 'window' for scripts that check typeof window
    const globals = {
        console,
        setTimeout,
        clearTimeout,
        setInterval,
        clearInterval,
        performance: { now: () => Date.now() },
        localStorage,
        document,
        location: { href: '', search: '', hash: '' },
        URLSearchParams,
        Phaser: phaser,
        Audio: AudioClass,
        Image: class FakeImage {},
        requestAnimationFrame: (callback) => setTimeout(callback, 16),
        cancelAnimationFrame: (id) => clearTimeout(id),
        ...(options.globals || {})
    };
    globals.globalThis = globals;
    globals.global = globals;
    globals.window = globals;
    globals.addEventListener = () => {};
    globals.removeEventListener = () => {};

    const context = vm.createContext(globals);

    // Set Math and JSON on globals (which is also window)
    globals.Math = vm.runInContext('Math', context);
    globals.JSON = vm.runInContext('JSON', context);

    function load(relativePath) {
        const filename = path.resolve(ROOT, relativePath);
        const source = fs.readFileSync(filename, 'utf8');
        vm.runInContext(source, context, { filename });
        return source;
    }

    function loadMany(relativePaths) {
        relativePaths.forEach(load);
    }

    function run(source) {
        return vm.runInContext(source, context);
    }

    function evaluate(expression) {
        return normalize(run(expression));
    }

    function set(name, value) {
        context.__sandboxValue = value;
        try {
            run(`${name} = __sandboxValue;`);
        } finally {
            delete context.__sandboxValue;
        }
        return value;
    }

    function setMany(values) {
        Object.entries(values).forEach(([name, value]) => set(name, value));
    }

    function get(name) {
        return run(name);
    }

    return {
        context,
        window: globals,
        document,
        localStorage,
        phaser,
        load,
        loadMany,
        run,
        evaluate,
        set,
        setMany,
        get
    };
}

module.exports = {
    ROOT,
    FakeAudio,
    createSandbox
};
