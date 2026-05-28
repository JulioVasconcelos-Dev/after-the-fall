// ============================================================
// TRANSICAO MANAGER
// Fade reutilizável entre qualquer cena.
// Uso: TransicaoManager.ir(scene, 'NomeDaCena', dados)
// ============================================================
const TransicaoManager = {

    ir(sceneAtual, chaveDestino, dados = {}) {
        // Impede input durante a transição
        sceneAtual.input.enabled = false;

        // Escurece a tela suavemente
        sceneAtual.cameras.main.fadeOut(600, 0, 0, 0);

        sceneAtual.cameras.main.once("camerafadeoutcomplete", () => {
            // Para a cena atual e inicia a destino
            sceneAtual.scene.start(chaveDestino, dados);
        });
    }
};