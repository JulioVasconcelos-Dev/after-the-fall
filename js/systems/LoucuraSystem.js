/**
 * LoucuraSystem — sistema de "loucura" por fase/tensão psicológica.
 *
 * Regras:
 * - Loucura sobe ao matar inimigos (+2 por inimigo).
 * - Durante o jogo normal, o máximo NÃO passa de 70.
 * - No boss final, o jogo deve chamar enableBossFinalMode() para permitir chegar a 100.
 * - Eventos disparam ao cruzar thresholds:
 *    10%  -> ouvir vozes humanas (efeito/alerta)
 *    30%  -> tela começa a mexer (shake)
 *    45%  -> gameplay errado aleatório (ataque/correr/pulo/grito probabilístico)
 *
 * Integração (hooks opcionais):
 * - opts.hud: { setLoucuraPercent(percent) }  OU { atualizarLoucura(percent) }
 * - opts.playerHooks:
 *    - blockAttack(durationMs)
 *    - disableRun(durationMs)
 *    - cancelJumpOnce()
 *    - setScreamActive(durationMs)
 * - opts.getScene(): Phaser.Scene (para aplicar shake na camera)
 * - opts.onEvent(type, payload)
 */
class LoucuraSystem {
    /**
     * @param {object} opts
     * @param {object} [opts.hud]
     * @param {(type:string, payload:any)=>void} [opts.onEvent]
     * @param {object} [opts.playerHooks]
     * @param {()=>Phaser.Scene} [opts.getScene]
     */
    constructor(opts = {}) {
        this.opts = opts;

        this.loucura = 0;
        this.capNormal = 70;
        this.capBossFinal = 100;

        this.bossFinalMode = false;
        this.cap = this.capNormal;

        this.triggered = {
            t10: false,
            t30: false,
            t45: false
        };

        // Você pediu para começar testando só o 30% primeiro.
        // Depois liberamos 45%.
        this.enableOnly30Percent = false;

        // Shake (30%+)
        this.shakeActive = false;
        this._shakeCycleStartAt = null;
        this._shakeCycleIndex = 0;
        this._shakeBurstDurationMs = 0;
        this._shakeRestDurationMs = 0;
        this._lastShakeAt = 0;

        // Som MP3 do terremoto (som disparado em pulso)
        this._shakeSfxPlayer = null;

        // Voicess humanas (10%+)
        this._lastVoicesAt = 0;
        this._voicesIntervalMs = 50000 + Math.random() * 30000; // entre 50s e 80s

        // Gameplay aleatório (45%+)
        this._lastTick45 = 0;
        this._tickInterval45Ms = 250;

        this._screamChancePerTick45 = 0.10;

        this._eventCallback = typeof opts.onEvent === 'function' ? opts.onEvent : null;
        this._getScene = typeof opts.getScene === 'function' ? opts.getScene : null;
    }

    getPercent() {
        const p = Number(this.loucura);
        return Number.isFinite(p) ? p : 0;
    }

    // Mantido com o nome que você mencionou (boss final)
    setBossFinalModeEnabled(enabled) {
        this.bossFinalMode = !!enabled;
        this._setCap(this.bossFinalMode ? this.capBossFinal : this.capNormal);
    }

    // Alias (se alguma cena chamar por outro nome)
    enableBossFinalMode() {
        this.setBossFinalModeEnabled(true);
    }

    _setCap(cap) {
        this.cap = cap;
        this.loucura = Math.max(0, Math.min(this.loucura, this.cap));
        this._syncHud();
    }

    add(amount) {
        if (typeof amount !== 'number' || !isFinite(amount) || amount <= 0) return;

        const prev = this.loucura;
        this.loucura = prev + amount;
        this.loucura = Math.max(0, Math.min(this.loucura, this.cap));

        this._syncHud();
        this._checkThresholds(prev, this.loucura);
    }

    setValue(percent) {
        const p = Number(percent);
        if (!isFinite(p)) return;

        const prev = this.loucura;
        this.loucura = Math.max(0, Math.min(p, this.cap));

        this._syncHud();
        this._checkThresholds(prev, this.loucura);
    }

