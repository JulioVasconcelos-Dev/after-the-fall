// ============================================================
// INVENTÁRIO VIEW — Overlay HTML pixel art
// Consome InventarioManager, não tem estado próprio
// ============================================================

let invDOM = null;
let invTooltipDOM = null;
let abaAtiva = 'arma'; // 'arma' | 'vida' | 'stamina'
let nodoSelecionado = { categoria: 'arma', index: 0 };

// Globais compartilhadas com main.js e cenas
let inventoryKey;
let inventoryOpen = false;

// Espelhos legados (SaveManager, Enemy, Boss e debug usam estas globais)
let inventory = [];
let souls = 0;
let weaponDamage = 25;
let weaponLevel = 1;
let weaponUpgradeCost = 100;
let hpLevel = 1;
let hpMax = 100;
let hpUpgradeCost = 80;
let spLevel = 1;
let spMax = 100;
let spUpgradeCost = 60;

// ============================================================
// criarInventario(scene) — chame no create() da CenaJogo
// ============================================================
function criarInventario(scene) {
    // Evita duplicar overlay/listeners se a cena reiniciar
    if (invDOM && invDOM.parentNode) {
        invDOM.parentNode.removeChild(invDOM);
        invDOM = null;
    }
    if (invTooltipDOM && invTooltipDOM.parentNode) {
        invTooltipDOM.parentNode.removeChild(invTooltipDOM);
        invTooltipDOM = null;
    }

    // Carrega fonte pixel se não carregada
    if (!document.getElementById('pixel-font')) {
        const link = document.createElement('link');
        link.id = 'pixel-font';
        link.rel = 'stylesheet';
        link.href = 'https://fonts.googleapis.com/css2?family=Press+Start+2P&display=swap';
        document.head.appendChild(link);
    }

    // Tecla E
    inventoryKey = scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.E);
    inventoryOpen = false;

    // Overlay raiz
    invDOM = document.createElement('div');
    invDOM.id = 'inv-overlay';
    invDOM.style.cssText = `
        display: none;
        position: fixed;
        inset: 0;
        background: rgba(0,0,0,0.85);
        z-index: 9999;
        align-items: center;
        justify-content: center;
        font-family: 'Press Start 2P', 'Courier New', monospace;
        font-size: 8px;
        line-height: 1.4;
        color: #d1d5db;
    `;

    invDOM.innerHTML = `
    <div id="inv-panel" style="
        background: #0d0f14;
        border: 2px solid #c89733;
        border-radius: 4px;
        width: 880px;
        max-width: 95vw;
        max-height: 90vh;
        overflow: hidden;
        box-shadow:
            0 0 0 1px #000 inset,
            0 0 40px #000000cc,
            0 0 0 2px #c8973333 inset;
        display: flex;
        flex-direction: column;
    ">
        <!-- Header: Almas + Fechar -->
        <div id="inv-header" style="
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: 10px 16px;
            background: linear-gradient(180deg, #1a1c22 0%, #0d0f14 100%);
            border-bottom: 2px solid #c89733;
        ">
            <div style="display: flex; align-items: center; gap: 8px;">
                <span style="font-size: 10px; color: #b48ef0;">&#128123;</span>
                <span id="inv-almas-count" style="font-size: 12px; color: #b48ef0; font-weight: bold; letter-spacing: 1px;">0</span>
                <span style="font-size: 7px; color: #666; text-transform: uppercase; letter-spacing: 1px;">ALMAS</span>
            </div>
            <div style="display: flex; align-items: center; gap: 8px;">
                <span id="inv-close-hint" style="font-size: 7px; color: #555; letter-spacing: 1px;">[E] FECHAR &bull; [TAB] ABA &bull; [SETAS] NAVEGA &bull; [ENTER] CONFIRMA</span>
                <button id="inv-close-btn" type="button" aria-label="Fechar inventário" style="display: none; background: transparent; border: 2px solid #c89733; border-radius: 4px; color: #c89733; font-family: inherit; font-size: 8px; padding: 2px 8px; cursor: pointer;">X</button>
            </div>
        </div>

        <!-- Body: Itens (esquerda) + Progressão (direita) -->
        <div id="inv-body" style="display: flex; flex: 1; overflow: hidden; min-height: 420px;">

            <!-- Coluna Esquerda: ITENS -->
            <div id="inv-items-col" style="
                flex: 0 0 280px;
                padding: 16px;
                border-right: 2px solid #c8973333;
                overflow-y: auto;
                background: #0d0f14;
            ">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; padding-bottom: 8px; border-bottom: 1px solid #c8973333;">
                    <span style="font-size: 7px; color: #c89733; text-transform: uppercase; letter-spacing: 2px;">ITENS</span>
                    <span id="inv-items-count" style="font-size: 7px; color: #555;">0/20</span>
                </div>
                <div id="inv-slots" style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px;"></div>
                <div id="inv-empty-msg" style="display: none; color: #444; font-size: 7px; text-align: center; margin-top: 20px;">Nenhum item</div>
            </div>

            <!-- Coluna Direita: PROGRESSÃO -->
            <div id="inv-prog-col" style="
                flex: 1;
                padding: 16px;
                overflow-y: auto;
                background: #0d0f14;
                display: flex;
                flex-direction: column;
            ">
                <!-- Abas -->
                <div id="inv-tabs" style="display: flex; gap: 4px; margin-bottom: 16px; border-bottom: 2px solid #c8973333; padding-bottom: 8px;">
                    <button class="inv-tab" data-tab="arma" style="flex:1;">ARMA</button>
                    <button class="inv-tab" data-tab="vida" style="flex:1;">VIDA</button>
                    <button class="inv-tab" data-tab="stamina" style="flex:1;">STAMINA</button>
                </div>

                <!-- Árvore de nodos -->
                <div id="inv-tree" style="flex: 1; position: relative; min-height: 300px;"></div>

                <!-- Painel de detalhes do nodo -->
                <div id="inv-node-detail" style="
                    margin-top: 16px;
                    padding: 14px;
                    background: #161820;
                    border: 1px solid #c8973333;
                    border-radius: 4px;
                    min-height: 100px;
                ">
                    <div id="inv-node-title" style="font-size: 8px; color: #c89733; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 6px;"></div>
                    <div id="inv-node-desc" style="font-size: 7px; color: #aaa; line-height: 1.6; margin-bottom: 8px;"></div>
                    <div id="inv-node-lore" style="font-size: 6px; color: #666; font-style: italic; line-height: 1.5; margin-bottom: 10px; border-top: 1px solid #c8973311; padding-top: 8px;"></div>
                    <div id="inv-node-action" style="display: flex; gap: 8px; align-items: center;"></div>
                </div>
            </div>
        </div>

        <!-- Footer -->
        <div style="
            padding: 8px 16px;
            border-top: 1px solid #c8973333;
            display: flex;
            justify-content: space-between;
            align-items: center;
            font-size: 6px;
            color: #444;
            letter-spacing: 1px;
        ">
            <span>AFTER THE FALL</span>
            <span id="inv-version">v1.0</span>
        </div>
    </div>
    `;

    document.body.appendChild(invDOM);

    // Tooltip
    invTooltipDOM = document.createElement('div');
    invTooltipDOM.id = 'inv-tooltip';
    invTooltipDOM.style.cssText = `
        display: none;
        position: fixed;
        max-width: 260px;
        background: rgba(8, 10, 14, 0.98);
        border: 2px solid #c89733;
        border-radius: 4px;
        padding: 10px 12px;
        color: #d1d5db;
        font-family: 'Press Start 2P', 'Courier New', monospace;
        font-size: 7px;
        line-height: 1.5;
        z-index: 10000;
        pointer-events: none;
        box-shadow: 0 8px 24px rgba(0,0,0,0.6);
    `;
    document.body.appendChild(invTooltipDOM);

    _setupEventListeners();
    _setupKeyboardNav();
}

