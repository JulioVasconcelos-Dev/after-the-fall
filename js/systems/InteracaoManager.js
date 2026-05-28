// ============================================================
// INTERACAO MANAGER
// Gerencia objetos interagíveis com tecla F em qualquer cena.
// ============================================================
const InteracaoManager = {

    objetos: [],        // lista de objetos interagíveis ativos
    objetoProximo: null,
    raioDeteccao: 80,

    // Registra um objeto interagível
    // callback é chamado quando o jogador pressiona F perto dele
    registrar(objeto, callback) {
        this.objetos.push({ objeto, callback });
    },

    // Remove um objeto da lista
    remover(objeto) {
        this.objetos = this.objetos.filter(o => o.objeto !== objeto);
    },

    // Limpa todos os objetos (chamar ao trocar de cena)
    limpar() {
        this.objetos = [];
        this.objetoProximo = null;
    },

    // Chame isso no update() da cena passando a posição do jogador
    atualizar(playerX, playerY) {
        this.objetoProximo = null;

        this.objetos.forEach(entry => {
            if (!entry.objeto || !entry.objeto.active) return;

            let dist = Phaser.Math.Distance.Between(
                playerX, playerY,
                entry.objeto.x, entry.objeto.y
            );

            if (dist < this.raioDeteccao) {
                this.objetoProximo = entry;
            }
        });

        return this.objetoProximo;
    },

    // Chame isso quando o jogador pressionar F
    interagir() {
        if (this.objetoProximo && this.objetoProximo.callback) {
            this.objetoProximo.callback();
        }
    }
};