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
    }
};