// ============================================================
// Event Listeners (mouse/touch)
// ============================================================
function _setupEventListeners() {
    invDOM.addEventListener('click', (e) => {
        if (e.target === invDOM) fecharInventario();
    });

    const botaoFechar = document.getElementById('inv-close-btn');
    if (botaoFechar) botaoFechar.addEventListener('click', fecharInventario);

    invDOM.querySelectorAll('.inv-tab').forEach(btn => {
        btn.addEventListener('click', () => trocarAba(btn.dataset.tab));
    });

    const usaPointer = (typeof window !== 'undefined' && !!window.PointerEvent);
    const eventoOver = usaPointer ? 'pointerover' : 'mouseover';
    const eventoMove = usaPointer ? 'pointermove' : 'mousemove';
    const eventoOut = usaPointer ? 'pointerout' : 'mouseout';

    invDOM.addEventListener(eventoOver, (e) => {
        const slot = e.target.closest && e.target.closest('.inv-slot');
        if (slot) mostrarTooltipItem(e, slot.dataset.key, slot.dataset.qty);
    });
    invDOM.addEventListener(eventoMove, (e) => {
        if (invTooltipDOM.style.display === 'block') moverTooltip(e);
    });
    invDOM.addEventListener(eventoOut, (e) => {
        if (!e.relatedTarget || !(e.relatedTarget.closest && e.relatedTarget.closest('.inv-slot'))) esconderTooltip();
    });

    invDOM.addEventListener('click', (e) => {
        const nodo = e.target.closest && e.target.closest('.inv-nodo');
        if (nodo) selecionarNodo(nodo.dataset.cat, parseInt(nodo.dataset.idx, 10));
    });
}

