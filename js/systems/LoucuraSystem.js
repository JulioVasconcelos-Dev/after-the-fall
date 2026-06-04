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
 * Integração com seu código (hooks opcionais):
 * - Você pode passar:
 *    - hud: { setLoucuraPercent(percent) } (via iframe HUD)
 *    - onEvent: callback(type, payload)
 *    - playerHooks:
 *        - blockAttack(durationMs)
 *        - disableRun(durationMs)  (ou setDisableRun(true, durationMs))
 *        - cancelJumpOnce()
 *        - setScreamActive(durationMs)
 * - Caso seus hooks não existam, o sistema só dispara efeitos visuais (shake/DOM/texto se houver).
 */
class LoucuraSystem {
    /**
     * @param {object} opts
     * @param {object} [opts.hud] - { setLoucuraPercent(percent) }
     * @param {function(string, any):void} [opts.onEvent] - onEvent(type, payload)
     * @param {object} [opts.playerHooks] - hooks para afetar gameplay
     * @param {function():Phaser.Scene} [opts.getScene] - opcional para shake/câmera
     */
    constructor(opts = {}) {
        this.opts = opts;

        this.loucura = 0; // 0..cap (sempre numérico)
        this.capNormal = 70;
        this.capBossFinal = 100;

        this.bossFinalMode = false;

        // Garantia: cap nunca pode ficar undefined (senão add() vira NaN)
        this.cap = this.capNormal;

        // Flags para garantir que eventos por threshold disparem 1 vez ao cruzar
        this.triggered = {
            t10: false,
            t30: false,
            t45: false
        };

        // Estado contínuo
        this.shakeActive = false;
        this.shakeIntensity = 0; // 0..1

        // Para efeitos do 45% (controle probabilístico em update)
        this._lastTick45 = 0;
        this._tickInterval45Ms = 250; // "ticks" para tentar efeitos aleatórios

        // Ex.: grito: em 45% chance maior que em 10/30; mas ainda assim aleatório
        // tudo ajustável/ comentado para você editar depois
        this._screamChancePerTick45 = 0.10; // 10% a cada tick no 45%
        this._maxInfoPercentBeforeScream100 = 70; // só para manter consistência de feedback (você já decidiu)

        // Gameplay flags (se os hooks existirem, usamos. Senão, ignoramos)
        this._forcedStopMoveUntil = 0;
        this._forcedDisableRunUntil = 0;
        this._forcedBlockAttackUntil = 0;
        this._forcedCancelJumpOnce = false;

        // Áudio/visual (opcional)
        this._lastVoicesAt = 0;
        this._voicesIntervalMs = 2200; // a cada ~2.2s quando >=10

        // Callback interno de evento
        this._onEvent = typeof opts.onEvent === 'function' ? opts.onEvent : null;
        this._getScene = typeof opts.getScene === 'function' ? opts.getScene : null;
    }

    getPercent() {
        const p = Number(this.loucura);
        return Number.isFinite(p) ? p : 0;
    }

    setBossFinalModeEnabled(enabled) {
        this.bossFinalMode = !!enabled;

        // Quando entrar em boss final, não resetamos triggered:
        // eventos de 10/30/45 podem ter acontecido antes.
        // Mas se você preferir retrigger (nunca recomendado), dá pra resetar.
        if (this.bossFinalMode) {
            this._setCap(this.capBossFinal);
        } else {
            this._setCap(this.capNormal);
        }
    }

    _setCap(cap) {
        this.cap = cap;
        // clamp imediato
        this.loucura = Math.max(0, Math.min(this.loucura, this.cap));
        this._syncHud();
    }

    /**
     * Soma loucura. Durante jogo normal, respeita cap=70.
     * @param {number} amount
     */
    add(amount) {
        if (typeof amount !== 'number' || !isFinite(amount) || amount <= 0) return;

        const prev = this.loucura;

        // Debug
        console.log("[LOUCURA] add() chamado:", {
            amount,
            prev,
            cap: this.cap,
            bossFinalMode: this.bossFinalMode,
            typeOfCap: typeof this.cap
        });

        this.loucura = prev + amount;

        // clamp por regra
        this.loucura = Math.max(0, Math.min(this.loucura, this.cap));

        console.log("[LOUCURA] add() depois do clamp:", {
            loucura: this.loucura,
            capNow: this.cap,
            isFiniteLou: Number.isFinite(this.loucura)
        });

        this._syncHud();
        this._checkThresholds(prev, this.loucura);
    }

