// ============================================================
// INVENTÁRIO NOVO — After The Fall
// Como usar:
//   1. Substitua as variáveis globais do inventário pelas abaixo
//   2. Dentro de create(), troque o bloco do inventário antigo
//      pela chamada: criarInventario(this);
//   3. As funções collectItem, updateInventoryText e
//      inventoryKey já estão cobertas aqui — apague as antigas.
// ============================================================

// ── Variáveis globais (substitua/adicione no topo do seu arquivo) ──────────
let inventory = [];          // { name, key, qty } por item
let inventoryOpen = false;
let inventoryKey;
let inventoryContainer;

// Arma
let weaponDamage = 25;
let weaponUpgradeCost = 100; // almas necessárias para upar
let weaponLevel = 1;

// Almas
let souls = 0;               // incremente souls++ ao matar inimigos

let hpLevel = 1;
let hpMax = 100;
let hpUpgradeCost = 80;

let spLevel = 1;
let spMax = 100;
let spUpgradeCost = 60;


// Imagens dos itens em base64 (já com fundo removido)
const ITEM_IMAGES = {
    "cruz": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAYAAACqaXHeAAABCGlDQ1BJQ0MgUHJvZmlsZQAAeJxjYGA8wQAELAYMDLl5JUVB7k4KEZFRCuwPGBiBEAwSk4sLGHADoKpv1yBqL+viUYcLcKakFicD6Q9ArFIEtBxopAiQLZIOYWuA2EkQtg2IXV5SUAJkB4DYRSFBzkB2CpCtkY7ETkJiJxcUgdT3ANk2uTmlyQh3M/Ck5oUGA2kOIJZhKGYIYnBncAL5H6IkfxEDg8VXBgbmCQixpJkMDNtbGRgkbiHEVBYwMPC3MDBsO48QQ4RJQWJRIliIBYiZ0tIYGD4tZ2DgjWRgEL7AwMAVDQsIHG5TALvNnSEfCNMZchhSgSKeDHkMyQx6QJYRgwGDIYMZAKbWPz9HbOBQAAADrklEQVR42u2bv2slVRTHP+f+mMnLKmIaOy0sdkHRTrCL4hYBK0ux8g8QC7EwtoZgJ9hZu1iIjWWaWGbZwrBZYqEQVixcWFglJHlzfxyLl5m8SWLhW8hE7pzq8njv3jnf+Z5z7vnxRFUpWQyFywjACMAIwAhA0eKGOFRE9Jv1D7n9ygoA7378NXuPTlBVKYIBnoqXnzti5/4+O/f3+eDtW8O8iaEAkAqcVngMNoMxhqqy5QAQm4CqknNGBbImTkIqyQkasswUFgVUMEpJAGSMziivAlmULJTLAFMeAwq/B3hvqWyNtRYVEDvBeCkHgBACOUdSmplBykekoGX5gKhnYc+oICWZQF17KlvjvUcFnHPUtSsHgOl0SoyREAIqEFPguInjReh/w4Dt7e3ucXPOGGMwxpBzvqjq3OciwtraGq++YLDuzARWVp7hxedrqqrSra0t2kKtiHBZ0bb9vD27ldXV1f/sSmSRqrCI6MGdTxCZnaeqPUWdc8QYT0OeJ4TQA+Pe7n7v++1695cDnHM0TXNhn3kw2rUxhpQSIsIXP+4vlE4vxICH337K3d0HiAg5Z0Sk97DW2i7EnVcihIBzlx/72s2XsNb2GHMZG1rA2rNFhM/kCk3A1RVLS0uICCmljoatYvNv11rbU9h7f8Fk2nVKCWvtv7HugjnM/355efnqAJiGhpOTk6diQKu0Clg5XasuzICjo6PFahOjD1hANjY2uHNAp5j3vkffEALe+7n1s7Mrb0psbm7y0Xvv8NatZQ4PD1GBx3894fudP/lp7yHr6+vcmNvnRm8f3+1jrZ2x6fT8jTe5OgY8rVgxuv3l+zx6/AQV+O3gDz7/7mdCKUVRMKSWzgP3Zge5Ck8mNZWtMcbMnKC1TCZVOQAcH09p0rRzgikljo+bsmqC16UwNVA6XOPEz5mAlJYOB6KGnglMp7EsE7DtJUoYVAZhgHEWI74rijpX4VxBRdEclZCbLl+IsSFGLcsEep0hqsFMYJjusAhurg9gXURKao2pCk2b5SlozOjYGisoCogo3lSoKiqQ1KOmIABUhZCbWTUHsBKQXJQJ9KMApc0HtEXRjhEZvCkIgJwhauiiwKy6XJgJ2FP3M/SIzDBOEEVEz7LBaAYrjQ0TBrFEPWuoeKuDzQeMw9LXIhkax+QKH5Qs0ATOTYiUBoAhd28+2UAebFh+qGlxlF//XuKN12+yu/c7X/1wjzgQADLUHyfPzxPN5wZFAFD4PWAEYARgBGAE4HrIP0khMOCQV27YAAAAAElFTkSuQmCC",
    "agua_benta": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAYAAACqaXHeAAABCGlDQ1BJQ0MgUHJvZmlsZQAAeJxjYGA8wQAELAYMDLl5JUVB7k4KEZFRCuwPGBiBEAwSk4sLGHADoKpv1yBqL+viUYcLcKakFicD6Q9ArFIEtBxopAiQLZIOYWuA2EkQtg2IXV5SUAJkB4DYRSFBzkB2CpCtkY7ETkJiJxcUgdT3ANk2uTmlyQh3M/Ck5oUGA2kOIJZhKGYIYnBncAL5H6IkfxEDg8VXBgbmCQixpJkMDNtbGRgkbiHEVBYwMPC3MDBsO48QQ4RJQWJRIliIBYiZ0tIYGD4tZ2DgjWRgEL7AwMAVDQsIHG5TALvNnSEfCNMZchhSgSKeDHkMyQx6QJYRgwGDIYMZAKbWPz9HbOBQAAABUklEQVR42u2b3RHBQBSF7xrviQpEBzpQiwYkHRgdUIFadKADUQEasB7MNcOQCZvdbOQ7bwYZ8+2Zc392GGut9FkD6bkAAAAAAAAAAAAAAADQVw1//aIxJqohwlprcEBIB6gmy4OIiCyKREREinRUeRLZsfzKOYNt9fuH1YQMaNUBridMFWhZxnUjpNUgTYugP/x8XjulPw5o2gFaDa7z95+7TDdPr5N97lQFNP1xQGxV4JPqnjhV4F8cUI4z04U+gXEYAAAAAFXAh7oyFeIA1wdoL/6YCaR6JnBVUzMADggNoBxn5lN3SAb0YRpsehuMA8gAHAAAAAAAAPH1Aafdff+fzHMvz8UBXekEtZPTqTDW/QB3g03/X+D1rlBVdz/g+y4QB4TKAE3t0Sx/mwl1pz1f6Y8DQu8DQs/5OAAAAGi3D/Al+oDYHUAGAAAAAABAh3QDbrtvMiy0OZ4AAAAASUVORK5CYII="
};

