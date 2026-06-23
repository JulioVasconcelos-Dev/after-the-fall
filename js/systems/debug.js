// ============================================================
// DEBUG.JS — Painel de administração oculto
// Atalho: Shift + Alt + D
// NÃO mencionar ao jogador
// ============================================================

let debugOpen = false;
let debugDOM = null;
let debugKeys = { shift: false };
let debugPositionTimer = null;

// Cena que foi pausada ao abrir o debug (evita resume errado)
let debugCenaPausada = null;

// ============================================================
// Inicializa o sistema de debug
// Chame criarDebug(this) no final do create() do main.js
// ============================================================
function criarDebug(scene) {

    // Monitora Shift e Alt separadamente pois não são JustDown
    window.addEventListener("keydown", function(e) {
        if (e.key === "Shift") debugKeys.shift = true;

        // Atalho: Shift + F9 (improvável de apertar acidentalmente)
        if (debugKeys.shift && e.key === "F9") {
            e.preventDefault();
            toggleDebug();
        }
    });

    window.addEventListener("keyup", function(e) {
        if (e.key === "Shift") debugKeys.shift = false;
    });

    // Cria o DOM do painel
    debugDOM = document.createElement("div");
    debugDOM.id = "debug-overlay";
    debugDOM.style.cssText = `
        display: none;
        position: fixed;
        inset: 0;
        background: rgba(0,0,0,0.80);
        z-index: 99999;
        align-items: center;
        justify-content: center;
        font-family: 'Courier New', monospace;
        overflow-y: auto;
    `;

    debugDOM.innerHTML = `
        <div style="
            background: #0a0c10;
            border: 1px solid #e10606;
            border-radius: 12px;
            width: 520px;
            max-height: 90vh;
            min-height: 0;
            overflow-y: auto;
            overflow-x: hidden;
            box-shadow: 0 0 40px #e1060622;
        ">
            <!-- Cabeçalho -->
            <div style="
                background: #110508;
                border-bottom: 1px solid #e1060633;
                padding: 14px 20px;
                display: flex;
                justify-content: space-between;
                align-items: center;
            ">
                <span style="color:#e10606; font-size:13px; letter-spacing:3px;">
                    ⚠ MODO DEBUG — AFTER THE FALL
                </span>
                <span style="color:#555; font-size:10px; letter-spacing:1px;">
                    SHIFT+ALT+D para fechar
                </span>
            </div>

            <!-- Corpo -->
            <div style="padding: 20px; display: flex; flex-direction: column; gap: 16px;">

                <!-- ALMAS -->
                <div style="
                    background:#111318;
                    border:1px solid #2a2d35;
                    border-radius:8px;
                    padding:14px;
                ">
                    <p style="color:#b48ef0; font-size:10px; letter-spacing:2px; margin:0 0 10px;">
                        👻 ALMAS
                    </p>
                    <div style="display:flex; gap:8px; flex-wrap:wrap;">
                        <button onclick="debugDarAlmas(100)"
                            style="${estiloBtn('#b48ef0')}">+100</button>
                        <button onclick="debugDarAlmas(500)"
                            style="${estiloBtn('#b48ef0')}">+500</button>
                        <button onclick="debugDarAlmas(100000)"
                            style="${estiloBtn('#b48ef0')}">+100000</button>
                        <button onclick="debugZerarAlmas()"
                            style="${estiloBtn('#e10606')}">Zerar</button>
                    </div>
                    <p id="debug-almas-info" style="
                        color:#555; font-size:10px; margin:8px 0 0;
                    ">Almas atuais: ${souls}</p>
                </div>

                <!-- VIDA -->
                <div style="
                    background:#111318;
                    border:1px solid #2a2d35;
                    border-radius:8px;
                    padding:14px;
                ">
                    <p style="color:#e05555; font-size:10px; letter-spacing:2px; margin:0 0 10px;">
                        ❤ VIDA DO JOGADOR
                    </p>
                    <div style="display:flex; gap:8px; flex-wrap:wrap;">
                        <button onclick="debugCurarTotal()"
                            style="${estiloBtn('#e05555')}">Vida cheia</button>
                        <button onclick="debugSetVida(1)"
                            style="${estiloBtn('#e10606')}">1 HP (quase morto)</button>
                        <button onclick="debugMatar()"
                            style="${estiloBtn('#e10606')}">Matar jogador</button>
                    </div>
                </div>

                <!-- COMBATE (DEBUG) -->
                <div style="
                    background:#111318;
                    border:1px solid #2a2d35;
                    border-radius:8px;
                    padding:14px;
                ">
                    <p style="color:#ff8844; font-size:10px; letter-spacing:2px; margin:0 0 10px;">
                        ⚔ COMBATE (DEBUG)
                    </p>
                    <div style="display:flex; gap:8px; flex-wrap:wrap;">
                        <button onclick="debugAddDano(200)"
                            style="${estiloBtn('#ff8844')}">+200 Dano</button>
                        <button onclick="debugAddVida(1000)"
                            style="${estiloBtn('#44dd44')}">+1000 Vida</button>
                    </div>
                    <p id="debug-combat-info" style="
                        color:#555; font-size:10px; margin:8px 0 0;
                    ">Dano: ${weaponDamage} | Vida: ${playerHealth}/${playerMaxHealth}</p>
                </div>

                <!-- ITENS -->
                <div style="
                    background:#111318;
                    border:1px solid #2a2d35;
                    border-radius:8px;
                    padding:14px;
                ">
                    <p style="color:#c89733; font-size:10px; letter-spacing:2px; margin:0 0 10px;">
                        🎒 SPAWNAR ITEM NO INVENTÁRIO
                    </p>
                    <div style="display:flex; gap:8px; flex-wrap:wrap;">
                        <button onclick="debugDarItem('cruz')"
                            style="${estiloBtn('#c89733')}">Cruz</button>
                        <button onclick="debugDarItem('agua_benta')"
                            style="${estiloBtn('#6ab4f5')}">Água Benta</button>
                        <button onclick="debugDarItemQtd('cruz', 20)"
                            style="${estiloBtn('#c89733')}">+20 Cruz</button>
                        <button onclick="debugDarItemQtd('agua_benta', 20)"
                            style="${estiloBtn('#6ab4f5')}">+20 Água Benta</button>
                        <button onclick="debugLimparInventario()"
                            style="${estiloBtn('#e10606')}">Limpar tudo</button>
                    </div>
                </div>

                <!-- INIMIGOS -->
                <div style="
                    background:#111318;
                    border:1px solid #2a2d35;
                    border-radius:8px;
                    padding:14px;
                ">
                    <p style="color:#e10606; font-size:10px; letter-spacing:2px; margin:0 0 10px;">
                        👾 INIMIGOS
                    </p>
                    <div style="display:flex; gap:8px; flex-wrap:wrap;">
                        <button onclick="debugMatarTodos()"
                            style="${estiloBtn('#e10606')}">Matar todos</button>
                        <button onclick="debugSpawnarInimigo()"
                            style="${estiloBtn('#e10606')}">Spawnar perto</button>
                    </div>
                </div>

                <!-- TELEPORTE -->
                <div style="
                    background:#111318;
                    border:1px solid #2a2d35;
                    border-radius:8px;
                    padding:14px;
                ">
                    <p style="color:#44dd44; font-size:10px; letter-spacing:2px; margin:0 0 10px;">
                        📍 TELEPORTE
                    </p>
                    <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
                        <input id="debug-tp-x" type="number" value="100000"
                            style="
                                width:80px; background:#1a1c22;
                                border:1px solid #2a2d35; border-radius:6px;
                                color:#fff; font-family:'Courier New',monospace;
                                font-size:12px; padding:6px 8px;
                            " placeholder="X"/>
                        <input id="debug-tp-y" type="number" value="300"
                            style="
                                width:80px; background:#1a1c22;
                                border:1px solid #2a2d35; border-radius:6px;
                                color:#fff; font-family:'Courier New',monospace;
                                font-size:12px; padding:6px 8px;
                            " placeholder="Y"/>
                        <button onclick="debugTeleportar()"
                            style="${estiloBtn('#44dd44')}">Ir</button>
                        <button onclick="debugMostrarPosicao()"
                            style="${estiloBtn('#44dd44')}">Minha pos.</button>
                    </div>
                    <p id="debug-pos-info" style="
                        color:#555; font-size:10px; margin:8px 0 0;
                    ">X: — Y: —</p>
                </div>

                <!-- FASES (DEBUG) -->
                <div style="
                    background:#111318;
                    border:1px solid #2a2d35;
                    border-radius:8px;
                    padding:14px;
                ">
                    <p style="color:#cc9944; font-size:10px; letter-spacing:2px; margin:0 0 10px;">
                        🕹️ FASES (DEBUG)
                    </p>
                    <div style="display:flex; gap:8px; flex-wrap:wrap;">
                        <button onclick="debugIrParaFase2()"
                            style="${estiloBtn('#cc9944')}">Ir pra Fase 2</button>
                        <button onclick="debugIrParaCasa()"
                            style="${estiloBtn('#cc9944')}">Ir pra Casa</button>
                    </div>
                </div>

                <!-- LOUCURA (DEBUG) -->
                <div style="
                    background:#111318;
                    border:1px solid #2a2d35;
                    border-radius:8px;
                    padding:14px;
                ">
                    <p style="color:#e10606; font-size:10px; letter-spacing:2px; margin:0 0 10px;">
                        🤯 LOUCURA (DEBUG)
                    </p>
                    <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
                        <input id="debug-loucura-valor" type="number" value="10"
                            style="
                                width:90px; background:#1a1c22;
                                border:1px solid #2a2d35; border-radius:6px;
                                color:#fff; font-family:'Courier New',monospace;
                                font-size:12px; padding:6px 8px;
                            " placeholder="Valor"/>
                        <button onclick="debugAdicionarLoucura(Number(document.getElementById('debug-loucura-valor').value))"
                            style="${estiloBtn('#e10606')}">Adicionar</button>
                        <button onclick="debugRemoverLoucura(Number(document.getElementById('debug-loucura-valor').value))"
                            style="${estiloBtn('#44dd44')}">Remover</button>
                    </div>
                </div>

                <!-- LOG -->
                <div id="debug-log" style="
                    background:#07090c;
                    border:1px solid #1a1c22;
                    border-radius:6px;
                    padding:10px 14px;
                    font-size:11px;
                    color:#555;
                    min-height:28px;
                    letter-spacing:1px;
                ">aguardando ação...</div>

            </div>
        </div>
    `;

    document.body.appendChild(debugDOM);

    // Fecha clicando no fundo escuro (overlay)
    // (usamos pointerdown porque alguns layouts podem afetar click/target)
    debugDOM.addEventListener("pointerdown", function(e) {
        const overlay = document.getElementById("debug-overlay");
        if (!overlay) return;

        const painelInterno = overlay.querySelector("div");
        // Se o clique veio de algum elemento que NÃO é o painel interno, fecha.
        if (!painelInterno || !painelInterno.contains(e.target)) {
            fecharDebug();
        }
    });

    // Fallback: fecha também com ESC (quando o debug estiver aberto)
    window.addEventListener("keydown", function(e) {
        if (debugOpen && e.key === "Escape") {
            try { console.log("[DEBUG] ESC recebido, fechando"); } catch(e2) {}
            debugLog("Fechando com ESC...");
            e.preventDefault();
            fecharDebug();
        }
    });

    // Mais um fallback: fecha ao clicar fora do painel quando estiver aberto.
    // Isso contorna casos onde click/pointerdown não chega no overlay.
    window.addEventListener("pointerdown", function(e) {
        if (!debugOpen) return;
        if (!debugDOM || debugDOM.style.display === "none") return;
        if (debugDOM.contains(e.target)) return;

        try { console.log("[DEBUG] pointerdown fora do debug"); } catch(e2) {}
        debugLog("Fechando com clique fora...");
        fecharDebug();
    });

    // Fallback “forte”: captura no capture-phase (funciona mesmo se a Cena interferir com propagation)
    document.addEventListener("pointerdown", function(e) {
        if (!debugOpen) return;
        if (!debugDOM || debugDOM.style.display === "none") return;
        if (debugDOM.contains(e.target)) return;

        try { console.log("[DEBUG] pointerdown (capture) fora do debug"); } catch(e2) {}
        // não chamar debugLog aqui pra evitar spam excessivo
        fecharDebug();
    }, { capture: true });
}

