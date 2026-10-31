class CutsceneScene extends Phaser.Scene {
    constructor() {
        super({ key: 'CutsceneScene' });
    }

    create() {
        // Define o fundo escuro padrão do seu jogo
        this.cameras.main.setBackgroundColor('#0b0d11');

        // 1. Array com os seus textos da introdução
        this.frases = [
            "Quando a Sétima Trombeta foi ouvida,\nos céus tremeram.",
            "O julgamento desceu sobre a Terra.",
            "Montanhas caíram.",
            "Oceanos se agitaram.",
            "Impérios desapareceram.",
            "Mas o verdadeiro fim ainda não chegou.",
            "Nas profundezas deste mundo moribundo,\no último mal permanece.",
            "Você foi escolhido por Deus para enfrentá-lo.",
            "Que sua alma encontre redenção.",
            "Que na escuridão encontre seu fim.",
            "E que a criação retorne ao princípio."
        ];

        this.indiceAtual = 0;
        this.larguraJogo = this.scale.width;
        this.alturaJogo = this.scale.height;

        // 2. Criar o objeto de texto usando a fonte Georgia que você escolheu
        this.textoCutscene = this.add.text(this.larguraJogo / 2, this.alturaJogo / 2, '', {
            fontFamily: '"Georgia", serif',
            fontSize: '26px',
            fontStyle: 'italic',
            fill: '#8a95a5',
            align: 'center',
            lineSpacing: 12,
            wordWrap: { width: 800 }
        }).setOrigin(0.5);

        // O texto começa completamente invisível para fazermos o efeito de fade-in
        this.textoCutscene.setAlpha(0);

        // 3. Adicionar o botão "Pular" no canto inferior da tela
        this.criarBotaoPular();

        // 4. Iniciar a exibição em cascata das frases
        this.mostrarProximaFrase();
    }

    mostrarProximaFrase() {
        // Se já passou de todas as frases, encerra a cutscene e vai para o jogo
        if (this.indiceAtual >= this.frases.length) {
            this.finalizarCutscene();
            return;
        }

        // Atualiza o texto com a frase atual
        this.textoCutscene.setText(this.frases[this.indiceAtual]);

        // Destaque visual: Deixa as frases de revelação com a cor Amarela/Dourada
        if (this.indiceAtual === 5 || this.indiceAtual === 7) {
            this.textoCutscene.setFill('#cc9944');
        } else {
            this.textoCutscene.setFill('#8a95a5');
        }

        // --- ANIMAÇÃO DE ENTRADA (Fade In) ---
        this.tweens.add({
            targets: this.textoCutscene,
            alpha: 1,
            duration: 1500, // Demora 1.5 segundos para aparecer
            ease: 'Linear',
            onComplete: () => {
                
                // Mantém o texto visível por 2.5 segundos antes de sumir
                this.time.delayedCall(2500, () => {
                    
                    // --- ANIMAÇÃO DE SAÍDA (Fade Out) ---
                    this.tweens.add({
                        targets: this.textoCutscene,
                        alpha: 0,
                        duration: 1200, // Demora 1.2 segundos para sumir
                        ease: 'Linear',
                        onComplete: () => {
                            // Avança para a próxima frase e roda a função novamente
                            this.indiceAtual++;
                            this.mostrarProximaFrase();
                        }
                    });
                });
            }
        });
    }

    criarBotaoPular() {
        // Cria um botão discreto no canto inferior direito
        let btnPular = this.add.text(this.larguraJogo - 40, this.alturaJogo - 40, 'PULAR INTERAÇÃO [ESC]', {
            fontFamily: '"Courier New", monospace',
            fontSize: '14px',
            fill: '#cc994450'
        }).setOrigin(1, 0.5).setInteractive({ useHandCursor: true });

        // Efeito visual de hover no botão pular
        btnPular.on('pointerover', () => btnPular.setFill('#cc9944'));
        btnPular.on('pointerout', () => btnPular.setFill('#cc994450'));
        btnPular.on('pointerdown', () => this.finalizarCutscene());

        // Mapeia a tecla ESC do teclado para também pular a cena
        this.input.keyboard.on('keydown-ESC', () => this.finalizarCutscene());
    }

    finalizarCutscene() {
        // Impede que cliques repetidos tentem iniciar a cena do jogo múltiplas vezes
        if (this.mudandoDeCena) return;
        this.mudandoDeCena = true;

        // Fade out na tela inteira para uma transição profissional para o jogo real
        this.cameras.main.fadeOut(1500, 0, 0, 0);
        this.cameras.main.once('camerafadeoutcomplete', () => {
            // ATENÇÃO: Altere "CenaJogo" para a chave exata da sua primeira fase (a cena da casa)
            this.scene.start("CenaJogo"); 
        });
    }
}