// ============================================================
// Navegação por Teclado
// ============================================================
function _setupKeyboardNav() {
    if (window.__invKeyboardNavInstalado) return;
    window.__invKeyboardNavInstalado = true;
    document.addEventListener('keydown', (e) => {
        if (!inventoryOpen) return;

        const info = InventarioManager.getProgressaoInfo();
        const catInfo = info[abaAtiva];
        const maxIdx = catInfo.nodos.length - 1;

        switch (e.key) {
            case 'Tab': {
                e.preventDefault();
                const tabs = ['arma', 'vida', 'stamina'];
                const next = tabs[(tabs.indexOf(abaAtiva) + (e.shiftKey ? -1 : 1) + 3) % 3];
                trocarAba(next);
                break;
            }
            case 'ArrowUp':
            case 'w':
            case 'W':
                e.preventDefault();
                if (nodoSelecionado.index > 0) selecionarNodo(abaAtiva, nodoSelecionado.index - 1);
                break;
            case 'ArrowDown':
            case 's':
            case 'S':
                e.preventDefault();
                if (nodoSelecionado.index < maxIdx) selecionarNodo(abaAtiva, nodoSelecionado.index + 1);
                break;
            case 'Enter':
            case ' ': {
                e.preventDefault();
                const nodo = catInfo.nodos[nodoSelecionado.index];
                if (nodo && !nodo.desbloqueado && nodo.nivel > 1) _tentarUpar(abaAtiva);
                break;
            }
            case 'Escape':
                fecharInventario();
                break;
        }
    });
}

// ============================================================
// Abrir / Fechar
// ============================================================
function abrirInventario() {
    inventoryOpen = true;
    if (!invDOM) return;
    invDOM.style.display = 'flex';
    renderizarItens();
    renderizarArvore();
    atualizarAlmas();
    trocarAba('arma');
}

function fecharInventario() {
    inventoryOpen = false;
    if (invDOM) invDOM.style.display = 'none';
    esconderTooltip();
}