// ============================================================
// Abre e fecha
// ============================================================
function toggleDebug() {
    if (debugOpen) {
        fecharDebug();
    } else {
        abrirDebug();
    }
}

function abrirDebug() {
    debugOpen = true;
    debugDOM.style.display = "flex";

    atualizarInfoDebug();
    debugMostrarPosicao();

    debugPositionTimer = setInterval(function() {
        if (debugOpen) {
            debugMostrarPosicao();
        }
    }, 200);

    // Pausa a cena de gameplay ativa (funciona para CenaJogo/Fase2)
    let cena = null;

    if (typeof getCenaGameplayAtiva === "function") {
        cena = getCenaGameplayAtiva();
    }

    if (!cena) {
        // Fallback: pega qualquer cena ativa que tenha physics
        let cenasAtivas = game && game.scene && game.scene.scenes ? game.scene.scenes : [];
        for (let i = 0; i < cenasAtivas.length; i++) {
            let s = cenasAtivas[i];
            if (s && s.sys && s.sys.isActive && s.sys.isActive() && s.physics) {
                cena = s;
                break;
            }
        }
    }

    if (cena && cena.physics) {
        debugCenaPausada = cena;
        cena.physics.pause();
        gamePaused = true;
    }
}

function fecharDebug() {
    try {
        console.log("[DEBUG] fecharDebug() chamado");
    } catch(e) {}
    debugOpen = false;
    if (debugDOM) debugDOM.style.display = "none";

    if (debugPositionTimer) {
        clearInterval(debugPositionTimer);
        debugPositionTimer = null;
    }

    // Resume SEMPRE a cena que foi pausada ao abrir (evita ficar preso)
    if (debugCenaPausada && debugCenaPausada.physics) {
        debugCenaPausada.physics.resume();
        gamePaused = false;
    } else {
        // fallback antigo (mantido por segurança)
        let cena = null;

        if (typeof getCenaGameplayAtiva === "function") {
            cena = getCenaGameplayAtiva();
        }

        if (!cena) {
            let cenasAtivas = game && game.scene && game.scene.scenes ? game.scene.scenes : [];
            for (let i = 0; i < cenasAtivas.length; i++) {
                let s = cenasAtivas[i];
                if (s && s.sys && s.sys.isActive && s.sys.isActive() && s.physics) {
                    cena = s;
                    break;
                }
            }
        }

        if (cena && cena.physics) {
            cena.physics.resume();
            gamePaused = false;
        }
    }

    debugCenaPausada = null;
}

