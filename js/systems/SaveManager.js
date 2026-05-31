const SaveManager = {
    autoKey: "atf_autosave",
    slotPrefix: "atf_checkpoint_slot_",
    estadoAtual: {
        openedChests: {},
        deadEnemies: {},
        checkpoint: null
    },
    estadoPendente: null,

    criarEstadoBase() {
        return {
            scene: "CenaJogo",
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
            weaponDamage: typeof weaponDamage !== "undefined" ? weaponDamage : 25,
            weaponLevel: typeof weaponLevel !== "undefined" ? weaponLevel : 1,
            weaponUpgradeCost: typeof weaponUpgradeCost !== "undefined" ? weaponUpgradeCost : 100,
            selectedHandItem: typeof selectedHandItem !== "undefined" ? selectedHandItem : "espada",
            openedChests: Object.assign({}, this.estadoAtual.openedChests || {}),
            deadEnemies: Object.assign({}, this.estadoAtual.deadEnemies || {}),
            checkpoint: this.estadoAtual.checkpoint || null,
            savedAt: Date.now()
        };
    },

    salvarAuto() {
        if (typeof player === "undefined" || !player) return;

        let estado = this.criarEstadoBase();
        this.estadoAtual = estado;
        localStorage.setItem(this.autoKey, JSON.stringify(estado));
    },

    carregarAuto() {
        let raw = localStorage.getItem(this.autoKey);
        if (!raw) return false;

        let estado = JSON.parse(raw);
        this.estadoAtual = estado;
        this.estadoPendente = estado;
        return true;
    },

    salvarCheckpoint(slot, checkpointId) {
        if (typeof player === "undefined" || !player) return;

        let estado = this.criarEstadoBase();

        estado.checkpoint = {
            id: checkpointId,
            x: player.x,
            y: player.y
        };

        this.estadoAtual = estado;
        localStorage.setItem(this.slotPrefix + slot, JSON.stringify(estado));
        localStorage.setItem(this.autoKey, JSON.stringify(estado));
    },

    carregarCheckpoint(slot) {
        let raw = localStorage.getItem(this.slotPrefix + slot);
        if (!raw) return false;

        let estado = JSON.parse(raw);
        this.estadoAtual = estado;
        this.estadoPendente = estado;
        return true;
    },

    slotExiste(slot) {
        return localStorage.getItem(this.slotPrefix + slot) !== null;
    },

    marcarBauAberto(id) {
        if (!id) return;
        this.estadoAtual.openedChests = this.estadoAtual.openedChests || {};
        this.estadoAtual.openedChests[id] = true;
    },

    bauAberto(id) {
        if (!id) return false;
        return !!(this.estadoAtual.openedChests && this.estadoAtual.openedChests[id]);
    },

    marcarInimigoMorto(id) {
        if (!id) return;
        this.estadoAtual.deadEnemies = this.estadoAtual.deadEnemies || {};
        this.estadoAtual.deadEnemies[id] = true;
    },

    inimigoMorto(id) {
        if (!id) return false;
        return !!(this.estadoAtual.deadEnemies && this.estadoAtual.deadEnemies[id]);
    },

    aplicarEstadoPendente() {
        if (!this.estadoPendente) return;

        let estado = this.estadoPendente;

        if (player) {
            player.setPosition(estado.player.x, estado.player.y);
            player.body.setVelocity(0, 0);
        }

        playerHealth = estado.playerHealth;
        playerMaxHealth = estado.playerMaxHealth;
        stamina = estado.stamina;
        maxStamina = estado.maxStamina;

        inventory.length = 0;
        estado.inventory.forEach(item => inventory.push(item));

        souls = estado.souls;
        weaponDamage = estado.weaponDamage;
        weaponLevel = estado.weaponLevel;
        weaponUpgradeCost = estado.weaponUpgradeCost;
        selectedHandItem = estado.selectedHandItem || "espada";

        if (typeof updateSelectedItemText === "function") {
            updateSelectedItemText();
        }

        let hudFrame = document.getElementById("hud-jogo");
        if (hudFrame && hudFrame.contentWindow) {

            // Atualiza os máximos PRIMEIRO — senão a barra calcula errado
            if (hudFrame.contentWindow.atualizarVidaMaxima) {
                hudFrame.contentWindow.atualizarVidaMaxima(playerMaxHealth);
            }

            if (hudFrame.contentWindow.atualizarStaminaMaxima) {
                hudFrame.contentWindow.atualizarStaminaMaxima(maxStamina);
            }

            // Só depois atualiza os valores atuais
            if (hudFrame.contentWindow.atualizarVida) {
                hudFrame.contentWindow.atualizarVida(playerHealth);
            }

            if (hudFrame.contentWindow.atualizarStamina) {
                hudFrame.contentWindow.atualizarStamina(stamina);
            }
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
    }
};