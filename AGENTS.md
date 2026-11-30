# AFTER THE FALL — Regras do projeto e testes de regressão

## 1. Regra obrigatória de regressão

Toda alteração no projeto deve ser validada com a suíte de regressão antes de ser considerada concluída.

```powershell
npm test
```

Para desenvolvimento com execução contínua:

```powershell
npm run test:watch
```

Regras:

1. Nunca considerar uma tarefa concluída com teste falhando.
2. Toda nova mecânica, correção de bug ou mudança de balanceamento deve vir acompanhada de teste.
3. Se um comportamento existente mudar de propósito, atualize o teste e explique a mudança.
4. Não altere um teste apenas para "fazer passar" sem corrigir o comportamento ou justificar a nova regra.
5. Rode a suíte completa antes de commit, push ou entrega.
6. Testes não devem abrir o jogo real nem depender de Electron; use o harness em `tests/helpers`.
7. A suíte atual usa apenas o test runner nativo do Node.js, sem dependências externas.
8. Antes de qualquer `git commit`, atualize o `README.txt` com as alterações realizadas. Formato:
   - Data no formato `[DD/MM]`
   - Hora no formato `(HH:MM)`
   - Descrição sucinta da alteração
   - Sub-itens com `->` quando necessário
   Exemplo:
   ```
   [01/11]
       (14:30) Correção no sistema de esquiva
           -> Ajuste no tempo de invencibilidade
           -> Knockback do boss balanceado
   ```

Comando direto para um arquivo ou mecânica:

```powershell
node --test tests/systems/saveManager.test.js
node --test tests/gameplay/combateJogador.test.js
node --test tests/integration/estruturaProjeto.test.js
npm run test:coop
```

## 2. Visão geral do projeto

After The Fall é um jogo 2D de plataforma pós-apocalíptico inspirado no apocalipse bíblico. A experiência é curta, atmosférica e narrativa, com foco em isolamento, tensão, decadência e perda gradual de sanidade.

Principais características:

- Engine: Phaser 3, rodando no navegador e empacotado com Electron.
- Tecnologias: HTML, CSS, JavaScript, Python auxiliar e Electron.
- Resolução lógica fixa: 1280x720, com `Phaser.Scale.FIT` e `CENTER_BOTH`.
- Física: Arcade, gravidade Y = 1000.
- Estilo visual: pixel art 32x32, foco em silhueta, contraste e atmosfera.
- Narrativa: ambiental, sem diálogos tradicionais; o protagonista perde sanidade ao longo da jornada.
- Final: referência ao Gênesis, com reinício simbólico do mundo.

Fases planejadas e implementadas:

- Fase 1: cidade destruída, tutorial, baús, orda, checkpoints e início do combate.
- Fase 2: igreja abandonada, loucura mais forte e boss.
- Fase 3: deserto pós-apocalíptico e confronto final.

Bosses e inimigos:

- Alma perdida, Anticristo, Dragão/Satanás.
- Minotauros, fantasmas, mini demônios e anjos caídos.
- Boss atual da Fase 2 com fases, transformação, imunidade, projétil e veneno.

Sistemas importantes:

- Vida de 100 HP, stamina, corrida, pulo duplo, esquiva e defesa.
- Espada “A Palavra de Deus”, água benta, cruz e terço.
- Inventário com slots, descrições, almas e upgrades de arma, vida e stamina.
- Sistema de loucura com eventos em 10%, 30% e 45%, tremor e bloqueios de gameplay.
- Checkpoints, autosave, três slots de save e persistência em `localStorage`.
- Baús com recompensas, almas em orbes, drops de inimigos e reforços.
- Combate com combo de três golpes, hit-stop, contra-ataque, fúria e efeitos visuais.
- HUD em iframe, menu de pausa, configurações, controles, créditos e cutscenes.

## 3. Estrutura do projeto

```text
AfterTheFall/
├── assets/                  sprites, mapas, sons e cutscenes
├── css/                     estilos do menu, jogo e HUD
├── html/                    páginas do menu, jogo, HUD, saves e créditos
├── js/
│   ├── main.js              configuração Phaser e lógica principal da Fase 1
│   ├── entities/
│   │   ├── Enemy.js         inimigos, minotauro, drops e dano
│   │   └── Boss.js          classe Boss, fases, imunidade e transformação
│   ├── scenes/              Fase2Scene, Fase3Scene e cutscenes
│   └── systems/             SaveManager, SettingsManager, InventarioManager,
│                            LoucuraSystem, SoulOrbManager, FXSystem,
│                            TransicaoManager, InteracaoManager, TextoManager,
│                            debug e overlay
├── python/                  ferramentas auxiliares
├── tests/                   suíte de regressão
├── electron.js              janela Electron e IPC de fullscreen
├── package.json             scripts `start`, `build`, `test` e `test:watch`
├── Projeto.txt              documento original de conceito e planejamento
└── README.txt               histórico de desenvolvimento
```