// Atualiza os textos informativos ao abrir
function atualizarInfoDebug() {
    let elAlmas = document.getElementById("debug-almas-info");
    if (elAlmas) elAlmas.textContent = "Almas atuais: " + souls;
    let elCombat = document.getElementById("debug-combat-info");
    if (elCombat) elCombat.textContent = "Dano: " + weaponDamage + " | Vida: " + playerHealth + "/" + playerMaxHealth;
}

// ============================================================
// Log interno do painel
// ============================================================
function debugLog(mensagem) {
    let el = document.getElementById("debug-log");
    if (el) {
        let hora = new Date().toLocaleTimeString("pt-BR");
        el.textContent = "[" + hora + "] " + mensagem;
        el.style.color = "#44dd44";
    }
}

// ============================================================
// Estilo padrão dos botões (função auxiliar)
// ============================================================
function estiloBtn(cor) {
    return `
        background: #1a1c22;
        border: 1px solid ${cor}55;
        border-radius: 6px;
        padding: 7px 14px;
        color: ${cor};
        font-size: 11px;
        font-family: 'Courier New', monospace;
        letter-spacing: 1px;
        cursor: pointer;
        text-transform: uppercase;
    `;
}

// ============================================================
// AÇÕES DE DEBUG
// ============================================================

function debugDarAlmas(quantidade) {
    adicionarAlmas(quantidade);
    debugLog("+" + quantidade + " almas adicionadas. Total: " + souls);
    atualizarInfoDebug();
}

