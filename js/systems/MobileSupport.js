// =========================================================================
// SUPORTE MOBILE
// Detecta celular/tablet e converte toque em eventos de teclado virtuais.
// O jogo continua usando as mesmas teclas de sempre (A/D, ESPAÇO, K, L, Q...),
// então nenhuma cena precisa ter sua lógica de combate reescrita.
// =========================================================================

const TECLAS_MOBILE = Object.freeze({
    esquerda:   { key: 'a',       code: 'KeyA',      keyCode: 65 },
    direita:    { key: 'd',       code: 'KeyD',      keyCode: 68 },
    subir:      { key: 'w',       code: 'KeyW',      keyCode: 87 },
    descer:     { key: 's',       code: 'KeyS',      keyCode: 83 },
    pulo:       { key: ' ',       code: 'Space',     keyCode: 32 },
    corrida:    { key: 'Shift',   code: 'ShiftLeft', keyCode: 16 },
    ataque:     { key: 'k',       code: 'KeyK',      keyCode: 75 },
    defesa:     { key: 'l',       code: 'KeyL',      keyCode: 76 },
    esquiva:    { key: 'q',       code: 'KeyQ',      keyCode: 81 },
    interagir:  { key: 'f',       code: 'KeyF',      keyCode: 70 },
    inventario: { key: 'e',       code: 'KeyE',      keyCode: 69 },
    espada:     { key: '1',       code: 'Digit1',    keyCode: 49 },
    aguaBenta:  { key: '2',       code: 'Digit2',    keyCode: 50 },
    cruz:       { key: '3',       code: 'Digit3',    keyCode: 51 },
    pausa:      { key: 'Escape',  code: 'Escape',    keyCode: 27 }
});

const CENAS_COM_CONTROLES_MOBILE = new Set([
    "CasaScene",
    "CorredorScene",
    "CenaJogo",
    "Fase2Scene",
    "Fase3Scene"
]);

// Itens do HUD de mão: cada ação de teclado tem um botão com ícone próprio.
const ITENS_MOVEIS = Object.freeze({
    espada: 'espada',
    aguaBenta: 'agua_benta',
    cruz: 'cruz'
});

// Mapeamento de ação do botão para chave do inventário (para mostrar contagem)
const ITEM_KEY_POR_ACAO = Object.freeze({
    espada: 'espada',
    aguaBenta: 'agua_benta',
    cruz: 'cruz'
});

// Movimento: esquerda/direita + botão de corrida (toggle) acima deles.
// Ações ficam à direita; itens ocupam a faixa inferior central.
const BOTOES_MOBILE = [
    { acao: "corrida",    rotulo: "CORRER", classe: "atf-corrida",    secundario: true },
    { acao: "esquerda",   rotulo: "◀",      classe: "atf-esquerda",   movimento: true },
    { acao: "direita",    rotulo: "▶",      classe: "atf-direita",    movimento: true },
    { acao: "pulo",       rotulo: "PULAR",  classe: "atf-pulo" },
    { acao: "ataque",     rotulo: "ATACAR", classe: "atf-ataque" },
    { acao: "interagir",  rotulo: "USAR",   classe: "atf-interagir" },
    { acao: "esquiva",    rotulo: "ESQ",    classe: "atf-esquiva",    secundario: true },
    { acao: "defesa",     rotulo: "DEF",    classe: "atf-defesa",     secundario: true },
    { acao: "inventario", rotulo: "INV",    classe: "atf-inventario", secundario: true },
    { acao: "espada",     rotulo: "1",      classe: "atf-espada" },
    { acao: "aguaBenta",  rotulo: "2",      classe: "atf-agua-benta" },
    { acao: "cruz",       rotulo: "3",      classe: "atf-cruz" },
    { acao: "pausa",      rotulo: "X",      classe: "atf-pausa",      secundario: true }
];

