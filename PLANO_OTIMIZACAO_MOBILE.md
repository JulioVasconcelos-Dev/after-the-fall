# Plano de otimização mobile — After The Fall

## Objetivo

Deixar o jogo mais leve no celular sem mudar arte, resolução lógica, gameplay, campanha, coop ou PWA.

## Restrições

- Manter `1280x720`, `Phaser.Scale.FIT` e `CENTER_BOTH`.
- Não reduzir sprites, frame rate alvo, efeitos visuais da campanha nem qualidade de áudio.
- Não alterar dano, stamina, loucura, boss, checkpoints, saves nem controles.
- Não remover os guards de tela preta/cores em mobile.
- Toda mudança precisa passar em `npm test` antes de publicar.

## Diagnóstico

Os custos mais prováveis em mobile são:

1. Buscas repetidas no DOM e cruzamentos com o iframe do HUD dentro de `update()`.
2. `addKey()` chamado por frame em `Fase2Scene`/`Fase3Scene`.
3. Redesenho e alocação por frame em névoa, sombras, poeira, trilhas de almas e estático da loucura.
4. Medição de layout (`getBoundingClientRect`) no `POST_RENDER` do `TextoManager`.
5. Áudios grandes carregados fora do fluxo normal (`piano.mp3`, `Sussuro.mp3`, `SomDeTerremoto.mp3`).
6. Texturas de mapa com dimensões altas e preloads repetidos entre cenas.

Os guards já existentes devem permanecer: `LightingSystem` desligado no mobile/Canvas, sem shader de blur na câmera, sem film grain, sem motion blur, vinheta leve e sem `filter: brightness(1)`.

## Priorização

| Prioridade | Ação | Impacto | Risco | Status |
| --- | --- | --- | --- | --- |
| P0 | Cachear o iframe do HUD e invalidar só quando o elemento sai do documento | Remove vários `getElementById` por frame | Baixo | Implementado |
| P0 | Guardar a tecla `L` da Fase 2 no `create` | Remove `addKey` por frame | Baixo | Implementado |
| P0 | Manter `teclaDefesa` com fallback lazy em cenas de teste | Preserva testes isolados sem criar chave por frame | Baixo | Implementado |
| P1 | Reutilizar o array de entidades do coop | Menos alocação por frame | Médio | Planejado |
| P1 | Evitar atualização duplicada de sombras no coop | Menos `setPosition`/`setSize` por frame | Médio | Planejado |
| P1 | Dedup do redraw de névoa com flag de scroll sujo | Menos desenho procedural | Médio | Planejado |
| P1 | Cachear o retângulo do canvas no `TextoManager` | Evita `getBoundingClientRect` por render | Médio | Planejado |
| P2 | Pool de poeira e trilhas de almas | Menos picos de GC ao correr/coletar | Médio | Planejado |
| P2 | Reaproveitar `ImageData` do estático da loucura | Menos alocação no boss final | Médio | Planejado |
| P2 | Uniformizar `textures.exists()` em preloads repetidos | Menos decode em trocas de cena | Médio | Planejado |
| P2 | Avaliar espelho local do Phaser para PWA offline | Remove dependência do CDN | Médio | Planejado, separado |

`Fase3Scene` hoje não está registrada em `config.scene` nem carregada em `html/jogo.html`. Otimizações nela ficam adiadas até uma decisão explícita de reativá-la.

## Implementado nesta rodada

- `obterHudIframe()` centraliza o acesso ao iframe em `js/main.js`.
- `main.js` não chama mais `getElementById("hud-jogo")` fora do cache.
- `Fase2Scene` usa `obterHudIframeFase2()`, com fallback para testes isolados.
- `Fase2Scene` guarda `this.teclaDefesa` no `create` e reaproveita a chave no `update`.
- Novos testes em `tests/integration/mobilePerformance.test.js` cobrem cache, troca de iframe, comandos do HUD, uso do cache na Fase 2 e preservação da resolução/escala.

## Critérios de aceite

- `npm test` com 100% de passagem.
- Nenhuma asserção de resolução, escala, layout mobile, PWA, lighting ou cutscene final pode ser removida para "fazer passar".
- O jogador continua usando os mesmos controles e o pause permanece clicável com a câmera deslocada.
- O HUD continua recebendo vida, stamina e loucura pelo iframe.
- Nenhuma imagem, spritesheet, animação ou áudio é substituído por versão de qualidade menor.

## Validação

1. Rodar `npm test`.
2. Rodar `npm run test:coop`.
3. No celular, abrir `?v=<versão>` e verificar: menu, controles, pause, configurações, inventário, HUD, boss e cutscene final.
4. No DevTools, observar FPS/frame time por 3 a 5 minutos em corrida, combate e boss.
5. Comparar heap antes/depois da corrida contínua para detectar vazamento por sprites/tweens.

## Rollback

Cada item deve entrar em um commit separado. Se um teste de visual, HUD ou input falhar, revertar apenas aquele commit e manter o plano atualizado com o motivo.
