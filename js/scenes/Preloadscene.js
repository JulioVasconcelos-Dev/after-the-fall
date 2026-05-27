class PreloadScene extends Phaser.Scene {
    constructor() {
        super({ key: 'PreloadScene' });
    }

    preload() {
    // 1. CAPTURA O IFRAME DA HUD PELO ID CORRETO DO SEU JOGO.HTML
    const iframeHUD = document.getElementById('hud-jogo');
    if (iframeHUD) {
        iframeHUD.style.display = 'none'; // Esconde o iframe inteiro durante o carregamento!
    }

    // Pega a largura e altura do canvas do jogo
    const largura = this.cameras.main.width;
    const altura = this.cameras.main.height;
    
    // ... restante do seu código do Preloadscene (textos, barras, etc.) ...

        // 1. Criar os textos da tela de carregamento
        let textoLoading = this.make.text({
            x: largura / 2,
            y: altura / 2 - 50,
            text: 'CARREGANDO JOGO...',
            style: {
                font: '18px "Courier New", monospace',
                fill: '#e10606', // Vermelho padrão do After The Fall
                fontStyle: 'bold'
            }
        });
        textoLoading.setOrigin(0.5, 0.5);

        let textoPorcentagem = this.make.text({
            x: largura / 2,
            y: altura / 2 + 35,
            text: '0%',
            style: {
                font: '16px "Courier New", monospace',
                fill: '#e2e8f0'
            }
        });
        textoPorcentagem.setOrigin(0.5, 0.5);

        // 2. Criar os elementos visuais da barra
        let contornoBarra = this.add.graphics();
        let preenchimentoBarra = this.add.graphics();
        
        // Fundo da barra (cinza escuro)
        contornoBarra.fillStyle(0x151a26, 0.8);
        contornoBarra.fillRect(largura / 2 - 160, altura / 2 - 10, 320, 20);
        
        // Borda fina da barra
        contornoBarra.lineStyle(1, 0x202736, 1);
        contornoBarra.strokeRect(largura / 2 - 160, altura / 2 - 10, 320, 20);

        // 3. Ouvir o progresso de carregamento do Phaser
        this.load.on('progress', (value) => {
            textoPorcentagem.setText(Math.floor(value * 100) + '%');
            
            preenchimentoBarra.clear();
            preenchimentoBarra.fillStyle(0xe10606, 1);
            preenchimentoBarra.fillRect(largura / 2 - 157, altura / 2 - 7, 314 * value, 14);
        });

        // Limpar os textos e barras quando terminar de carregar tudo
        this.load.on('complete', () => {
            textoLoading.destroy();
            textoPorcentagem.destroy();
            contornoBarra.destroy();
            preenchimentoBarra.destroy();
        });

        // ============================================================
        // 4. CARREGAMENTOS DO SEU JOGO
        // ============================================================
        this.load.image('aguabenta', '../assets/aguabenta.png.png'); 
        this.load.image('agua_benta_ui', '../assets/sprites/agua_benta.png');
        this.load.image('cruz', '../assets/sprites/cruz.png');
    }

    create() {
        // Quando o loading chega em 100%, inicia a cena do jogo
        this.scene.start('GameScene');
    }
}