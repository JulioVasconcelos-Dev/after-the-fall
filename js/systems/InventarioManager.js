// ============================================================
// INVENTARIO MANAGER — Fonte única de verdade
// Persiste entre cenas, unifica itens, almas e progressão linear
// ============================================================

// ── Definição da Progressão Linear (5 níveis × 3 categorias) ──────────
const PROGRESSAO_DEFINICAO = {
    arma: {
        id: 'arma',
        nome: 'A Palavra de Deus',
        icone: 'icon_arma',
        cor: '#c89733',
        corEscura: '#8b6b24',
        maxNivel: 5,
        custoBase: 100,
        multiplicadorCusto: 1.6,
        nodos: [
            { nivel: 1, bonus: { dano: 25 }, descricao: 'A lâmina desperta. 25 de dano base.', lore: 'Forjada na queda. Corta a mentira e a carne.' },
            { nivel: 2, bonus: { dano: 10 }, descricao: '+10 de dano. O fio não perdoa.', lore: 'As almas sussurram, a lâmina ouve.' },
            { nivel: 3, bonus: { dano: 15, hitStop: 40 }, descricao: '+15 de dano + Hit-stop 40ms.', lore: 'O tempo treme ao toque da verdade.' },
            { nivel: 4, bonus: { dano: 20, furyBonus: 0.25 }, descricao: '+20 de dano + Fúria +25%.', lore: 'A ira do justo queima mais forte.' },
            { nivel: 5, bonus: { dano: 30, executeThreshold: 0.15 }, descricao: '+30 de dano + Execução <15% HP.', lore: 'A última palavra silencia o abismo.' }
        ]
    },
    vida: {
        id: 'vida',
        nome: 'Vaso de Barro',
        icone: 'icon_vida',
        cor: '#e05555',
        corEscura: '#8b3535',
        maxNivel: 5,
        custoBase: 80,
        multiplicadorCusto: 1.5,
        nodos: [
            { nivel: 1, bonus: { maxHp: 100 }, descricao: '100 de vida máxima. O fôlego persiste.', lore: 'Barro nas mãos do Oleiro. Frágil, mas escolhido.' },
            { nivel: 2, bonus: { maxHp: 25 }, descricao: '+25 de vida máxima.', lore: 'As rachaduras se fecham com graça.' },
            { nivel: 3, bonus: { maxHp: 25, hpRegen: 0.5 }, descricao: '+25 vida + Regeneração 0.5/s.', lore: 'O sangue lembra sua origem.' },
            { nivel: 4, bonus: { maxHp: 30, shieldOnHit: 15 }, descricao: '+30 vida + Escudo 15 ao ser atingido.', lore: 'A fé endurece a pele.' },
            { nivel: 5, bonus: { maxHp: 40, autoHealThreshold: 0.2 }, descricao: '+40 vida + Auto-cura <20% HP.', lore: 'O vaso não se quebra. Transborda.' }
        ]
    },
    stamina: {
        id: 'stamina',
        nome: 'Fôlego do Espírito',
        icone: 'icon_stamina',
        cor: '#6ab4f5',
        corEscura: '#3d7ab8',
        maxNivel: 5,
        custoBase: 60,
        multiplicadorCusto: 1.5,
        nodos: [
            { nivel: 1, bonus: { maxSp: 100 }, descricao: '100 de stamina máxima. O vento obedece.', lore: 'O sopro que moveu as águas. Ainda move.' },
            { nivel: 2, bonus: { maxSp: 25 }, descricao: '+25 de stamina máxima.', lore: 'Pulmões que não conhecem cansaço.' },
            { nivel: 3, bonus: { maxSp: 25, spRegen: 3 }, descricao: '+25 stamina + Regeneração +3/s.', lore: 'O ar se torna oração.' },
            { nivel: 4, bonus: { maxSp: 30, dashCostReduction: 0.3 }, descricao: '+30 stamina + Esquiva -30% custo.', lore: 'Passos leves sobre as cinzas.' },
            { nivel: 5, bonus: { maxSp: 40, counterWindowBonus: 200 }, descricao: '+40 stamina + Janela contra-ataque +200ms.', lore: 'O tempo serve a quem crê.' }
        ]
    }
};