// ============================================================
// Renderização: ITENS
// ============================================================
function renderizarItens() {
    const container = document.getElementById('inv-slots');
    const emptyMsg = document.getElementById('inv-empty-msg');
    const countEl = document.getElementById('inv-items-count');
    if (!container) return;

    const agrupado = InventarioManager.getItensAgrupados();
    const chaves = Object.keys(agrupado);
    const totalSlots = Object.values(agrupado).reduce((a, b) => a + b, 0);

    container.innerHTML = '';

    if (chaves.length === 0) {
        if (emptyMsg) emptyMsg.style.display = 'block';
        if (countEl) countEl.textContent = '0/20';
        return;
    }
    if (emptyMsg) emptyMsg.style.display = 'none';
    if (countEl) countEl.textContent = `${totalSlots}/20`;

    chaves.forEach(key => {
        const qty = agrupado[key];
        const data = ITEM_DATA[key];
        if (!data) return;

        const isArma = key === 'espada';
        const slot = document.createElement('div');
        slot.className = 'inv-slot';
        slot.dataset.key = key;
        slot.dataset.qty = qty;
        slot.style.cssText = `
            background: #161820;
            border: 2px solid ${isArma ? '#c89733' : '#333'};
            border-radius: 4px;
            padding: 10px;
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 6px;
            cursor: pointer;
            transition: transform 0.08s, border-color 0.08s, box-shadow 0.08s;
        `;

        const iconSrc = _getIconSrc(data.icon);
        slot.innerHTML = `
            <div style="width: 40px; height: 40px; background: #1f2130; border: 1px solid #333; border-radius: 2px; display: flex; align-items: center; justify-content: center; position: relative;">
                <img src="${iconSrc}" style="width: 32px; height: 32px; image-rendering: pixelated;" alt="${data.name}">
                ${qty > 1 ? `<span style="position: absolute; bottom: -6px; right: -6px; background: #0d0f14; border: 1px solid #c89733; border-radius: 2px; padding: 0 4px; font-size: 6px; color: #c89733;">x${qty}</span>` : ''}
            </div>
            <span style="font-size: 7px; color: ${isArma ? '#c89733' : '#aaa'}; text-align: center; text-transform: uppercase; letter-spacing: 0.5px;">${data.name}</span>
        `;

        slot.addEventListener('mouseenter', () => {
            slot.style.transform = 'scale(1.03)';
            slot.style.borderColor = '#c89733';
            slot.style.boxShadow = '0 0 12px #c8973344';
        });
        slot.addEventListener('mouseleave', () => {
            slot.style.transform = 'scale(1)';
            slot.style.borderColor = isArma ? '#c89733' : '#333';
            slot.style.boxShadow = 'none';
        });

        container.appendChild(slot);
    });
}