const MobileSupport = {
    _estado: {
        detectado: null,
        iniciado: false,
        visivel: false,
        container: null,
        pressionadas: {},
        botoesPorAcao: {},
        corridaAtiva: false,
        itemAtual: null,
        etiquetaItemAtual: null,
        contagemLabels: {}
    },

    _modoForcado() {
        try {
            if (typeof sessionStorage !== "undefined") return sessionStorage.getItem("atf_mobile_mode");
        } catch (e) {}
        return null;
    },

    _definirModoForcado(valor) {
        try {
            if (typeof sessionStorage !== "undefined") sessionStorage.setItem("atf_mobile_mode", valor ? "1" : "0");
        } catch (e) {}
    },

    detectar() {
        if (this._estado.detectado !== null) return this._estado.detectado;

        let parametro = null;
        try {
            const search = (typeof location !== "undefined" && location.search) || "";
            parametro = new URLSearchParams(search).get("mobile");
        } catch (e) {}

        // ?mobile=1 / ?mobile=0 permite testar no desktop e forçar o modo no celular.
        // O valor fica na sessão para sobreviver às trocas menu -> saves -> jogo.
        if (parametro === "1" || parametro === "true") {
            this._definirModoForcado(true);
            this._estado.detectado = true;
            return true;
        }
        if (parametro === "0" || parametro === "false") {
            this._definirModoForcado(false);
            this._estado.detectado = false;
            return false;
        }

        const forçado = this._modoForcado();
        if (forçado === "1") {
            this._estado.detectado = true;
            return true;
        }
        if (forçado === "0") {
            this._estado.detectado = false;
            return false;
        }

        if (typeof navigator !== "undefined" && navigator.userAgentData && navigator.userAgentData.mobile === true) {
            this._estado.detectado = true;
            return true;
        }

        try {
            if (typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches) {
                this._estado.detectado = true;
                return true;
            }
        } catch (e) {}

        const ua = (typeof navigator !== "undefined" && navigator.userAgent) ? navigator.userAgent : "";
        this._estado.detectado = /Android|iPhone|iPad|iPod|Windows Phone|Mobile/i.test(ua);
        return this._estado.detectado;
    },

    cenaUsaControles(cenaKey) {
        return CENAS_COM_CONTROLES_MOBILE.has(cenaKey);
    },

    _criarEvento(tipo, tecla) {
        const init = {
            key: tecla.key,
            code: tecla.code,
            keyCode: tecla.keyCode,
            which: tecla.keyCode,
            bubbles: true,
            cancelable: true
        };
        let evento = null;

        if (typeof KeyboardEvent === "function") {
            try { evento = new KeyboardEvent(tipo, init); } catch (e) {}
        }
        if (!evento) {
            evento = {
                type: tipo,
                key: init.key,
                code: init.code,
                keyCode: init.keyCode,
                which: init.which,
                bubbles: true,
                cancelable: true,
                preventDefault() {},
                stopPropagation() {}
            };
        }
        // Alguns navegadores ignoram keyCode no construtor; Phaser 3 lê essa propriedade.
        try {
            Object.defineProperty(evento, "keyCode", { get: () => tecla.keyCode });
            Object.defineProperty(evento, "which", { get: () => tecla.keyCode });
        } catch (e) {}
        return evento;
    },

    _dispatch(tipo, tecla) {
        const alvo = (typeof window !== "undefined" && window.dispatchEvent) ? window : document;
        if (!alvo || !alvo.dispatchEvent) return;
        try { alvo.dispatchEvent(this._criarEvento(tipo, tecla)); } catch (e) {}
    },

    _marcarBotao(acao, pressionado) {
        (this._estado.botoesPorAcao[acao] || []).forEach((botao) => {
            if (!botao || !botao.classList) return;
            if (pressionado) botao.classList.add("atf-pressionado");
            else botao.classList.remove("atf-pressionado");
        });
    },

    _marcarCorrida(ativa) {
        ["esquerda", "direita"].forEach((acao) => {
            (this._estado.botoesPorAcao[acao] || []).forEach((botao) => {
                if (!botao || !botao.classList) return;
                if (ativa) botao.classList.add("atf-corrida-ativa");
                else botao.classList.remove("atf-corrida-ativa");
            });
        });
        // Atualiza visual do botão de corrida
        (this._estado.botoesPorAcao.corrida || []).forEach((botao) => {
            if (!botao || !botao.classList) return;
            if (ativa) botao.classList.add("atf-corrida-ativa");
            else botao.classList.remove("atf-corrida-ativa");
        });
    },

    _alternarCorrida() {
        if (this._estado.corridaAtiva) {
            this.soltar("corrida");
            this._estado.corridaAtiva = false;
        } else {
            this.pressionar("corrida");
            this._estado.corridaAtiva = true;
        }
        this._marcarCorrida(this._estado.corridaAtiva);
    },

    pressionar(acao) {
        const tecla = TECLAS_MOBILE[acao];
        if (!tecla || this._estado.pressionadas[acao]) return;
        this._estado.pressionadas[acao] = true;
        this._marcarBotao(acao, true);
        this._dispatch("keydown", tecla);
    },

    soltar(acao) {
        const tecla = TECLAS_MOBILE[acao];
        if (!tecla || !this._estado.pressionadas[acao]) return;
        delete this._estado.pressionadas[acao];
        this._marcarBotao(acao, false);
        this._dispatch("keyup", tecla);
    },

    soltarTodos() {
        Object.keys(this._estado.pressionadas).forEach((acao) => this.soltar(acao));
        if (this._estado.corridaAtiva) {
            this._estado.corridaAtiva = false;
            this._marcarCorrida(false);
        }
    },

    atualizarItemSelecionado(itemKey, nomeItem) {
        Object.keys(ITENS_MOVEIS).forEach((acao) => {
            const selecionado = ITENS_MOVEIS[acao] === itemKey;
            (this._estado.botoesPorAcao[acao] || []).forEach((botao) => {
                if (!botao || !botao.classList) return;
                if (selecionado) botao.classList.add("atf-item-selecionado");
                else botao.classList.remove("atf-item-selecionado");
                botao.setAttribute("aria-pressed", selecionado ? "true" : "false");
                if (selecionado && nomeItem && botao.textContent) {
                    botao.setAttribute("aria-label", `${nomeItem} (${botao.textContent})`);
                }
            });
        });

        this._estado.itemAtual = itemKey || null;
        const etiqueta = this._estado.etiquetaItemAtual;
        if (etiqueta) {
            etiqueta.textContent = nomeItem ? "NA MÃO: " + nomeItem.toUpperCase() : "";
        }

        // Atualiza contagens quando o item selecionado muda (pode ter consumido/gastado)
        this.atualizarContagensItens();
    },

    setVisivel(visivel) {
        this._estado.visivel = !!visivel;
        if (this._estado.container) {
            this._estado.container.style.display = visivel ? "" : "none";
        }
        if (!visivel) this.soltarTodos();
    },

    _criarAvisoOrientacao() {
        try {
            if (document.getElementById("atf-orientacao")) return;
            const aviso = document.createElement("div");
            aviso.id = "atf-orientacao";
            aviso.className = "atf-orientacao";
            aviso.textContent = "Gire o celular para o modo paisagem";
            document.body.appendChild(aviso);
        } catch (e) {}
    },

    _criarControles() {
        const container = document.createElement("div");
        container.id = "controles-mobile";
        this._estado.container = container;

        BOTOES_MOBILE.forEach((config) => {
            const botao = document.createElement("button");
            botao.type = "button";
            botao.className = "atf-botao " + config.classe + (config.secundario ? " atf-secundario" : "");
            botao.dataset.acao = config.acao;
            botao.textContent = config.rotulo;
            botao.setAttribute("aria-label", config.acao);

            if (config.acao === "corrida") {
                // Botão de corrida: toggle ao clicar (pointerdown/touchstart)
                const aoToggle = (evento) => {
                    if (evento && typeof evento.preventDefault === "function") evento.preventDefault();
                    this._alternarCorrida();
                };
                const usarPointer = (typeof window !== "undefined" && !!window.PointerEvent);
                const tiposToggle = usarPointer ? ["pointerdown"] : ["touchstart", "mousedown"];
                tiposToggle.forEach((tipo) => botao.addEventListener(tipo, aoToggle));
                botao.addEventListener("contextmenu", (evento) => {
                    if (evento && typeof evento.preventDefault === "function") evento.preventDefault();
                });
            } else {
                // Botões normais: pressionar/soltar
                const aoPressionar = (evento) => {
                    if (evento && typeof evento.preventDefault === "function") evento.preventDefault();
                    this.pressionar(config.acao);
                };
                const aoSoltar = (evento) => {
                    if (evento && typeof evento.preventDefault === "function") evento.preventDefault();
                    this.soltar(config.acao);
                };
                const usarPointer = (typeof window !== "undefined" && !!window.PointerEvent);
                const tiposPressionar = usarPointer ? ["pointerdown"] : ["touchstart", "mousedown"];
                const tiposSoltar = usarPointer
                    ? ["pointerup", "pointercancel", "pointerleave", "pointerout"]
                    : ["touchend", "touchcancel", "mouseup", "mouseleave"];
                tiposPressionar.forEach((tipo) => botao.addEventListener(tipo, aoPressionar));
                tiposSoltar.forEach((tipo) => botao.addEventListener(tipo, aoSoltar));
                botao.addEventListener("contextmenu", (evento) => {
                    if (evento && typeof evento.preventDefault === "function") evento.preventDefault();
                });
            }

            if (!this._estado.botoesPorAcao[config.acao]) this._estado.botoesPorAcao[config.acao] = [];
            this._estado.botoesPorAcao[config.acao].push(botao);
            container.appendChild(botao);
        });

        // Labels de contagem para botões de itens (1/2/3)
        Object.keys(ITEM_KEY_POR_ACAO).forEach((acao) => {
            const botoes = this._estado.botoesPorAcao[acao];
            if (botoes && botoes[0]) {
                const botao = botoes[0];
                const label = document.createElement("span");
                label.className = "atf-contagem-item";
                label.dataset.acao = acao;
                label.textContent = "";
                botao.appendChild(label);
                this._estado.contagemLabels[acao] = label;
            }
        });

        const etiquetaItem = document.createElement("div");
        etiquetaItem.id = "atf-item-atual";
        etiquetaItem.className = "atf-item-atual";
        etiquetaItem.textContent = "";
        container.appendChild(etiquetaItem);
        this._estado.etiquetaItemAtual = etiquetaItem;
        this.atualizarItemSelecionado("espada", "A Palavra de Deus");

        // Atualiza contagens iniciais
        this.atualizarContagensItens();

        document.body.appendChild(container);
        this.setVisivel(false);
    },

    // Atualiza a contagem exibida nos botões 1/2/3 baseada no InventarioManager
    atualizarContagensItens() {
        if (typeof InventarioManager === "undefined") return;
        Object.entries(ITEM_KEY_POR_ACAO).forEach(([acao, itemKey]) => {
            const label = this._estado.contagemLabels[acao];
            if (!label) return;
            const qtd = InventarioManager.quantidade(itemKey);
            // Espada é permanente e sempre conta como 1
            const exibir = (itemKey === 'espada') ? 1 : qtd;
            label.textContent = exibir > 0 ? String(exibir) : "";
        });
    },

    initInput() {
        if (!this.detectar() || this._estado.iniciado) return false;
        this._estado.iniciado = true;
        try { document.body.classList.add("atf-mobile"); } catch (e) {}
        this._criarAvisoOrientacao();
        this._criarControles();

        try { window.addEventListener("blur", () => this.soltarTodos()); } catch (e) {}
        try { document.addEventListener("visibilitychange", () => this.soltarTodos()); } catch (e) {}
        return true;
    },

    textoInteracao() {
        return this.detectar() ? "USAR" : "F";
    },

    textoInteracaoLongo() {
        return this.detectar() ? "[ USAR ]" : "[ F ]";
    },

    aplicarMenu() {
        if (!this.detectar()) return false;
        try { document.body.classList.add("atf-mobile"); } catch (e) {}

        // No celular não há "Sair" útil e o modo coop exige dois teclados.
        ["btn-cooperativo", "btn-sair"].forEach((id) => {
            const botao = document.getElementById(id);
            if (botao) botao.style.display = "none";
        });
        this._criarAvisoOrientacao();
        return true;
    }
};

// Helpers globais com fallback para desktop e para testes isolados das cenas.
function textoInteracaoMobile() {
    return (typeof MobileSupport !== "undefined" && MobileSupport.textoInteracao)
        ? MobileSupport.textoInteracao()
        : "F";
}

function textoInteracaoLongoMobile() {
    return (typeof MobileSupport !== "undefined" && MobileSupport.textoInteracaoLongo)
        ? MobileSupport.textoInteracaoLongo()
        : "[ F ]";
}

if (typeof window !== "undefined" && window) {
    window.MobileSupport = MobileSupport;
}
