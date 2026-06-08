class PreloadScene extends Phaser.Scene {
    constructor() {
        super({ key: 'PreloadScene' });
    }

    preload() {
        // 1. Oculta o iframe da HUD durante o carregamento
        const hudElement = document.getElementById('hud-container') || 
                        document.getElementById('hud') || 
                        document.querySelector('[class*="hud"]') || 
                        document.querySelector('div[style*="position: absolute"]');
        
        if (hudElement) {
            hudElement.style.display = 'none';
        } else {
            document.querySelectorAll('body > div').forEach(div => {
                if (!div.querySelector('canvas') && div.id !== 'phaser-game') {
                    div.style.display = 'none';
                }
            });
        }

        const largura = this.cameras.main.width;
        const altura = this.cameras.main.height;

        // Carrega a logo imediatamente
        this.load.image('logo_loading', '../assets/sprites/menu.png/logo.png');
        
        this.load.on('filecomplete-image-logo_loading', () => {
            let logoImg = this.add.image(largura / 2, altura / 2 - 120, 'logo_loading');
            logoImg.setOrigin(0.5, 0.5);
            logoImg.setScale(0.5);
            this.load.on('complete', () => { logoImg.destroy(); });
        });

        // Seu texto personalizado
        let textoLoading = this.make.text({
            x: largura / 2,
            y: altura / 2 - 35,
            text: 'pipi voando...',
            style: {
                font: '16px "Courier New", monospace',
                fill: '#ffcc00', 
                fontStyle: 'bold'
            }
        });
        textoLoading.setOrigin(0.5, 0.5);

        this.tweens.add({
            targets: textoLoading,
            alpha: 0.2,
            duration: 800,
            yoyo: true,
            loop: -1
        });

        let textoPorcentagem = this.make.text({
            x: largura / 2,
            y: altura / 2 + 35,
            text: 'Pronto para iniciar... 0%',
            style: {
                font: '14px "Courier New", monospace',
                fill: '#8892b0'
            }
        });
        textoPorcentagem.setOrigin(0.5, 0.5);

        let contornoBarra = this.add.graphics();
        let preenchimentoBarra = this.add.graphics();
        
        contornoBarra.fillStyle(0x0d0f14, 0.9);
        contornoBarra.fillRect(largura / 2 - 200, altura / 2 - 5, 400, 16);
        
        contornoBarra.lineStyle(2, 0x2d3748, 1);
        contornoBarra.strokeRect(largura / 2 - 200, altura / 2 - 5, 400, 16);

        this.load.on('progress', (value) => {
            textoPorcentagem.setText(`Pronto para iniciar... ${Math.floor(value * 100)}%`);
            preenchimentoBarra.clear();
            preenchimentoBarra.fillStyle(0xffcc00, 1); // Barra amarela
            preenchimentoBarra.fillRect(largura / 2 - 198, altura / 2 - 3, 396 * value, 12);
        });

        this.load.on('complete', () => {
            textoLoading.destroy();
            textoPorcentagem.destroy();
            contornoBarra.destroy();
            preenchimentoBarra.destroy();
        });

        // Seus Ativos
        this.load.image('aguabenta', '../assets/aguabenta.png.png'); 
        this.load.image('agua_benta_ui', '../assets/sprites/agua_benta.png');
        this.load.image('cruz', '../assets/sprites/cruz.png');
    }

    create() {
        this.scene.start('GameScene');
    }
}