// ============================================================
// Renderização: ÁRVORE DE NODOS (Progressão)
// ============================================================
function renderizarArvore() {
    const container = document.getElementById('inv-tree');
    const info = InventarioManager.getProgressaoInfo();
    const catInfo = info[abaAtiva];
    if (!container || !catInfo) return;

    const nodoCount = catInfo.nodos.length;
    const spacing = 70;
    const startY = 20;
    const centerX = 14;

    let html = `
        <svg id="inv-tree-lines" style="position: absolute; left: ${centerX}px; top: 0; width: 4px; height: ${startY + (nodoCount - 1) * spacing + 20}px; pointer-events: none;">
            <line x1="2" y1="${startY + 16}" x2="2" y2="${startY + (nodoCount - 1) * spacing + 16}" stroke="${catInfo.cor}55" stroke-width="2" stroke-linecap="round"/>
        </svg>
        <div style="position: relative; padding-left: 40px;">
    `;

    catInfo.nodos.forEach((nodo, idx) => {
        const y = startY + idx * spacing;
        const desbloqueado = nodo.desbloqueado;
        const atual = nodo.atual;
        const podeDesbloquear = !desbloqueado && idx === catInfo.nivelAtual;

        html += `
            <div class="inv-nodo" data-cat="${abaAtiva}" data-idx="${idx}" style="
                position: absolute;
                left: 0;
                top: ${y}px;
                display: flex;
                align-items: center;
                gap: 12px;
                cursor: ${podeDesbloquear ? 'pointer' : 'default'};
                opacity: ${desbloqueado || podeDesbloquear ? '1' : '0.45'};
                transition: opacity 0.15s;
            ">
                <div style="
                    width: 28px;
                    height: 28px;
                    border-radius: 50%;
                    border: 3px solid ${desbloqueado ? catInfo.cor : (podeDesbloquear ? catInfo.cor + '88' : '#333')};
                    background: ${desbloqueado ? catInfo.cor : (atual ? catInfo.cor + '33' : '#161820')};
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    flex-shrink: 0;
                    box-shadow: ${desbloqueado ? `0 0 12px ${catInfo.cor}88` : 'none'};
                    position: relative;
                    z-index: 2;
                ">
                    ${desbloqueado ? `<span style="font-size: 10px; color: #0d0f13;">&#10022;</span>` : `<span style="font-size: 9px; color: ${podeDesbloquear ? catInfo.cor : '#555'};">${nodo.nivel}</span>`}
                </div>
                <div style="min-width: 0;">
                    <div style="font-size: 7px; color: ${desbloqueado ? catInfo.cor : (podeDesbloquear ? '#fff' : '#666')}; text-transform: uppercase; letter-spacing: 1px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                        ${nodo.descricao}
                    </div>
                    <div style="font-size: 6px; color: #555; margin-top: 2px;">
                        ${desbloqueado ? '&#10022; DESBLOQUEADO' : (podeDesbloquear ? `CUSTO: ${nodo.custo} ALMAS` : 'BLOQUEADO')}
                    </div>
                </div>
            </div>
        `;
    });

    html += '</div>';
    container.innerHTML = html;

    const alvoIdx = catInfo.nodos.findIndex(n => !n.desbloqueado && n.nivel > 1);
    const idx = alvoIdx === -1 ? catInfo.nivelAtual - 1 : alvoIdx;
    selecionarNodo(abaAtiva, Math.max(0, idx));
}

// ============================================================
// Seleção de Nodo + Painel de Detalhes
// ============================================================
function selecionarNodo(categoria, index) {
    abaAtiva = categoria;
    nodoSelecionado = { categoria, index };

    document.querySelectorAll('.inv-tab').forEach(btn => {
        const ativo = btn.dataset.tab === categoria;
        btn.style.background = ativo ? '#c8973322' : 'transparent';
        btn.style.borderColor = ativo ? '#c89733' : '#333';
        btn.style.color = ativo ? '#c89733' : '#888';
        btn.style.padding = '6px 0';
        btn.style.fontFamily = 'inherit';
        btn.style.fontSize = '7px';
        btn.style.borderRadius = '4px';
        btn.style.cursor = 'pointer';
        btn.style.border = '2px solid';
    });

    document.querySelectorAll('.inv-nodo').forEach(el => {
        const isSel = el.dataset.cat === categoria && parseInt(el.dataset.idx, 10) === index;
        el.style.outline = isSel ? '2px solid #c89733' : 'none';
        el.style.outlineOffset = '2px';
        el.style.borderRadius = '4px';
    });

    const info = InventarioManager.getProgressaoInfo();
    const catInfo = info[categoria];
    const nodo = catInfo.nodos[index];
    if (!nodo) return;

    document.getElementById('inv-node-title').textContent = `${catInfo.nome} - NÍVEL ${nodo.nivel}`;
    document.getElementById('inv-node-desc').textContent = nodo.descricao;
    document.getElementById('inv-node-lore').textContent = `"${nodo.lore}"`;

    const actionDiv = document.getElementById('inv-node-action');
    const almas = InventarioManager.almas;

    if (nodo.desbloqueado) {
        actionDiv.innerHTML = `
            <span style="color: #44ff44; font-size: 7px;">&#10022; NODO ATIVO</span>
            <span style="margin-left: auto; color: #666; font-size: 6px;">Bônus aplicado</span>
        `;
    } else if (index === catInfo.nivelAtual) {
        const pode = almas >= nodo.custo;
        actionDiv.innerHTML = `
            <button id="inv-upgrade-btn" style="
                flex: 1;
                background: ${pode ? '#1a1c22' : '#161820'};
                border: 2px solid ${pode ? catInfo.cor : '#333'};
                border-radius: 4px;
                padding: 8px 0;
                color: ${pode ? catInfo.cor : '#555'};
                font-family: inherit;
                font-size: 7px;
                text-transform: uppercase;
                letter-spacing: 1px;
                cursor: ${pode ? 'pointer' : 'not-allowed'};
            ">DESBLOQUEAR (${nodo.custo} ALMAS)</button>
            <span style="font-size: 7px; color: ${pode ? catInfo.cor : '#e05555'}; min-width: 80px; text-align: right;">
                ${pode ? '' : 'ALMAS INSUFICIENTES'}
            </span>
        `;
        if (pode) {
            document.getElementById('inv-upgrade-btn').onclick = () => _tentarUpar(categoria);
        }
    } else {
        actionDiv.innerHTML = `<span style="color: #555; font-size: 7px;">Complete o nodo anterior para prosseguir.</span>`;
    }
}

// ============================================================
// Tentar Upgrade
// ============================================================
function _tentarUpar(categoria) {
    const resultado = InventarioManager.uparCategoria(categoria);
    if (resultado.ok) {
        if (typeof atualizarHUDProgressao === 'function') atualizarHUDProgressao();
        InventarioManager.salvar();
        const btn = document.getElementById('inv-upgrade-btn');
        if (btn) {
            btn.textContent = 'DESBLOQUEADO!';
            btn.style.background = '#c89733';
            btn.style.color = '#0d0f14';
            btn.disabled = true;
        }
        setTimeout(() => {
            renderizarArvore();
            atualizarAlmas();
            if (typeof atualizarHUDProgressao === 'function') atualizarHUDProgressao();
        }, 300);
    } else {
        const btn = document.getElementById('inv-upgrade-btn');
        if (btn) {
            btn.style.animation = 'shake 0.3s';
            setTimeout(() => { btn.style.animation = ''; }, 300);
        }
    }
}

// ============================================================
// Tooltip de Item
// ============================================================
function mostrarTooltipItem(event, key, qty) {
    const data = ITEM_DATA[key];
    if (!data) return;

    const isArma = key === 'espada';
    invTooltipDOM.innerHTML = `
        <div style="color: ${isArma ? '#c89733' : '#fff'}; font-size: 7px; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 6px; border-bottom: 1px solid #c8973333; padding-bottom: 4px;">
            ${data.name} ${qty > 1 ? `<span style="color: #888;">x${qty}</span>` : ''}
        </div>
        <div style="font-size: 6px; color: #ccc; margin-bottom: 6px;">${data.description || ''}</div>
        <div style="font-size: 6px; color: #777; line-height: 1.4;">${data.lore || ''}</div>
    `;
    invTooltipDOM.style.display = 'block';
    moverTooltip(event);
}

function moverTooltip(event) {
    if (!invTooltipDOM) return;
    const x = event.clientX + 16;
    const y = event.clientY + 16;
    const w = invTooltipDOM.offsetWidth || 0;
    const h = invTooltipDOM.offsetHeight || 0;
    invTooltipDOM.style.left = (x + w > window.innerWidth ? x - w - 32 : x) + 'px';
    invTooltipDOM.style.top = (y + h > window.innerHeight ? y - h - 16 : y) + 'px';
}

function esconderTooltip() {
    if (invTooltipDOM) invTooltipDOM.style.display = 'none';
}

// ============================================================
// Trocar Aba
// ============================================================
function trocarAba(categoria) {
    abaAtiva = categoria;
    renderizarArvore();
}

// ============================================================
// Atualizar Contador de Almas
// ============================================================
function atualizarAlmas() {
    const el = document.getElementById('inv-almas-count');
    if (el) el.textContent = InventarioManager.almas.toLocaleString('pt-BR');
}

// ============================================================
// Adicionar almas (compatibilidade com Enemy/Boss/debug/orbs)
// ============================================================
function adicionarAlmas(quantidade) {
    InventarioManager.adicionarAlmas(quantidade);
    souls = InventarioManager.almas;
    atualizarAlmas();
    InventarioManager.salvar();
}

// ============================================================
// Sincroniza espelhos legados <-> InventarioManager
// Chamado após SaveManager.aplicarEstadoPendente()
// ============================================================
function sincronizarInventarioManager() {
    if (typeof InventarioManager === 'undefined') return;

    if (Array.isArray(inventory)) {
        InventarioManager.restaurarItens(inventory);
    }
    if (typeof souls === 'number') {
        InventarioManager.restaurarAlmas(souls);
    }

    atualizarHUDProgressao();
}

// ============================================================
// Aplica bônus da progressão aos atributos do jogador
// ============================================================
function atualizarHUDProgressao() {
    if (typeof InventarioManager === 'undefined') return;

    const bonus = InventarioManager.getBonusCalculados();
    const info = InventarioManager.getProgressaoInfo();

    weaponDamage = bonus.weaponDamage;
    weaponLevel = info.arma.nivelAtual;
    hpLevel = info.vida.nivelAtual;
    spLevel = info.stamina.nivelAtual;

    if (typeof playerMaxHealth !== 'undefined') {
        const novoMax = bonus.playerMaxHealth;
        if (novoMax !== playerMaxHealth) {
            const ratio = playerMaxHealth > 0 ? playerHealth / playerMaxHealth : 1;
            playerMaxHealth = novoMax;
            playerHealth = Math.round(playerMaxHealth * ratio);
        }
        hpMax = playerMaxHealth;
    }

    if (typeof maxStamina !== 'undefined') {
        maxStamina = bonus.maxStamina;
        if (typeof stamina !== 'undefined') {
            stamina = Math.min(stamina, maxStamina);
        }
        spMax = maxStamina;
    }

    if (typeof staminaRegen !== 'undefined') {
        staminaRegen = bonus.staminaRegen;
    }

    const hudFrame = document.getElementById('hud-jogo');
    if (hudFrame && hudFrame.contentWindow) {
        if (hudFrame.contentWindow.atualizarVidaMaxima) hudFrame.contentWindow.atualizarVidaMaxima(playerMaxHealth);
        if (hudFrame.contentWindow.atualizarVida) hudFrame.contentWindow.atualizarVida(playerHealth);
        if (hudFrame.contentWindow.atualizarStaminaMaxima) hudFrame.contentWindow.atualizarStaminaMaxima(maxStamina);
        if (hudFrame.contentWindow.atualizarStamina) hudFrame.contentWindow.atualizarStamina(stamina);
    }
}

// ============================================================
// Helper: obter src do ícone
// ============================================================
function _getIconSrc(iconKey) {
    if (typeof game !== 'undefined' && game && game.textures && game.textures.exists(iconKey)) {
        const tex = game.textures.get(iconKey);
        const source = tex.getSourceImage();
        if (source && typeof source.toDataURL === 'function') return source.toDataURL();
    }
    const assetPath = {
        'icon_arma': '../assets/ui/icon_arma.svg',
        'icon_vida': '../assets/ui/icon_vida.svg',
        'icon_stamina': '../assets/ui/icon_stamina.svg',
        'agua_benta': '../assets/agua_benta.png',
        'cruz': '../assets/cruz.png'
    };
    return assetPath[iconKey] || 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><text x="16" y="24" font-size="16" text-anchor="middle">?</text></svg>';
}

// CSS para shake animation
if (!document.getElementById('inv-shake-style')) {
    const style = document.createElement('style');
    style.id = 'inv-shake-style';
    style.textContent = `
        @keyframes shake {
            0%, 100% { transform: translateX(0); }
            20% { transform: translateX(-4px); }
            40% { transform: translateX(4px); }
            60% { transform: translateX(-4px); }
            80% { transform: translateX(4px); }
        }
    `;
    document.head.appendChild(style);
}