Arquivos carregados por `html/jogo.html`:

- `SettingsManager.js`
- `InventarioManager.js`
- `TransicaoManager.js`
- `InteracaoManager.js`
- `SaveManager.js`
- `Enemy.js`
- `Boss.js`
- `FXSystem.js`
- `SoulOrbManager.js`
- `Fase2Scene.js`
- `inventario.js`
- `debug.js`
- `LoucuraSystem.js`
- `TextoManager.js`
- `main.js`
- `LoucuraOverlay.js`

A ordem acima importa: sistemas e entidades precisam existir antes de `main.js`; overlays entram depois.

## 4. Organização da suíte de testes

```text
tests/
├── helpers/
│   ├── fakeDom.js           DOM, localStorage e canvas falsos
│   ├── fakePhaser.js        Phaser, sprites, cenas, timers e tweens falsos
│   ├── sandbox.js           carrega scripts reais em contexto VM isolado
│   └── gameSandbox.js       carrega `main.js` com dependências mínimas
├── systems/
│   ├── saveManager.test.js
│   ├── settingsManager.test.js
│   ├── inventarioManager.test.js
│   ├── interacaoManager.test.js
│   ├── loucuraSystem.test.js
│   ├── soulOrbManager.test.js
│   ├── fxSystem.test.js
│   └── transicaoManager.test.js
├── gameplay/
│   ├── itensEquipamento.test.js
│   ├── combateJogador.test.js
│   ├── inimigos.test.js
│   ├── boss.test.js
│   ├── progressaoInventario.test.js
│   ├── loadingRespawn.test.js
│   ├── coopSurvival.test.js
│   ├── coopSurvivalScene.test.js
│   └── coopSave.test.js
└── integration/
    ├── estruturaProjeto.test.js
    ├── carregamentoScripts.test.js
    └── assetsReferenciados.test.js
```

Cobertura atual: 410 testes automatizados, separados por mecânica.

Mapa de responsabilidades:

| Área | O que valida |
| --- | --- |
| SaveManager | autosave, slots, checkpoints, baús, inimigos mortos, snapshots e restauração |
| SettingsManager | volume, fullscreen, FPS, persistência e listeners |
| InventarioManager | itens, almas, salvar, carregar e resetar |
| InteracaoManager | registro, remoção, raio de detecção e callback da tecla F |
| LoucuraSystem | tetos, thresholds, eventos, HUD, vozes e gameplay aleatório |
| SoulOrbManager | quantidade de orbes, sobras, limite, coleta e limpeza |
| FXSystem | linhas de sangue, animações, hit, morte e poeira |
| TransicaoManager | fade, bloqueio de input e troca de cena |
| Itens | seleção, ciclo, contagem, coleta, cura e consumo |
| Combate | combo, esquiva, contra-ataque, fúria, dano e morte |
| Inimigos | configuração, hordas, reforços, drops, IA e culling |
| Boss | construtor, dano, imunidade, transformação, freeze e reset |
| COOP | controles dos dois jogadores, combo, spawn, boss por onda, mobs no chão, HUD, loja e saves isolados |
| Progressão | upgrades de arma, vida e stamina, almas e sincronização |
| Loading/Respawn | barra, mensagens, cena ativa, checkpoint e respawn |
| Estrutura | scripts, ordem, assets, HTML, CSS, Electron e configurações |

## 5. Regras básicas de programação

### Estado e persistência

- Não duplique estado de inventário, almas ou vida em várias cenas. Use `InventarioManager`, `SaveManager` e as variáveis globais já existentes.
- Chaves de `localStorage` são contrato público:
  - `atf_autosave`
  - `atf_checkpoint_slot_1`, `2`, `3`
  - `atf_settings`
  - `atf_save`
- Não renomeie chaves nem formato de save sem migração e testes.
- `SaveManager.salvarAuto()` não deve apagar slots.
- `deletarAutosave()` preserva slots; `deletarTudo()` remove autosave e os três slots.
- Checkpoint deve sempre usar `SaveManager.salvarCheckpoint` e `getRespawnPoint`.

### Cenas e Phaser

- Mantenha a resolução lógica em 1280x720 e o modo `FIT`.
- Sempre trate redimensionamento com a resolução lógica, não com `innerWidth`/`innerHeight`.
- Ao adicionar cena, registre-a em `config.scene` e carregue o script em `html/jogo.html` na ordem correta.
- Evite criar e destruir sprites sem necessidade em loops críticos.
- Use `scene.time`, `scene.tweens` e `scene.physics` para respeitar pausa e ciclo do Phaser.
- Não dependa de `isActive()` de forma frágil durante transições; use fallback seguro.
- HUD, pausa e overlays devem usar `setScrollFactor(0)` quando não devem seguir a câmera.

