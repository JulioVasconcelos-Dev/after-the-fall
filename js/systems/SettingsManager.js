const SettingsManager = {
    _key: 'atf_settings',
    _settingsVersion: 2,

    _defaults: {
        masterVolume: 0.7,
        volume: 0.7,
        musicVolume: 0.7,
        sfxVolume: 0.7,
        fullscreen: true,
        showFps: false,
        screenShake: true,
        reduceMotion: false,
        brightness: 1.0,
        settingsVersion: 2,

        // Controles cooperativos - Jogador 1 (teclado)
        coopP1Esquerda: 'KeyA',
        coopP1Direita: 'KeyD',
        coopP1Cima: 'KeyW',
        coopP1Baixo: 'KeyS',
        coopP1Ataque: 'KeyK',
        coopP1Esquiva: 'KeyQ',
        coopP1Pular: 'Space',
        coopP1Corrida: 'ShiftLeft',
        coopP1Defesa: 'KeyL',
        coopP1Item: 'KeyE',
        coopP1Slot1: 'Digit1',
        coopP1Slot2: 'Digit2',
        coopP1Slot3: 'Digit3',

        // Controles cooperativos - Jogador 2 (setas + mouse)
        coopP2Esquerda: 'ArrowLeft',
        coopP2Direita: 'ArrowRight',
        coopP2Cima: 'ArrowUp',
        coopP2Baixo: 'ArrowDown',
        coopP2Esquiva: 'ArrowDown',
        coopP2Pular: 'ArrowUp',
        coopP2Comprar: 'Enter',
    },

    _listeners: [],
    _fsSyncReady: false,

    _clamp01(value, fallback) {
        const n = Number(value);
        if (!Number.isFinite(n)) return fallback;
        return Math.max(0, Math.min(1, n));
    },

    _clampRange(value, min, max, fallback) {
        const n = Number(value);
        if (!Number.isFinite(n)) return fallback;
        return Math.max(min, Math.min(max, n));
    },

    _readSaved() {
        try {
            const saved = localStorage.getItem(this._key);
            if (saved) {
                const parsed = JSON.parse(saved);
                if (parsed && typeof parsed === 'object') return parsed;
            }
        } catch (e) {}
        return {};
    },

    _normalize(raw) {
        const source = raw && typeof raw === 'object' ? raw : {};
        const merged = { ...this._defaults, ...source };

        const masterSource = source.masterVolume !== undefined
            ? source.masterVolume
            : (source.volume !== undefined ? source.volume : this._defaults.masterVolume);
        const master = this._clamp01(masterSource, this._defaults.masterVolume);

        merged.masterVolume = master;
        merged.volume = master;
        merged.musicVolume = this._clamp01(merged.musicVolume, this._defaults.musicVolume);
        merged.sfxVolume = this._clamp01(merged.sfxVolume, this._defaults.sfxVolume);
        merged.brightness = this._clampRange(merged.brightness, 0.3, 1.5, this._defaults.brightness);
        merged.fullscreen = !!merged.fullscreen;
        merged.showFps = !!merged.showFps;
        merged.screenShake = !!merged.screenShake;
        merged.reduceMotion = !!merged.reduceMotion;
        merged.settingsVersion = this._settingsVersion;
        return merged;
    },

    _coerce(key, value, current) {
        switch (key) {
            case 'volume':
            case 'masterVolume':
                return this._clamp01(value, current);
            case 'musicVolume':
            case 'sfxVolume':
                return this._clamp01(value, current);
            case 'brightness':
                return this._clampRange(value, 0.3, 1.5, current);
            case 'fullscreen':
            case 'showFps':
            case 'screenShake':
            case 'reduceMotion':
                return !!value;
            default:
                return value;
        }
    },

    get(key) {
        const data = this.getAll();
        return Object.prototype.hasOwnProperty.call(data, key) ? data[key] : undefined;
    },

    getAll() {
        return this._normalize(this._readSaved());
    },

    set(key, value) {
        const data = this.getAll();
        const coerced = this._coerce(key, value, data[key]);

        if (key === 'volume' || key === 'masterVolume') {
            data.masterVolume = coerced;
            data.volume = coerced;
        } else {
            data[key] = coerced;
        }

        try {
            localStorage.setItem(this._key, JSON.stringify(data));
        } catch (e) {}

        this._notify(key, coerced);
    },

    onChange(callback) {
        if (typeof callback !== 'function') return function () {};
        this._listeners.push(callback);
        return () => this.offChange(callback);
    },

    offChange(callback) {
        const index = this._listeners.indexOf(callback);
        if (index !== -1) this._listeners.splice(index, 1);
    },

    _notify(key, value) {
        for (const cb of this._listeners.slice()) {
            try { cb(key, value); } catch (e) {}
        }
    },

    _setupFullscreenSync() {
        if (this._fsSyncReady) return;
        this._fsSyncReady = true;
        try {
            if (typeof require !== 'undefined') {
                const ipc = require('electron').ipcRenderer;
                if (ipc && typeof ipc.on === 'function') {
                    ipc.on('fullscreen-change', (event, enabled) => {
                        const value = !!enabled;
                        if (this.get('fullscreen') !== value) this.set('fullscreen', value);
                    });
                }
            }
        } catch (e) {}
    },

    applyFullscreen(enabled) {
        const value = !!enabled;
        try {
            if (typeof require !== 'undefined') {
                require('electron').ipcRenderer.send('set-fullscreen', value);
            } else {
                if (value && !document.fullscreenElement) {
                    document.documentElement.requestFullscreen().catch(() => {});
                } else if (!value && document.fullscreenElement) {
                    document.exitFullscreen().catch(() => {});
                }
            }
        } catch (e) {}
        this.set('fullscreen', value);
    },

    setVolume(vol) {
        this.set('masterVolume', vol);
        this._applyGameVolumes();
        this._updateMenuAudio();
    },

    setMasterVolume(vol) {
        this.set('masterVolume', vol);
        this._applyGameVolumes();
        this._updateMenuAudio();
    },

    setMusicVolume(vol) {
        this.set('musicVolume', vol);
        this._applyGameVolumes();
        this._updateMenuAudio();
    },

    setSfxVolume(vol) {
        this.set('sfxVolume', vol);
        this._applyGameVolumes();
        this._updateMenuAudio();
    },

    _applyGameVolumes() {
        const master = this.get('masterVolume');

        if (typeof game !== 'undefined' && game && game.sound) {
            game.sound.volume = master;
        }

        if (typeof AudioManager !== 'undefined' && AudioManager && typeof AudioManager.applyAll === 'function') {
            AudioManager.applyAll();
        }
    },

    _updateMenuAudio() {
        const menuAudio = document.getElementById('som-hover-menu');
        if (menuAudio) {
            const master = this.get('masterVolume');
            const sfx = this.get('sfxVolume') !== this._defaults.sfxVolume ? this.get('sfxVolume') : 1.0;
            menuAudio.volume = 0.1 * master * sfx;
        }
    },

    setScreenShake(enabled) {
        this.set('screenShake', !!enabled);
    },

    setReduceMotion(enabled) {
        this.set('reduceMotion', !!enabled);
    },

    setBrightness(value) {
        this.set('brightness', value);
        this._applyBrightness();
    },

    _applyBrightness() {
        const brightness = this.get('brightness');
        // brightness(1) cria uma camada de composição que altera cores em alguns
        // navegadores mobile. Sem ajuste, não aplicar filtro algum.
        const filter = Math.abs(brightness - 1) < 0.001 ? 'none' : `brightness(${brightness})`;
        const targets = [];

        try {
            const gameCanvas = document.getElementById('game-canvas');
            if (gameCanvas) {
                targets.push(gameCanvas);
            } else {
                const marked = document.querySelectorAll ? document.querySelectorAll('[data-brightness-target]') : null;
                if (marked && marked.length) {
                    for (let i = 0; i < marked.length; i++) targets.push(marked[i]);
                } else {
                    const canvas = document.querySelector('canvas');
                    if (canvas) targets.push(canvas);
                }
            }
        } catch (e) {}

        if (!targets.length) {
            try {
                if (document.body) targets.push(document.body);
            } catch (e) {}
        }

        targets.forEach((el) => {
            try { el.style.filter = filter; } catch (e) {}
        });
    },

    applyShowFps(enabled) {
        this.set('showFps', !!enabled);
        if (typeof window !== 'undefined' && typeof window.toggleFpsDisplay === 'function') {
            window.toggleFpsDisplay(!!enabled);
        }
    },

    applyShake(camera, duration, intensity) {
        if (!camera || typeof camera.shake !== 'function') return;
        if (!this.get('screenShake') || this.get('reduceMotion')) return;
        try { camera.shake(duration, intensity); } catch (e) {}
    },

    resetDefaults() {
        try {
            localStorage.removeItem(this._key);
        } catch (e) {}
        this._notify('reset', null);
        this.applyAll();
        this.applyFullscreen(this.get('fullscreen'));
    },

    applyAll() {
        this._setupFullscreenSync();
        this._applyGameVolumes();
        this._updateMenuAudio();
        this.applyShowFps(this.get('showFps'));
        this._applyBrightness();
    },

    getEffectiveMusicVolume() {
        return this.get('masterVolume') * this.get('musicVolume');
    },

    getEffectiveSfxVolume() {
        return this.get('masterVolume') * this.get('sfxVolume');
    },

    // Retorna objeto de keybinds do Jogador 1 no formato Phaser KeyCodes
    getCoopP1Keys() {
        const all = this.getAll();
        return {
            esquerda: Phaser.Input.Keyboard.KeyCodes[all.coopP1Esquerda] ?? Phaser.Input.Keyboard.KeyCodes.A,
            direita: Phaser.Input.Keyboard.KeyCodes[all.coopP1Direita] ?? Phaser.Input.Keyboard.KeyCodes.D,
            cima: Phaser.Input.Keyboard.KeyCodes[all.coopP1Cima] ?? Phaser.Input.Keyboard.KeyCodes.W,
            baixo: Phaser.Input.Keyboard.KeyCodes[all.coopP1Baixo] ?? Phaser.Input.Keyboard.KeyCodes.S,
            ataque: Phaser.Input.Keyboard.KeyCodes[all.coopP1Ataque] ?? Phaser.Input.Keyboard.KeyCodes.K,
            esquiva: Phaser.Input.Keyboard.KeyCodes[all.coopP1Esquiva] ?? Phaser.Input.Keyboard.KeyCodes.Q,
            pular: Phaser.Input.Keyboard.KeyCodes[all.coopP1Pular] ?? Phaser.Input.Keyboard.KeyCodes.SPACE,
            corrida: Phaser.Input.Keyboard.KeyCodes[all.coopP1Corrida] ?? Phaser.Input.Keyboard.KeyCodes.SHIFT,
            defesa: Phaser.Input.Keyboard.KeyCodes[all.coopP1Defesa] ?? Phaser.Input.Keyboard.KeyCodes.L,
            item: Phaser.Input.Keyboard.KeyCodes[all.coopP1Item] ?? Phaser.Input.Keyboard.KeyCodes.E,
            slot1: Phaser.Input.Keyboard.KeyCodes[all.coopP1Slot1] ?? Phaser.Input.Keyboard.KeyCodes.ONE,
            slot2: Phaser.Input.Keyboard.KeyCodes[all.coopP1Slot2] ?? Phaser.Input.Keyboard.KeyCodes.TWO,
            slot3: Phaser.Input.Keyboard.KeyCodes[all.coopP1Slot3] ?? Phaser.Input.Keyboard.KeyCodes.THREE,
        };
    },

    // Retorna objeto de keybinds do Jogador 2 no formato Phaser KeyCodes
    getCoopP2Keys() {
        const all = this.getAll();
        return {
            esquerda: Phaser.Input.Keyboard.KeyCodes[all.coopP2Esquerda] ?? Phaser.Input.Keyboard.KeyCodes.LEFT,
            direita: Phaser.Input.Keyboard.KeyCodes[all.coopP2Direita] ?? Phaser.Input.Keyboard.KeyCodes.RIGHT,
            cima: Phaser.Input.Keyboard.KeyCodes[all.coopP2Cima] ?? Phaser.Input.Keyboard.KeyCodes.UP,
            baixo: Phaser.Input.Keyboard.KeyCodes[all.coopP2Baixo] ?? Phaser.Input.Keyboard.KeyCodes.DOWN,
            esquiva: Phaser.Input.Keyboard.KeyCodes[all.coopP2Esquiva] ?? Phaser.Input.Keyboard.KeyCodes.DOWN,
            pular: Phaser.Input.Keyboard.KeyCodes[all.coopP2Pular] ?? Phaser.Input.Keyboard.KeyCodes.UP,
            comprar: Phaser.Input.Keyboard.KeyCodes[all.coopP2Comprar] ?? Phaser.Input.Keyboard.KeyCodes.ENTER,
        };
    },

    // Retorna códigos de tecla crus (strings) para exibição na UI
    getCoopP1KeyStrings() {
        const all = this.getAll();
        return {
            esquerda: all.coopP1Esquerda,
            direita: all.coopP1Direita,
            cima: all.coopP1Cima,
            baixo: all.coopP1Baixo,
            ataque: all.coopP1Ataque,
            esquiva: all.coopP1Esquiva,
            pular: all.coopP1Pular,
            corrida: all.coopP1Corrida,
            defesa: all.coopP1Defesa,
            item: all.coopP1Item,
            slot1: all.coopP1Slot1,
            slot2: all.coopP1Slot2,
            slot3: all.coopP1Slot3,
        };
    },

    getCoopP2KeyStrings() {
        const all = this.getAll();
        return {
            esquerda: all.coopP2Esquerda,
            direita: all.coopP2Direita,
            cima: all.coopP2Cima,
            baixo: all.coopP2Baixo,
            esquiva: all.coopP2Esquiva,
            pular: all.coopP2Pular,
            comprar: all.coopP2Comprar,
        };
    },

    // Define keybind do Jogador 1
    setCoopP1Key(action, keyCodeString) {
        const key = `coopP1${action.charAt(0).toUpperCase() + action.slice(1)}`;
        this.set(key, keyCodeString);
    },

    // Define keybind do Jogador 2
    setCoopP2Key(action, keyCodeString) {
        const key = `coopP2${action.charAt(0).toUpperCase() + action.slice(1)}`;
        this.set(key, keyCodeString);
    },
};
