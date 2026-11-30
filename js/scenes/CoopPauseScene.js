// ============================================================
// COOP PAUSE SCENE — Menu de pausa do modo cooperativo
// ============================================================

class CoopPauseScene extends Phaser.Scene {
    static HUD_TEXT_COLOR = '#ffffff';
    static HUD_TEXT_STROKE = '#ffffff';
    static HUD_TEXT_STROKE_THICKNESS = 0;

    constructor() {
        super({ key: 'CoopPauseScene' });
        this.opcoes = ['continuar', 'reiniciar', 'menu'];
        this.selecionado = 0;
        this.elementosUI = {};
    }
    
    create() {
        const w = this.cameras.main.width;
        const h = this.cameras.main.height;
        
        // Overlay escuro simples
        this.overlay = this.add.rectangle(w / 2, h / 2, w, h, 0x000000, 0).setDepth(100).setScrollFactor(0);
        this.tweens.add({ targets: this.overlay, fillAlpha: 0.75, duration: 300 });

        // Título e texto menores, brancos e sem contorno
        this.titulo = drawTitleText(this, w / 2, h / 2 - 120, 'PAUSADO', estiloTextoCoop({
            fontSize: '32px',
            depth: 101,
            scrollFactor: 0,
            alpha: 0
        }));
        
        this.statsText = drawHUDText(this, w / 2, h / 2 - 60, '', estiloTextoCoop({
            fontSize: '16px',
            align: 'center',
            lineSpacing: 6,
            origin: [0.5, 0.5],
            depth: 101,
            scrollFactor: 0,
            alpha: 0
        }));
        
        this._atualizarStats();
        
        // Opções do menu
        this.opcoesContainer = this.add.container(w/2, h/2 + 20).setDepth(101).setScrollFactor(0);
        this.elementosUI.opcoes = [];
        
        const labels = {
            continuar: 'CONTINUAR',
            reiniciar: 'REINICIAR PARTIDA',
            menu: 'VOLTAR AO MENU PRINCIPAL'
        };
        
        this.opcoes.forEach((opcao, i) => {
            const y = i * 52;
            const bg = this.add.rectangle(0, y, 320, 40, 0xffffff, 0)
                .setInteractive({ useHandCursor: true })
                .setScrollFactor(0);
            const text = drawButtonText(this, 0, y, labels[opcao], estiloTextoCoop({
                fontSize: '18px',
                origin: [0.5, 0.5]
            }));
            
            bg.on('pointerover', () => this._selecionarOpcao(i));
            bg.on('pointerdown', () => this._executarOpcao(opcao));
            
            this.opcoesContainer.add([bg, text]);
            this.elementosUI.opcoes.push({ bg, text, opcao });
        });
        
        // Controles de ajuda
        this.controlesText = drawControlsText(this, w / 2, h - 40,
            'P1: WASD + K/L | P2: SETAS + MOUSE | LOJA: W/S+K ou ↑/↓+ENTER/mouse | ESC volta', estiloTextoCoop({
                fontSize: '10px',
                depth: 101,
                scrollFactor: 0,
                alpha: 0
            }));
        
        // Animação de entrada
        this.tweens.add({
            targets: [this.titulo, this.statsText, ...this.elementosUI.opcoes.flatMap(o => [o.bg, o.text]), this.controlesText],
            alpha: 1,
            duration: 300,
            stagger: 50,
            ease: 'Power2'
        });
        
        // Seleciona primeira opção
        this._selecionarOpcao(0);
        
        this._setupInput();
        if (this.events && this.events.once) this.events.once('shutdown', this.shutdown, this);
    }

    _atualizarStats() {
        if (!this.statsText) return;
        this.statsText.setText([
            `Onda: ${coopEstado.ondaAtual}  |  Inimigos: ${coopEstado.inimigosRestantes}  |  Almas: ${coopEstado.almasTotais}`,
            `P1: ${this._getPlayerStatus(0)}`,
            `P2: ${this._getPlayerStatus(1)}`
        ].join('\n'));
    }
    
    _getPlayerStatus(index) {
        const p = this.scene.get('CoopSurvivalScene')?.coopSystem?.players[index];
        if (!p) return 'N/A';
        const vidas = p.vidasRestantes ?? 3;
        const maxima = p.vidaMaxima ?? 100;
        if (!p.vivo) return `CAÍDO | VIDAS ${vidas}`;
        return `VIDA ${Math.round(p.vida)}/${maxima} | VIDAS ${vidas} | SP ${Math.round(p.stamina)}`;
    }
    
