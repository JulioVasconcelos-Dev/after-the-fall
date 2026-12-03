const SaveManager = {
    autoKey: "atf_autosave",
    slotPrefix: "atf_checkpoint_slot_",
    estadoAtual: {
        openedChests: {},
        deadEnemies: {},
        checkpoint: null
    },
    estadoPendente: null,
    _bossPhaseSnapshots: {},

    criarEstadoBase() {
        return {
            // Determina a cena com base no contexto atual do jogo.
            // Importante: NÃO use isActive() de forma frágil, pois pode falhar durante transições.
            scene: (() => {
                if (typeof game === "undefined" || !game.scene || !game.scene.getScene) {
                    return "CenaJogo";
                }
                try {
                    const fase2 = game.scene.getScene("Fase2Scene");
                    if (fase2 && fase2.sys && fase2.sys.isActive && fase2.sys.isActive()) {
                        return "Fase2Scene";
                    }
                } catch (e) {}
                return "CenaJogo";
            })(),
            player: {
                x: typeof player !== "undefined" && player ? player.x : 1000,
                y: typeof player !== "undefined" && player ? player.y : 560
            },
            playerHealth: typeof playerHealth !== "undefined" ? playerHealth : 100,
            stamina: typeof stamina !== "undefined" ? stamina : 100,
            maxStamina: typeof maxStamina !== "undefined" ? maxStamina : 100,
            playerMaxHealth: typeof playerMaxHealth !== "undefined" ? playerMaxHealth : 100,
            inventory: typeof inventory !== "undefined" ? inventory.slice() : [],
            souls: typeof souls !== "undefined" ? souls : 0,
            vidaLevel:    typeof vidaLevel    !== "undefined" ? vidaLevel    : 1,
            danoLevel:    typeof danoLevel    !== "undefined" ? danoLevel    : 1,
            staminaLevel: typeof staminaLevel !== "undefined" ? staminaLevel : 1,
            playerLevel: typeof playerLevel !== "undefined" ? playerLevel : 1,
            weaponDamage: typeof weaponDamage !== "undefined" ? weaponDamage : 25,
            weaponLevel: typeof weaponLevel !== "undefined" ? weaponLevel : 1,
            weaponUpgradeCost: typeof weaponUpgradeCost !== "undefined" ? weaponUpgradeCost : 100,
            attackCooldown: typeof attackCooldown !== "undefined" ? attackCooldown : 450,

            hpLevel: typeof hpLevel !== "undefined" ? hpLevel : 1,
            hpMax: typeof hpMax !== "undefined" ? hpMax : 100,
            hpUpgradeCost: typeof hpUpgradeCost !== "undefined" ? hpUpgradeCost : 80,

            spLevel: typeof spLevel !== "undefined" ? spLevel : 1,
            spMax: typeof spMax !== "undefined" ? spMax : 100,
            spUpgradeCost: typeof spUpgradeCost !== "undefined" ? spUpgradeCost : 60,
            staminaRegen: typeof staminaRegen !== "undefined" ? staminaRegen : 10,

            selectedHandItem: typeof selectedHandItem !== "undefined" ? selectedHandItem : "espada",
            progressao: (typeof InventarioManager !== "undefined" && typeof InventarioManager.exportarProgressao === "function")
                ? InventarioManager.exportarProgressao()
                : null,
            openedChests: Object.assign({}, this.estadoAtual.openedChests || {}),
            deadEnemies: Object.assign({}, this.estadoAtual.deadEnemies || {}),
            checkpoint: this.estadoAtual.checkpoint || null,
            savedAt: Date.now()
        };
    },

    _coopAtivo() {
        return typeof coopEstado !== "undefined" && coopEstado && coopEstado.ativo === true;
    },

    salvarAuto() {
        if (this._coopAtivo()) return;
        if (typeof player === "undefined" || !player) return;

        let estado = this.criarEstadoBase();
        this.estadoAtual = estado;
        localStorage.setItem(this.autoKey, JSON.stringify(estado));
    },

    carregarAuto() {
        if (this._coopAtivo()) return false;
        let raw = localStorage.getItem(this.autoKey);
        if (!raw) return false;

        try {
            let estado = JSON.parse(raw);
            if (!estado || typeof estado !== "object") return false;
            this.estadoAtual = estado;
            this.estadoPendente = estado;
            return true;
        } catch (e) {
            console.warn("Autosave corrompido; iniciando sem carregar.");
            return false;
        }
    },

    salvarCheckpoint(slot, checkpointId) {
        if (this._coopAtivo()) return;
        if (typeof player === "undefined" || !player) return;

        let estado = this.criarEstadoBase();

        estado.checkpoint = {
            id: checkpointId,
            x: player.x,
            y: player.y
        };

        this.estadoAtual = estado;

        // Salva no slot específico
        localStorage.setItem(this.slotPrefix + slot, JSON.stringify(estado));

        // Atualiza o autosave MAS preserva os outros slots — não apaga nada
        localStorage.setItem(this.autoKey, JSON.stringify(estado));
    },

    carregarCheckpoint(slot) {
        if (this._coopAtivo()) return false;
        let raw = localStorage.getItem(this.slotPrefix + slot);
        if (!raw) return false;

        try {
            let estado = JSON.parse(raw);
            if (!estado || typeof estado !== "object") return false;
            this.estadoAtual = estado;
            this.estadoPendente = estado;
            return true;
        } catch (e) {
            console.warn("Checkpoint corrompido; slot ignorado.");
            return false;
        }
    },

    slotExiste(slot) {
        return localStorage.getItem(this.slotPrefix + slot) !== null;
    },

    marcarBauAberto(id) {
        if (this._coopAtivo() || !id) return;
        this.estadoAtual.openedChests = this.estadoAtual.openedChests || {};
        this.estadoAtual.openedChests[id] = true;
    },

    bauAberto(id) {
        if (!id) return false;
        return !!(this.estadoAtual.openedChests && this.estadoAtual.openedChests[id]);
    },

    marcarInimigoMorto(id) {
        if (this._coopAtivo() || !id) return;
        this.estadoAtual.deadEnemies = this.estadoAtual.deadEnemies || {};
        this.estadoAtual.deadEnemies[id] = true;
    },

    inimigoMorto(id) {
        if (!id) return false;
        return !!(this.estadoAtual.deadEnemies && this.estadoAtual.deadEnemies[id]);
    },

    aplicarEstadoPendente() {
        if (this._coopAtivo()) {
            this.estadoPendente = null;
            return;
        }
        if (!this.estadoPendente) return;

        let estado = this.estadoPendente;

        if (typeof player !== "undefined" && player && estado.player) {
            player.setPosition(estado.player.x, estado.player.y);
            player.body.setVelocity(0, 0);
        }

        playerHealth = estado.playerHealth ?? 100;

        hpLevel = estado.hpLevel ?? 1;
        hpMax = estado.hpMax ?? estado.playerMaxHealth ?? 100;
        hpUpgradeCost = estado.hpUpgradeCost ?? 80;
        playerMaxHealth = estado.playerMaxHealth ?? hpMax;

        stamina = estado.stamina ?? 100;

        spLevel = estado.spLevel ?? 1;
        spMax = estado.spMax ?? estado.maxStamina ?? 100;
        spUpgradeCost = estado.spUpgradeCost ?? 60;
        maxStamina = estado.maxStamina ?? spMax;

        staminaRegen = estado.staminaRegen ?? (typeof staminaRegen !== "undefined" ? staminaRegen : 10);

        if (typeof inventory !== "undefined" && Array.isArray(inventory)) {
            inventory.length = 0;
            (estado.inventory || []).forEach(item => inventory.push(item));
        }

        souls = estado.souls ?? 0;

        vidaLevel    = estado.vidaLevel    ?? 1;
        danoLevel    = estado.danoLevel    ?? 1;
        staminaLevel = estado.staminaLevel ?? 1;

        weaponDamage = estado.weaponDamage ?? 25;
        weaponLevel = estado.weaponLevel ?? 1;
        weaponUpgradeCost = estado.weaponUpgradeCost ?? 100;
        attackCooldown = estado.attackCooldown ?? (typeof attackCooldown !== "undefined" ? attackCooldown : 450);

        selectedHandItem = estado.selectedHandItem || "espada";

        if (typeof InventarioManager !== "undefined" && typeof InventarioManager.restaurarProgressao === "function") {
            const progressao = estado.progressao || {
                arma: { nivel: estado.weaponLevel || estado.danoLevel || 1 },
                vida: { nivel: estado.hpLevel || estado.vidaLevel || 1 },
                stamina: { nivel: estado.spLevel || estado.staminaLevel || 1 }
            };
            InventarioManager.restaurarProgressao(progressao);
        }

        if (typeof updateSelectedItemText === "function") {
            updateSelectedItemText();
        }

        if (typeof atualizarPainelArma === "function") {
            atualizarPainelArma();
        }

        if (typeof atualizarPainelAtributos === "function") {
            atualizarPainelAtributos();
        }

        if (typeof window.__hudValues !== 'undefined') {
            // Atualiza os máximos PRIMEIRO — senão a barra calcula errado
            window.__hudValues.atualizarVidaMaxima(playerMaxHealth);
            window.__hudValues.atualizarStaminaMaxima(maxStamina);

            // Só depois atualiza os valores atuais
            window.__hudValues.atualizarVida(playerHealth);
            window.__hudValues.atualizarStamina(stamina);
        }

        // Notifica o sistema de fade do HUD que a cena de gameplay está ativa
        // e houve atividade (carregou save), para garantir que o HUD apareça.
        // Isso é necessário porque aplicarEstadoPendente roda no create(),
        // ANTES do evento "start" da cena disparar _handleHudSceneStart.
        if (typeof window.__hudFadeManager !== 'undefined') {
            window.__hudFadeManager.onSceneAllowsHud(true);
            window.__hudFadeManager.onActivity();
        }

        this.estadoPendente = null;
    },

    getRespawnPoint() {
        if (this.estadoAtual.checkpoint) {
            return {
                x: this.estadoAtual.checkpoint.x,
                y: this.estadoAtual.checkpoint.y
            };
        }

        return {
            x: 1000,
            y: 300
        };
    },

    deletarAutosave() {
        if (this._coopAtivo()) return;
        // Apaga APENAS o autosave — os slots de checkpoint ficam intactos
        localStorage.removeItem(this.autoKey);
    },

    deletarSlot(slot) {
        // Apaga apenas um slot específico
        localStorage.removeItem(this.slotPrefix + slot);
    },

    deletarTudo() {
        if (this._coopAtivo()) return;
        // Apaga autosave E todos os slots — usar só no "Novo Jogo" completo
        localStorage.removeItem(this.autoKey);
        localStorage.removeItem(this.slotPrefix + "1");
        localStorage.removeItem(this.slotPrefix + "2");
        localStorage.removeItem(this.slotPrefix + "3");
        this._bossPhaseSnapshots = {};
    },

    salvarSnapshotBoss(fase) {
        if (this._coopAtivo() || typeof inventory === "undefined") return;
        this._bossPhaseSnapshots[fase] = inventory.slice();
    },

    restaurarSnapshotBoss(fase) {
        let snapshot = this._bossPhaseSnapshots[fase];
        if (!snapshot) return false;
        inventory.length = 0;
        snapshot.forEach(item => inventory.push(item));
        return true;
    }
};