// ── Nomes de exibição por chave de textura ─────────────────────────────────
const ITEM_NAMES = {
    "cruz":       "Cruz Sagrada",
    "agua_benta": "Água Benta"
};

const ITEM_DESCRIPTIONS = {
    "cruz": "Item sagrado. Ao ser usado, restaura parte da vida do jogador.",
    "agua_benta": "Frasco abençoado. Pode ser arremessado contra inimigos."
};

// Cor de destaque por item
const ITEM_COLORS = {
    "cruz":       { border: 0xc89733, hex: "#c89733" },
    "agua_benta": { border: 0x2d7fc1, hex: "#6ab4f5" }
};

// ── DOM overlay do inventário ──────────────────────────────────────────────
let invDOM = null;   // elemento raiz do inventário HTML
let invTooltipDOM = null; // descrição do item ao passar o mouse

// ============================================================
// criarInventario(scene)
//   Chame no final do create() da sua CenaJogo
// ============================================================
function criarInventario(scene) {
    inventoryKey = scene.input.keyboard.addKey(
        Phaser.Input.Keyboard.KeyCodes.E
    );

    // Cria o overlay HTML por cima do canvas do Phaser
    invDOM = document.createElement("div");
    invDOM.id = "inv-overlay";
    invDOM.style.cssText = `
        display: none;
        position: fixed;
        inset: 0;
        background: rgba(0,0,0,0.72);
        z-index: 9999;
        align-items: center;
        justify-content: center;
        font-family: 'Courier New', monospace;
    `;

invDOM.innerHTML = `
<div style="
    background:#0d0f14;
    border:1px solid #2a2d35;
    border-radius:16px;
    width:680px;
    overflow:hidden;
    box-shadow:0 0 40px #00000088;
    font-family:'Courier New',monospace;
">
    <div style="display:flex;min-height:380px;">

        <!-- Coluna esquerda: itens -->
        <div style="flex:1;padding:20px;border-right:1px solid #1e2028;">
            <p style="color:#666;font-size:10px;letter-spacing:2px;margin:0 0 14px;text-transform:uppercase;">Itens</p>
            <div id="inv-slots" style="display:grid;grid-template-columns:1fr 1fr;gap:10px;"></div>

            <p style="color:#666;font-size:10px;letter-spacing:2px;margin:20px 0 10px;text-transform:uppercase;">Vida Máxima</p>
            <div style="background:#161820;border:1px solid #e2535333;border-radius:12px;padding:14px;display:flex;flex-direction:column;align-items:center;gap:8px;">
                <div style="width:100%;display:flex;justify-content:space-between;align-items:center;">
                    <span style="color:#e05555;font-size:10px;letter-spacing:2px;">❤ VIDA</span>
                    <span style="color:#e05555;font-size:13px;">Nv. <span id="inv-hp-level">${hpLevel}</span></span>
                </div>
                <div style="width:100%;height:6px;background:#1f2130;border-radius:3px;">
                    <div style="width:100%;height:100%;background:#e05555;border-radius:3px;"></div>
                </div>
                <div style="width:100%;display:flex;justify-content:space-between;font-size:10px;color:#555;">
                    <span>Máx: <span style="color:#e05555;" id="inv-hp-max">${hpMax}</span></span>
                    <span>Custo: <span id="inv-hp-cost">${hpUpgradeCost}</span> almas</span>
                </div>
                <button onclick="uparVida()" style="width:100%;background:#1a1c22;border:1px solid #e2535355;border-radius:8px;padding:8px 0;color:#e05555;font-size:10px;font-family:'Courier New',monospace;letter-spacing:1.5px;cursor:pointer;text-transform:uppercase;">⬆ Upar vida máxima</button>
                <span id="inv-hp-msg" style="font-size:10px;color:#e05555;min-height:14px;display:block;"></span>
            </div>

            <p style="color:#666;font-size:10px;letter-spacing:2px;margin:16px 0 10px;text-transform:uppercase;">Stamina Máxima</p>
            <div style="background:#161820;border:1px solid #3b8bd433;border-radius:12px;padding:14px;display:flex;flex-direction:column;align-items:center;gap:8px;">
                <div style="width:100%;display:flex;justify-content:space-between;align-items:center;">
                    <span style="color:#6ab4f5;font-size:10px;letter-spacing:2px;">⚡ STAMINA</span>
                    <span style="color:#6ab4f5;font-size:13px;">Nv. <span id="inv-sp-level">${spLevel}</span></span>
                </div>
                <div style="width:100%;height:6px;background:#1f2130;border-radius:3px;">
                    <div style="width:100%;height:100%;background:#3b8bd4;border-radius:3px;"></div>
                </div>
                <div style="width:100%;display:flex;justify-content:space-between;font-size:10px;color:#555;">
                    <span>Máx: <span style="color:#6ab4f5;" id="inv-sp-max">${spMax}</span></span>
                    <span>Custo: <span id="inv-sp-cost">${spUpgradeCost}</span> almas</span>
                </div>
                <button onclick="uparStamina()" style="width:100%;background:#1a1c22;border:1px solid #3b8bd455;border-radius:8px;padding:8px 0;color:#6ab4f5;font-size:10px;font-family:'Courier New',monospace;letter-spacing:1.5px;cursor:pointer;text-transform:uppercase;">⬆ Upar stamina máxima</button>
                <span id="inv-sp-msg" style="font-size:10px;color:#6ab4f5;min-height:14px;display:block;"></span>
            </div>
        </div>

        <!-- Coluna direita: arma + almas -->
        <div style="width:210px;padding:20px;display:flex;flex-direction:column;gap:0;">

            <div style="flex:1;border-bottom:1px solid #1e2028;padding-bottom:18px;margin-bottom:18px;">
                <p style="color:#666;font-size:10px;letter-spacing:2px;margin:0 0 10px;text-transform:uppercase;">Arma</p>
                <div style="background:#161820;border:1px solid #e8c97a33;border-radius:12px;padding:16px;display:flex;flex-direction:column;align-items:center;gap:10px;">
                    <div style="width:72px;height:72px;background:#1f2130;border-radius:10px;display:flex;align-items:center;justify-content:center;border:1px solid #e8c97a33;font-size:36px;">⚔️</div>
                    <span style="font-size:11px;color:#e8c97a;text-align:center;letter-spacing:0.5px;line-height:1.5;">A Palavra<br>de Deus</span>
                    <div style="display:flex;gap:8px;align-items:center;">
                        <span style="font-size:10px;color:#555;">Dano:</span>
                        <span id="inv-dano" style="font-size:12px;color:#e8c97a;">${weaponDamage}</span>
                        <span style="font-size:10px;color:#555;">· Nv.</span>
                        <span id="inv-nivel" style="font-size:12px;color:#e8c97a;">${weaponLevel}</span>
                    </div>
                    <button id="inv-btn-upar" onclick="uparArma()" style="width:100%;background:#1a1c22;border:1px solid #e8c97a55;border-radius:8px;padding:8px 0;color:#e8c97a;font-size:10px;font-family:'Courier New',monospace;letter-spacing:1.5px;cursor:pointer;text-transform:uppercase;">⬆ Upar (${weaponUpgradeCost} almas)</button>
                    <span id="inv-upar-msg" style="font-size:10px;color:#e05555;min-height:14px;display:block;"></span>
                </div>
            </div>

            <div>
                <p style="color:#666;font-size:10px;letter-spacing:2px;margin:0 0 10px;text-transform:uppercase;">Almas</p>
                <div style="background:#161820;border:1px solid #b48ef033;border-radius:12px;padding:16px;display:flex;flex-direction:column;align-items:center;gap:6px;">
                    <span style="font-size:26px;">👻</span>
                    <span id="inv-almas" style="font-size:30px;font-weight:500;color:#b48ef0;letter-spacing:3px;line-height:1;">${souls}</span>
                    <span style="font-size:9px;color:#555;letter-spacing:2px;text-transform:uppercase;">almas coletadas</span>
                </div>
            </div>

        </div>
    </div>

    <div style="border-top:1px solid #1e2028;padding:10px 20px;display:flex;justify-content:space-between;align-items:center;">
        <span style="font-size:10px;color:#383c44;letter-spacing:2px;">[ E ] fechar</span>
        <span style="font-size:10px;color:#383c44;letter-spacing:2px;">AFTER THE FALL</span>
    </div>
</div>
`;

    document.body.appendChild(invDOM);
    invTooltipDOM = document.createElement("div");
    invTooltipDOM.id = "inv-tooltip";
    invTooltipDOM.style.cssText = `
        display: none;
        position: fixed;
        max-width: 240px;
        background: rgba(8, 10, 14, 0.96);
        border: 1px solid #c8973355;
        border-radius: 8px;
        padding: 10px 12px;
        color: #d1d5db;
        font-family: 'Courier New', monospace;
        font-size: 11px;
        line-height: 1.5;
        z-index: 10000;
        pointer-events: none;
        box-shadow: 0 8px 24px rgba(0,0,0,0.45);
    `;

    document.body.appendChild(invTooltipDOM);

    // Fecha clicando no fundo escuro
    invDOM.addEventListener("click", function(e) {
        if (e.target === invDOM) fecharInventario();
    });
}