    /**
     * (Opcional) define loucura exata (respeitando cap).
     */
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

        // Blindagem: se por algum motivo virou NaN, resetar para 0
        const p = Number(this.loucura);
        if (!Number.isFinite(p)) {
            console.warn("[LOUCURA] _syncHud: loucura não finita, resetando para 0. Valor:", this.loucura);
            this.loucura = 0;
        }

        const percentToSend = this.loucura;

        // Debug HUD
        console.log("[LOUCURA] _syncHud:", {
            loucura: this.loucura,
            percentToSend,
            hudHasSetLoucuraPercent: typeof hud.setLoucuraPercent === "function",
            hudHasAtualizarLoucura: typeof hud.atualizarLoucura === "function"
        });

        if (typeof hud.setLoucuraPercent === 'function') {
            console.log("[LOUCURA] _syncHud: chamando setLoucuraPercent com:", percentToSend);
            hud.setLoucuraPercent(percentToSend);
        } else if (typeof hud.atualizarLoucura === 'function') {
            // compatibilidade alternativa
            console.log("[LOUCURA] _syncHud: chamando atualizarLoucura com:", percentToSend);
            hud.atualizarLoucura(percentToSend);
        }
    }

    _onEvent(type, payload) {
        if (this._onEvent) {
            try { this._onEvent(type, payload); } catch (e) {}
        }
    }

    _checkThresholds(prev, current) {
        // 10%
        if (!this.triggered.t10 && prev < 10 && current >= 10) {
            this.triggered.t10 = true;
            this._onEvent('loucura_10', { percent: current });
            this._startVoices();
        }

        // 30%
        if (!this.triggered.t30 && prev < 30 && current >= 30) {
            this.triggered.t30 = true;
            this._onEvent('loucura_30', { percent: current });
            this.shakeActive = true;
        }

        // 45%
        if (!this.triggered.t45 && prev < 45 && current >= 45) {
            this.triggered.t45 = true;
            this._onEvent('loucura_45', { percent: current });
            this._lastTick45 = 0; // zera para começar a tickar logo
        }
    }

    _startVoices() {
        // Nada a fazer aqui além de habilitar lógica em update()
        // (já que o sistema fica repetindo com intervalos).
        this._lastVoicesAt = 0;
    }

    /**
     * Loop por frame.
     * @param {number} dtSeconds
     */
    update(dtSeconds) {
        // dtSeconds pode ser 0..?
        const dtMs = dtSeconds * 1000;

        // Shake intensifica com percent >= 30
        if (this.shakeActive && this.loucura >= 30) {
            // intensidade 30..cap -> 0..1
            const denom = Math.max(1, this.cap);
            this.shakeIntensity = Math.max(0, Math.min(1, (this.loucura - 30) / (denom - 30)));

            this._applyCameraShake(this.shakeIntensity);
        } else {
            // opcional: parar shake quando abaixo de 30
            // (no seu jogo, a loucura só sobe, então geralmente não volta)
            this.shakeIntensity = 0;
        }

        // Voicess humanas (10%+): efeito a cada intervalo
        if (this.loucura >= 10) {
            this._tickVoices();
        }

        // Efeitos gameplay aleatórios no 45%+
        if (this.loucura >= 45) {
            this._tickGameplay45(dtMs);
        }
    }

    _applyCameraShake(intensity01) {
        // Se o projeto tiver camera shake via zoom/position é só aplicar pequenos offsets.
        // Para não quebrar, usamos "base position" preservada em tempo real.
        // Caso getScene() exista, aplicamos em cameras.main.
        if (!this._getScene) return;

        const scene = this._getScene();
        if (!scene || !scene.cameras || !scene.cameras.main) return;

        const cam = scene.cameras.main;

        // magnitude em pixels. Ajuste fino:
        const magnitude = 2 + intensity01 * 6; // 30% ~ 2px até ~8px

        // Aplicar jitter por frame (leve)
        const ox = (Math.random() - 0.5) * magnitude;
        const oy = (Math.random() - 0.5) * magnitude;

        // Não sobrescrevemos persistentemente scroll; usamos offset temporário.
        // Se seu jogo usar followOffset, isso ainda funciona.
        cam.setScroll(cam.scrollX + ox, cam.scrollY + oy);
    }

    _tickVoices() {
        // Só roda no intervalo para não ficar spam.
        const now = (this.opts && this.opts.getNow) ? this.opts.getNow() : Date.now();

        if (now - this._lastVoicesAt >= this._voicesIntervalMs) {
            this._lastVoicesAt = now;

            // Sinal visual via onEvent/hud se você quiser
            this._onEvent('voices_human', { percent: this.loucura });

            // Opções:
            // - você pode implementar um overlay/texto aqui
            // - ou chamar playerHooks.setScreamActive com durações curtas
        }
    }

    _tickGameplay45(dtMs) {
        this._lastTick45 += dtMs;

        if (this._lastTick45 < this._tickInterval45Ms) return;
        this._lastTick45 = 0;

        // A chance geral por tick aumenta conforme loucura sobe.
        // Ex.: 45->60 pouco; 70->alto. Ajuste depois se quiser.
        const maxForProbability = Math.max(this.cap, 70);
        const t = Math.max(0, Math.min(1, (this.loucura - 45) / (maxForProbability - 45)));

        const chanceBase = 0.12; // 12% por tick mínimo
        const chance = chanceBase + t * 0.25; // até ~37% por tick

        if (Math.random() > chance) return;

        // Sorteia qual efeito vai acontecer
        // - ataque falhar: bloqueia ataque por uma janela curta
        // - correr travar: desabilita corrida por um tempo
        // - pulo falhar: cancela pulo ocasionalmente (um cancel "once")
        // - grito: chance específica (e como você pediu, o "máximo info" fica no boss final só)
        const effectsRoll = Math.random();

        // Bloqueio de ataque
        if (effectsRoll < 0.30) {
            this._blockAttackShort();
            this._onEvent('loucura_45_block_attack', { percent: this.loucura });
            return;
        }

        // Correr travar
        if (effectsRoll < 0.60) {
            this._disableRunShort();
            this._onEvent('loucura_45_disable_run', { percent: this.loucura });
            return;
        }

        // Pulo falhar
        if (effectsRoll < 0.85) {
            this._cancelJumpOnce();
            this._onEvent('loucura_45_cancel_jump', { percent: this.loucura });
            return;
        }

        // grito
        this._maybeScream();
        this._onEvent('loucura_45_scream', { percent: this.loucura });
    }

    _blockAttackShort() {
        const now = Date.now();
        const durationMs = 350 + Math.random() * 550;

        this._forcedBlockAttackUntil = Math.max(this._forcedBlockAttackUntil, now + durationMs);

        if (this.opts.playerHooks && typeof this.opts.playerHooks.blockAttack === 'function') {
            try { this.opts.playerHooks.blockAttack(durationMs); } catch (e) {}
        } else {
            // Sem hook, o efeito não altera gameplay.
            // (você pode plugar quando achar a variável do playerCanAttack)
        }
    }

    _disableRunShort() {
        const now = Date.now();
        const durationMs = 450 + Math.random() * 700;

        this._forcedDisableRunUntil = Math.max(this._forcedDisableRunUntil, now + durationMs);

        if (this.opts.playerHooks && typeof this.opts.playerHooks.disableRun === 'function') {
            try { this.opts.playerHooks.disableRun(durationMs); } catch (e) {}
        }
    }

    _cancelJumpOnce() {
        if (this.opts.playerHooks && typeof this.opts.playerHooks.cancelJumpOnce === 'function') {
            try { this.opts.playerHooks.cancelJumpOnce(); } catch (e) {}
        } else {
            // Sem hook, não consegue afetar pulo sem alterar input/flags do main.
            this._forcedCancelJumpOnce = true;
        }
    }

    _maybeScream() {
        // regra: grito com chance específica por tick no 45%
        // e "no máximo" você quer que chegue a 70%, só o boss final vai chegar 100.
        // Como estamos gerando aleatório em percent>=45, não ultrapassamos capNormal.
        if (Math.random() > this._screamChancePerTick45) return;

        const durationMs = 450 + Math.random() * 650;

        if (this.opts.playerHooks && typeof this.opts.playerHooks.setScreamActive === 'function') {
            try { this.opts.playerHooks.setScreamActive(durationMs); } catch (e) {}
        }

        // Também emitimos evento caso você queira tocar áudio futuramente
        this._onEvent('scream_sound', { durationMs });
    }
}

window.LoucuraSystem = LoucuraSystem;
