const SettingsManager = {
    _key: 'atf_settings',

    _defaults: {
        volume: 0.7,
        masterVolume: 0.7,
        musicVolume: 0.7,
        sfxVolume: 0.7,
        fullscreen: true,
        showFps: false,
        screenShake: true,
        brightness: 1.0,
        resolution: '1280x720',
    },

    _listeners: [],

    get(key) {
        try {
            const saved = localStorage.getItem(this._key);
            if (saved) {
                const data = JSON.parse(saved);
                if (key in data) return data[key];
            }
        } catch (e) {}
        return this._defaults[key];
    },

    getAll() {
        try {
            const saved = localStorage.getItem(this._key);
            if (saved) return { ...this._defaults, ...JSON.parse(saved) };
        } catch (e) {}
        return { ...this._defaults };
    },

    set(key, value) {
        const data = this.getAll();
        data[key] = value;
        try {
            localStorage.setItem(this._key, JSON.stringify(data));
        } catch (e) {}
        this._notify(key, value);
    },

    onChange(callback) {
        this._listeners.push(callback);
    },

    _notify(key, value) {
        for (const cb of this._listeners) {
            try { cb(key, value); } catch (e) {}
        }
    },

    applyFullscreen(enabled) {
        try {
            if (typeof require !== 'undefined') {
                require('electron').ipcRenderer.send('set-fullscreen', !!enabled);
            } else {
                if (enabled && !document.fullscreenElement) {
                    document.documentElement.requestFullscreen().catch(() => {});
                } else if (!enabled && document.fullscreenElement) {
                    document.exitFullscreen().catch(() => {});
                }
            }
        } catch (e) {}
        this.set('fullscreen', !!enabled);
    },

    setVolume(vol) {
        vol = Math.max(0, Math.min(1, Number(vol) || 0));
        this.set('volume', vol);
        this.set('masterVolume', vol);
        this._applyGameVolumes();
        this._updateMenuAudio();
    },

    setMasterVolume(vol) {
        vol = Math.max(0, Math.min(1, Number(vol) || 0));
        this.set('masterVolume', vol);
        this.set('volume', vol);
        this._applyGameVolumes();
        this._updateMenuAudio();
    },

    setMusicVolume(vol) {
        vol = Math.max(0, Math.min(1, Number(vol) || 0));
        this.set('musicVolume', vol);
        this._applyGameVolumes();
    },

    setSfxVolume(vol) {
        vol = Math.max(0, Math.min(1, Number(vol) || 0));
        this.set('sfxVolume', vol);
        this._applyGameVolumes();
    },

    _applyGameVolumes() {
        if (typeof game !== 'undefined' && game && game.sound) {
            const master = this.get('masterVolume') !== this._defaults.masterVolume ? this.get('masterVolume') : this.get('volume');
            const music = this.get('musicVolume');
            const sfx = this.get('sfxVolume') !== this._defaults.sfxVolume ? this.get('sfxVolume') : 1.0;

            if (game.sound.music) {
                game.sound.music.setVolume(master * music);
            }
            if (game.sound.sfx) {
                game.sound.sfx.setVolume(master * sfx);
            }
            game.sound.volume = master;
        }
    },

    _updateMenuAudio() {
        const menuAudio = document.getElementById('som-hover-menu');
        if (menuAudio) {
            const master = this.get('masterVolume') !== this._defaults.masterVolume ? this.get('masterVolume') : this.get('volume');
            const sfx = this.get('sfxVolume') !== this._defaults.sfxVolume ? this.get('sfxVolume') : 1.0;
            menuAudio.volume = 0.1 * master * sfx;
        }
    },

    setScreenShake(enabled) {
        this.set('screenShake', !!enabled);
    },

    setBrightness(value) {
        value = Math.max(0.3, Math.min(1.5, Number(value) || 1.0));
        this.set('brightness', value);
        this._applyBrightness();
    },

    _applyBrightness() {
        const brightness = this.get('brightness');
        const gameCanvas = document.querySelector('canvas');
        if (gameCanvas) {
            gameCanvas.style.filter = `brightness(${brightness})`;
        }
    },

    setResolution(resolution) {
        const validResolutions = ['1280x720', '1600x900', '1920x1080'];
        if (validResolutions.includes(resolution)) {
            this.set('resolution', resolution);
            this._applyResolution();
        }
    },

    _applyResolution() {
        const resolution = this.get('resolution');
        const gameCanvas = document.querySelector('canvas');
        if (gameCanvas && typeof game !== 'undefined' && game && game.scale) {
            const [width, height] = resolution.split('x').map(Number);
            game.scale.resize(width, height);
        }
    },

    applyShowFps(enabled) {
        this.set('showFps', !!enabled);
        if (typeof window !== 'undefined' && typeof window.toggleFpsDisplay === 'function') {
            window.toggleFpsDisplay(!!enabled);
        }
    },

    applyAll() {
        this._applyGameVolumes();
        this._updateMenuAudio();
        this.applyShowFps(this.get('showFps'));
        this._applyBrightness();
        this._applyResolution();
    },

    getEffectiveMusicVolume() {
        return this.get('masterVolume') * this.get('musicVolume');
    },

    getEffectiveSfxVolume() {
        return this.get('masterVolume') * this.get('sfxVolume');
    }
};