// ============================================================
// Abre / fecha o inventário
// ============================================================
function abrirInventario() {
    inventoryOpen = true;
    invDOM.style.display = "flex";
    renderizarSlots();

    // Garante sincronização com SaveManager antes de renderizar
    if (typeof SaveManager !== "undefined" && SaveManager.estadoAtual) {
        souls = SaveManager.estadoAtual.souls ?? souls;
        weaponLevel = SaveManager.estadoAtual.weaponLevel ?? weaponLevel;
        weaponDamage = SaveManager.estadoAtual.weaponDamage ?? weaponDamage;
        weaponUpgradeCost = SaveManager.estadoAtual.weaponUpgradeCost ?? weaponUpgradeCost;
        hpLevel = SaveManager.estadoAtual.hpLevel ?? hpLevel;
        hpMax = SaveManager.estadoAtual.hpMax ?? hpMax;
        hpUpgradeCost = SaveManager.estadoAtual.hpUpgradeCost ?? hpUpgradeCost;
        spLevel = SaveManager.estadoAtual.spLevel ?? spLevel;
        spMax = SaveManager.estadoAtual.spMax ?? spMax;
        spUpgradeCost = SaveManager.estadoAtual.spUpgradeCost ?? spUpgradeCost;
    }

    atualizarPainelArma();
    atualizarPainelAtributos();
}