function debugZerarAlmas() {
    souls = 0;
    let el = document.getElementById("inv-almas");
    if (el) el.textContent = souls;
    debugLog("Almas zeradas.");
    atualizarInfoDebug();
}

function debugCurarTotal() {
    playerHealth = playerMaxHealth;
    let hudFrame = document.getElementById("hud-jogo");
    if (hudFrame && hudFrame.contentWindow && hudFrame.contentWindow.atualizarVida) {
        hudFrame.contentWindow.atualizarVida(playerHealth);
    }
    debugLog("Jogador curado completamente.");
}

function debugSetVida(valor) {
    playerHealth = valor;
    let hudFrame = document.getElementById("hud-jogo");
    if (hudFrame && hudFrame.contentWindow && hudFrame.contentWindow.atualizarVida) {
        hudFrame.contentWindow.atualizarVida(playerHealth);
    }
    debugLog("Vida definida para " + valor + " HP.");
}

function debugMatar() {
    playerHealth = 0;
    respawnPlayer();
    debugLog("Jogador morto e respawnado.");
}

function debugDarItem(itemKey) {
    inventory.push(itemKey);
    updateSelectedItemText();
    debugLog("Item adicionado ao inventário: " + itemKey);
}

function debugLimparInventario() {
    inventory = [];
    selectedHandItem = "espada";
    updateSelectedItemText();
    debugLog("Inventário limpo.");
}

