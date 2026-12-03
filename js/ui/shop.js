/**
 * Shop.js - Loja coop (Phaser 3). Escrita do zero.
 *
 * REGRAS:
 *  - Todo o layout vive num espaco LOGICO fixo (1000 x ~648). Nada usa screenW/screenH.
 *  - computeLayout() devolve TODOS os retangulos. Desenho e mouse usam so eles.
 *  - A loja inteira fica dentro de UM container que recebe scale + centralizacao.
 *
 * USO (na sua scene):
 *   this.shop = new Shop(this, {
 *     getTitle: () => `LOJA — ONDA ${this.onda}`,
 *     getSouls: () => this.almas,
 *     buy: (item, playerIdx) => { ...desconta almas, sobe nivel...; return true/false; },
 *     onClose: () => { ...retomar jogo... },
 *     items: [
 *       { id:'hp', name:'VIDA MÁXIMA', desc:'Aumenta a vida máxima de ambos em +20',
 *         color:0xd04a4a, glyph:'♥',
 *         getState: () => ({ label:'NÍVEL', level:this.up.hp, max:10, cost:50,
 *                            now:'+0 HP', next:'+20 HP' }) },
 *       ...
 *     ]
 *   });
 *   this.shop.open();
 */
(function (global) {
  'use strict';

  const L = {
    W: 1000, PAD: 20, HEADER_H: 56, GAP: 12,
    ITEM_H: 92, ITEM_GAP: 8, LIST_W: 600, COL_GAP: 20, FOOTER_H: 36,
  };
  const COL = { gold: 0xc9a24a, bg: 0x0d0b0a, card: 0x16120f, cardSel: 0x1f1913,
                line: 0x2a2218, p1: 0xe0b040, p2: 0xe05a5a,
                ok: 0x4caf50, bad: 0xc0392b, off: 0x555555 };
  const SERIF = 'Georgia, "Times New Roman", serif';
  const MONO = '"Courier New", monospace';
  const css = (n) => '#' + n.toString(16).padStart(6, '0');

  // ---------- UNICA fonte de posicoes ----------
  function computeLayout(n) {
    const innerW = L.W - L.PAD * 2;
    const header = { x: L.PAD, y: L.PAD, w: innerW, h: L.HEADER_H };
    const listH = n * L.ITEM_H + (n - 1) * L.ITEM_GAP;
    const list = { x: L.PAD, y: header.y + header.h + L.GAP, w: L.LIST_W, h: listH };
    const cards = [];
    for (let i = 0; i < n; i++) {
      cards.push({ x: list.x, y: list.y + i * (L.ITEM_H + L.ITEM_GAP), w: L.LIST_W, h: L.ITEM_H });
    }
    const details = { x: list.x + list.w + L.COL_GAP, y: list.y,
                      w: innerW - L.LIST_W - L.COL_GAP, h: listH };
    const footer = { x: L.PAD, y: list.y + listH + L.GAP, w: innerW, h: L.FOOTER_H };
    const panel = { x: 0, y: 0, w: L.W, h: footer.y + footer.h + L.PAD };
    return { panel, header, list, cards, details, footer };
  }

  class Shop {
    constructor(scene, cfg) {
      this.scene = scene;
      this.cfg = cfg;
      this.items = cfg.items;
      this.sel = [0, 0];     // selecao de P1 e P2
      this.focus = 0;        // item mostrado no painel de detalhes
      this.isOpen = false;
      this.keys = [];
      this.ui = [];
    }

    open() {
      if (this.isOpen) return;
      this.isOpen = true;
      this._build();
      this._bindKeys();
      this.refresh();
    }

    close() {
        if (!this.isOpen) return;
        this.isOpen = false;
        const kb = this.scene.input.keyboard;
        this.keys.forEach(([ev, fn]) => kb.off(ev, fn));
        this.keys = [];
        if (this.overlay && this.overlay.destroy) this.overlay.destroy();
        if (this.root && this.root.destroy) this.root.destroy();
        this.ui = [];
        if (this.cfg.onClose) this.cfg.onClose();
}

    // ---------- helpers ----------
    _t(parent, x, y, str, size, color, family, origin) {
      const o = this.scene.add.text(x, y, str, {
        fontFamily: family || SERIF, fontSize: size + 'px', color: color || '#e8dcc0',
        fontStyle: 'normal', stroke: '#ffffff', strokeThickness: 0
      });
      if (origin) o.setOrigin(origin[0], origin[1]);
      parent.add(o);
      return o;
    }

    _g(parent) {
      const g = this.scene.add.graphics();
      parent.add(g);
      return g;
    }

    _fit(txt, str, maxW) {
      txt.setText(str);
      if (txt.width <= maxW) return;
      let s = str;
      while (s.length > 1 && txt.width > maxW) { s = s.slice(0, -1); txt.setText(s + '…'); }
    }

    // ---------- construcao (uma vez) ----------
    _build() {
      const s = this.scene;
      const sw = s.scale.width, sh = s.scale.height;
      const lay = (this.lay = computeLayout(this.items.length));

      // 1) overlay escuro full-screen (fora do container escalado)
      this.overlay = s.add.rectangle(0, 0, sw, sh, 0x000000, 0.85)
        .setOrigin(0).setScrollFactor(0).setDepth(5999).setInteractive();

      // 2) container unico com scale + centralizacao
      const scale = Math.min((sw * 0.6) / lay.panel.w, (sh * 0.58) / lay.panel.h, 1);
      this.root = s.add.container((sw - lay.panel.w * scale) / 2, (sh - lay.panel.h * scale) / 2)
        .setScale(scale).setScrollFactor(0).setDepth(6000);
      const root = this.root;

      // 3) fundo + moldura
      const bg = this._g(root);
      bg.fillStyle(COL.bg, 1).fillRect(0, 0, lay.panel.w, lay.panel.h);
      bg.lineStyle(2, COL.gold, 1).strokeRect(1, 1, lay.panel.w - 2, lay.panel.h - 2);

      // 4) header
      const h = lay.header;
      const hg = this._g(root);
      hg.fillStyle(0x120f0c, 1).fillRect(h.x, h.y, h.w, h.h);
      hg.lineStyle(1, COL.line, 1).strokeRect(h.x, h.y, h.w, h.h);
      this.titleTxt = this._t(root, h.x + 16, h.y + h.h / 2, '', 26, '#e8dcc0', SERIF, [0, 0.5]);
      this._t(root, h.x + h.w - 16, h.y + h.h / 2 + 12, 'ALMAS', 10, '#8a7a5a', MONO, [1, 0.5]);
      this.soulTxt = this._t(root, h.x + h.w - 80, h.y + h.h / 2 - 2, '0', 26, '#e8dcc0', SERIF, [1, 0.5]);
      this._t(root, h.x + h.w - 66, h.y + h.h / 2 - 2, '◆', 20, '#c9c9c9', SERIF, [0.5, 0.5]);

      // 5) cards
      this.items.forEach((it, i) => this._buildCard(it, i));

      // 6) detalhes
      this._buildDetails();

      // 7) footer
      const f = lay.footer;
      const fg = this._g(root);
      fg.lineStyle(1, COL.line, 1).lineBetween(f.x, f.y, f.x + f.w, f.y);
      const cy = f.y + f.h / 2 + 2;
      this._t(root, f.x + 10, cy, 'P1: [W/S] Sel  [K] Comprar', 12, css(COL.p1), MONO, [0, 0.5]);
      this._t(root, f.x + f.w / 2, cy, 'P2: [↑/↓] Sel  [ENTER] Comprar', 12, css(COL.p2), MONO, [0.5, 0.5]);
      this._t(root, f.x + f.w - 10, cy, '[MOUSE] Click   [ESC] Fechar', 12, '#8a7a5a', MONO, [1, 0.5]);

      if (Shop.DEBUG) this._debug();
    }

    _buildCard(it, i) {
      const s = this.scene, r = this.lay.cards[i];
      const c = s.add.container(r.x, r.y);
      this.root.add(c);

      const u = {};
      u.bg = this._g(c);

      // marcadores de selecao (P1 em cima, P2 embaixo)
      u.m1 = this._t(c, 8, r.h / 2 - 10, '▶', 14, css(COL.p1), SERIF, [0, 0.5]);
      u.m2 = this._t(c, 8, r.h / 2 + 10, '▶', 14, css(COL.p2), SERIF, [0, 0.5]);

      // icone circular (52px) - igual pra todos
      const ic = this._g(c);
      ic.lineStyle(2, it.color, 1).strokeCircle(54, r.h / 2, 26);
      this._t(c, 54, r.h / 2, it.glyph, 24, css(it.color), SERIF, [0.5, 0.5]);

      this._t(c, 96, 12, it.name, 18, '#e8dcc0', SERIF);
      u.desc = this._t(c, 96, 38, '', 13, '#b8a888', SERIF);
      this._fit(u.desc, it.desc, 384);

      u.bar = this._g(c);
      u.lvl = this._t(c, 96 + 247 + 10, 66, '', 11, '#8a7a5a', MONO, [0, 0.5]);

      u.price = this._g(c);
      u.priceTxt = this._t(c, r.w - 12 - 48, r.h / 2, '', 18, '#e8dcc0', SERIF, [0.5, 0.5]);

      this.ui[i] = u;

      // zona de clique (usa o retangulo do layout)
      const z = this.scene.add.zone(r.x + r.w / 2, r.y + r.h / 2, r.w, r.h).setInteractive({ useHandCursor: true });
      this.root.add(z);
      z.on('pointerover', () => { this.sel[0] = i; this.focus = i; this.refresh(); });
      z.on('pointerdown', () => { this.sel[0] = i; this.focus = i; this._buy(0); });
    }

    _buildDetails() {
      const d = this.lay.details;
      const g = this._g(this.root);
      g.fillStyle(0x120f0c, 1).fillRect(d.x, d.y, d.w, d.h);
      g.lineStyle(1, COL.line, 1).strokeRect(d.x, d.y, d.w, d.h);

      const x0 = d.x + 20;
      this.dIc = this._g(this.root);
      this.dGlyph = this._t(this.root, x0 + 44, d.y + 64, '', 44, '#fff', SERIF, [0.5, 0.5]);
      this.dName = this._t(this.root, x0, d.y + 126, '', 22, '#e8dcc0', SERIF);
      this.dDesc = this._t(this.root, x0, d.y + 160, '', 14, '#b8a888', SERIF);
      this.dDesc.setWordWrapWidth(d.w - 40);
      this.dInfo = this._t(this.root, x0, d.y + 235, '', 15, '#e8dcc0', SERIF);
      this.dInfo.setLineSpacing(6);
      this.dState = this._t(this.root, x0, d.y + d.h - 32, '', 13, '#fff', MONO);
    }

    // ---------- atualizacao (a cada mudanca) ----------
    refresh() {
      if (!this.isOpen) return;
      const souls = this.cfg.getSouls();
      this.soulTxt.setText(String(souls));
      this.titleTxt.setText(this.cfg.getTitle());

      this.items.forEach((it, i) => {
        const st = it.getState(), u = this.ui[i], r = this.lay.cards[i];
        const maxed = st.level >= st.max;
        const can = !maxed && souls >= st.cost;
        const selected = this.sel[0] === i || this.sel[1] === i;

        u.bg.clear();
        u.bg.fillStyle(selected ? COL.cardSel : COL.card, 1).fillRect(0, 0, r.w, r.h);
        u.bg.lineStyle(selected ? 2 : 1, selected ? it.color : COL.line, 1)
          .strokeRect(1, 1, r.w - 2, r.h - 2);
        u.m1.setVisible(this.sel[0] === i);
        u.m2.setVisible(this.sel[1] === i);

        // barra de nivel: 1 segmento por nivel
        u.bar.clear();
        const total = 247, gap = 3;
        const segW = (total - (st.max - 1) * gap) / st.max;
        for (let n = 0; n < st.max; n++) {
          u.bar.fillStyle(n < st.level ? it.color : 0x241d16, 1)
            .fillRect(96 + n * (segW + gap), 62, segW, 8);
        }
        u.lvl.setText(`${st.label} ${st.level}/${st.max}`);

        // botao de preco: 96x40, cor so muda por estado
        const bx = r.w - 12 - 96, by = (r.h - 40) / 2;
        const bc = maxed ? COL.off : can ? COL.ok : COL.bad;
        u.price.clear();
        u.price.fillStyle(0x0d0b0a, 1).fillRect(bx, by, 96, 40);
        u.price.lineStyle(2, bc, 1).strokeRect(bx, by, 96, 40);
        u.priceTxt.setText(maxed ? 'MÁX' : `${st.cost} ◆`).setColor(css(bc));
      });

      this._refreshDetails(souls);
    }

    _refreshDetails(souls) {
      const it = this.items[this.focus], st = it.getState();
      const maxed = st.level >= st.max, can = !maxed && souls >= st.cost;

      const d = this.lay.details, x0 = d.x + 20;
      this.dIc.clear();
      this.dIc.lineStyle(3, it.color, 1).strokeCircle(x0 + 44, d.y + 64, 44);
      this.dGlyph.setText(it.glyph).setColor(css(it.color));
      this.dName.setText(it.name).setColor(css(it.color));
      this.dDesc.setText(it.desc);
      this.dInfo.setText(
        `${st.label}: ${st.level} → ${Math.min(st.level + 1, st.max)}\n` +
        `Bônus atual: ${st.now}\n` +
        `Próximo: ${maxed ? '—' : st.next}\n` +
        `Custo: ${maxed ? '—' : st.cost + ' ◆'}`
      );
      this.dState
        .setText(maxed ? 'NÍVEL MÁXIMO' : can ? '✓ PODE COMPRAR' : '✗ ALMAS INSUFICIENTES')
        .setColor(css(maxed ? COL.off : can ? COL.ok : COL.bad));
    }

    // ---------- input ----------
    _bindKeys() {
        const kb = this.scene.input.keyboard;
        const bind = (ev, fn) => {
            const h = (e) => { if (e && e.repeat) return; fn(); };
            kb.on(ev, h);
            this.keys.push([ev, h]);
        };
        bind('keydown-W', () => this._move(0, -1));
        bind('keydown-S', () => this._move(0, 1));
        bind('keydown-K', () => this._buy(0));
        bind('keydown-UP', () => this._move(1, -1));
        bind('keydown-DOWN', () => this._move(1, 1));
        bind('keydown-ENTER', () => this._buy(1));
        bind('keydown-ESC', () => this.close());
}

    _move(p, dir) {
      const n = this.items.length;
      this.sel[p] = (this.sel[p] + dir + n) % n;
      this.focus = this.sel[p];
      this.refresh();
    }

    _buy(p) {
      const it = this.items[this.sel[p]];
      const st = it.getState();
      if (st.level >= st.max || this.cfg.getSouls() < st.cost) { this.refresh(); return; }
      this.cfg.buy(it, p);
      this.focus = this.sel[p];
      this.refresh();
    }

    // ---------- debug ----------
    _debug() {
      const g = this._g(this.root), l = this.lay;
      const box = (r, c) => g.lineStyle(1, c, 1).strokeRect(r.x, r.y, r.w, r.h);
      box(l.header, 0x00ffff); box(l.list, 0x00ff00); box(l.details, 0xff00ff); box(l.footer, 0xffff00);
      l.cards.forEach((r) => box(r, 0xff8800));
    }
  }

  Shop.DEBUG = false; // true = desenha o contorno de cada retangulo do layout
  Shop.computeLayout = computeLayout;
  global.Shop = Shop;
  if (typeof module !== 'undefined' && module.exports) module.exports = Shop;
})(typeof window !== 'undefined' ? window : globalThis);