function fecharInventario() {
    inventoryOpen = false;
    invDOM.style.display = "none";
    esconderDescricaoItem();
}

function mostrarDescricaoItem(event, itemKey) {
    if (!invTooltipDOM) return;

    let nome = ITEM_NAMES[itemKey] || itemKey;
    let descricao = ITEM_DESCRIPTIONS[itemKey] || "Sem descrição.";

    invTooltipDOM.innerHTML = `
        <div style="color:#ffcc66;font-size:10px;letter-spacing:1.5px;text-transform:uppercase;margin-bottom:6px;">
            ${nome}
        </div>
        <div>
            ${descricao}
        </div>
    `;

    invTooltipDOM.style.display = "block";
    moverDescricaoItem(event);
}

function moverDescricaoItem(event) {
    if (!invTooltipDOM) return;

    invTooltipDOM.style.left = (event.clientX + 16) + "px";
    invTooltipDOM.style.top = (event.clientY + 16) + "px";
}

function esconderDescricaoItem() {
    if (!invTooltipDOM) return;

    invTooltipDOM.style.display = "none";
}

// ============================================================
// Renderiza os slots de item
// ============================================================
function renderizarSlots() {
    let container = document.getElementById("inv-slots");
    if (!container) return;

    container.innerHTML = "";

    // Agrupa por chave de textura
    let agrupado = {};
    inventory.forEach(function(itemKey) {
        agrupado[itemKey] = (agrupado[itemKey] || 0) + 1;
    });

    let chaves = Object.keys(agrupado);

    if (chaves.length === 0) {
        container.innerHTML = `<p style="color:#444;font-size:12px;grid-column:span 2;text-align:center;margin-top:20px;">Nenhum item</p>`;
        return;
    }

    chaves.forEach(function(key) {
        let qty       = agrupado[key];
        let nome      = ITEM_NAMES[key]      || key;
        let imgSrc    = ITEM_IMAGES[key]     || "";
        let cor       = ITEM_COLORS[key]     || { border: 0x888888, hex: "#888888" };

        let slot = document.createElement("div");
        slot.style.cssText = `
            background:#161820;
            border:1px solid ${cor.hex}55;
            border-radius:10px;
            padding:14px;
            display:flex;
            flex-direction:column;
            align-items:center;
            gap:8px;
            position:relative;
        `;

        slot.innerHTML = `
            <div style="width:64px;height:64px;background:#1f2130;border-radius:8px;display:flex;align-items:center;justify-content:center;border:1px solid ${cor.hex}33;">
                <img src="${imgSrc}" style="width:52px;height:52px;image-rendering:pixelated;" alt="${nome}">
            </div>
            <span style="font-size:11px;color:${cor.hex};text-align:center;">${nome}</span>
            <div style="position:absolute;top:7px;right:7px;background:#0d0f14;border:1px solid ${cor.hex}44;border-radius:4px;padding:1px 5px;">
                <span style="font-size:10px;color:${cor.hex};">x${qty}</span>
            </div>
        `;

        slot.addEventListener("mouseenter", function(event) {
            mostrarDescricaoItem(event, key);
        });

        slot.addEventListener("mousemove", function(event) {
            moverDescricaoItem(event);
        });

        slot.addEventListener("mouseleave", function() {
            esconderDescricaoItem();
        });

        container.appendChild(slot);
    });
}

