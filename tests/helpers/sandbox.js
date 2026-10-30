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
    const windowObject = {};
    const phaser = options.Phaser || createPhaserStub();
    const AudioClass = options.Audio || FakeAudio;

    const globals = {
        console,
        setTimeout,
        clearTimeout,
        setInterval,
        clearInterval,
        performance: { now: () => Date.now() },
        localStorage,
        document,
        window: windowObject,
        location: { href: '', search: '', hash: '' },
        URLSearchParams,
        Phaser: phaser,
        Audio: AudioClass,
        Image: class FakeImage {},
        requestAnimationFrame: (callback) => setTimeout(callback, 16),
        cancelAnimationFrame: (id) => clearTimeout(id),
        ...(options.globals || {})
    };

    const context = vm.createContext(globals);

    windowObject.window = windowObject;
    windowObject.document = document;
    windowObject.localStorage = localStorage;
    windowObject.location = globals.location;
    windowObject.performance = globals.performance;
    windowObject.setTimeout = setTimeout;
    windowObject.clearTimeout = clearTimeout;
    windowObject.setInterval = setInterval;
    windowObject.clearInterval = clearInterval;
    windowObject.requestAnimationFrame = globals.requestAnimationFrame;
    windowObject.cancelAnimationFrame = globals.cancelAnimationFrame;
    windowObject.Phaser = phaser;
    windowObject.console = console;
    windowObject.Math = vm.runInContext('Math', context);
    windowObject.JSON = vm.runInContext('JSON', context);
    windowObject.Audio = AudioClass;
    windowObject.URLSearchParams = URLSearchParams;
    windowObject.addEventListener = () => {};
    windowObject.removeEventListener = () => {};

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
        window: windowObject,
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
