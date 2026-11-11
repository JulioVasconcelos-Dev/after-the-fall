const AudioManager = {
    _phaserSounds: [],
    _htmlAudios: [],

    _clamp01(value) {
        const n = Number(value);
        if (!Number.isFinite(n)) return 1;
        return Math.max(0, Math.min(1, n));
    },

    _master() {
        if (typeof SettingsManager !== 'undefined' && SettingsManager) {
            return this._clamp01(SettingsManager.get('masterVolume'));
        }
        return 1;
    },

    getCategoryVolume(bus) {
        if (typeof SettingsManager === 'undefined' || !SettingsManager) return 1;
        if (bus === 'music') return this._clamp01(SettingsManager.get('musicVolume'));
        return this._clamp01(SettingsManager.get('sfxVolume'));
    },

    getHtmlVolume(bus) {
        return this._master() * this.getCategoryVolume(bus);
    },

    registerPhaserSound(sound, bus, baseVolume) {
        if (!sound) return sound;
        const entry = {
            sound,
            bus: bus || 'sfx',
            baseVolume: Number.isFinite(baseVolume) ? baseVolume : 1
        };
        this._phaserSounds.push(entry);
        this._applyPhaserEntry(entry);
        return sound;
    },

    registerHtmlAudio(audio, bus, baseVolume) {
        if (!audio) return audio;
        const entry = {
            audio,
            bus: bus || 'sfx',
            baseVolume: Number.isFinite(baseVolume) ? baseVolume : 1
        };
        this._htmlAudios.push(entry);
        this._applyHtmlEntry(entry);
        return audio;
    },

    _applyPhaserEntry(entry) {
        try {
            if (!entry || !entry.sound || entry.sound.destroyed) return;
            entry.sound.volume = entry.baseVolume * this.getCategoryVolume(entry.bus);
        } catch (e) {}
    },

    _applyHtmlEntry(entry) {
        try {
            if (!entry || !entry.audio) return;
            entry.audio.volume = this._clamp01(entry.baseVolume * this.getHtmlVolume(entry.bus));
        } catch (e) {}
    },

    applyAll() {
        this._phaserSounds = this._phaserSounds.filter((entry) => entry && entry.sound && !entry.sound.destroyed);
        this._phaserSounds.forEach((entry) => this._applyPhaserEntry(entry));

        this._htmlAudios = this._htmlAudios.filter((entry) => entry && entry.audio);
        this._htmlAudios.forEach((entry) => this._applyHtmlEntry(entry));
    },

    clear() {
        this._phaserSounds = [];
        this._htmlAudios = [];
    }
};