function atualizarPainelArma() {
    let elDano  = document.getElementById("inv-dano");
    let elNivel = document.getElementById("inv-nivel");
    let elBtn   = document.getElementById("inv-btn-upar");
    let elMsg   = document.getElementById("inv-upar-msg");

    if (elDano)  elDano.textContent  = weaponDamage;
    if (elNivel) elNivel.textContent = weaponLevel;
    if (elBtn)   elBtn.textContent   = `⬆ Upar (${weaponUpgradeCost} almas)`;
    if (elMsg)   elMsg.textContent   = "";
}

function atualizarPainelAtributos() {
    let elHpLevel = document.getElementById("inv-hp-level");
    let elHpMax = document.getElementById("inv-hp-max");
    let elHpCost = document.getElementById("inv-hp-cost");

    let elSpLevel = document.getElementById("inv-sp-level");
    let elSpMax = document.getElementById("inv-sp-max");
    let elSpCost = document.getElementById("inv-sp-cost");

    let elAlmas = document.getElementById("inv-almas");
    let elDano = document.getElementById("inv-dano");
    let elNivel = document.getElementById("inv-nivel");

    if (elHpLevel) elHpLevel.textContent = hpLevel;
    if (elHpMax) elHpMax.textContent = hpMax;
    if (elHpCost) elHpCost.textContent = hpUpgradeCost;

    if (elSpLevel) elSpLevel.textContent = spLevel;
    if (elSpMax) elSpMax.textContent = spMax;
    if (elSpCost) elSpCost.textContent = spUpgradeCost;

    if (elAlmas) elAlmas.textContent = souls;
    if (elDano) elDano.textContent = weaponDamage;
    if (elNivel) elNivel.textContent = weaponLevel;
}

