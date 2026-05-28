// ============================================================
// INVENTARIO MANAGER
// Objeto global que persiste entre todas as cenas.
// Nenhuma cena guarda estado de inventário — todas consultam aqui.
// ============================================================
const InventarioManager = {

    // Itens que o jogador possui
    itens: [],

    // Arma equipada
    armaNivel: 1,
    armaDano: 25,
    armaCooldown: 450,

    // Recursos
    almas: 0,
    vidaMaxima: 100,
    staminaMaxima: 100,

    // Estado da fase inicial
    espadaColetada: false,
    hudVisivel: false,

    // ── Métodos de item ──────────────────────────────────────

    adicionar(itemKey) {
        this.itens.push(itemKey);
    },

    remover(itemKey) {
        let index = this.itens.indexOf(itemKey);
        if (index === -1) return false;
        this.itens.splice(index, 1);
        return true;
    },

    tem(itemKey) {
        return this.itens.includes(itemKey);
    },

    quantidade(itemKey) {
        return this.itens.filter(i => i === itemKey).length;
    },

    // ── Almas ───────────────────────────────────────────────

    adicionarAlmas(quantidade) {
        this.almas += quantidade;
    },

    // ── Persistência simples (localStorage) ─────────────────

    salvar() {
        localStorage.setItem("atf_save", JSON.stringify({
            itens:          this.itens,
            almas:          this.almas,
            armaNivel:      this.armaNivel,
            armaDano:       this.armaDano,
            vidaMaxima:     this.vidaMaxima,
            staminaMaxima:  this.staminaMaxima,
            espadaColetada: this.espadaColetada
        }));
    },

    carregar() {
        let save = localStorage.getItem("atf_save");
        if (!save) return;
        let dados = JSON.parse(save);
        Object.assign(this, dados);
    },

    resetar() {
        this.itens          = [];
        this.almas          = 0;
        this.armaNivel      = 1;
        this.armaDano       = 25;
        this.armaCooldown   = 450;
        this.vidaMaxima     = 100;
        this.staminaMaxima  = 100;
        this.espadaColetada = false;
        this.hudVisivel     = false;
        localStorage.removeItem("atf_save");
    }
};