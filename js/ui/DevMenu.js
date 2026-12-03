/**
 * DevMenu.js - Menu de cheats para desenvolvedores (modo COOP)
 *
 * REGRAS (igual a Shop.js):
 *  - Todo layout vive num espaço LÓGICO fixo. Nada usa screenW/screenH direto.
 *  - computeLayout() devolve TODOS os retângulos. Desenho e mouse usam só eles.
 *  - Menu inteiro dentro de UM container com scale + centralização.
 *
 * ATIVAÇÃO:
 *  - Constante DEV_CHEATS_ENABLED no topo (false = desligado total, atalho ignora)
 *  - Atalho: Shift+9 (event.code === 'Digit9' && event.shiftKey)
 *  - ESC ou Shift+9 de novo fecha
 *  - Enquanto aberto: jogo pausado, teclas de jogo (W/S/K/setas/ENTER) não agem
 *
 * CHEATS:
 *  - Almas: +100, +500, +1000, valor exato
 *  - Ir para onda: campo numérico + "Ir", botões "Onda −" / "Onda +"
 *  - God Mode: liga/desliga separado P1/P2
 *  - Matar todos inimigos (morte normal, almas caem)
 *  - Curar equipe (vida cheia P1+P2) + reviver
 *  - Vidas infinitas (toggle)
 *  - Stamina infinita (toggle)
 *  - Upgrades: "Maximizar todos" / "Resetar upgrades"
 *  - Pular onda: termina onda atual e abre loja
 *  - Velocidade jogo: 0.5x, 1x, 2x, 4x
 *  - Mostrar FPS/hitboxes (toggle)
 *
 * VISUAL:
 *  - Estilo da loja (escuro + dourado), ~50% altura tela, centralizado
 *  - Título "DEV — CHEATS" em vermelho
 *  - Cheats ligáveis mostram ON/OFF verde/cinza
 *  - Se qualquer cheat ativo: aviso "CHEATS ATIVOS" no canto
 *
 * SEGURANÇA PROGRESSO:
 *  - Se qualquer cheat usado na partida: não salva recorde/ranking/conquistas
 */