// ============================================================
// Upagem da arma
// ============================================================
function uparArma() {
    let elMsg = document.getElementById("inv-upar-msg");

    if (souls < weaponUpgradeCost) {
        if (elMsg) {
            elMsg.textContent = "Almas insuficientes!";
            setTimeout(function() {
                if (elMsg) elMsg.textContent = "";
            }, 2000);
        }
        return;
    }

    souls           -= weaponUpgradeCost;
    weaponLevel     += 1;
    weaponDamage    += 10;
    weaponUpgradeCost = Math.floor(weaponUpgradeCost * 1.6);

    attackCooldown = Math.max(200, attackCooldown - 20);

    document.getElementById("inv-almas").textContent = souls;
    atualizarPainelArma();
    atualizarPainelAtributos();

    let elBtn = document.getElementById("inv-btn-upar");
    if (elBtn) {
        elBtn.style.color          = "#2ecc71";
        elBtn.style.borderColor    = "#2ecc7155";
        elBtn.textContent          = "✓ Upado!";
        setTimeout(function() {
            if (elBtn) {
                elBtn.style.color       = "#e8c97a";
                elBtn.style.borderColor = "#e8c97a55";
                elBtn.textContent       = `⬆ Upar (${weaponUpgradeCost} almas)`;
            }
        }, 1200);
    }

    if (typeof SaveManager !== "undefined") {
        SaveManager.salvarAuto();
        // Sincroniza com estadoAtual para próxima leitura
        if (SaveManager.estadoAtual) {
            SaveManager.estadoAtual.souls = souls;
            SaveManager.estadoAtual.weaponLevel = weaponLevel;
            SaveManager.estadoAtual.weaponDamage = weaponDamage;
            SaveManager.estadoAtual.weaponUpgradeCost = weaponUpgradeCost;
        }
    }
}

// ============================================================
// collectItem — substitui a função antiga
//   Chame quando o jogador pega um item (tecla F)
// ============================================================
function collectItem(item) {
    if (!item || !item.active) return;
    inventory.push(item.itemKey);
    updateSelectedItemText(); // ← adiciona essa linha
    itemPromptText.setVisible(false);
    nearbyItem = null;
    item.destroy();
}

// ============================================================
// Adicionar almas (chame isso ao matar um inimigo)
//   Exemplo: adicionarAlmas(50); dentro de damageEnemy()
// ============================================================
function adicionarAlmas(quantidade) {
    souls += quantidade;

    let el = document.getElementById("inv-almas");
    if (el) el.textContent = souls;

    // Se o inventário está aberto, atualiza o display
    if (inventoryOpen) {
        atualizarPainelAtributos();
    }

    if (typeof SaveManager !== "undefined") {
        SaveManager.salvarAuto();
        if (SaveManager.estadoAtual) {
            SaveManager.estadoAtual.souls = souls;
        }
    }
}

