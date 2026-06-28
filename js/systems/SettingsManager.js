const SettingsManager = {
    _key: 'atf_settings',

    _defaults: {
        volume: 0.7,
        fullscreen: true,
        showFps: false,
        pixelArtMode: true,
        vignetteIntensity: 45,
        filmGrainIntensity: 3,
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

        if (typeof game !== 'undefined' && game && game.sound) {
            game.sound.volume = vol;
        }

        const menuAudio = document.getElementById('som-hover-menu');
        if (menuAudio) {
            menuAudio.volume = 0.1 * vol;
        }
    },

    applyAll() {
        const vol = this.get('volume');
        if (typeof game !== 'undefined' && game && game.sound) {
            game.sound.volume = vol;
        }

        const menuAudio = document.getElementById('som-hover-menu');
        if (menuAudio) {
            menuAudio.volume = 0.1 * vol;
        }

        this.applyShowFps(this.get('showFps'));
    },

    applyShowFps(enabled) {
        this.set('showFps', !!enabled);
        if (typeof window !== 'undefined' && typeof window.toggleFpsDisplay === 'function') {
            window.toggleFpsDisplay(!!enabled);
        }
    }
};