// Expor para a view (inventario.js)
window.PROGRESSAO_DEFINICAO = PROGRESSAO_DEFINICAO;

// ── InventarioManager (IIFE para encapsular estado) ───────────────────
const InventarioManager = (function() {
    let _estado = {
        itens: [],
        almas: 0,
        progressao: {
            arma:   { nivel: 1, nodosDesbloqueados: [1] },
            vida:   { nivel: 1, nodosDesbloqueados: [1] },
            stamina:{ nivel: 1, nodosDesbloqueados: [1] }
        },
        espadaColetada: false,
        hudVisivel: false
    };

    let _carregado = false;

    // Helpers internos
    function _calcularCusto(categoria, nivelAlvo) {
        const def = PROGRESSAO_DEFINICAO[categoria];
        const expoente = Math.max(0, nivelAlvo - 2);
        return Math.floor(def.custoBase * Math.pow(def.multiplicadorCusto, expoente));
    }

    function _aplicarBonusCategoria(categoria) {
        const prog = _estado.progressao[categoria];
        const def = PROGRESSAO_DEFINICAO[categoria];
        let bonusTotal = {};
        for (let n = 1; n <= prog.nivel; n++) {
            const nodo = def.nodos[n - 1];
            Object.entries(nodo.bonus).forEach(([k, v]) => {
                bonusTotal[k] = (bonusTotal[k] || 0) + v;
            });
        }
        return bonusTotal;
    }

    function _normalizarProgressao(progressao) {
        const origem = progressao || {};
        const normalizada = {};

        Object.keys(PROGRESSAO_DEFINICAO).forEach((categoria) => {
            const def = PROGRESSAO_DEFINICAO[categoria];
            const salvo = origem[categoria] || {};
            let nivel = Math.floor(Number(salvo.nivel));
            if (!Number.isFinite(nivel)) nivel = 1;
            nivel = Math.max(1, Math.min(def.maxNivel, nivel));

            const nodos = Array.isArray(salvo.nodosDesbloqueados)
                ? salvo.nodosDesbloqueados
                    .map((valor) => Math.floor(Number(valor)))
                    .filter((valor) => Number.isFinite(valor) && valor >= 1 && valor <= nivel)
                : [];

            for (let n = 1; n <= nivel; n++) {
                if (!nodos.includes(n)) nodos.push(n);
            }
            nodos.sort((a, b) => a - b);

            normalizada[categoria] = {
                nivel,
                nodosDesbloqueados: nodos
            };
        });

        return normalizada;
    }

    function _recalcularTudo() {
        const armaBonus = _aplicarBonusCategoria('arma');
        const vidaBonus = _aplicarBonusCategoria('vida');
        const staminaBonus = _aplicarBonusCategoria('stamina');

        return {
            weaponDamage: armaBonus.dano || 25,
            weaponHitStop: armaBonus.hitStop || 0,
            weaponFuryBonus: armaBonus.furyBonus || 0,
            weaponExecuteThreshold: armaBonus.executeThreshold || 0,

            playerMaxHealth: vidaBonus.maxHp || 100,
            hpRegen: vidaBonus.hpRegen || 0,
            shieldOnHit: vidaBonus.shieldOnHit || 0,
            autoHealThreshold: vidaBonus.autoHealThreshold || 0,

            maxStamina: staminaBonus.maxSp || 100,
            staminaRegen: 10 + (staminaBonus.spRegen || 0),
            dodgeCostReduction: staminaBonus.dashCostReduction || 0,
            counterWindowBonus: staminaBonus.counterWindowBonus || 0
        };
    }

    // ── API Pública ───────────────────────────────────────────────────
    return {
        // --- Itens ---
        get itens() { return [..._estado.itens]; },
        get almas() { return _estado.almas; },
        get carregado() { return _carregado; },

        adicionarItem(key, qty = 1) {
            const data = (typeof ITEM_DATA !== 'undefined') ? ITEM_DATA[key] : null;
            const maxStack = (data && data.maxStack) ? data.maxStack : 99;
            const current = _estado.itens.filter(i => i === key).length;
            const canAdd = Math.min(qty, maxStack - current);
            if (canAdd <= 0) return false;
            for (let i = 0; i < canAdd; i++) _estado.itens.push(key);
            return true;
        },

        removerItem(key, qty = 1) {
            let removed = 0;
            for (let i = _estado.itens.length - 1; i >= 0 && removed < qty; i--) {
                if (_estado.itens[i] === key) {
                    _estado.itens.splice(i, 1);
                    removed++;
                }
            }
            return removed > 0;
        },

        temItem(key) { return _estado.itens.includes(key); },
        quantidade(key) { return _estado.itens.filter(i => i === key).length; },

        getItensAgrupados() {
            const agrupado = {};
            _estado.itens.forEach(k => { agrupado[k] = (agrupado[k] || 0) + 1; });
            return agrupado;
        },

        // Restauração direta (usada pelo SaveManager/legado)
        restaurarItens(lista) {
            _estado.itens = Array.isArray(lista) ? lista.slice() : [];
        },

        // --- Almas ---
        adicionarAlmas(qty) {
            _estado.almas = Math.max(0, _estado.almas + Math.floor(qty));
        },

        restaurarAlmas(qty) {
            _estado.almas = Math.max(0, Math.floor(qty) || 0);
        },

        gastarAlmas(custo) {
            if (_estado.almas >= custo) {
                _estado.almas -= custo;
                return true;
            }
            return false;
        },

        // --- Progressão Linear ---
        getProgressaoInfo() {
            const info = {};
            Object.keys(PROGRESSAO_DEFINICAO).forEach(cat => {
                const prog = _estado.progressao[cat];
                const def = PROGRESSAO_DEFINICAO[cat];
                const custoProximo = prog.nivel < def.maxNivel ? _calcularCusto(cat, prog.nivel + 1) : null;

                info[cat] = {
                    id: cat,
                    nome: def.nome,
                    icone: def.icone,
                    cor: def.cor,
                    corEscura: def.corEscura,
                    nivelAtual: prog.nivel,
                    maxNivel: def.maxNivel,
                    custoProximo,
                    nodos: def.nodos.map((n, i) => ({
                        nivel: n.nivel,
                        descricao: n.descricao,
                        lore: n.lore,
                        bonus: n.bonus,
                        desbloqueado: prog.nodosDesbloqueados.includes(n.nivel),
                        atual: prog.nivel === n.nivel,
                        custo: i === 0 ? 0 : _calcularCusto(cat, n.nivel)
                    }))
                };
            });
            return info;
        },

        getBonusCalculados() { return _recalcularTudo(); },

        uparCategoria(categoria) {
            const prog = _estado.progressao[categoria];
            const def = PROGRESSAO_DEFINICAO[categoria];

            if (prog.nivel >= def.maxNivel) return { ok: false, msg: 'Nível máximo atingido' };

            const custo = _calcularCusto(categoria, prog.nivel + 1);
            if (!(_estado.almas >= custo)) return { ok: false, msg: 'Almas insuficientes' };

            _estado.almas -= custo;
            prog.nivel++;
            prog.nodosDesbloqueados.push(prog.nivel);

            return { ok: true, novoNivel: prog.nivel, custoGasto: custo };
        },

        exportarProgressao() {
            return JSON.parse(JSON.stringify(_estado.progressao));
        },

        restaurarProgressao(progressao) {
            _estado.progressao = _normalizarProgressao(progressao);

            if (typeof atualizarHUDProgressao === 'function') {
                atualizarHUDProgressao();
            }
        },

        // --- Estado de fase ---
        get espadaColetada() { return _estado.espadaColetada; },
        set espadaColetada(v) { _estado.espadaColetada = !!v; },
        get hudVisivel() { return _estado.hudVisivel; },
        set hudVisivel(v) { _estado.hudVisivel = !!v; },

        // --- Persistência ---
        salvar() {
            const saveData = {
                itens: _estado.itens,
                almas: _estado.almas,
                progressao: _estado.progressao,
                espadaColetada: _estado.espadaColetada,
                hudVisivel: _estado.hudVisivel
            };
            localStorage.setItem('atf_save', JSON.stringify(saveData));

            if (typeof SaveManager !== 'undefined' && SaveManager.estadoAtual) {
                Object.assign(SaveManager.estadoAtual, {
                    souls: _estado.almas,
                    weaponLevel: _estado.progressao.arma.nivel,
                    weaponDamage: this.getBonusCalculados().weaponDamage,
                    weaponUpgradeCost: _calcularCusto('arma', _estado.progressao.arma.nivel + 1),
                    hpLevel: _estado.progressao.vida.nivel,
                    hpMax: this.getBonusCalculados().playerMaxHealth,
                    hpUpgradeCost: _calcularCusto('vida', _estado.progressao.vida.nivel + 1),
                    spLevel: _estado.progressao.stamina.nivel,
                    spMax: this.getBonusCalculados().maxStamina,
                    spUpgradeCost: _calcularCusto('stamina', _estado.progressao.stamina.nivel + 1),
                    playerMaxHealth: this.getBonusCalculados().playerMaxHealth,
                    maxStamina: this.getBonusCalculados().maxStamina
                });
                SaveManager.salvarAuto();
            }
        },

        carregar() {
            let save = localStorage.getItem('atf_save');
            if (!save) {
                _carregado = true;
                return false;
            }

            try {
                const dados = JSON.parse(save);
                _estado.itens = Array.isArray(dados.itens) ? dados.itens : [];
                _estado.almas = Number.isFinite(Number(dados.almas)) ? Math.max(0, Math.floor(Number(dados.almas))) : 0;
                _estado.progressao = dados.progressao || {
                    arma: { nivel: 1, nodosDesbloqueados: [1] },
                    vida: { nivel: 1, nodosDesbloqueados: [1] },
                    stamina: { nivel: 1, nodosDesbloqueados: [1] }
                };
                _estado.espadaColetada = !!dados.espadaColetada;
                _estado.hudVisivel = !!dados.hudVisivel;

                // Migração: save antigo sem progressao
                if (dados.armaNivel && !dados.progressao) {
                    _estado.progressao.arma.nivel = dados.armaNivel;
                    _estado.progressao.arma.nodosDesbloqueados = Array.from({length: dados.armaNivel}, (_,i) => i+1);
                    _estado.progressao.vida.nivel = dados.vidaMaxima ? Math.min(5, Math.floor((dados.vidaMaxima - 100) / 25) + 1) : 1;
                    _estado.progressao.vida.nodosDesbloqueados = Array.from({length: _estado.progressao.vida.nivel}, (_,i) => i+1);
                    _estado.progressao.stamina.nivel = dados.staminaMaxima ? Math.min(5, Math.floor((dados.staminaMaxima - 100) / 25) + 1) : 1;
                    _estado.progressao.stamina.nodosDesbloqueados = Array.from({length: _estado.progressao.stamina.nivel}, (_,i) => i+1);
                }

                _estado.progressao = _normalizarProgressao(_estado.progressao);
                _carregado = true;
                return true;
            } catch (e) {
                console.error('Erro ao carregar inventário:', e);
                return false;
            }
        },

        resetar() {
            _estado.itens = [];
            _estado.almas = 0;
            _estado.progressao = {
                arma: { nivel: 1, nodosDesbloqueados: [1] },
                vida: { nivel: 1, nodosDesbloqueados: [1] },
                stamina: { nivel: 1, nodosDesbloqueados: [1] }
            };
            _estado.espadaColetada = false;
            _estado.hudVisivel = false;
            _carregado = false;
            localStorage.removeItem('atf_save');
        }
    };
})();