function uparVida() {
    let elMsg = document.getElementById("inv-hp-msg");

    if (souls < hpUpgradeCost) {
        if (elMsg) {
            elMsg.textContent = "Almas insuficientes!";
            setTimeout(() => { if (elMsg) elMsg.textContent = ""; }, 2000);
        }
        return;
    }

    souls -= hpUpgradeCost;
    hpLevel++;
    hpMax += 25;
    hpUpgradeCost = Math.floor(hpUpgradeCost * 1.5);

    playerMaxHealth = hpMax;
    playerHealth = Math.min(playerHealth, playerMaxHealth);

    let hudFrame = document.getElementById("hud-jogo");
    if (hudFrame && hudFrame.contentWindow) {
        if (hudFrame.contentWindow.atualizarVidaMaxima) {
            hudFrame.contentWindow.atualizarVidaMaxima(hpMax);
        }
        if (hudFrame.contentWindow.atualizarVida) {
            hudFrame.contentWindow.atualizarVida(playerHealth);
        }
    }

    document.getElementById("inv-hp-max").textContent = hpMax;
    document.getElementById("inv-hp-level").textContent = hpLevel;
    document.getElementById("inv-hp-cost").textContent = hpUpgradeCost;
    document.getElementById("inv-almas").textContent = souls;

    if (elMsg) {
        elMsg.textContent = "✓ Upado! Vida máxima: " + hpMax;
        setTimeout(() => { if (elMsg) elMsg.textContent = ""; }, 2000);
    }
    atualizarPainelAtributos();

    if (typeof SaveManager !== "undefined") {
        SaveManager.salvarAuto();
        if (SaveManager.estadoAtual) {
            SaveManager.estadoAtual.souls = souls;
            SaveManager.estadoAtual.hpLevel = hpLevel;
            SaveManager.estadoAtual.hpMax = hpMax;
            SaveManager.estadoAtual.hpUpgradeCost = hpUpgradeCost;
            SaveManager.estadoAtual.playerMaxHealth = playerMaxHealth;
            SaveManager.estadoAtual.playerHealth = playerHealth;
        }
    }
}


function uparStamina() {
    let elMsg = document.getElementById("inv-sp-msg");

    if (souls < spUpgradeCost) {
        if (elMsg) {
            elMsg.textContent = "Almas insuficientes!";
            setTimeout(() => { if (elMsg) elMsg.textContent = ""; }, 2000);
        }
        return;
    }

    souls -= spUpgradeCost;
    spLevel++;
    spMax += 25;
    spUpgradeCost = Math.floor(spUpgradeCost * 1.5);

    maxStamina = spMax;
    stamina = Math.min(stamina, maxStamina);
    staminaRegen += 3;

    let hudFrame = document.getElementById("hud-jogo");
    if (hudFrame && hudFrame.contentWindow && hudFrame.contentWindow.atualizarStaminaMaxima) {
        hudFrame.contentWindow.atualizarStaminaMaxima(spMax);
    }

    document.getElementById("inv-sp-max").textContent = spMax;
    document.getElementById("inv-sp-level").textContent = spLevel;
    document.getElementById("inv-sp-cost").textContent = spUpgradeCost;
    document.getElementById("inv-almas").textContent = souls;

    if (elMsg) {
        elMsg.textContent = "✓ Upado! Stamina máxima: " + spMax;
        setTimeout(() => { if (elMsg) elMsg.textContent = ""; }, 2000);
    }
    atualizarPainelAtributos();

    if (typeof SaveManager !== "undefined") {
        SaveManager.salvarAuto();
        if (SaveManager.estadoAtual) {
            SaveManager.estadoAtual.souls = souls;
            SaveManager.estadoAtual.spLevel = spLevel;
            SaveManager.estadoAtual.spMax = spMax;
            SaveManager.estadoAtual.spUpgradeCost = spUpgradeCost;
            SaveManager.estadoAtual.maxStamina = maxStamina;
            SaveManager.estadoAtual.stamina = stamina;
            SaveManager.estadoAtual.staminaRegen = staminaRegen;
        }
    }
}

// ============================================================
// TRECHO PARA O update() — substitui a verificação do inventoryKey
//   Cole isso dentro da função update(), no lugar do bloco antigo
// ============================================================
/*
    if (Phaser.Input.Keyboard.JustDown(inventoryKey)) {
        if (inventoryOpen) {
            fecharInventario();
        } else {
            abrirInventario();
        }
    }
*/

// ============================================================
// TRECHO PARA damageEnemy() — adiciona almas ao matar inimigo
//   Dentro do if (enemy.health <= 0), adicione:
// ============================================================
/*
    adicionarAlmas(50);   // 50 almas por inimigo — ajuste à vontade
*/