(function (global) {
  'use strict';

  // ============================================================
  // FLAG MESTRA — MUDE PARA false ANTES DE LANÇAR
  // ============================================================
  const DEV_CHEATS_ENABLED = true;

  // ============================================================
  // CONSTANTES DE LAYOUT (espaço lógico fixo: 800 x 550)
  // ============================================================
  const L = {
    W: 800, PAD: 16, HEADER_H: 44, GAP: 10,
    SECTION_H: 38, SECTION_GAP: 6,
    FOOTER_H: 32,
    BTN_W: 120, BTN_H: 28, BTN_GAP: 8,
    INPUT_W: 100, INPUT_H: 28,
    TOGGLE_W: 60, TOGGLE_H: 24,
    COL_GAP: 16,
    LIST_W: 380,
  };
  const COL = {
    gold: 0xc9a24a, bg: 0x0d0b0a, card: 0x16120f, cardSel: 0x1f1913,
    line: 0x2a2218, red: 0xe04040, green: 0x4caf50, gray: 0x555555,
    off: 0x555555, ok: 0x4caf50, bad: 0xc0392b, white: 0xffffff,
    p1: 0xe0b040, p2: 0xe05a5a,
  };
  const SERIF = 'Georgia, "Times New Roman", serif';
  const MONO = '"Courier New", monospace';
  const css = (n) => '#' + n.toString(16).padStart(6, '0');

  // ============================================================
  // ÚNICA FONTE DE POSIÇÕES — computeLayout()
  // ============================================================
  function computeLayout(numSections, maxRowsPerSection) {
    const innerW = L.W - L.PAD * 2;
    const header = { x: L.PAD, y: L.PAD, w: innerW, h: L.HEADER_H };

    // Calcula altura total das seções
    let totalRows = 0;
    let sectionHeights = [];
    for (let i = 0; i < numSections; i++) {
      const rows = maxRowsPerSection[i] || 1;
      sectionHeights.push(rows * L.SECTION_H + (rows - 1) * L.SECTION_GAP);
      totalRows += rows;
    }
    const listH = sectionHeights.reduce((a, b) => a + b, 0) + (numSections - 1) * L.GAP;

    const list = { x: L.PAD, y: header.y + header.h + L.GAP, w: L.LIST_W, h: listH };
    const details = {
      x: list.x + list.w + L.COL_GAP,
      y: list.y,
      w: innerW - L.LIST_W - L.COL_GAP,
      h: listH
    };
    const footer = { x: L.PAD, y: list.y + listH + L.GAP, w: innerW, h: L.FOOTER_H };
    const panel = { x: 0, y: 0, w: L.W, h: footer.y + footer.h + L.PAD };

    // Retângulos por seção (para botões/inputs)
    const sections = [];
    let cy = list.y;
    for (let i = 0; i < numSections; i++) {
      const h = sectionHeights[i];
      sections.push({ x: list.x, y: cy, w: list.w, h: h });
      cy += h + L.GAP;
    }

    return { panel, header, list, sections, details, footer };
  }

  // ============================================================
  // CLASSE DevMenu
  // ============================================================
  class DevMenu {
    constructor(scene, cfg) {
      this.scene = scene;
      this.cfg = cfg; // { getCoopSystem: () => coopSystemInstance }
      this.isOpen = false;
      this.keys = [];
      this.ui = [];
      this.lay = null;
      this.overlay = null;
      this.root = null;

      // Estado dos cheats
      this.cheats = {
        godMode: { p1: false, p2: false },
        infiniteLives: false,
        infiniteStamina: false,
        showFPS: false,
        showHitboxes: false,
        gameSpeed: 1,
        cheatsUsed: false, // flag para bloquear recorde
      };

      // Referência ao aviso "CHEATS ATIVOS" no canto
      this.activeWarning = null;
    }

    // ---------- API pública ----------
    toggle() {
      if (!DEV_CHEATS_ENABLED) return;
      if (this.isOpen) this.close(); else this.open();
    }

    open() {
      if (!DEV_CHEATS_ENABLED) return;
      if (this.isOpen) return;
      this.isOpen = true;

      // Pausa o jogo
      this._pauseGame(true);
      this._build();
      this._bindKeys();
      this.refresh();
    }

    close() {
      if (!this.isOpen) return;
      this.isOpen = false;
      this._pauseGame(false);

      const kb = this.scene.input.keyboard;
      this.keys.forEach(([ev, fn]) => kb.off(ev, fn));
      this.keys = [];

      if (this.overlay && this.overlay.destroy) this.overlay.destroy();
      if (this.root && this.root.destroy) this.root.destroy();
      this.ui = [];
      this.lay = null;
    }

    // Marca que cheat foi usado (bloqueia recorde)
    _markCheatUsed() {
      if (!this.cheats.cheatsUsed) {
        this.cheats.cheatsUsed = true;
        this._showActiveWarning();
        this.refresh(); // atualiza textos ON/OFF
      }
      // Sincroniza com estado global do coop
      const sys = this._getSystem();
      if (sys && typeof window !== 'undefined' && window.coopEstado) {
        window.coopEstado.cheatsUsados = true;
      }
    }

    _showActiveWarning() {
      if (this.activeWarning && this.activeWarning.destroy) {
        this.activeWarning.destroy();
      }
      const s = this.scene;
      this.activeWarning = s.add.text(16, 16, '⚠ CHEATS ATIVOS', {
        fontFamily: MONO, fontSize: '12px', color: css(COL.red),
        stroke: '#000000', strokeThickness: 3
      }).setScrollFactor(0).setDepth(10000);
    }

    _hideActiveWarning() {
      if (this.activeWarning && this.activeWarning.destroy) {
        this.activeWarning.destroy();
        this.activeWarning = null;
      }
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

    _pauseGame(pause) {
      // Pausa física e tempo da scene
      if (this.scene.physics && this.scene.physics.world) {
        this.scene.physics.world.isPaused = pause;
      }
      if (this.scene.time) {
        this.scene.time.timeScale = pause ? 0 : this.cheats.gameSpeed;
      }
    }

    _getSystem() {
      return this.cfg.getCoopSystem ? this.cfg.getCoopSystem() : null;
    }

    // ---------- Construção (uma vez) ----------
    _build() {
      const s = this.scene;
      const sw = s.scale.width, sh = s.scale.height;

      // Seções do menu (ordem importa)
      this.menuSections = [
        { id: 'souls', title: 'ALMAS', rows: 2 },
        { id: 'wave', title: 'ONDA', rows: 3 },
        { id: 'god', title: 'GOD MODE', rows: 2 },
        { id: 'combat', title: 'COMBATE', rows: 2 },
        { id: 'resources', title: 'RECURSOS', rows: 3 },
        { id: 'upgrades', title: 'UPGRADES', rows: 1 },
        { id: 'game', title: 'JOGO', rows: 3 },
      ];
      const numSections = this.menuSections.length;
      const maxRows = this.menuSections.map(s => s.rows);

      const lay = (this.lay = computeLayout(numSections, maxRows));

      // 1) Overlay escuro full-screen
      this.overlay = s.add.rectangle(0, 0, sw, sh, 0x000000, 0.8)
        .setOrigin(0).setScrollFactor(0).setDepth(5999).setInteractive();

      // 2) Container único com scale + centralização (~50% altura tela)
      const scale = Math.min((sw * 0.7) / lay.panel.w, (sh * 0.5) / lay.panel.h, 1);
      this.root = s.add.container((sw - lay.panel.w * scale) / 2, (sh - lay.panel.h * scale) / 2)
        .setScale(scale).setScrollFactor(0).setDepth(6000);
      const root = this.root;

      // 3) Fundo + moldura
      const bg = this._g(root);
      bg.fillStyle(COL.bg, 1).fillRect(0, 0, lay.panel.w, lay.panel.h);
      bg.lineStyle(2, COL.gold, 1).strokeRect(1, 1, lay.panel.w - 2, lay.panel.h - 2);

      // 4) Header
      const h = lay.header;
      const hg = this._g(root);
      hg.fillStyle(0x120f0c, 1).fillRect(h.x, h.y, h.w, h.h);
      hg.lineStyle(1, COL.line, 1).strokeRect(h.x, h.y, h.w, h.h);
      this.titleTxt = this._t(root, h.x + 16, h.y + h.h / 2, 'DEV — CHEATS', 22, css(COL.red), SERIF, [0, 0.5]);
      this._t(root, h.x + h.w - 16, h.y + h.h / 2, '[SHIFT+9] Fechar  [ESC] Fechar', 10, '#8a7a5a', MONO, [1, 0.5]);

      // 5) Seções (lista à esquerda, detalhes à direita)
      this.menuSections.forEach((sec, i) => this._buildSection(sec, i));

      // 6) Detalhes (painel direito) - mostra ajuda contextual
      this._buildDetails();

      // 7) Footer
      const f = lay.footer;
      const fg = this._g(root);
      fg.lineStyle(1, COL.line, 1).lineBetween(f.x, f.y, f.x + f.w, f.y);
      const cy = f.y + f.h / 2 + 2;
      this._t(root, f.x + 10, cy, 'P1: W/S navega  K executa', 11, css(COL.p1), MONO, [0, 0.5]);
      this._t(root, f.x + f.w / 2, cy, 'Mouse: Click  |  Qualquer cheat ativo = sem recorde', 11, '#8a7a5a', MONO, [0.5, 0.5]);
      this._t(root, f.x + f.w - 10, cy, 'ESC fecha', 11, '#8a7a5a', MONO, [1, 0.5]);

      if (DevMenu.DEBUG) this._debug();
    }

    _buildSection(sec, idx) {
      const s = this.scene, r = this.lay.sections[idx];
      const c = s.add.container(r.x, r.y);
      this.root.add(c);

      const u = {};
      u.bg = this._g(c);
      u.bg.fillStyle(COL.card, 1).fillRect(0, 0, r.w, r.h);
      u.bg.lineStyle(1, COL.line, 1).strokeRect(1, 1, r.w - 2, r.h - 2);

      // Título da seção
      u.title = this._t(c, 10, 6, sec.title, 14, css(COL.gold), SERIF);

      // Área de controles (começa após título)
      const ctrlY = 26;
      const ctrlH = r.h - ctrlY - 4;
      u.ctrl = s.add.container(0, ctrlY);
      c.add(u.ctrl);

      this.ui[sec.id] = { container: c, ctrl: u.ctrl, rect: r, bg: u.bg, title: u.title };

      // Zona de hover/click na seção inteira
      const zone = s.add.zone(r.x + r.w / 2, r.y + r.h / 2, r.w, r.h).setInteractive({ useHandCursor: true });
      this.root.add(zone);
      zone.on('pointerover', () => { this._hoverSection(sec.id); });
    }

    _buildDetails() {
      const d = this.lay.details;
      const g = this._g(this.root);
      g.fillStyle(0x120f0c, 1).fillRect(d.x, d.y, d.w, d.h);
      g.lineStyle(1, COL.line, 1).strokeRect(d.x, d.y, d.w, d.h);

      this.dTitle = this._t(this.root, d.x + 16, d.y + 12, 'DETALHES', 16, css(COL.gold), SERIF);
      this.dText = this._t(this.root, d.x + 16, d.y + 40, 'Passe o mouse sobre uma seção', 13, '#b8a888', SERIF);
      this.dText.setWordWrapWidth(d.w - 32);
    }

    _hoverSection(secId) {
      const help = {
        souls: 'Adiciona almas instantaneamente.\nValores: +100, +500, +1000 ou digite exato.',
        wave: 'Pula para onda específica.\nLimpa inimigos atuais e inicia a onda escolhida com HP/escalonamento correto.',
        god: 'Imortalidade por jogador.\nVida não diminui, mas knockback/efeitos visuais ainda ocorrem.',
        combat: 'Matar todos: elimina inimigos na tela (drop normal).\nCurar equipe: vida cheia + revive jogadores caídos.',
        resources: 'Vidas/Stamina infinitas: toggle.\nNão gastam recurso ao usar habilidades.',
        upgrades: 'Maximizar: sobe todos upgrades da loja ao max (gasta almas).\nResetar: zera upgrades, devolve almas gastas.',
        game: 'Pular onda: termina onda agora, abre loja.\nVelocidade: 0.5x / 1x / 2x / 4x (afeta timeScale).\nFPS/Hitboxes: debug visual.',
      };
      this.dTitle.setText(this.menuSections.find(s => s.id === secId)?.title || 'DETALHES');
      this.dText.setText(help[secId] || '—');
    }

    // ---------- Atualização (a cada mudança) ----------
    refresh() {
      if (!this.isOpen) return;
      const sys = this._getSystem();
      if (!sys) return;
      const coop = sys.scene ? sys : null; // coopSystem tem estado em coopEstado
      // coopEstado é global no módulo CoopSurvivalSystem
      // Acessamos via sys.coopEstado se exposto, senão via closure global
      // No CoopSurvivalSystem, coopEstado é variável de módulo (não this.)
      // Vamos acessar via window.coopEstado se exposto, ou passar no cfg
      const estado = (typeof window !== 'undefined' && window.coopEstado) ? window.coopEstado : null;
      // Fallback: tentar pegar do system
      const almas = estado ? estado.almasTotais : (sys._almasCache || 0);
      const onda = estado ? estado.ondaAtual : (sys._ondaCache || 1);

      // Atualiza título com info básica
      this.titleTxt.setText(`DEV — CHEATS  |  ONDA ${onda}  |  ALMAS ${almas}`);

      // Reconstroi controles de cada seção
      this.menuSections.forEach(sec => this._refreshSection(sec.id));
    }

    _refreshSection(secId) {
      const u = this.ui[secId];
      if (!u) return;
      const sys = this._getSystem();
      if (!sys) return;
      const c = u.ctrl;
      // Seguro para testes: removeAll pode não existir no mock
      if (typeof c.removeAll === 'function') {
        c.removeAll(true);
      } else if (c.list && Array.isArray(c.list)) {
        c.list.forEach(child => { if (child && typeof child.destroy === 'function') child.destroy(); });
        c.list = [];
      }

      const r = u.rect;
      const ch = this.cheats;

      switch (secId) {
        case 'souls': this._buildSoulsControls(c, r); break;
        case 'wave': this._buildWaveControls(c, r); break;
        case 'god': this._buildGodControls(c, r); break;
        case 'combat': this._buildCombatControls(c, r); break;
        case 'resources': this._buildResourceControls(c, r); break;
        case 'upgrades': this._buildUpgradeControls(c, r); break;
        case 'game': this._buildGameControls(c, r); break;
      }

      // Destaca seção ativa (hover)
      const isHover = this._hoveredSection === secId;
      u.bg.clear();
      u.bg.fillStyle(isHover ? COL.cardSel : COL.card, 1).fillRect(0, 0, r.w, r.h);
      u.bg.lineStyle(isHover ? 2 : 1, isHover ? COL.gold : COL.line, 1).strokeRect(1, 1, r.w - 2, r.h - 2);
    }

    // ---------- Builders de controles por seção ----------
    _buildSoulsControls(c, r) {
      const btns = [
        { label: '+100', val: 100 },
        { label: '+500', val: 500 },
        { label: '+1000', val: 1000 },
      ];
      let x = 10, y = 4;
      btns.forEach(b => {
        this._makeButton(c, x, y, b.label, L.BTN_W, L.BTN_H, () => this._addSouls(b.val));
        x += L.BTN_W + L.BTN_GAP;
      });
      // Input exato
      const inp = this._makeInput(c, x, y, L.INPUT_W, L.INPUT_H, '0', (val) => this._addSouls(val));
      inp.inputEl.placeholder = 'exato';
      this._t(c, 10, y + L.BTN_H + 8, 'Valor exato:', 11, '#8a7a5a', MONO);
    }

    _buildWaveControls(c, r) {
      const sys = this._getSystem();
      const estado = (typeof window !== 'undefined' && window.coopEstado) ? window.coopEstado : null;
      const ondaAtual = estado ? estado.ondaAtual : 1;
      const maxWave = 999;

      let x = 10, y = 4;
      this._makeButton(c, x, y, 'Onda −', L.BTN_W, L.BTN_H, () => this._setWave(ondaAtual - 1));
      x += L.BTN_W + L.BTN_GAP;
      this._makeButton(c, x, y, 'Onda +', L.BTN_W, L.BTN_H, () => this._setWave(ondaAtual + 1));
      x += L.BTN_W + L.BTN_GAP;

      const inp = this._makeInput(c, x, y, L.INPUT_W, L.INPUT_H, String(ondaAtual), (val) => this._setWave(val));
      inp.inputEl.placeholder = 'nº onda';
      x += L.INPUT_W + L.BTN_GAP;
      this._makeButton(c, x, y, 'Ir', 60, L.BTN_H, () => this._setWave(parseInt(inp.inputEl.value, 10)));
    }

    _buildGodControls(c, r) {
      let y = 4;
      this._makeToggle(c, 10, y, 'P1 God Mode', this.cheats.godMode.p1, (v) => { this.cheats.godMode.p1 = v; this._markCheatUsed(); this.refresh(); });
      y += L.SECTION_H;
      this._makeToggle(c, 10, y, 'P2 God Mode', this.cheats.godMode.p2, (v) => { this.cheats.godMode.p2 = v; this._markCheatUsed(); this.refresh(); });
    }

    _buildCombatControls(c, r) {
      let y = 4;
      this._makeButton(c, 10, y, 'Matar Todos Inimigos', L.BTN_W * 2, L.BTN_H, () => this._killAllEnemies());
      y += L.SECTION_H;
      this._makeButton(c, 10, y, 'Curar Equipe + Reviver', L.BTN_W * 2, L.BTN_H, () => this._healTeam());
    }

    _buildResourceControls(c, r) {
      let y = 4;
      this._makeToggle(c, 10, y, 'Vidas Infinitas', this.cheats.infiniteLives, (v) => { this.cheats.infiniteLives = v; this._markCheatUsed(); this.refresh(); });
      y += L.SECTION_H;
      this._makeToggle(c, 10, y, 'Stamina Infinita', this.cheats.infiniteStamina, (v) => { this.cheats.infiniteStamina = v; this._markCheatUsed(); this.refresh(); });
      y += L.SECTION_H;
      this._makeButton(c, 10, y, 'Recarregar Vidas/Stamina', L.BTN_W * 2, L.BTN_H, () => this._refillResources());
    }

    _buildUpgradeControls(c, r) {
      let y = 4;
      this._makeButton(c, 10, y, 'Maximizar Todos Upgrades', L.BTN_W * 2, L.BTN_H, () => this._maxUpgrades());
      // Botão reset ao lado
      this._makeButton(c, 10 + L.BTN_W * 2 + L.BTN_GAP, y, 'Resetar Upgrades', L.BTN_W * 1.5, L.BTN_H, () => this._resetUpgrades());
    }

    _buildGameControls(c, r) {
      let y = 4;
      this._makeButton(c, 10, y, 'Pular Onda (abre loja)', L.BTN_W * 2, L.BTN_H, () => this._skipWave());
      y += L.SECTION_H;

      // Velocidade do jogo
      this._t(c, 10, y + 6, 'Velocidade:', 11, '#8a7a5a', MONO);
      const speeds = [0.5, 1, 2, 4];
      let x = 110;
      speeds.forEach(sp => {
        this._makeButton(c, x, y, `${sp}x`, 48, L.BTN_H, () => this._setGameSpeed(sp), this.cheats.gameSpeed === sp);
        x += 52;
      });
      y += L.SECTION_H;

      // Debug visual
      this._makeToggle(c, 10, y, 'Mostrar FPS', this.cheats.showFPS, (v) => { this.cheats.showFPS = v; this._toggleFPS(v); });
      y += 22;
      this._makeToggle(c, 10, y, 'Mostrar Hitboxes', this.cheats.showHitboxes, (v) => { this.cheats.showHitboxes = v; this._toggleHitboxes(v); });
    }

    // ---------- UI primitives ----------
    _makeButton(parent, x, y, label, w, h, callback, selected) {
      const s = this.scene;
      const btn = s.add.container(x, y);
      parent.add(btn);

      const g = this._g(btn);
      const bc = selected ? COL.ok : COL.gold;
      g.fillStyle(0x0d0b0a, 1).fillRect(0, 0, w, h);
      g.lineStyle(2, bc, 1).strokeRect(0, 0, w, h);

      const txt = this._t(btn, w / 2, h / 2, label, 11, css(bc), MONO, [0.5, 0.5]);

      const zone = s.add.zone(w / 2, h / 2, w, h).setInteractive({ useHandCursor: true });
      btn.add(zone);
      zone.on('pointerdown', () => { this._markCheatUsed(); callback(); this.refresh(); });
      zone.on('pointerover', () => { g.clear(); g.fillStyle(0x120f0c, 1).fillRect(0, 0, w, h); g.lineStyle(2, COL.gold, 1).strokeRect(0, 0, w, h); txt.setColor(css(COL.gold)); });
      zone.on('pointerout', () => { g.clear(); g.fillStyle(0x0d0b0a, 1).fillRect(0, 0, w, h); g.lineStyle(2, bc, 1).strokeRect(0, 0, w, h); txt.setColor(css(bc)); });
    }

    _makeToggle(parent, x, y, label, state, callback) {
      const s = this.scene;
      const btn = s.add.container(x, y);
      parent.add(btn);

      const w = L.TOGGLE_W, h = L.TOGGLE_H;
      const g = this._g(btn);
      const bc = state ? COL.green : COL.gray;
      g.fillStyle(0x0d0b0a, 1).fillRect(0, 0, w, h);
      g.lineStyle(2, bc, 1).strokeRect(0, 0, w, h);
      // Knob
      const kx = state ? w - 18 : 2;
      g.fillStyle(bc, 1).fillRect(kx, 2, 16, h - 4);

      const txt = this._t(btn, w + 10, h / 2, `${label}  [${state ? 'ON' : 'OFF'}]`, 12, state ? css(COL.green) : css(COL.gray), MONO, [0, 0.5]);

      const zone = s.add.zone((w + 200) / 2, h / 2, w + 200, h).setInteractive({ useHandCursor: true });
      btn.add(zone);
      zone.on('pointerdown', () => { callback(!state); });
      zone.on('pointerover', () => { g.lineStyle(2, COL.gold, 1).strokeRect(0, 0, w, h); });
      zone.on('pointerout', () => { g.clear(); g.fillStyle(0x0d0b0a, 1).fillRect(0, 0, w, h); g.lineStyle(2, bc, 1).strokeRect(0, 0, w, h); g.fillStyle(bc, 1).fillRect(state ? w - 18 : 2, 2, 16, h - 4); });
    }

    _makeInput(parent, x, y, w, h, defaultVal, onEnter) {
      const s = this.scene;
      const inp = s.add.container(x, y);
      parent.add(inp);

      const g = this._g(inp);
      g.fillStyle(0x0d0b0a, 1).fillRect(0, 0, w, h);
      g.lineStyle(2, COL.line, 1).strokeRect(0, 0, w, h);

      // Input DOM overlay (mais confiável que TextEntry do Phaser)
      const inputEl = document.createElement('input');
      inputEl.type = 'number';
      inputEl.value = defaultVal;
      inputEl.style.cssText = `
        position: absolute; left: 0; top: 0; width: ${w}px; height: ${h}px;
        background: transparent; border: none; color: #e8dcc0;
        font-family: ${MONO}; font-size: 12px; outline: none; text-align: center;
        pointer-events: auto;
      `;
      // Posiciona sobre o canvas (se existir - em testes pode não ter)
      let canvas = null;
      let rect = { width: 1280, height: 720, left: 0, top: 0 };
      let scaleX = 1, scaleY = 1;
      if (s.game && s.game.canvas) {
        canvas = s.game.canvas;
        rect = canvas.getBoundingClientRect();
        scaleX = rect.width / s.scale.width;
        scaleY = rect.height / s.scale.height;
      }
      const containerRect = this.root.getBounds();
      const absX = (containerRect.x + this.lay.sections.find(s => s.id === this._hoveredSection)?.x || 0) * this.root.scaleX + x * this.root.scaleX;
      // Simplificado: anexa ao body e posiciona no update
      inputEl.dataset.devMenuInput = '1';
      if (typeof document !== 'undefined' && document.body) {
        document.body.appendChild(inputEl);
      }

      inp.inputEl = inputEl;
      inp._updatePos = () => {
        if (!this.root || !this.root.scene) { inputEl.remove(); return; }
        const r = this.root.getBounds();
        const gx = r.x + x * this.root.scaleX;
        const gy = r.y + y * this.root.scaleY;
        const gw = w * this.root.scaleX;
        const gh = h * this.root.scaleY;
        inputEl.style.left = gx + 'px';
        inputEl.style.top = gy + 'px';
        inputEl.style.width = gw + 'px';
        inputEl.style.height = gh + 'px';
        inputEl.style.transform = `scale(${1 / this.root.scaleX})`;
        inputEl.style.transformOrigin = '0 0';
      };

      inputEl.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          const val = parseInt(inputEl.value, 10);
          if (!isNaN(val)) { this._markCheatUsed(); onEnter(val); this.refresh(); }
          inputEl.blur();
        }
      });

      // Atualiza posição no próximo frame
      s.time.delayedCall(0, () => inp._updatePos());

      return inp;
    }

    // ---------- Ações dos cheats ----------
    _addSouls(amount) {
      const sys = this._getSystem();
      if (!sys) return;
      const estado = (typeof window !== 'undefined' && window.coopEstado) ? window.coopEstado : null;
      if (estado) {
        estado.almasTotais += Math.max(0, Math.floor(amount));
      }
      this.refresh();
    }

    _setWave(targetWave) {
      const sys = this._getSystem();
      if (!sys) return;
      const estado = (typeof window !== 'undefined' && window.coopEstado) ? window.coopEstado : null;
      if (!estado) return;

      const wave = Math.max(1, Math.min(999, Math.floor(targetWave)));
      if (wave === estado.ondaAtual) return;

      // Limpa inimigos atuais
      if (sys.enemyGroup) {
        sys.enemyGroup.getChildren().forEach(e => {
          if (e.active && !e.isDying) {
            // Simula morte normal para drop de almas
            if (sys._matarInimigoNormal) sys._matarInimigoNormal(e);
            else e.destroy();
          }
        });
      }
      sys.spawnQueue = [];
      sys._initialSpawnQueue = [];

      // Atualiza onda - apenas define o número, não inicia automaticamente
      estado.ondaAtual = wave;
      estado.inimigosRestantes = 0;
      estado.inimigosVivos = 0;
      estado.ondaEmAndamento = false;
      estado.ondaPausada = true; // Pausada para o jogador iniciar quando quiser

      this.refresh();
    }

    _killAllEnemies() {
      const sys = this._getSystem();
      if (!sys || !sys.enemyGroup) return;

      sys.enemyGroup.getChildren().forEach(e => {
        if (e.active && !e.isDying) {
          // Morte normal: drop almas, partículas, etc.
          if (typeof sys._aplicarMorteInimigo === 'function') {
            sys._aplicarMorteInimigo(e);
          } else if (typeof sys._matarInimigoNormal === 'function') {
            sys._matarInimigoNormal(e);
          } else {
            // Fallback: destrói e tenta dar almas
            const souls = e.soulsValue || 0;
            const estado = (typeof window !== 'undefined' && window.coopEstado) ? window.coopEstado : null;
            if (estado && souls > 0) estado.almasTotais += souls;
            e.destroy();
          }
        }
      });
      this.refresh();
    }

    _healTeam() {
      const sys = this._getSystem();
      if (!sys || !sys.players) return;
      sys.players.forEach(p => {
        if (!p) return;
        p.vida = p.vidaMaxima;
        p.vivo = true;
        p.revivendo = false;
        if (p.sprite) {
          p.sprite.setVisible(true);
          p.sprite.setActive(true);
          p.sprite.body.enable = true;
        }
        // Reseta stamina também
        p.stamina = p.maxStamina;
      });
      this.refresh();
    }

    _refillResources() {
      const sys = this._getSystem();
      if (!sys || !sys.players) return;
      sys.players.forEach(p => {
        if (!p) return;
        p.vidasRestantes = COOP_CONFIG.vidasPorJogador;
        p.stamina = p.maxStamina;
      });
      this.refresh();
    }

    _maxUpgrades() {
      const sys = this._getSystem();
      if (!sys) return;
      const estado = (typeof window !== 'undefined' && window.coopEstado) ? window.coopEstado : null;
      if (!estado) return;

      const items = COOP_CONFIG.shopItens;
      Object.keys(items).forEach(key => {
        const cfg = items[key];
        const maxLevel = cfg.maxLevel || 10;
        estado.shopNiveis[key] = maxLevel;
      });
      // Aplica bônus imediatamente
      if (typeof sys._aplicarUpgradesLoja === 'function') {
        sys._aplicarUpgradesLoja();
      }
      this.refresh();
    }

    _resetUpgrades() {
      const sys = this._getSystem();
      if (!sys) return;
      const estado = (typeof window !== 'undefined' && window.coopEstado) ? window.coopEstado : null;
      if (!estado) return;

      // Devolve almas gastas (aproximado: soma custos dos níveis atuais)
      let refund = 0;
      Object.entries(estado.shopNiveis).forEach(([key, level]) => {
        const cfg = COOP_CONFIG.shopItens[key];
        if (!cfg) return;
        for (let i = 1; i <= level; i++) {
          refund += Math.round(cfg.baseCost * Math.pow(cfg.costScale, i - 1));
        }
        estado.shopNiveis[key] = 0;
      });
      estado.almasTotais += refund;

      // Remove bônus aplicados
      if (typeof sys._aplicarUpgradesLoja === 'function') {
        sys._aplicarUpgradesLoja();
      }
      this.refresh();
    }

    _skipWave() {
      const sys = this._getSystem();
      if (!sys) return;
      const estado = (typeof window !== 'undefined' && window.coopEstado) ? window.coopEstado : null;
      if (!estado) return;

      // Termina onda atual (dá bônus, abre loja)
      estado.inimigosRestantes = 0;
      estado.inimigosVivos = 0;
      estado.ondaEmAndamento = false;
      estado.ondaPausada = true;

      if (sys.waveTimer) { sys.waveTimer.destroy(); sys.waveTimer = null; }

      // Chama finalização que abre loja
      if (typeof sys._finalizarOnda === 'function') {
        sys._finalizarOnda();
      }
      this.close(); // Fecha dev menu para ver a loja
    }

    _setGameSpeed(speed) {
      this.cheats.gameSpeed = speed;
      this.scene.time.timeScale = speed;
      this.refresh();
    }

    _toggleFPS(enabled) {
      // Phaser já tem debug FPS via this.scene.game.loop.actualFps
      // Podemos mostrar um texto no canto
      if (enabled) {
        if (!this.fpsText) {
          this.fpsText = this.scene.add.text(16, 36, 'FPS: 0', {
            fontFamily: MONO, fontSize: '12px', color: '#00ff00',
            stroke: '#000000', strokeThickness: 3
          }).setScrollFactor(0).setDepth(10000);
          this.fpsTimer = this.scene.time.addEvent({
            delay: 500, loop: true,
            callback: () => { if (this.fpsText) this.fpsText.setText(`FPS: ${Math.round(this.scene.game.loop.actualFps)}`); }
          });
        }
      } else {
        if (this.fpsText) { this.fpsText.destroy(); this.fpsText = null; }
        if (this.fpsTimer) { this.fpsTimer.destroy(); this.fpsTimer = null; }
      }
    }

    _toggleHitboxes(enabled) {
      const sys = this._getSystem();
      if (!sys || !sys.enemyGroup) return;

      sys.enemyGroup.getChildren().forEach(e => {
        if (e.body) {
          if (enabled) {
            e.body.debugShowBody = true;
            e.body.debugShowVelocity = true;
            e.body.debugBodyColor = 0x00ff00;
          } else {
            e.body.debugShowBody = false;
            e.body.debugShowVelocity = false;
          }
        }
      });
      // Jogadores
      if (sys.players) {
        sys.players.forEach(p => {
          if (p && p.sprite && p.sprite.body) {
            p.sprite.body.debugShowBody = enabled;
            p.sprite.body.debugShowVelocity = enabled;
            p.sprite.body.debugBodyColor = 0xff00ff;
          }
        });
      }
    }

    // ---------- Input binding ----------
    _bindKeys() {
      const kb = this.scene.input.keyboard;
      const bind = (ev, fn) => {
        const h = (e) => { if (e && e.repeat) return; fn(); };
        kb.on(ev, h);
        this.keys.push([ev, h]);
      };

      // Navegação (W/S ou UP/DOWN) entre seções
      bind('keydown-W', () => this._navSection(-1));
      bind('keydown-S', () => this._navSection(1));
      bind('keydown-UP', () => this._navSection(-1));
      bind('keydown-DOWN', () => this._navSection(1));

      // Executar ação da seção selecionada (K ou ENTER)
      bind('keydown-K', () => this._activateSection());
      bind('keydown-ENTER', () => this._activateSection());

      // Fechar
      bind('keydown-ESC', () => this.close());
      bind('keydown-SHIFT+9', () => this.close()); // não funciona direto, tratamos no keydown global
      // Nota: Shift+9 é capturado no keydown global do jogo, ver abaixo
    }

    _navSection(dir) {
      const idx = this.menuSections.findIndex(s => s.id === this._hoveredSection);
      const next = (idx + dir + this.menuSections.length) % this.menuSections.length;
      this._hoveredSection = this.menuSections[next].id;
      this._hoverSection(this._hoveredSection);
      this.refresh();
    }

    _activateSection() {
      // Ação padrão: foca primeiro input/botão da seção
      // Para simplificar, o click no botão já faz a ação
      // Aqui poderíamos simular click no primeiro botão
      const sec = this.ui[this._hoveredSection];
      if (sec && sec.ctrl && sec.ctrl.list) {
        const firstBtn = sec.ctrl.list[0];
        if (firstBtn && firstBtn._zone) firstBtn._zone.emit('pointerdown');
      }
    }

    _hoverSection(secId) {
      this._hoveredSection = secId;
      this._hoverSection(secId); // mostra detalhes
      this.refresh();
    }

    // ---------- Debug visual layout ----------
    _debug() {
      const g = this._g(this.root), l = this.lay;
      const box = (r, c) => g.lineStyle(1, c, 1).strokeRect(r.x, r.y, r.w, r.h);
      box(l.header, 0x00ffff);
      box(l.list, 0x00ff00);
      box(l.details, 0xff00ff);
      box(l.footer, 0xffff00);
      l.sections.forEach((r) => box(r, 0xff8800));
    }

    // ---------- Cleanup ----------
    destroy() {
      this.close();
      if (this.fpsText) { this.fpsText.destroy(); this.fpsText = null; }
      if (this.fpsTimer) { this.fpsTimer.destroy(); this.fpsTimer = null; }
      if (this.activeWarning) { this.activeWarning.destroy(); this.activeWarning = null; }
      // Remove inputs DOM órfãos
      document.querySelectorAll('input[data-dev-menu-input="1"]').forEach(el => el.remove());
    }
  }

  DevMenu.DEBUG = false;
  DevMenu.computeLayout = computeLayout;
  DevMenu.DEV_CHEATS_ENABLED = DEV_CHEATS_ENABLED;

  global.DevMenu = DevMenu;
  if (typeof module !== 'undefined' && module.exports) module.exports = DevMenu;
})(typeof window !== 'undefined' ? window : globalThis);