    _syncHud() {
        const hud = this.opts.hud;
        if (!hud) return;

        const p = Number(this.loucura);
        if (!Number.isFinite(p)) return;

        if (typeof hud.setLoucuraPercent === 'function') {
            hud.setLoucuraPercent(p);
        } else if (typeof hud.atualizarLoucura === 'function') {
            hud.atualizarLoucura(p);
        }
    }

    _onEvent(type, payload) {
        if (!this._eventCallback) return;
        try {
            this._eventCallback(type, payload);
        } catch (e) {
            // silencioso
        }
    }

    _checkThresholds(prev, current) {
        if (!this.triggered.t10 && prev < 10 && current >= 10) {
            this.triggered.t10 = true;
            this._onEvent('loucura_10', { percent: current });
        }

        if (!this.triggered.t30 && prev < 30 && current >= 30) {
            this.triggered.t30 = true;
            this.shakeActive = true;
            this._onEvent('loucura_30', { percent: current });
        }

        if (!this.triggered.t45 && prev < 45 && current >= 45) {
            this.triggered.t45 = true;
            this._onEvent('loucura_45', { percent: current });
            this._lastTick45 = 0;
        }
    }

    update(dtSeconds) {
        const dtMs = dtSeconds * 1000;

        // Voicess humanas 10%+
        if (this.loucura >= 10) {
            this._tickVoices();
        }

        // Shake 30%+
        if (this.shakeActive && this.loucura >= 30) {
            this._tickShake();
        }

        // Gameplay aleatório 45%+
        if (!this.enableOnly30Percent && this.loucura >= 45) {
            this._tickGameplay45(dtMs);
        }
    }

    _tickVoices() {
        const now = Date.now();
        if (now - this._lastVoicesAt < this._voicesIntervalMs) return;
        this._lastVoicesAt = now;
        this._onEvent('voices_human', { percent: this.loucura });
    }

    _tickShake() {
        const now = Date.now();

        // Inicializa o ciclo na primeira vez
        if (this._shakeCycleStartAt == null) {
            this._shakeCycleStartAt = now;
            this._shakeCycleIndex = 0;
            // --- ALTERADO: burst curto (800ms) e descanso longo (30s) no começo ---
            this._shakeBurstDurationMs = 800;
            this._shakeRestDurationMs = 30000;
            this._lastShakeAt = 0;
        }

        const elapsed = now - this._shakeCycleStartAt;
        const inBurstWindow = elapsed <= this._shakeBurstDurationMs;

        // Intervalo entre pulsos dentro do burst — mantido
        const burstIntervalMs = 85;

        // t: 0 em 30% de loucura, 1 em 70% — usado para escalar intensidade
        const t = Math.max(0, Math.min(1, (this.loucura - 30) / 40));

        // Resetar ciclo quando burst + descanso terminaram
        if (elapsed > (this._shakeBurstDurationMs + this._shakeRestDurationMs)) {
            this._shakeCycleIndex++;
            this._shakeCycleStartAt = now;

            // --- ALTERADO: burst cresce devagar, máximo 1400ms ---
            const extraBurst = Math.round(600 * t * Math.min(1, this._shakeCycleIndex * 0.4));
            this._shakeBurstDurationMs = 800 + extraBurst; // máx ~1400ms

            // --- ALTERADO: descanso bem maior — entre 25s e 45s ---
            const restBase = 45000;
            const restMin  = 25000;
            this._shakeRestDurationMs = Math.max(restMin, restBase - Math.round((restBase - restMin) * t));
        }

        if (!inBurstWindow) return;
        if (now - this._lastShakeAt < burstIntervalMs) return;
        this._lastShakeAt = now;

        // --- ALTERADO: chance de pulso bem menor (era 0.80–0.98, agora 0.25–0.45) ---
        const pulseChance = 0.25 + t * 0.20;
        if (Math.random() >= pulseChance) return;

        // --- ALTERADO: intensidade bem mais baixa (era 0.7–1.3, agora 0.15–0.40) ---
        const intensity = 0.15 + t * 0.25;

        this._applyCameraShake(intensity);
        this._playShakePulseMp3(this._shakeBurstDurationMs);
    }