function debugMatarTodos() {
    let cena = game.scene.scenes[1];
    let total = 0;

    enemies.children.iterate(function(enemy) {
        if (!enemy || !enemy.active) return;
        if (enemy.hpBar) enemy.hpBar.destroy();
        if (enemy.hpBarBg) enemy.hpBarBg.destroy();
        enemy.destroy();
        total++;
    });

    debugLog(total + " inimigo(s) eliminado(s).");
}

function debugSpawnarInimigo() {
    let cena = game.scene.scenes[1];

    // Spawna do lado do jogador
    let spawnX = player.x + 200;
    let spawnY = player.y;

    createEnemy(cena, spawnX, spawnY, spawnX - 200, spawnX + 200, 25);

    // Precisa recriar os colisores pra o novo inimigo ter física certa
    cena.physics.add.collider(enemies, ground);

    debugLog("Inimigo spawnado em X:" + Math.floor(spawnX) + " Y:" + Math.floor(spawnY));
}

function debugTeleportar() {
    let x = parseInt(document.getElementById("debug-tp-x").value) || 100000;
    let y = parseInt(document.getElementById("debug-tp-y").value) || 300;

    player.setPosition(x, y);
    player.body.setVelocity(0, 0);

    debugLog("Teleportado para X:" + x + " Y:" + y);
}

function debugMostrarPosicao() {
    let x = Math.floor(player.x);
    let y = Math.floor(player.y);

    let el = document.getElementById("debug-pos-info");
    if (el) el.textContent = "X: " + x + "  Y: " + y;

    debugLog("Posição atual: X:" + x + " Y:" + y);
}

// ============================================================
// BOTÕES NOVOS — FASE 2 E LOUCURA
// ============================================================


function debugIrParaCasa() {
    try {
        let cena =
            (typeof getCenaGameplayAtiva === "function") ?
                getCenaGameplayAtiva() :
                null;

        if (cena && typeof TransicaoManager !== "undefined" && TransicaoManager.ir) {
            debugLog("Indo para Casa (com transição)...");
            TransicaoManager.ir(cena, "CasaScene");
            return;
        }

        debugLog("Indo para Casa (fallback sem transição)...");
        if (typeof game !== "undefined" && game.scene) {
            game.scene.start("CasaScene");
        }
    } catch (e) {
        debugLog("Erro ao ir para Casa: " + (e && e.message ? e.message : e));
    }
}

