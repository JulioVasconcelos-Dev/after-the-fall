/**
 * DevMenu.js - Menu de cheats para desenvolvedores (versao HTML).
 * Abre/fecha com SHIFT+9.
 *
 * Por que HTML: os cliques do menu em Phaser nao chegavam nos botoes certos
 * (camera/zoom/HUD em HTML por cima). Em HTML o clique e nativo e sempre
 * cai no botao que voce ve.
 *
 * MESMO USO da versao anterior (nao precisa mudar a ligacao com o jogo):
 *   this.devMenu = new DevMenu(this, {
 *     addSouls:            (n)  => { ... },   // vale para a equipe
 *     skipWave:            ()   => { ... },
 *     healAll:             ()   => { ... },   // P1 e P2
 *     setGodMode:          (on) => { ... },   // P1 e P2
 *     refillStamina:       ()   => { ... },   // P1 e P2
 *     setInfiniteStamina:  (on) => { ... },   // P1 e P2
 *     setDamageMultiplier: (m)  => { ... },   // P1 e P2 (1, 2, 5, 10)
 *     onOpen:  () => { ...congelar o jogo... },
 *     onClose: () => { ...descongelar o jogo... },
 *     onCheatUsed: () => { ... },
 *   });
 *   // no shutdown da scene: this.devMenu.destroy();
 *
 * O jogo deve ignorar as teclas de jogo enquanto this.devMenu.isOpen === true.
 */