    _playShakePulseMp3(burstDurationMs) {
        try {
            const src = '../assets/sprites/SomDeTerremoto.mp3?v=1';

            if (!this._shakeSfxPlayer) {
                this._shakeSfxPlayer = new Audio(src);
                this._shakeSfxPlayer.preload = 'auto';
                this._shakeSfxPlayer.load();
            }

            const a = this._shakeSfxPlayer;

            // Se já está tocando, não reinicia
            if (!a.paused) return;

            // Pega uma parte aleatória do áudio (entre 0s e 8s do arquivo)
            const totalDuracao = a.duration || 15;
            const maxInicio = Math.max(0, totalDuracao - (burstDurationMs / 1000) - 0.5);
            a.currentTime = Math.random() * maxInicio;

            // --- ALTERADO: volume mais baixo (era 0.25, agora 0.12) ---
            const sfxBus = (typeof AudioManager !== 'undefined') ? AudioManager.getHtmlVolume('sfx') : 1;
            a.volume = Math.max(0.0001, 0.12 * sfxBus);

            a.play().catch((err) => {});

            // Para o áudio exatamente quando o tremor acabar
            setTimeout(() => {
                if (!a.paused) {
                    // Fade out suave nos últimos 0.5s
                    let fadeSteps = 20;
                    let stepTime = 500 / fadeSteps;
                    let volumeStep = a.volume / fadeSteps;

                    let fade = setInterval(() => {
                        if (a.volume > volumeStep) {
                            a.volume -= volumeStep;
                        } else {
                            a.volume = 0;
                            a.pause();
                            clearInterval(fade);
                        }
                    }, stepTime);
                }
            }, burstDurationMs - 500);

        } catch (e) {}
    }

    _applyCameraShake(intensity01) {
        if (!this._getScene) return;

        const scene = this._getScene();
        if (!scene || !scene.cameras || !scene.cameras.main) return;

        const cam = scene.cameras.main;

        // --- ALTERADO: magnitude bem menor (era 6+i*12, agora 2+i*4) ---
        const magnitude = 2 + intensity01 * 4;

        const ox = (Math.random() - 0.5) * magnitude + Math.sin(Date.now() * 0.02) * (magnitude * 0.25);
        const oy = (Math.random() - 0.5) * magnitude + Math.cos(Date.now() * 0.018) * (magnitude * 0.25);

        // --- ALTERADO: shake do Phaser bem mais suave (era i*0.006, agora i*0.002) ---
        if (typeof SettingsManager !== 'undefined' && SettingsManager && typeof SettingsManager.applyShake === 'function') {
            SettingsManager.applyShake(cam, 90, intensity01 * 0.002);
        } else {
            cam.shake(90, intensity01 * 0.002);
        }
    }

    _tickGameplay45(dtMs) {
        this._lastTick45 += dtMs;
        if (this._lastTick45 < this._tickInterval45Ms) return;
        this._lastTick45 = 0;

        const maxForProbability = Math.max(this.cap, 70);
        const t = Math.max(0, Math.min(1, (this.loucura - 45) / (maxForProbability - 45)));

        const chanceBase = 0.12;
        const chance = chanceBase + t * 0.25;
        if (Math.random() > chance) return;

        const effectsRoll = Math.random();

        // Hooks são opcionais; se não existirem, não altera gameplay.
        const hooks = this.opts.playerHooks || {};

        if (effectsRoll < 0.30) {
            const durationMs = 350 + Math.random() * 550;
            if (typeof hooks.blockAttack === 'function') hooks.blockAttack(durationMs);
            this._onEvent('loucura_45_block_attack', { percent: this.loucura });
            return;
        }

        if (effectsRoll < 0.60) {
            const durationMs = 450 + Math.random() * 700;
            if (typeof hooks.disableRun === 'function') hooks.disableRun(durationMs);
            this._onEvent('loucura_45_disable_run', { percent: this.loucura });
            return;
        }

        if (effectsRoll < 0.85) {
            if (typeof hooks.cancelJumpOnce === 'function') hooks.cancelJumpOnce();
            this._onEvent('loucura_45_cancel_jump', { percent: this.loucura });
            return;
        }

        // grito (com probabilidade)
        if (Math.random() < this._screamChancePerTick45) {
            const durationMs = 450 + Math.random() * 650;
            if (typeof hooks.setScreamActive === 'function') hooks.setScreamActive(durationMs);
            this._onEvent('loucura_45_scream', { percent: this.loucura, durationMs });
        }
    }
}

window.LoucuraSystem = LoucuraSystem;