function debugIrParaFase2() {
    try {
        // Preferir usar a cena gameplay ativa e a transição (fade)
        let cena =
            (typeof getCenaGameplayAtiva === "function") ?
                getCenaGameplayAtiva() :
                null;

        if (cena && typeof TransicaoManager !== "undefined" && TransicaoManager.ir) {
            debugLog("Indo para Fase 2 (com transição)...");
            TransicaoManager.ir(cena, "Fase2Scene");
            return;
        }

        debugLog("Indo para Fase 2 (fallback sem transição)...");
        if (typeof game !== "undefined" && game.scene) {
            game.scene.start("Fase2Scene");
        }
    } catch (e) {
        debugLog("Erro ao ir para Fase 2: " + (e && e.message ? e.message : e));
    }
}

function debugAdicionarLoucura(valor) {
    try {
        const amt = Number(valor);
        if (!window.loucuraSystem || typeof window.loucuraSystem.add !== "function") {
            debugLog("LoucuraSystem não inicializado.");
            return;
        }
        if (!Number.isFinite(amt) || amt <= 0) {
            debugLog("Valor de loucura inválido: " + valor);
            return;
        }

        window.loucuraSystem.add(amt);

        let p = (typeof window.loucuraSystem.getPercent === "function")
            ? window.loucuraSystem.getPercent()
            : "—";

        debugLog("+" + amt + " loucura aplicada. Agora: " + p + "%");
    } catch (e) {
        debugLog("Erro ao adicionar loucura: " + (e && e.message ? e.message : e));
    }
}

function debugRemoverLoucura(valor) {
    try {
        const amt = Number(valor);
        if (!window.loucuraSystem || typeof window.loucuraSystem.setValue !== "function") {
            debugLog("LoucuraSystem não inicializado.");
            return;
        }
        if (!Number.isFinite(amt) || amt <= 0) {
            debugLog("Valor de loucura inválido: " + valor);
            return;
        }

        // Usa setValue para permitir diminuir sem depender do add() aceitar negativos
        const atual =
            (typeof window.loucuraSystem.getPercent === "function")
                ? Number(window.loucuraSystem.getPercent())
                : 0;

        const novo = atual - amt;
        window.loucuraSystem.setValue(novo);

        let p = (typeof window.loucuraSystem.getPercent === "function")
            ? window.loucuraSystem.getPercent()
            : "—";

        debugLog("-" + amt + " loucura removida. Agora: " + p + "%");
    } catch (e) {
        debugLog("Erro ao remover loucura: " + (e && e.message ? e.message : e));
    }
}

// ============================================================
// COMBATE — Dano e Vida extra
// ============================================================

function debugAddDano(quantidade) {
    weaponDamage += quantidade;
    debugLog("Dano aumentado em +" + quantidade + ". Total: " + weaponDamage);
    let el = document.getElementById("debug-combat-info");
    if (el) el.textContent = "Dano: " + weaponDamage + " | Vida: " + playerHealth + "/" + playerMaxHealth;
}

function debugAddVida(quantidade) {
    playerMaxHealth += quantidade;
    playerHealth += quantidade;
    let hudFrame = document.getElementById("hud-jogo");
    if (hudFrame && hudFrame.contentWindow && hudFrame.contentWindow.atualizarVida) {
        hudFrame.contentWindow.atualizarVida(playerHealth);
    }
    debugLog("Vida aumentada em +" + quantidade + ". Total: " + playerHealth + "/" + playerMaxHealth);
    let el = document.getElementById("debug-combat-info");
    if (el) el.textContent = "Dano: " + weaponDamage + " | Vida: " + playerHealth + "/" + playerMaxHealth;
}

function debugDarItemQtd(itemKey, quantidade) {
    for (let i = 0; i < quantidade; i++) {
        inventory.push(itemKey);
    }
    updateSelectedItemText();
    debugLog("+" + quantidade + " " + itemKey + " adicionados ao inventário.");
}