(function (global) {
  'use strict';

  const STYLE_ID = 'devmenu-style';
  const CSS = `
.dm-overlay{position:fixed;inset:0;z-index:2147483000;background:rgba(0,0,0,.7);
  display:flex;align-items:center;justify-content:center;font-family:"Courier New",monospace;}
.dm-panel{width:min(560px,92vw);max-height:92vh;overflow:auto;box-sizing:border-box;
  background:#0d0b0a;border:2px solid #e05a5a;padding:16px;color:#e8dcc0;}
.dm-head{display:flex;justify-content:space-between;align-items:center;gap:12px;
  background:#120f0c;border:1px solid #2a2218;padding:10px 14px;margin-bottom:12px;}
.dm-title{font:22px Georgia,"Times New Roman",serif;color:#e05a5a;}
.dm-sub{font-size:10px;color:#8a7a5a;margin-bottom:4px;}
.dm-row{display:flex;align-items:center;gap:8px;background:#120f0c;
  border:1px solid #2a2218;padding:10px 12px;margin-bottom:8px;}
.dm-label{width:96px;flex:none;color:#c9a24a;font-size:14px;}
.dm-btns{display:flex;flex-wrap:wrap;gap:8px;}
.dm-btn{min-width:96px;height:36px;padding:0 10px;background:#16120f;
  border:1px solid #c9a24a;color:#e8dcc0;font:13px "Courier New",monospace;cursor:pointer;}
.dm-btn:hover,.dm-btn:focus-visible{box-shadow:0 0 0 1px #c9a24a;outline:none;background:#1f1913;}
.dm-btn.on{background:#1d3a1d;border-color:#4caf50;color:#4caf50;}
.dm-btn.on:hover,.dm-btn.on:focus-visible{box-shadow:0 0 0 1px #4caf50;}
.dm-close{height:28px;min-width:0;font-size:11px;}
.dm-foot{text-align:center;color:#8a7a5a;font-size:12px;border-top:1px solid #2a2218;
  padding-top:10px;margin-top:4px;}
.dm-tag{position:fixed;top:60px;right:14px;z-index:2147483001;
  font:13px "Courier New",monospace;color:#e05a5a;pointer-events:none;}
`;

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  class DevMenu {
    constructor(scene, cfg) {
      this.scene = scene;
      this.cfg = cfg || {};
      this.isOpen = false;
      this.used = false;
      this.state = { godMode: false, infStamina: false, dmg: 1 };
      this.btns = [];
      this.overlay = null;
      this.tag = null;
      if (!DevMenu.ENABLED) return;

      // janela + captura: recebe a tecla antes de qualquer outro codigo
      this._onKey = (e) => {
        if (e.shiftKey && e.code === 'Digit9' && !e.repeat) {
          e.preventDefault();
          e.stopImmediatePropagation();
          this.toggle();
        }
      };
      window.addEventListener('keydown', this._onKey, true);
    }

    toggle() { this.isOpen ? this.close() : this.open(); }

    open() {
      if (!DevMenu.ENABLED || this.isOpen) return;
      this.isOpen = true;
      this._build();
      this.refresh();
      if (this.cfg.onOpen) this.cfg.onOpen();
    }

    close() {
      if (!this.isOpen) return;
      this.isOpen = false;
      if (this.overlay && this.overlay.parentNode) this.overlay.parentNode.removeChild(this.overlay);
      this.overlay = null;
      this.btns = [];
      if (this.cfg.onClose) this.cfg.onClose();
    }

    destroy() {
      if (this._onKey) window.removeEventListener('keydown', this._onKey, true);
      this.close();
      if (this.tag && this.tag.parentNode) this.tag.parentNode.removeChild(this.tag);
      this.tag = null;
    }

    _call(name, ...args) {
      const fn = this.cfg[name];
      if (typeof fn !== 'function') { console.warn('[DevMenu] callback ausente:', name); return; }
      fn(...args);
    }

    // ---------- definicao dos cheats (todos valem para P1 e P2) ----------
    _rows() {
      const s = this.state;
      return [
        { label: 'ALMAS', buttons: [
          { text: () => '+100', run: () => this._call('addSouls', 100) },
          { text: () => '+500', run: () => this._call('addSouls', 500) },
          { text: () => '+1000', run: () => this._call('addSouls', 1000) },
        ] },
        { label: 'VIDA', buttons: [
          { text: () => 'ENCHER', run: () => this._call('healAll') },
          { text: () => 'INFINITA ' + (s.godMode ? 'ON' : 'OFF'), on: () => s.godMode,
            run: () => { s.godMode = !s.godMode; this._call('setGodMode', s.godMode); } },
        ] },
        { label: 'STAMINA', buttons: [
          { text: () => 'ENCHER', run: () => this._call('refillStamina') },
          { text: () => 'INFINITA ' + (s.infStamina ? 'ON' : 'OFF'), on: () => s.infStamina,
            run: () => { s.infStamina = !s.infStamina; this._call('setInfiniteStamina', s.infStamina); } },
        ] },
        { label: 'DANO', buttons: [1, 2, 5, 10].map((m) => ({
          text: () => 'x' + m, on: () => s.dmg === m,
          run: () => { s.dmg = m; this._call('setDamageMultiplier', m); },
        })) },
        { label: 'ONDA', buttons: [
          // fecha o menu primeiro (descongela o jogo) e so depois pula a onda,
          // porque a logica de fim de onda nao roda com o jogo congelado
          { text: () => 'PULAR ONDA',
            run: () => { this.close(); setTimeout(() => this._call('skipWave'), 50); } },
        ] },
      ];
    }

    _markUsed() {
      this.used = true;
      if (this.cfg.onCheatUsed) this.cfg.onCheatUsed();
      if (!this.tag) {
        this.tag = el('div', 'dm-tag', 'CHEATS ATIVOS');
        document.body.appendChild(this.tag);
      }
    }

    // ---------- construcao ----------
    _build() {
      if (!document.getElementById(STYLE_ID)) {
        const st = el('style');
        st.id = STYLE_ID;
        st.textContent = CSS;
        document.head.appendChild(st);
      }

      const ov = el('div', 'dm-overlay');
      // teclas dentro do menu nao vazam para o jogo
      ov.addEventListener('keydown', (e) => { if (!(e.shiftKey && e.code === 'Digit9')) e.stopPropagation(); });
      ov.addEventListener('keyup', (e) => e.stopPropagation());
      ov.addEventListener('pointerdown', (e) => e.stopPropagation());

      const panel = el('div', 'dm-panel');
      ov.appendChild(panel);

      const head = el('div', 'dm-head');
      head.appendChild(el('div', 'dm-title', 'DEV — CHEATS'));
      const right = el('div');
      right.appendChild(el('div', 'dm-sub', 'SOMENTE DESENVOLVEDORES'));
      const close = el('button', 'dm-btn dm-close', 'FECHAR [SHIFT+9]');
      close.type = 'button';
      close.addEventListener('click', () => this.close());
      right.appendChild(close);
      head.appendChild(right);
      panel.appendChild(head);

      this.btns = [];
      this._rows().forEach((row) => {
        const r = el('div', 'dm-row');
        r.appendChild(el('div', 'dm-label', row.label));
        const wrap = el('div', 'dm-btns');
        row.buttons.forEach((def) => {
          const b = el('button', 'dm-btn');
          b.type = 'button';
          b.addEventListener('click', () => { this._markUsed(); def.run(); this.refresh(); });
          wrap.appendChild(b);
          this.btns.push({ el: b, def });
        });
        r.appendChild(wrap);
        panel.appendChild(r);
      });

      panel.appendChild(el('div', 'dm-foot', '[SHIFT+9] Fechar  |  Tab/Enter tambem funcionam'));
      document.body.appendChild(ov);
      this.overlay = ov;
    }

    refresh() {
      if (!this.isOpen) return;
      this.btns.forEach((b) => {
        b.el.textContent = b.def.text();
        b.el.classList.toggle('on', !!(b.def.on && b.def.on()));
      });
    }
  }

  DevMenu.ENABLED = true; // false = desliga o menu (use antes de lancar o jogo)
  global.DevMenu = DevMenu;
  if (typeof module !== 'undefined' && module.exports) module.exports = DevMenu;
})(typeof window !== 'undefined' ? window : globalThis);