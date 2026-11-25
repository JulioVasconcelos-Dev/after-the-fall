// ============================================================
// COOP PAUSE SCENE — Menu de pausa do modo cooperativo
// ============================================================

class CoopPauseScene extends Phaser.Scene {
    constructor() {
        super({ key: 'CoopPauseScene' });
        this.opcoes = ['continuar', 'reiniciar', 'menu'];
        this.selecionado = 0;
        this.elementosUI = {};
    }
    
    create() {
        const w = this.cameras.main.width;
        const h = this.cameras.main.height;
        const jogoScene = this.scene.get('CoopSurvivalScene');
        
        // Overlay escuro
        this.overlay = this.add.rectangle(w/2, h/2, w, h, 0x000000, 0).setDepth(100).setScrollFactor(0);
        this.tweens.add({ targets: this.overlay, fillAlpha: 0.8, duration: 300 });
        
        // Título
        this.titulo = drawTitleText(this, w/2, h/2 - 140, 'PAUSADO', {
            fontSize: '48px',
            fill: '#c89733',
            depth: 101,
            scrollFactor: 0,
            alpha: 0
        });
        
        // Stats atuais
        this.statsText = drawHUDText(this, w/2, h/2 - 60, '', {
            fontSize: '18px',
            align: 'center',
            lineSpacing: 6,
            origin: [0.5, 0.5],
            depth: 101,
            scrollFactor: 0,
            alpha: 0
        });
        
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
            const y = i * 60;
            const bg = this.add.rectangle(0, y, 360, 48, 0x1a1a2e, 0).setStrokeStyle(2, 0x333333).setInteractive({ useHandCursor: true });
            const text = drawButtonText(this, 0, y, labels[opcao], {
                origin: [0.5, 0.5]
            });
            
            bg.on('pointerover', () => this._selecionarOpcao(i));
            bg.on('pointerdown', () => this._executarOpcao(opcao));
            
            this.opcoesContainer.add([bg, text]);
            this.elementosUI.opcoes.push({ bg, text, opcao });
        });
        
        // Controles de ajuda
        this.controlesText = drawControlsText(this, w/2, h - 40, 
            '↑/↓ ou W/S para navegar  |  ENTER para confirmar  |  ESC para voltar', {
                depth: 101,
                scrollFactor: 0,
                alpha: 0
            });
        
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
        
        // Input
        this._setupInput();
        
        // Pausa a cena do jogo
        if (jogoScene) jogoScene.scene.pause();
    }
    
    _atualizarStats() {
        if (!this.statsText) return;
        this.statsText.setText([
            `Onda: ${coopEstado.ondaAtual}  |  Inimigos: ${coopEstado.inimigosRestantes}`,
            `Almas: ${coopEstado.almasTotais}  |  Vida: ${Math.round(coopEstado.vidaCompartilhada)}/${coopEstado.vidaMaximaCompartilhada}`,
            `P1: ${this._getPlayerStatus(0)}  |  P2: ${this._getPlayerStatus(1)}`
        ].join('\n'));
    }
    
    _getPlayerStatus(index) {
        const p = this.scene.get('CoopSurvivalScene')?.coopSystem?.players[index];
        if (!p) return 'N/A';
        if (!p.vivo) return 'CAÍDO';
        return `HP:${Math.round(p.vida)} SP:${Math.round(p.stamina)}`;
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
        
        this.input.keyboard.on('keydown', (event) => {
            if (event.keyCode === Phaser.Input.Keyboard.KeyCodes.UP || event.keyCode === Phaser.Input.Keyboard.KeyCodes.W) {
                this._navegar(-1);
            } else if (event.keyCode === Phaser.Input.Keyboard.KeyCodes.DOWN || event.keyCode === Phaser.Input.Keyboard.KeyCodes.S) {
                this._navegar(1);
            } else if (event.keyCode === Phaser.Input.Keyboard.KeyCodes.ENTER) {
                this._executarOpcao(this.opcoes[this.selecionado]);
            } else if (event.keyCode === Phaser.Input.Keyboard.KeyCodes.ESC) {
                this._continuar();
            }
        });
        
        // Gamepad (qualquer um)
        if (this.input.gamepad) {
            this.input.gamepad.on('down', (pad, button, value) => {
                if (button.index === 12) this._navegar(-1); // D-pad up
                else if (button.index === 13) this._navegar(1); // D-pad down
                else if (button.index === 0) this._executarOpcao(this.opcoes[this.selecionado]); // A
                else if (button.index === 1) this._continuar(); // B
            });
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
            item.bg.setFillStyle(selected ? 0xc89733 : 0x1a1a2e, selected ? 1 : 0);
            item.bg.setStrokeStyle(2, selected ? 0xffdd88 : 0x333333);
            // Texto sempre com stroke preto para legibilidade; selecionado fica dourado, outros branco
            item.text.setFill(selected ? '#c89733' : '#ffffff');
            item.text.setFontStyle('bold');
            item.text.setStroke(CoopPauseScene.HUD_TEXT_STROKE, CoopPauseScene.HUD_TEXT_STROKE_THICKNESS);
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
            jogoScene.scene.restart();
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
        const jogoScene = this.scene.get('CoopSurvivalScene');
        if (jogoScene) jogoScene.scene.resume();
    }
}

window.CoopPauseScene = CoopPauseScene;