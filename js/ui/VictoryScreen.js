/**
 * VictoryScreen.js - Tela de vitoria simples (HTML puro).
 *
 * Mostra "VITORIA!" e um botao "VOLTAR AO LOBBY". So isso.
 *
 * Por que HTML: se o loop do Phaser morrer (como no erro do tween do boss),
 * uma tela desenhada em HTML aparece do mesmo jeito.
 *
 * USO:
 *   VictoryScreen.show({
 *     onLobby: () => { ...ir para o lobby do jogo... },   // opcional
 *   });
 *
 * Se onLobby nao for passado, vai para VictoryScreen.LOBBY_URL.
 * Chamar show() mais de uma vez nao cria telas duplicadas.
 */
(function (global) {
  'use strict';

  const STYLE_ID = 'victory-style';
  const CSS = `
@keyframes vs-fade { from { opacity: 0; } to { opacity: 1; } }
@keyframes vs-rise { from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: none; } }
.vs-overlay{position:fixed;inset:0;z-index:2147483100;background:rgba(0,0,0,.88);
  display:flex;align-items:center;justify-content:center;animation:vs-fade .6s ease both;}
.vs-panel{box-sizing:border-box;width:min(560px,90vw);padding:44px 40px;text-align:center;
  background:#0d0b0a;border:2px solid #c9a24a;animation:vs-rise .7s ease .2s both;}
.vs-title{font:56px Georgia,"Times New Roman",serif;color:#c9a24a;letter-spacing:4px;
  text-shadow:0 0 24px rgba(201,162,74,.45);margin:0 0 14px;}
.vs-sub{font:18px Georgia,"Times New Roman",serif;color:#e8dcc0;margin:0 0 34px;}
.vs-btn{min-width:240px;height:48px;padding:0 24px;background:#16120f;border:2px solid #c9a24a;
  color:#e8dcc0;font:16px "Courier New",monospace;letter-spacing:2px;cursor:pointer;}
.vs-btn:hover,.vs-btn:focus-visible{background:#1f1913;box-shadow:0 0 0 2px #c9a24a;outline:none;}
`;

  let current = null;

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  function hide() {
    if (!current) return;
    window.removeEventListener('keydown', current.onKey, true);
    window.removeEventListener('keyup', current.onKeyUp, true);
    if (current.overlay.parentNode) current.overlay.parentNode.removeChild(current.overlay);
    current = null;
  }

  function show(cfg) {
    cfg = cfg || {};
    if (current) return current;

    if (!document.getElementById(STYLE_ID)) {
      const st = el('style');
      st.id = STYLE_ID;
      st.textContent = CSS;
      document.head.appendChild(st);
    }

    const overlay = el('div', 'vs-overlay');
    const panel = el('div', 'vs-panel');
    panel.appendChild(el('h1', 'vs-title', 'VITÓRIA!'));
    panel.appendChild(el('p', 'vs-sub', cfg.subtitle || 'Vocês derrotaram o Minotauro.'));

    const btn = el('button', 'vs-btn', 'VOLTAR AO LOBBY');
    btn.type = 'button';
    btn.addEventListener('click', () => {
      hide();
      if (typeof cfg.onLobby === 'function') cfg.onLobby();
      else global.location.href = VictoryScreen.LOBBY_URL;
    });
    panel.appendChild(btn);
    overlay.appendChild(panel);
    document.body.appendChild(overlay);

    // enquanto a tela esta aberta, as teclas nao chegam no jogo;
    // Enter, Espaco e K ativam o botao
    const onKey = (e) => {
      e.stopImmediatePropagation();
      if (e.code === 'Enter' || e.code === 'Space' || e.code === 'KeyK') {
        e.preventDefault();
        if (!e.repeat) btn.click();
      }
    };
    const onKeyUp = (e) => e.stopImmediatePropagation();
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('keyup', onKeyUp, true);

    setTimeout(() => btn.focus(), 0);
    current = { overlay, onKey, onKeyUp };
    return current;
  }

  const VictoryScreen = {
    show,
    hide,
    get isOpen() { return !!current; },
    LOBBY_URL: 'Pg_inicial.html', // usado se o onLobby nao for passado
  };

  global.VictoryScreen = VictoryScreen;
  if (typeof module !== 'undefined' && module.exports) module.exports = VictoryScreen;
})(typeof window !== 'undefined' ? window : globalThis);