### Combate e física

- Dano de ataque direto passa por `damageEnemy`; boss deve delegar para `bossInstance.takeDamage`.
- Não aplique dano ao jogador fora de `hitPlayer` sem necessidade; ele já trata esquiva, defesa, invencibilidade, HUD, knockback e respawn.
- Respeite as janelas de esquiva, contra-ataque e hit-stop.
- Fúria multiplica dano em 1.5; contra-ataque em 2.5. Alterações exigem atualização de testes.
- Inimigos sem gravidade devem manter `spawnY` e não cair.
- Minotauros e bosses usam `ignoreKnockback` e hit-freeze visual quando definido.

### Itens e inventário

- Espada é permanente e sempre selecionável.
- Água benta e cruz são consumíveis.
- Cruz cura a vida toda e não deve ser consumida com vida cheia.
- Ao remover o último item equipado, volte para espada.
- Drops usam `inventory` e `InventarioManager`; mantenha ambos sincronizados.
- Novos itens exigem entrada em `ITEM_DATA`, `ITEM_IMAGES`, `ITEM_NAMES`, `ITEM_DESCRIPTIONS` e testes.

### Loucura

- Fora do boss final, o teto é 70.
- Boss final pode chegar a 100.
- Thresholds atuais: 10%, 30% e 45%.
- Eventos de threshold não devem repetir.
- Não bloqueie ataque, pulo ou corrida fora dos hooks do `LoucuraSystem`.

### Assets e HTML

- Todo asset carregado em `preload` deve existir no caminho indicado.
- Evite criar referências a scripts que não existem.
- Mantenha o CDN do Phaser e os caminhos relativos de `html/` para `js/`, `css/` e `assets/`.
- Ao renomear assets, atualize `preload`, cenas e testes de estrutura.
- Se um asset for opcional, proteja o uso com `textures.exists()`.

### Estilo de código

- Preserve nomes, strings e identificadores em português quando já existirem.
- Use nomes descritivos e evite siglas novas.
- Prefira funções pequenas e responsabilidade única.
- Não introduza dependências novas sem necessidade e sem atualizar `package.json` e testes.
- Evite `console.log` permanente em código de produção; use `debugLog` quando for depuração do jogo.
- Não use números mágicos em novas mecânicas; crie constantes nomeadas.
- Não exponha segredos, chaves ou dados sensíveis.
- Mantenha o padrão de salvamento e carregamento antes de alterar lógica de cena.

## 6. Como adicionar testes

1. Escolha a pasta pela mecânica:
   - sistema isolado: `tests/systems`
   - regra de jogo: `tests/gameplay`
   - arquivos, HTML, Electron ou integração: `tests/integration`
2. Use `createSandbox()` para scripts de sistema.
3. Use `createGameSandbox()` para funções de `main.js`.
4. Use `createFakeScene`, `createFakeSprite` e `createFakeTimer` para não abrir Phaser real.
5. Prefira testar comportamento observável a detalhes internos.
6. Sempre teste caminho feliz, limite e erro quando fizer sentido.
7. Rode `npm test` no final.

## 7. Cuidados conhecidos

- `assets/cutscenes/oceanos.png`, `fim.png`, `escuridao.png` e `principio.png` são referenciados na cutscene inicial, mas não existem no repositório atual. O código usa `textures.exists()` como proteção.
- `main.js` não carrega mais `fase2_frente`/`fase2_fundo`; a `Fase2Scene` é a única dona dessas texturas e as carrega de `boss_pt1.png`. O teste `assetsReferenciados.test.js` impede que uma chave volte a apontar para caminhos conflitantes.
- `Preloadscene.js` foi removido por ser órfão e referenciar assets inexistentes.
- `CasaScene.js` foi removida (era a fase de tutorial/casa inicial); a cutscene agora transiciona direto para `CenaJogo`.
- HUD em iframe (`HUD.html`) foi removido; HUD é desenhado em canvas via `criarHUD`/`atualizarHUD` em `main.js` (pixel art, sem iframe).
- Menu de pausa foi reescrito: versão simplificada pixel-art sem abas, com navegação por teclado e mouse.
- `saves.html` e `controles.html` atualizados: paleta unificada (#c89733), `customName` escapado contra XSS, copy de "Novo Jogo" corrigido.
- O script `LevelSystem.js` era referenciado em `html/jogo.html`, mas não existia; a referência foi removida.
- O fallback de cena do `SaveManager` foi corrigido para retornar `CenaJogo` quando não há instância de jogo.
- `python/tools/generators/scripts/main.py` é uma ferramenta auxiliar simples e não faz parte do runtime do jogo.
