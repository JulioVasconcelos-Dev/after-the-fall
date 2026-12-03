/**
 * VictoryScreen.js - Tela de vitória COOP (Phaser 3).
 *
 * REGRAS (igual a Shop.js):
 *  - Todo o layout vive num espaco LOGICO fixo (900 x 600). Nada usa screenW/screenH.
 *  - computeLayout() devolve TODOS os retangulos. Desenho e mouse usam so eles.
 *  - A tela inteira fica dentro de UM container que recebe scale + centralizacao.
 *
 * USO (na sua scene):
 *   this.victory = new VictoryScreen(this, {
 *     tempoTotal: 123456,        // ms
 *     temposOndas: [30000, 45000, 50000, 55000, 90000], // ms por onda (1 a 5)
 *     novoRecorde: true,
 *     cheatsUsados: false,
 *     almasTotais: 1500,
 *     melhorOnda: 5,
 *     onReplay: () => { ...reiniciar coop... },
 *     onMenu: () => { ...voltar ao menu... }
 *   });
 *   this.victory.open();
 */
(function (global) {
  'use strict';

  // ============================================================
  // CONSTANTES DE LAYOUT (espaço lógico fixo: 900 x 600)
  // ============================================================
  const L = {
    W: 900, PAD: 24, HEADER_H: 64, GAP: 14,
    LIST_ITEM_H: 36, LIST_GAP: 8, LIST_W: 300, COL_GAP: 28,
    BTN_H: 52, BTN_GAP: 16, FOOTER_H: 40,
  };
  const COL = { 
    gold: 0xc9a24a, 
    goldDark: 0x9a7a32,
    bg: 0x0d0b0a, 
    card: 0x16120f, 
    cardSel: 0x1f1913,
    line: 0x2a2218, 
    ok: 0x4caf50, 
    bad: 0xc0392b, 
    off: 0x555555,
    red: 0xcc3333,
    white: 0xf5efe8,
    gray: 0xaaaaaa,
  };
  const SERIF = 'Georgia, "Times New Roman", serif';
  const MONO = '"Courier New", monospace';
  const css = (n) => '#' + n.toString(16).padStart(6, '0');

  // ---------- UNICA fonte de posicoes ----------
  function computeLayout() {
    const innerW = L.W - L.PAD * 2;
    
    // Header: título VITÓRIA + tempo total
    const header = { x: L.PAD, y: L.PAD, w: innerW, h: L.HEADER_H };
    
    // Lista de tempos (esquerda) + detalhes (direita)
    const numWaves = 5;
    const listH = numWaves * L.LIST_ITEM_H + (numWaves - 1) * L.LIST_GAP;
    const list = { x: L.PAD, y: header.y + header.h + L.GAP, w: L.LIST_W, h: listH };
    const listItems = [];
    for (let i = 0; i < numWaves; i++) {
      listItems.push({ 
        x: list.x, 
        y: list.y + i * (L.LIST_ITEM_H + L.LIST_GAP), 
        w: L.LIST_W, 
        h: L.LIST_ITEM_H 
      });
    }
    
    const details = { 
      x: list.x + list.w + L.COL_GAP, 
      y: list.y,
      w: innerW - L.LIST_W - L.COL_GAP, 
      h: listH 
    };
    
    // Botões na parte inferior
    const btnTotalW = innerW * 0.6;
    const btnW = (btnTotalW - L.BTN_GAP) / 2;
    const btnY = list.y + listH + L.GAP * 2;
    const btns = {
      replay: { x: (L.W - btnTotalW) / 2, y: btnY, w: btnW, h: L.BTN_H },
      menu: { x: (L.W - btnTotalW) / 2 + btnW + L.BTN_GAP, y: btnY, w: btnW, h: L.BTN_H }
    };
    
    // Footer: info de recorde
    const footer = { x: L.PAD, y: btnY + L.BTN_H + L.GAP, w: innerW, h: L.FOOTER_H };
    
    const panel = { x: 0, y: 0, w: L.W, h: footer.y + footer.h + L.PAD };
    return { panel, header, list, listItems, details, btns, footer };
  }

  // ---------- Helpers de formatação ----------
  function formatTime(ms) {
    if (ms === undefined || ms === null) return '--:--.--';
    const total = Math.max(0, Math.floor(ms));
    const minutos = Math.floor(total / 60000);
    const segundos = Math.floor((total % 60000) / 1000);
    const centesimos = Math.floor((total % 1000) / 10);
    return `${minutos.toString().padStart(2, '0')}:${segundos.toString().padStart(2, '0')}.${centesimos.toString().padStart(2, '0')}`;
  }

  function formatTimeSimple(ms) {
    if (ms === undefined || ms === null) return '--:--';
    const total = Math.max(0, Math.floor(ms));
    const minutos = Math.floor(total / 60000);
    const segundos = Math.floor((total % 60000) / 1000);
    return `${minutos}:${segundos.toString().padStart(2, '0')}`;
  }

  class VictoryScreen {
    constructor(scene, cfg) {
      this.scene = scene;
      this.cfg = cfg;
      this.tempoTotal = cfg.tempoTotal || 0;
      this.temposOndas = cfg.temposOndas || [0, 0, 0, 0, 0];
      this.novoRecorde = !!cfg.novoRecorde;
      this.cheatsUsados = !!cfg.cheatsUsados;
      this.almasTotais = cfg.almasTotais || 0;
      this.melhorOnda = cfg.melhorOnda || 0;
      this.onReplay = cfg.onReplay || (() => {});
      this.onMenu = cfg.onMenu || (() => {});
      this.isOpen = false;
      this.keys = [];
      this.ui = [];
      this.lay = null;
      this.hoverBtn = null;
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

    // ---------- Build UI ----------
    _build() {
      const s = this.scene;
      const cam = s.cameras.main;
      const cw = cam.width, ch = cam.height;

      // Layout lógico + scale uniforme
      this.lay = computeLayout();
      const panel = this.lay.panel;
      const scale = Math.min(0.95 * cw / panel.w, 0.95 * ch / panel.h);
      const panelW = panel.w * scale;
      const panelH = panel.h * scale;

      // Overlay escuro full-screen
      this.overlay = s.add.rectangle(cw / 2, ch / 2, cw, ch, COL.bg, 0.85)
        .setDepth(2000).setScrollFactor(0);

      // Container principal centralizado
      this.root = s.add.container(cw / 2, ch / 2)
        .setScale(scale).setDepth(2001);

      // Painel base (fundo)
      const bg = s.add.graphics();
      bg.fillStyle(COL.bg, 1);
      bg.fillRoundedRect(-panel.w/2, -panel.h/2, panel.w, panel.h, 12);
      bg.lineStyle(2, COL.gold, 1);
      bg.strokeRoundedRect(-panel.w/2, -panel.h/2, panel.w, panel.h, 12);
      // Detalhes dourados nos cantos
      const cornerSize = 30;
      const cx = panel.w / 2, cy = panel.h / 2;
      bg.lineStyle(3, COL.gold, 1);
      // TL
      bg.beginPath(); bg.moveTo(-cx + 12, -cy + 12 + cornerSize); bg.lineTo(-cx + 12, -cy + 12); bg.lineTo(-cx + 12 + cornerSize, -cy + 12); bg.strokePath();
      // TR
      bg.beginPath(); bg.moveTo(cx - 12 - cornerSize, -cy + 12); bg.lineTo(cx - 12, -cy + 12); bg.lineTo(cx - 12, -cy + 12 + cornerSize); bg.strokePath();
      // BL
      bg.beginPath(); bg.moveTo(-cx + 12, cy - 12 - cornerSize); bg.lineTo(-cx + 12, cy - 12); bg.lineTo(-cx + 12 + cornerSize, cy - 12); bg.strokePath();
      // BR
      bg.beginPath(); bg.moveTo(cx - 12 - cornerSize, cy - 12); bg.lineTo(cx - 12, cy - 12); bg.lineTo(cx - 12, cy - 12 - cornerSize); bg.strokePath();
      this.root.add(bg);

      // === HEADER ===
      const hdr = this.lay.header;
      // Título VITÓRIA
      this._t(this.root, hdr.x - panel.w/2, hdr.y - panel.h/2, 'VITÓRIA', 36, css(COL.gold), SERIF, [0.5, 0]);
      
      // Tempo total em destaque
      const tempoStr = formatTime(this.tempoTotal);
      this.tempoTotalText = this._t(this.root, hdr.x - panel.w/2, hdr.y - panel.h/2 + 40, tempoStr, 48, css(COL.white), MONO, [0.5, 0]);
      
      // Badge NOVO RECORDE ou CHEATS USADOS
      if (this.novoRecorde) {
        this._t(this.root, hdr.x - panel.w/2 + 400, hdr.y - panel.h/2 + 10, '⭐ NOVO RECORDE! ⭐', 18, css(COL.ok), SERIF, [0.5, 0]);
      } else if (this.cheatsUsados) {
        this._t(this.root, hdr.x - panel.w/2 + 400, hdr.y - panel.h/2 + 10, '⚠ CHEATS USADOS — RECORDE NÃO SALVO', 16, css(COL.red), SERIF, [0.5, 0]);
      }

      // === LISTA DE ONDAS (esquerda) ===
      this._t(this.root, this.lay.list.x - panel.w/2, this.lay.list.y - panel.h/2 - 24, 'TEMPOS POR ONDA', 16, css(COL.gold), SERIF, [0, 0]);
      
      this.listItemTexts = [];
      for (let i = 0; i < 5; i++) {
        const item = this.lay.listItems[i];
        const ondaNum = i + 1;
        const tempo = this.temposOndas[i];
        const label = ondaNum === 5 ? 'Onda 5 (BOSS)' : `Onda ${ondaNum}`;
        const tempoStr = formatTimeSimple(tempo);
        
        // Fundo do item
        const itemBg = s.add.graphics();
        itemBg.fillStyle(i % 2 === 0 ? COL.card : COL.cardSel, 1);
        itemBg.fillRect(item.x - panel.w/2, item.y - panel.h/2, item.w, item.h);
        this.root.add(itemBg);
        
        // Label
        this._t(this.root, item.x - panel.w/2 + 12, item.y - panel.h/2 + item.h/2, label, 16, css(COL.white), SERIF, [0, 0.5]);
        // Tempo
        this._t(this.root, item.x - panel.w/2 + item.w - 12, item.y - panel.h/2 + item.h/2, tempoStr, 16, css(COL.gold), MONO, [1, 0.5]);
      }

      // === DETALHES (direita) ===
      const det = this.lay.details;
      this._t(this.root, det.x - panel.w/2, det.y - panel.h/2 - 24, 'ESTATÍSTICAS', 16, css(COL.gold), SERIF, [0, 0]);
      
      let dy = 0;
      const stats = [
        { label: 'Almas totais', value: this.almasTotais.toLocaleString() },
        { label: 'Melhor onda', value: this.melhorOnda },
        { label: 'Tempo total', value: formatTime(this.tempoTotal) },
      ];
      stats.forEach((stat, i) => {
        this._t(this.root, det.x - panel.w/2, det.y - panel.h/2 + dy, stat.label, 14, css(COL.gray), SERIF, [0, 0]);
        this._t(this.root, det.x - panel.w/2 + det.w, det.y - panel.h/2 + dy, stat.value, 14, css(COL.white), MONO, [1, 0]);
        dy += 28;
      });
      
      // Melhor tempo salvo
      const tempoRecordeSalvo = Number(localStorage.getItem('atf_coop_tempo_recorde') || '0');
      if (tempoRecordeSalvo > 0) {
        this._t(this.root, det.x - panel.w/2, det.y - panel.h/2 + dy, 'Melhor tempo salvo', 14, css(COL.gray), SERIF, [0, 0]);
        this._t(this.root, det.x - panel.w/2 + det.w, det.y - panel.h/2 + dy, formatTime(tempoRecordeSalvo), 14, css(COL.gold), MONO, [1, 0]);
      }

      // === BOTÕES ===
      this.btnReplay = this._makeButton(this.root, this.lay.btns.replay, 'JOGAR DE NOVO', COL.ok, () => {
        this.close();
        this.onReplay();
      });
      this.btnMenu = this._makeButton(this.root, this.lay.btns.menu, 'VOLTAR AO MENU', COL.gold, () => {
        this.close();
        this.onMenu();
      });

      // === FOOTER ===
      const ftr = this.lay.footer;
      this._t(this.root, ftr.x - panel.w/2, ftr.y - panel.h/2 + ftr.h/2, 
        'Obrigado por jogar After The Fall — Modo Cooperativo', 12, css(COL.gray), SERIF, [0.5, 0.5]);
    }

    // ---------- Helpers ----------
    _t(parent, x, y, str, size, color, family, origin) {
      const o = this.scene.add.text(x, y, str, {
        fontFamily: family || SERIF, fontSize: size + 'px', color: color || '#e8dcc0',
        fontStyle: 'normal', stroke: '#000000', strokeThickness: 2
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

    _makeButton(parent, rect, label, color, callback) {
      const btn = this.scene.add.container(rect.x - this.lay.panel.w/2, rect.y - this.lay.panel.h/2);
      parent.add(btn);
      
      // Fundo
      const bg = this.scene.add.graphics();
      bg.fillStyle(color, 1);
      bg.fillRoundedRect(0, 0, rect.w, rect.h, 8);
      bg.lineStyle(2, 0x000000, 1);
      bg.strokeRoundedRect(1, 1, rect.w - 2, rect.h - 2, 7);
      btn.add(bg);
      
      // Texto
      const txt = this.scene.add.text(rect.w / 2, rect.h / 2, label, {
        fontFamily: SERIF, fontSize: '20px', color: '#0d0b0a',
        fontStyle: 'bold'
      }).setOrigin(0.5);
      btn.add(txt);
      
      // Hit area
      btn.setSize(rect.w, rect.h);
      btn.setInteractive({ useHandCursor: true });
      
      btn.on('pointerover', () => {
        this.hoverBtn = btn;
        bg.clear();
        bg.fillStyle(this._lightenColor(color, 0.2), 1);
        bg.fillRoundedRect(0, 0, rect.w, rect.h, 8);
        bg.lineStyle(2, 0x000000, 1);
        bg.strokeRoundedRect(1, 1, rect.w - 2, rect.h - 2, 7);
        txt.setColor('#ffffff');
      });
      btn.on('pointerout', () => {
        if (this.hoverBtn === btn) this.hoverBtn = null;
        bg.clear();
        bg.fillStyle(color, 1);
        bg.fillRoundedRect(0, 0, rect.w, rect.h, 8);
        bg.lineStyle(2, 0x000000, 1);
        bg.strokeRoundedRect(1, 1, rect.w - 2, rect.h - 2, 7);
        txt.setColor('#0d0b0a');
      });
      btn.on('pointerdown', () => {
        callback();
      });
      
      return btn;
    }

    _lightenColor(hex, amount) {
      // hex é number como 0x4caf50
      const r = Math.min(255, ((hex >> 16) & 0xff) + Math.round(255 * amount));
      const g = Math.min(255, ((hex >> 8) & 0xff) + Math.round(255 * amount));
      const b = Math.min(255, (hex & 0xff) + Math.round(255 * amount));
      return (r << 16) | (g << 8) | b;
    }

    _bindKeys() {
      const kb = this.scene.input.keyboard;
      // ESC fecha
      const escHandler = (e) => { if (e.key === 'Escape') { e.preventDefault(); this.close(); } };
      this.keys.push(['keydown', escHandler]);
      kb.on('keydown', escHandler);
      
      // Enter/Space no botão focado (padrão: replay)
      const enterHandler = (e) => { 
        if (e.key === 'Enter' || e.key === ' ') { 
          e.preventDefault(); 
          if (this.btnReplay) this.btnReplay.emit('pointerdown'); 
        } 
      };
      this.keys.push(['keydown', enterHandler]);
      kb.on('keydown', enterHandler);
    }

    refresh() {
      // Atualiza textos dinâmicos se necessário
      if (this.tempoTotalText) {
        this.tempoTotalText.setText(formatTime(this.tempoTotal));
      }
    }
  }

  // Expor globalmente
  global.VictoryScreen = VictoryScreen;
  global.computeLayoutVictory = computeLayout;
  global.formatTime = formatTime;

})(typeof window !== 'undefined' ? window : this);