    _setupInput() {
        // Teclado
        this.cursors = this.input.keyboard.addKeys({
            up: Phaser.Input.Keyboard.KeyCodes.UP,
            down: Phaser.Input.Keyboard.KeyCodes.DOWN,
            w: Phaser.Input.Keyboard.KeyCodes.W,
            s: Phaser.Input.Keyboard.KeyCodes.S,
            enter: Phaser.Input.Keyboard.KeyCodes.ENTER,
            esc: Phaser.Input.Keyboard.KeyCodes.ESC
        });
        
        this._tecladoHandler = (event) => {
            if (event.keyCode === Phaser.Input.Keyboard.KeyCodes.UP || event.keyCode === Phaser.Input.Keyboard.KeyCodes.W) {
                this._navegar(-1);
            } else if (event.keyCode === Phaser.Input.Keyboard.KeyCodes.DOWN || event.keyCode === Phaser.Input.Keyboard.KeyCodes.S) {
                this._navegar(1);
            } else if (event.keyCode === Phaser.Input.Keyboard.KeyCodes.ENTER) {
                this._executarOpcao(this.opcoes[this.selecionado]);
            } else if (event.keyCode === Phaser.Input.Keyboard.KeyCodes.ESC) {
                this._continuar();
            }
        };
        this.input.keyboard.on('keydown', this._tecladoHandler);

        if (this.input.gamepad) {
            this._gamepadHandler = (pad, button, value) => {
                if (button.index === 12) this._navegar(-1);
                else if (button.index === 13) this._navegar(1);
                else if (button.index === 0) this._executarOpcao(this.opcoes[this.selecionado]);
                else if (button.index === 1) this._continuar();
            };
            this.input.gamepad.on('down', this._gamepadHandler);
        }
    }
    
    _navegar(dir) {
        this.selecionado = Phaser.Math.Wrap(this.selecionado + dir, 0, this.opcoes.length);
        this._selecionarOpcao(this.selecionado);
    }
    
    _selecionarOpcao(index) {
        this.selecionado = index;
        this.elementosUI.opcoes.forEach((item, i) => {
            const selected = i === index;
            // Contraste leve: sem borda dourada e sem preenchimento colorido
            item.bg.setFillStyle(0xffffff, selected ? 0.08 : 0);
            const cor = CoopPauseScene.HUD_TEXT_COLOR;
            if (item.text.setColor) item.text.setColor(cor);
            else if (item.text.setFill) item.text.setFill(cor);
            if (item.text.setFontStyle) item.text.setFontStyle('normal');
            if (item.text.setStroke) {
                item.text.setStroke(CoopPauseScene.HUD_TEXT_STROKE, CoopPauseScene.HUD_TEXT_STROKE_THICKNESS);
            }
            if (item.text.setAlpha) item.text.setAlpha(selected ? 1 : 0.7);
        });
    }
    
    _executarOpcao(opcao) {
        switch (opcao) {
            case 'continuar': this._continuar(); break;
            case 'reiniciar': this._reiniciar(); break;
            case 'menu': this._menuPrincipal(); break;
        }
    }
    
    _continuar() {
        const jogoScene = this.scene.get('CoopSurvivalScene');
        if (jogoScene) jogoScene.scene.resume();
        this.scene.stop();
    }
    
    _reiniciar() {
        const jogoScene = this.scene.get('CoopSurvivalScene');
        if (jogoScene) {
            jogoScene.scene.resume();
            if (typeof jogoScene._reiniciarPartida === 'function') {
                jogoScene._reiniciarPartida();
            } else {
                jogoScene.scene.restart();
            }
        }
        this.scene.stop();
    }
    
    _menuPrincipal() {
        const jogoScene = this.scene.get('CoopSurvivalScene');
        if (jogoScene) {
            jogoScene.musicaCombate?.stop();
            jogoScene.coopSystem?.destruir();
            jogoScene.scene.stop();
        }
        this.scene.stop();
        window.location.href = 'Pg_inicial.html';
    }
    
    shutdown() {
        if (this._tecladoHandler && this.input.keyboard.off) {
            this.input.keyboard.off('keydown', this._tecladoHandler);
        }
        if (this._gamepadHandler && this.input.gamepad && this.input.gamepad.off) {
            this.input.gamepad.off('down', this._gamepadHandler);
        }
    }
}

window.CoopPauseScene = CoopPauseScene;