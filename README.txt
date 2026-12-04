[04/12]
    (10:30) COOP Survival: skin P2 diferenciada — apenas camisa verde
        -> _aplicarPipelineCamisaVerde: WebGL pipeline (ColorReplace) troca cor #c89733 (dourado) por #00ff00 (verde) só na camisa
        -> Mantém pele, calça, cabelo inalterados; mesmas animações e sprite base
        -> Fallback setTint(0x00ff00) para testes/ambientes sem WebGL
        -> 584 testes passando

[03/12]
    (23:55) COOP Survival: boss Minotauro — alinhamento dinâmico por animação + testes passando
        -> _analisarAnimacoesBoss: mede feetRowMax real de cada frame via canvas+getImageData no load da textura
        -> Fallback pré-calculado (idle=127, walk=109, attack=127, dead=127) para ambiente de teste sem texturas
        -> _alinharBossAoChao: aplica offsetPx = (frameHeight-1-feetRowMax[animAtual])*scale na criação, animationstart e update
        -> Origin(0.5, 1) no fundo do frame; boss.y = groundLineY + offsetPx → pés encostam no chão por animação
        -> Tabela de offsets (scale 2.5, frame 128px):
            -> idle: feetRowMax=127 → offsetPx=0.0 → boss.y=680.0
            -> walk: feetRowMax=109 → offsetPx=45.0 → boss.y=725.0
            -> attack: feetRowMax=127 → offsetPx=0.0 → boss.y=680.0
            -> dead: feetRowMax=127 → offsetPx=0.0 → boss.y=680.0
        -> Body/aviso de ataque/minions usam boss.y + offset dinâmico (não groundLineY fixo)
        -> BOSS_VIDA = 800 fixa, fase 2 a 50% = 400 HP
        -> 584 testes passando (fallback garante testes sem canvas/texturas reais)

    (23:45) COOP Survival: boss Minotauro — correções finais (vida, barra, pés, vitória)
        -> PROBLEMA 1: jogo travava ao matar boss (cheats ativos pausavam tempo/física)
            -> _vitoriaBoss: retoma física/tweens/anims/time antes de agendar vitória
            -> Espera usa setTimeout (não scene.time.delayedCall) — imune a time.paused
            -> Fallback 2.5s força vitória se animação não completar
            -> _mostrarTelaVitoria: try/catch + fallback visual robusto (VITÓRIA + botões) se VictoryScreen falhar
            -> Caminho com cheats: mostra "CHEATS USADOS", não salva recorde
        -> PROBLEMA 2: boss flutuava ~50px acima do chão
            -> Análise do sprite (minotauro_idle/walk/attack/dead, 128px frames): pés variam entre y=109-127 (margem 0-18px do fundo do frame)
            -> Maior margem no walk (frame 9: pés em y=109, 18px do fundo) → 18*2.5=45px visual
            -> Correção: BOSS_OFFSET_Y = 0 (era 50), origin(0.5, 1) no fundo do frame (y=127), y = groundLineY
            -> Pés encostam no chão nos frames onde estão no fundo; no walk flutuam até ~45px (limite da arte, não corrigível por código)
            -> Body/aviso de ataque/minions já usam groundLineY — alinhados
        -> BOSS_VIDA = 800 fixa, fase 2 a 50% = 400 HP
        -> Barra de vida suave: sync em _aplicarDanoInimigo + tween 150ms + ghost trail 300ms
        -> 584 testes passando

    (22:15) COOP Survival: integração com VictoryScreen novo (HTML puro)
        -> VictoryScreen.js reescrito: mostra "VITÓRIA!" + botão "VOLTAR AO LOBBY" (sem tempo/recorde/ondas)
        -> jogo.html carrega novo VictoryScreen (?v=20261130c)
        -> _vitoriaBoss reescrito: pausa jogo (física/tweens/anims/time), mata tweens do HUD boss antes de destruir
        -> Vitória agendada com setTimeout 1500ms + fallback 3s — NÃO depende de tween/animação/loop Phaser
        -> _mostrarTelaVitoria chama VictoryScreen.show({ onLobby }) com try/catch + fallback direto ao lobby
        -> onLobby limpa estado da partida (cheats, flags, timers) e navega para Pg_inicial.html
        -> Guards if (!alvo || !alvo.active) { tween.stop(); return; } em todos onUpdate de tweens do arquivo
        -> killTweensOf antes de destruir objetos (bossHPBarFill, bossHPBarGhost, bossNameText, bossHPBarBg, runTimerText, inimigos)
        -> 584 testes passando

    (21:30) COOP Survival: boss final, economia e HUD ajustados
        -> Boss renomeado: "ANTICRISTO" → "MINOTAURO" (CoopSurvivalSystem.js, teste)
        -> Nova constante BOSS_VIDA = 10000 (era hpBase 25000 * hpMult ~1.36 ≈ 34000)
            -> Luta alvo: 40-60s com 2 jogadores sem upgrades (base dano 50 DPS, combo 1.5x, fúria 1.5x → ~100-150 DPS)
        -> Boss alinhado ao chão: origin(0.5, 1), y = groundLineY + BOSS_OFFSET_Y (0 por padrão)
            -> Hitbox ajustada (body.setOffset negativo para compensar anchor bottom)
        -> Almas por onda aumentadas para alvos O1≈650, O2≈800, O3≈950, O4≈1100 (2 jogadores):
            -> ALMAS_BASE_FANTASMA: 38→57, ALMAS_BASE_MINOTAURO: 61→92, ALMAS_BASE_ARQUEIRO: 46→69
            -> BONUS_FIM_ONDA_BASE: 70→80
        -> Preços da loja reduzidos ~40% e costScale reduzido:
            -> vidaMaxima: 50→30 (1.5→1.4), dano: 75→45 (1.6→1.4), velocidade: 60→36 (1.5→1.4)
            -> stamina: 40→24 (1.4→1.3), curarEquipe: 60→36 (1.4→1.3)
        -> HUD boss wave: "ORDA x/y" escondido na onda 5; timer movido para y=52 (abaixo de ALMAS no topo-direito)
        -> 583 testes passando

    (16:45) COOP Survival: DevMenu (cheats) integrado e testado
        -> DevMenu.js carregado em jogo.html (após Shop.js)
        -> _initDevMenu em CoopSurvivalSystem cria instância com todos os callbacks:
           addSouls, skipWave, healAll, setGodMode, refillStamina, setInfiniteStamina, setDamageMultiplier,
           onOpen, onClose, onCheatUsed
        -> onOpen pausa física, inimigos e timer de run; onClose retoma
        -> Input de jogo (movimento, ataque, dash) ignorado enquanto DevMenu.isOpen
        -> Input da loja bloqueado enquanto DevMenu.isOpen
        -> DevMenu.ENABLED usado para gating do menu
        -> Cheats marcam coopEstado.cheatsUsados = true via onCheatUsed/_markUsed
        -> Recorde não salvo se cheats usados (verifica this.devMenu.used)
        -> 11 novos testes DevMenu passando (todas as funcionalidades cobertas)

    (18:30) DevMenu: migração para HTML puro + correções
        -> DevMenu.js reescrito: botões são elementos <button> nativos sobre o jogo (sem Phaser zones)
        -> Removidos listeners Phaser antigos (pointermove/pointerdown/mousedown/touchstart do menu)
        -> Removido pointer-events: none no HUD e document.body.style.cursor do código antigo
        -> Shift+9 tratado internamente pela nova classe (sem handlers duplicados)
        -> skipWave corrigido: chama _finalizarOnda() (dá bônus de almas, inicia contagem e abre loja)
        -> Todos os cheats valem para P1 e P2 (healAll, godMode, refillStamina, infiniteStamina, damageMultiplier)
        -> Estados de cheat persistem entre ondas e após fechar loja (god mode, stamina infinita, multiplicador)
        -> _curarJogadoresInicioOnda respeita stamina infinita (não consome)
        -> 583 testes passando

    (14:20) Correção do bug mobile: HUD de vida sumindo e não reaparecendo ao atacar/levar dano
        -> Causa raiz: iframe do HUD (hud-jogo) carrega assincronamente; no mobile/GitHub Pages demora mais.
           Atualizações diretas a `hudFrame.contentWindow.atualizarVida()` etc. falhavam silenciosamente se iframe não pronto.
           Além disso, HUD auto-escondia após 15s inatividade e mudanças de vida/stamina/loucura não forçavam reexibição.
        -> Solução: sistema centralizado de fila em main.js (`_pendingHudValueUpdates`, `window.__hudValues` API).
           - Atualizações enfileiradas se iframe não pronto; descarregadas no `load` do iframe.
           - `window.__hudValues.atualizarVida/Stamina/Loucura(...)` chamam `window.__hudFadeManager.onActivity()` para garantir HUD visível.
        -> Atualizados 7 arquivos: Enemy.js, main.js, debug.js, inventario.js, SaveManager.js, Fase2Scene.js, Fase3Scene.js.
        -> Suite completa: 548 testes passando

    (16:45) Correção do HUD no PC: barra de vida não aparecia ao iniciar gameplay
        -> Causa raiz: sync inicial em `_attachHudSceneListeners` usava `activeScenes[length-1]` (última cena ativa),
           mas Phaser retorna cenas ativas em ordem de registro, não "cena atual". Se a última ativa não fosse gameplay
           (ex: CenaLoading, CenaCutscene), o HUD ficava com `sceneAllowsHud=false` e nunca aparecia.
        -> Solução: iterar `activeScenes` e chamar `_handleHudSceneStart` na PRIMEIRA cena de gameplay encontrada
           (CenaJogo, Fase2Scene, Fase3Scene). Fallback mantido para última ativa se nenhuma gameplay ativa.
        -> Arquivo alterado: main.js (função _attachHudSceneListeners).
        -> Suite completa: 585 testes passando

    (17:30) Correção do HUD ao continuar save (clicar em "Continuar"): HUD sumia após carregar
        -> Causa raiz: `SaveManager.aplicarEstadoPendente()` roda no `create()` da cena, ANTES do evento "start"
           disparar `_handleHudSceneStart`. O HUD fade system tinha `sceneAllowsHud=false`, então `onActivity()`
           (chamado ao atualizar vida/stamina) retornava cedo e o HUD não aparecia.
        -> Solução: em `aplicarEstadoPendente()`, após atualizar valores do HUD, chamar
           `window.__hudFadeManager.onSceneAllowsHud(true)` e `window.__hudFadeManager.onActivity()`.
           Funciona porque sempre é chamado de cena de gameplay (CenaJogo, Fase2Scene, Fase3Scene).
        -> Arquivo alterado: js/systems/SaveManager.js.
        -> Suite completa: 585 testes passando

    (10:30) COOP Survival: esquiva (dash/dodge) corrigida e testada
        -> P1=Q, P2=Seta Baixo funcionando sem conflito com loja/DevMenu
        -> Bloqueia esquiva quando shopAtivo ou DevMenu.isOpen
        -> Stamina protegida contra NaN (usa maxStamina como fallback)
        -> Velocidade da esquiva inclui speedBonus do upgrade de Velocidade (+8/nível)
        -> Feedback visual: tint amarelo (0xffcc44), flash alpha + partículas de poeira/rastro
        -> Cooldown 750ms, custo 30 stamina, janela contra-ataque 1200ms
        -> Teste adicionado: "COOP: esquiva P1=Q e P2=Down consome stamina, move player e inclui speedBonus"
        -> Suite completa: 585 testes passando

[02/12]
    (14:20) COOP Survival reestruturado: 4 ondas normais + boss wave, timer de run, tela de vitória
        -> Nova estrutura: ondas 1-4 normais (loja após cada uma), onda 5 = boss (sem loja após vitória)
        -> Novos totais de almas por onda: onda 1≈320, onda 2≈400, onda 3≈490, onda 4≈590 (base*1.13^(onda-1) + bônus fixo 60/75/90/105)
        -> Boss: sprite minotauro 2.5x, ~25k HP base * hpMult onda 5, 2 fases (transição a 50% vida), spawn de minions
        -> Minions: fantasmas pequenos (30 HP, 8 dmg), grupos 3-5, máx 12 vivos, não dão almas
        -> Timer de run: inicia na onda 1, pausa na loja/DevMenu/pausa/intervalos, mostra mm:ss no HUD
        -> Barra de vida do boss substitui "ORDA x/y" durante a luta
        -> Nova tela de vitória (js/ui/VictoryScreen.js): estilo dark+gold como Shop.js, mostra tempo total + por onda, salva melhor tempo, aviso "CHEATS USADOS" se dev cheats usados
        -> _verificarFimOnda não dispara durante bossAtivo para evitar fim prematuro
        -> 16 novos testes: timer, boss 2 fases, minions, vitória, multiplicador almas, bônus onda, cheats
        -> Suite completa: 583 testes passando

    (15:10) COOP Survival: almas por onda aumentadas + vida/stamina cheias no início de cada onda
        -> ALMAS_BASE_FANTASMA: 26→38, ALMAS_BASE_MINOTAURO: 42→61, ALMAS_BASE_ARQUEIRO: 32→46
        -> BONUS_FIM_ONDA_BASE: 60→70, BONUS_FIM_ONDA_INCREMENTO: 15→10
        -> Novos totais por onda (inimigos + bônus fim de onda, 2 jogadores):
            Onda 1: ~450 (fantasma 38×4.4 + minotauro 61×2.4 + arqueiro 46×1.2 + 70 bônus)
            Onda 2: ~560 (×1.13 mult + 80 bônus)
            Onda 3: ~680 (×1.28 mult + 90 bônus)
            Onda 4: ~800 (×1.44 mult + 100 bônus)
        -> Acumulado até loja: Onda 1=450, Onda 2=1010, Onda 3=1690, Onda 4=2490
        -> Upgrades possíveis por loja (aprox., gastando otimizado):
            Loja 1 (450): 7 níveis (ex: stamina 3, vida 2, cura 1, velocidade 1)
            Loja 2 (660 restantes): 8 níveis (ex: vida 3, dano 2, stamina 2, velocidade 1)
            Loja 3 (880 restantes): 9 níveis (ex: vida 3, dano 2, stamina 2, velocidade 2)
            Loja 4 (1000 restantes): 10 níveis (ex: vida 3, dano 3, stamina 2, velocidade 2)
        -> Vida e stamina cheias no início de cada onda (1 a 5, inclui boss), após fechar loja
            -> Cura usa vidaMaxima já com upgrades de loja
            -> Jogador morto com vidas restantes revive com vida cheia; 0 vidas = continua fora
            -> Efeito visual: brilho verde ~0.5s em cada jogador
            -> Não mexe no cronômetro da run nem no contador "VIDAS 3"
        -> Teste adicionado: "COOP: vida e stamina cheias no início de cada onda (inclui boss)"
        -> Suite completa: 584 testes passando

    (01:45) DevMenu COOP implementado (Shift+9 para abrir, ESC para fechar)
        -> Novas constantes no topo do COOP_CONFIG: ondaBaseInimigos=5, ondaInimigosMultiplicador=1.15, hordaBaseHP=800, hordaHPMultiplicador=1.30, almasBasePorOnda=210, almasMultiplicadorPorOnda=1.20
        -> Quantidade de inimigos: base * 1.15^(onda-1) * 1.5 (2 jogadores) → 8, 9, 11, 12, 14
        -> Vida total da horda: 800 * 1.30^(onda-1) → 800, 1040, 1352, 1758, 2285
        -> hpMult dinâmico calculado por onda para bater a vida total alvo exata
        -> Base HP inimigos ajustados: fantasma=100, minotauro=180 (era 620), arqueiro=110
        -> Souls por inimigo ajustados: fantasma=20, minotauro=30 (era 150), arqueiro=22 (era 35)
        -> Almas totais por onda: ~210, 239, 303, 374, 470 (alvo: 210, 252, 302, 363, 435)
        -> Legado hpMultiplicadorPorOnda=1.08 mantido para compatibilidade de testes
        -> 3 testes atualizados para novos valores base
        -> Suite completa: 557 testes passando

    (00:00) Loja COOP migrada para novo componente Shop.js (js/ui/Shop.js)
        -> _abrirShop() mantido como wrapper fino criando `new Shop(this.scene, cfg)` para compatibilidade de testes
        -> Shop.js usa layout fixo lógico 1000×~648 com computeLayout() como única fonte de verdade
        -> Shop.js gerencia próprio overlay, container escalonado, bindings de input e ciclo de refresh
        -> Itens expõem id, name, desc, color, glyph e getState() retornando {label, level, max, cost, now, next}
        -> cfg.buy(item, playerIdx) debita almas, incrementa nível, aplica bônus
        -> cfg.onClose() retoma física e inicia próxima onda
        -> Carregamento de Shop.js adicionado em html/jogo.html (antes de TextStyle.js, após CoopSurvivalSystem.js)
        -> Camada de compatibilidade _criarShopUICompat() mantida em CoopSurvivalSystem para mocks de teste
        -> Sandbox de teste atualizado para expor globals corretamente para IIFE
        -> Suite completa: 557 testes passando (zero regressão)

[01/12]
    (20:45) Loja COOP: escala uniforme 85%, overlay full-screen, cards 100px, detalhes sem corte
        -> Base layout 1000×620, scale = min(1, 0.85*screenW/1000, 0.85*screenH/620)
        -> Overlay preto 80% desenhado FORA do container escalado (cobre HUD "ORDA", HUDs P1/P2)
        -> Cards: itemH=100, itemGap=10 → listH=540 (5×100 + 4×10), Y = listY + i*(itemH+itemGap)
        -> Ícone 48px, botão custo 90×40, tudo cabe no card 100px
        -> Detalhes: detailsX+detailsW ≤ baseW-padding (sem corte na borda direita)
        -> Hit-test converte mouse: (pointer - panelCenter) / scale → coordenadas base
        -> Auto-scale uniforme mantém proporções em qualquer resolução
        -> Suite completa: 557 testes passando (zero regressão)

    (20:15) Loja COOP: correção final dos cards — itemH=120, itemGap=10 (sem buracos)
        -> Cards 120px altura + 10px gap = 640px lista (5×120 + 4×10)
        -> Painel 1000×796 (padding 20, header 60, list 640, gap 12, footer 44)
        -> Y do card = listY + i*(itemH+itemGap) — único cálculo em _abrirShop, _linhaShopPorPonto, layout
        -> Ícone 56px, nome y-30, desc y-8, nível y-30, barra y+16, custo centrado y, selectores y
        -> Auto-scale se panelH > screenH-40 (mantém proporções)
        -> Suite completa: 557 testes passando (zero regressão)

    (16:30) Loja COOP reescrita com layout limpo e calculado (correção visual completa)
        -> Header fixo: título "LOJA — ONDA N" + contador de almas (◆ dourado animado) alinhados à direita
        -> 5 cards uniformes (68px altura, 76px espaçamento): ícone circular padronizado (♥⚔⚡◆✚), nome, descrição legível (12px), nível/usos, barra segmentada visível (10 blocos, 12px altura), botão de custo padronizado (90×32px, borda verde/dourado se pode comprar, vermelho se não pode, cinza se max)
        -> Painel de detalhes fixo no rodapé (90px altura, nunca sobrepõe itens), mostra próximo nível, bônus atual→próximo, custo, status almas
        -> Rodapé de controles fixo com instruções P1/P2/MOUSE/ESC
        -> Overlay escuro semitransparente (65%) atrás do painel, cantos dourados, divisórias sutis
        -> Seleção dual: P1 (▶ dourado) e P2 (◆ ciano) com glow animado no card selecionado
        -> Feedback de compra: partículas de alma voando para contador, shake, flash dourado, escala no texto
        -> Feedback de erro: flash vermelho + shake no card + shake no texto
        -> Animações de entrada/saída escalonadas (Back.out/Back.in)
        -> Layout 100% calculado (sem posições absolutas soltas), painel dimensionado dinamicamente baseado na quantidade de itens
        -> Suite completa: 557 testes passando (zero regressão)

    (10:00) Loja COOP redesenhada: layout de painel único (760×520) sem preview separado
        -> Todos os itens em cards com detalhes inline; card selecionado expande painel de detalhes abaixo (y=90)
        -> Layout constants unificados: panelW 760, xMin -380, yInicial -120, espaco 64 (matcha _linhaShopPorPonto)
        -> 5 itens: vidaMaxima, dano, velocidade, stamina (upgrades), curarEquipe (consumível)
        -> Painel de detalhes mostra próximo nível, bônus atual→próximo, custo e status de almas
        -> Animação de entrada escalonada (Back.out) e feedback visual de compra/erro
        -> Suite completa: 557 testes passando

[30/11]
    (14:20) Loja entre ondas do modo cooperativo redesenhada
        -> Layout em cards com icones, cores distintas por upgrade, barras de progresso visual
        -> Titulo decorativo, contador de almas destacado (icone ◆ + numero dourado)
        -> Descricoes claras do que cada upgrade faz (ex: "Aumenta a vida maxima de ambos em +20")
        -> Seletores P1 (▶ dourado) e P2 (◆ ciano) com highlight animado no card
        -> Feedback visual: hover/selecao muda cor da borda e brilho do icone
        -> Compra anima contador de almas (scale up/down) e atualiza barras/custos em tempo real
        -> "MAX" alterado para "MÁXIMO" (PT-BR); consumivel mostra usos restantes na descricao
        -> Instrucoes de controle compactas com icones de teclas [W/S], [↑/↓], [ESC]
        -> Suite completa: 557 testes passando

    (16:00) Correção do highlight de seleção da loja COOP
        -> _atualizarShopSelecao referenciava item.cardHighlight mas novo código cria item.cardGlow
        -> Corrigido para usar cardGlow em setFillStyle e setStrokeStyle
        -> Suite completa: 557 testes passando (zero regressão)

    (23:50) Botao de correr (mobile) reposicionado para o centro entre ◀ e ▶, logo acima deles
        -> Antes ficava no canto esquerdo alinhado com USAR (direita), fora do alcance natural do polegar
        -> Agora centralizado horizontalmente entre os botoes de movimento, logo acima: mao esquerda controla mover + correr sem esticar
        -> Cache do GitHub Pages versionado para ?v=20261130b
        -> Suite completa: 548 testes passando

    (23:55) Controles cooperativos remapeaveis no menu de configuracoes
        -> Nova secao "CONTROLES COOP" no overlay de Configuracoes (Pg_inicial.html)
        -> Mostra controles do Jogador 1 (teclado: WASD, K, Q, Espaco, Shift, L, E, 1/2/3) e Jogador 2 (setas + mouse: setas, Enter, clique esquerdo/direito/meio, scroll)
        -> Permite remapear qualquer tecla clicando no botao da tecla e pressionando a nova tecla
        -> Detecta conflitos (mesma tecla para duas acoes do mesmo jogador) e impede atribuicao
        -> SettingsManager estendido com getCoopP1Keys, getCoopP2Keys, getCoopP1KeyStrings, getCoopP2KeyStrings, setCoopP1Key, setCoopP2Key
        -> CoopSurvivalSystem atualizado para ler keybinds do SettingsManager com fallback para padroes hardcoded
        -> Reset de controles coop via botao "Restaurar Controles Coop" ou "Restaurar Padroes" geral
        -> Persistencia em localStorage (chave atf_settings)
        -> 9 novos testes em settingsManager.test.js; suite completa: 557 testes passando

    (10:45) Implementado botao de corrida toggle e contagem de itens nos botoes 1/2/3 (mobile)
        -> Botao "CORRER" acima dos botoes de andar funciona como toggle: clica uma vez = sempre corre (Shift pressionado), clica de novo = anda normal
        -> Respeita stamina: drena ao correr, regenera ao parar; desliga automatico se esconder controles ou trocar de cena
        -> Removido o double-tap nos botoes de andar para ativar corrida
        -> Contagem de itens exibida nos botoes 1 (espada), 2 (agua benta), 3 (cruz) lida do InventarioManager
        -> Espada sempre mostra 1 (permanente); agua benta max 5; cruz max 3
        -> Testes mobile atualizados para o novo comportamento; suite completa: 548 testes passando

    (12:30) Corrigido nuvens nao aparecendo e tela preta no mundo exterior
        -> Nuvens em main.js (CenaJogo) movidas de depth -60 para -5 (acima dos fundos em -50 e -10)
        -> CasaScene e CorredorScene ja tinham nuvens em depth -5
        -> LightingSystem: overlay de escuridao so renderiza quando ha luzes ativas (ataque, defesa, cruz, pulo duplo)
        -> Player parado = sem overlay preto; resolve tela preta no Samsung Internet e GPUs mobile com ERASE falhando
        -> Try-catch em rt.clear/fill/erase/_updateGlows desliga iluminação graciosamente em erro
        -> Suite completa: 548 testes passando

    (16:30) Correcao completa tela preta Samsung Internet (Canvas renderer)
        -> Root cause: Phaser.AUTO cai em Canvas renderer no Samsung Internet; tileSprite/image + setTint() falha (render preto/invisivel)
        -> isProblematicRenderer() detecta SamsungBrowser UA OU Phaser.CANVAS renderer
        -> main.js: criarFundoTileSprite/criarFundoImagem/criarCenarioCidade - nao usam tint no Canvas/Samsung, fallback Graphics
        -> CasaScene: apartamento_fundo com try-catch + fallback Graphics (interior com piso/paredes/janelas)
        -> CorredorScene: corredor_fundo com try-catch + fallback Graphics (corredor com piso/paredes/luzes)
        -> Nuvens/ceu: fallback gradiente mantido em todas cenas
        -> Sem tint em nenhum background no renderizador problemático
        -> Player, inimigos, UI continuam funcionando (sprites normais ok no Canvas)
        -> Suite completa: 548 testes passando

    (17:00) Deploy versao 20261130a para GitHub Pages (corrige cache Samsung Internet)
        -> Atualizado manifest.webmanifest, sw.js e todos HTMLs para ?v=20261130a
        -> Service worker atf-v20261130a limpa caches antigos
        -> Testes de integracao atualizados para nova versao
        -> Versao implantada contem todas correcoes Samsung Internet/Canvas renderer

    (17:15) Banner aviso Samsung Internet / Canvas renderer
        -> Adicionado em Pg_inicial.html e jogo.html (pontos de entrada)
        -> Detecta SamsungBrowser UA OU ausência de WebGL (provável Canvas renderer)
        -> Mostra banner fixo topo: "⚠ Samsung Internet / Canvas detectado: backgrounds podem falhar."
        -> Botão "Copiar link" para abrir no Chrome/Firefox/Safari
        -> Botão "×" dispensa na sessão (sessionStorage)
        -> Estilo pixel-art consistente com jogo (fonte Press Start 2P, cores #c89733/#1a0a05)
        -> Não interfere no gameplay; apenas avisa usuário

[29/11]
        -> Nuvens em main.js (CenaJogo) movidas de depth -60 para -5 (acima dos fundos em -50 e -10)
        -> CasaScene e CorredorScene ja tinham nuvens em depth -5
        -> LightingSystem: overlay de escuridao so renderiza quando ha luzes ativas (ataque, defesa, cruz, pulo duplo)
        -> Player parado = sem overlay preto; resolve tela preta no Samsung Internet e GPUs mobile com ERASE falhando
        -> Try-catch em rt.clear/fill/erase/_updateGlows desliga iluminação graciosamente em erro
        -> Suite completa: 548 testes passando

[29/11]
    (23:40) Corrigido o Electron apos a versao o
        -> Causa: o service worker da PWA registrava tambem em file:// e interceptava a navegacao do Electron, causando ERR_FAILED e tela branca
        -> Registro de service worker agora so acontece em http:// ou https://
        -> Electron limpa service workers antigos antes de abrir a janela e bloqueia processos duplicados
        -> Pagina inicial carrega novamente; menu, saves e jogo continuam funcionando no PC e no mobile
        -> Novos testes de guard do service worker e de limpeza/instancia unica no Electron
        -> Cache do GitHub Pages versionado para ?v=20261129o
        -> Suite completa: 550 testes passando

    (23:24) Cruz passou a curar a vida toda
        -> ITEM_DATA.cruz agora usa curaTotal; descricao atualizada
        -> useCruz enche playerHealth ate playerMaxHealth, respeitando upgrades de vida
        -> Coop usa a vida maxima do jogador; cruz com vida cheia continua sem ser consumida
        -> Textos de controles e AGENTS.md atualizados; mesma regra para campanha e coop
        -> Testes de cura total, vida maxima upgradada e cruz cheia no coop atualizados
        -> Cache do GitHub Pages versionado para ?v=20261129n
        -> Suíte completa: 547 testes passando

    (23:13) Planejamento e primeiras otimizações mobile
        -> Criado PLANO_OTIMIZACAO_MOBILE.md com diagnóstico, prioridades P0/P1/P2, critérios de aceite e rollback
        -> main.js passa a cachear o iframe do HUD e invalida o cache apenas se o elemento sair do documento
        -> Fase2Scene usa o mesmo cache e guarda a tecla L no create, sem addKey por frame
        -> Resolução 1280x720, FIT e qualidade dos sprites permanecem intactas
        -> Novo tests/integration/mobilePerformance.test.js com 6 testes de cache, HUD, Fase2 e escala
        -> Cache do GitHub Pages versionado para ?v=20261129m
        -> Suíte completa: 545 testes passando

    (22:49) Corrigido o clique do menu de pausa no mobile
        -> Causa: as areas invisiveis eram filhas de um container com scrollFactor 0, mas o hit test do Phaser usava o scrollFactor 1 das filhas
        -> Depois de andar na fase, o toque no menu caia deslocado e nenhuma opcao respondia
        -> Todas as areas de toque do pause e das configuracoes agora usam scrollFactor 0
        -> Mesma correcao aplicada as opcoes do pause do modo cooperativo
        -> Cache do GitHub Pages versionado para ?v=20261129l
        -> Novos testes de hit test com camera deslocada; suíte completa: 539 testes passando

    (22:34) Ajuste dos controles, cores e cutscene final no mobile
        -> ATACAR foi para a direita; coluna vertical passou a ser PULAR, DEF, ESQ e USAR; botoes 1/2/3 ganharam mais espacamento
        -> Tela preta ao entrar no mundo: lighting com ERASE e blur da camera desligados no mobile e no renderer Canvas
        -> Cores mais consistentes: vinheta leve, sem grao aleatorio no celular e sem filtro CSS quando o brilho esta em 100%
        -> Cutscene final: transicao do boss deixou de depender do relogio da cena pausado pelo inventario; toque tambem pula e retorna ao menu
        -> Cache do GitHub Pages versionado para ?v=20261129k
        -> Novos testes de layout, seguranca visual e cutscene final; suíte completa: 537 testes passando

    (21:51) Corrigida atualizacao dos controles no PWA instalado
        -> Causa: index.html e manifest.webmanifest eram servidos sem query, e o GitHub Pages responde com max-age=600; o PWA podia abrir a versao antiga
        -> start_url do manifesto agora usa ?v=20261129j, igual ao resto dos arquivos
        -> Service worker usa fetch com cache: 'reload' para ignorar o cache HTTP do GitHub Pages; o cache interno continua apenas para offline
        -> Todas as paginas forcam registration.update(), detectam updatefound e recarregam quando o novo service worker assume
        -> Cache do GitHub Pages versionado para ?v=20261129j
        -> Novos testes de start_url versionado, update do service worker e fetch sem cache HTTP

    (21:42) Layout dos controles mobile reorganizado
        -> ATACAR agora e grande, redondo e fica a esquerda de ESQ, um pouco acima
        -> ESQ foi movido para cima de DEF; PULAR ocupa o antigo lugar de USAR e ficou maior
        -> USAR sobe para o centro da lateral direita, com espacamento proprio
        -> Botoes 1/2/3 ganham icones de espada, agua benta e cruz, leve espacamento e destaque do item em uso
        -> Etiqueta "NA MÃO" mostra o item equipado; HUD de itens no canto inferior direito e oculto somente no mobile
        -> Botoes de andar foram elevados um pouco em relacao a base
        -> Cache do GitHub Pages versionado para ?v=20261129i
        -> Novos testes de layout, sincronizacao de item e HUD mobile

    (21:15) Pause clicavel e botoes de andar maiores no mobile
        -> Menu de pausa usa areas de toque invisiveis largas em vez da hitbox do texto; painel e fontes maiores somente no celular
        -> Configuracoes do pause ganham alvos maiores em toggles e sliders, botao X no canto e VOLTAR sem ESC no mobile
        -> Desktop mantem o painel 300x240 e as areas originais
        -> Botoes ◀ e ▶ passam a ter tamanho proprio de 52 a 66px e espacamento de 28 a 48px, com fonte maior
        -> Cache do GitHub Pages versionado para ?v=20261129h
        -> Novos testes de toque no pause e de layout dos botoes; suíte completa: 520 testes passando

    (20:46) PWA instalavel no GitHub Pages
        -> Adicionado manifest.webmanifest com display standalone, cor do tema e icones 192/512
        -> Gerados icones 180, 192 e 512 a partir da logo, com fundo escuro e area segura para maskable
        -> Service worker network-first: conteudo versionado sempre vem da rede e so usa cache offline; caches antigos sao limpos no activate
        -> Paginas registram manifesto, tema, apple-touch-icon e service worker; iOS abre sem barra de URL quando adicionado a tela de inicio
        -> Menu mostra "Instalar jogo" quando o navegador libera e instrucao para iOS quando nao ha prompt
        -> Cache do GitHub Pages versionado para ?v=20261129g
        -> Novos testes de PWA; suíte completa: 516 testes passando

    (20:05) Morte com clique/toque e HUD visivel no mobile
        -> Apos a animacao de morte, clique ou toque na tela volta ao checkpoint; ENTER continua funcionando
        -> Tela de morte tambem funciona na Fase3 e ignora clique/ENTER duplicados no mesmo frame
        -> Botoes mobile sao escondidos durante o game over e restaurados no respawn
        -> Corrigida a corrida de carregamento do iframe: fadeIn antes de HUD.html ficar pronto agora fica na fila e e enviado no load
        -> _hudFadeSend unificado; valores, modo mobile e overlay de loucura sincronizados quando o iframe fica pronto
        -> Aviso de paisagem agora fica abaixo do HUD, sem esconder vida, stamina e loucura
        -> Cache do GitHub Pages versionado para ?v=20261129f
        -> Novos testes de respawn por clique, fila de fade do HUD e z-index; suíte completa: 510 testes passando

    (19:47) HUD compacto no mobile
        -> Vida, stamina e loucura deixaram de ocupar grande parte da tela no celular
        -> Painel do HUD reduzido, cabeçalho oculto e barras mais finas somente quando MobileSupport detecta celular
        -> HUD posicionado abaixo do botão X de pausa e com suporte a safe-area
        -> Modo mobile aplicado também no iframe via setMobileMode, com fallback ao detectar o body.atf-mobile do jogo
        -> Cache do GitHub Pages versionado para ?v=20261129e
        -> Novos testes de layout do HUD; suíte completa: 502 testes passando

    (11:26) Ajustes de usabilidade mobile e inventário adaptado
        -> Botões de andar mais separados; pausa agora é X no canto superior esquerdo
        -> Inventário em uma coluna com rolagem interna, slots em quatro colunas, nós empilhados e overlay acima dos controles
        -> Botão X para fechar o inventário no mobile e tooltips por eventos pointer no toque
        -> Cache do GitHub Pages versionado para ?v=20261129e
        -> Novos testes de layout e inventário mobile; suíte completa: 498 testes passando

    (11:06) Correção da câmera ao sair do corredor e isolamento do modo coop
        -> Removido o GroundBackgroundSystem da CenaJogo: estrelas, lua, montanhas e chão do coop não aparecem mais na cidade
        -> Removido setupResponsiveScale, que trocava a resolução lógica 1280x720 pelo tamanho da janela e quebrava os limites da câmera no desktop e no mobile
        -> Coop mantém seu fundo procedural e agora também respeita a resolução lógica fixa com Phaser.Scale.FIT
        -> Botões de andar ganharam espaçamento próprio ligeiramente maior
        -> Cache do GitHub Pages versionado para ?v=20261129c
        -> Novos testes de isolamento coop/cidade e preservação da resolução; suíte completa: 495 testes passando

[28/11]
    (22:52) Versionamento de cache para GitHub Pages e entrada pela raiz
        -> HTMLs e referências locais de CSS/JS agora usam ?v=20261129b para forçar o download do código novo no celular
        -> Adicionados headers no-cache no menu, jogo e index.html; Phaser via CDN mantido sem versionamento
        -> Links internos do menu, saves, controles e créditos atualizados com a versão
        -> index.html criado com redirect para html/Pg_inicial.html, eliminando o 404 da raiz
        -> Testes de integração atualizados para aceitar query string e validar versionamento/redirecionamento

    (22:13) Refatoração dos controles mobile e correção da câmera
        -> Movimento reduzido a ◀/▶; correr agora é duplo toque no botão de andar, com feedback visual e liberação automática ao sair da cena
        -> Removidos os botões de subir, descer e correr; PULAR/DEF/ESQ ficam compactos ao lado de ATACAR, com USAR acima de ATACAR
        -> Itens movidos para a faixa inferior central; botões menores, mais transparentes e menu/configurações ajustados para telas estreitas
        -> Câmera centralizada no player ao entrar na cena, com limites nunca menores que a viewport lógica e offset vertical zerado nas três fases
        -> Suíte completa: 487 testes passando

    (12:02) Teste de regressão do dano da flecha do arqueiro no coop
        -> Confere que a flecha acerta o player mais próximo, debita o dano e é destruída no contato
        -> Suíte completa: 453 testes passando

    (11:31) Correção de facing, primeira onda e flechas do coop
        -> Fantasmas e arqueiros usam a orientação da arte (flip ao olhar para a direita); minotauro mantém a inversão própria
        -> Helper _virarInimigoPara centraliza o facing no spawn, perseguição e ataque
        -> Primeira onda spawna apenas fantasmas; arqueiro continua nas ondas 2+
        -> Flecha mira no player vivo mais próximo com velocidade vetorial normalizada e rotação conforme o alvo
        -> Ataque do jogador destrói flechas dentro da hitbox; culling horizontal e vertical e limite de 4s
        -> Suíte completa: 452 testes passando

    (11:03) Correções na loja, minotauros, mobs e game over do coop
        -> Loja ganha CURAR EQUIPE: enche o HP dos dois vivos, respeita o máximo upgradeado e tem 3 usos
        -> Clique do mouse compra a linha apontada; hover destaca a seleção do P2 e a roda navega
        -> P2 compra com ENTER e P1 com K; membros inferiores da loja pausam física e mostram feedback de falha
        -> Minotauros viram para o player vivo mais próximo no spawn e na perseguição
        -> Clamp de Y dos mobs passa a valer em ataque, cooldown, sem alvo e knockback
        -> Botões de game over herdam scrollFactor 0, respondem a mouse/hover e removem listeners ao sair
        -> Controles e texto do pause atualizados; suíte coop: 84 testes passando

    (10:17) Refatoração completa das mecânicas coop
        -> Spawn de players, mobs e power-ups sempre alinhado ao chão (y=680), sem flutuação
        -> Minotauro, fantasma e arqueiro usam Y fixo e sem gravidade, inclusive fora da câmera
        -> Knockback leve apenas do player para o inimigo; IA não sobrescreve o empurrão
        -> Inimigo não empurra mais o player ao causar dano
        -> HP individual por player, sem pool compartilhado
        -> Cada player começa com 100 HP e 3 vidas; revive automático e gratuito após 5s com HP cheio
        -> Se um player cai enquanto o parceiro espera revive, a partida termina
        -> Upgrade de vida da loja atualiza a vida máxima dos dois players
        -> HUD coop minimalista: texto branco simples, sem stroke, badges, ícones ou painéis coloridos
        -> Removidos revive manual (F/botão meio), barra de progresso e dica de proximidade
        -> html/controles.html atualizado para o novo esquema
        -> Suíte coop: 75 testes passando; suíte completa: 439 testes passando

[26/11]
    (14:36) Remoção do boss das ondas do modo Coop Survival
        -> Boss minotauro das ondas a cada 5 ondas removido
        -> Todas as ondas usam spawn, escalonamento de HP e recompensa normais
        -> Mensagem central não anuncia mais "ONDA X - BOSS"
        -> Testes atualizados para garantir ausência de boss nas ondas e na recompensa

    (14:26) Correção definitiva do botão RESPAWN do coop
        -> Reinício agendado fora do evento de input, com guarda contra acionamento duplo
        -> Física e animações retomadas ao encerrar a partida, antes do restart da cena
        -> CoopSurvivalSystem.destruir libera hit-stop pendente
        -> Menu de pausa usa o mesmo caminho robusto de respawn
        -> Novos testes cobrem botão RESPAWN, tecla R, hit-stop e reinício pelo pause

    (14:11) Correção ampla do modo Coop Survival
        -> P1 usa WASD para mover/pular, K para atacar e L para defender
        -> P2 usa setas para mover/pular/esquivar e mouse: esquerdo ataca, direito defende, meio usa item/revive, roda troca de item
        -> Respawn corrigido: revive imediato por proximidade, limpeza do estado de combate, reposition seguro e game over sem duplicidade
        -> Loja aceita clique do mouse do P2; instruções atualizadas no menu de pausa
        -> Removidos collision groups que mascaravam a colisão dos inimigos com o chão; clamp de altura também vale fora da câmera
        -> HUD limpo: fundo opaco, textos brancos maiores, menos brilhos/ornamentos e item equipado visível
        -> Mensagens centrais não se sobrepõem; status do jogador usa fundos sólidos e ícones Unicode foram removidos
        -> SaveManager e respawn da campanha ignoram o estado quando o coop está ativo
        -> Cleanup de listeners, tweens e caches de HUD ao reiniciar/sair; 12 novos testes de regressão
        -> Atualizado html/controles.html com os novos esquemas de teclado e mouse

    (13:30) Correção dos controles e spawn do modo Coop Survival
        -> P1 aceita ESPAÇO/W para pular e K/J para atacar; P2 aceita NUM5/SETAS para pular e NUM1/ENTER para atacar
        -> Combate usa impactos por tempo como fallback quando a animação não emite eventos
        -> Corrigido o combo encadeado e o multiplicador combinado de fúria + contra-ataque
        -> Inimigos corrigidos: fantasmas/arqueiros não caem e minotauros ficam presos à linha do chão
        -> Onda 1 não spawna boss nem minotauro; boss continua a cada 5 ondas
        -> Revive usa 1,5s de proximidade e dica mostra a tecla correta do parceiro
        -> SaveManager continua bloqueado durante coop; recorde permanece em chave própria
        -> Novos testes de input, ataque sem animação, mobs e boss na onda 1; 410/410 passando
        -> Atualizado html/controles.html com as teclas alternativas

[25/11]
    (10:30) Ajustes finais no modo Coop Survival
        -> Removido texto de controles na parte inferior da tela (pisca branco removido)
        -> Mensagem "ONDA X" / "ONDA X - BOSS" aparece no centro da tela antes de iniciar
        -> Barra superior central agora mostra "ORDA" com vida total dos inimigos vivos (vermelho/laranja)
        -> Todos os textos do HUD em branco sólido (sem contorno preto): ONDA, INIMIGOS, ALMAS, ESPADA, VIDA, STAMINA, P1, P2
        -> HP base dos inimigos reduzido: fantasma 20, minotauro 50, arqueiro 30 (onda 1 ≈ 200 HP total)
        -> Flash verde da câmera ao completar onda removido (eliminou piscar branco na tela)
        -> Removido camera flash no _onWaveComplete
        -> Testes atualizados para novos valores de HP (398/398 passando)
    (16:45) Correções no Coop Survival - morte de inimigo e progressão de ondas
        -> Removido flash branco da câmera ao matar inimigo (linha 1562 CoopSurvivalSystem.js)
        -> inimigosRestantes e inimigosVivos decrementam corretamente na morte do inimigo
        -> HUD atualiza automaticamente (_atualizarHUD) após morte para diminuir vida da ORDA
        -> _verificarFimOnda chamado após morte para transicionar para próxima onda quando count = 0
        -> Label "HORDA" alterado para "ORDA" (sem H) na barra superior
        -> 398 testes passando

[24/11]
    (14:30) Reformulação completa do sistema de ondas CoopSurvival
        -> Spawn fora da tela (600-900px além das bordas da câmera)
        -> Velocidade global reduzida em 50%
        -> Spawn escalonado: grupos de 1-3 inimigos a cada 2-4s, máximo 12 vivos simultâneos
        -> Fórmula de onda: 5 + onda*2 inimigos (×1.5 para 2 jogadores), +10% HP/onda, +3% speed/onda (com teto)
        -> Pausa de 8s entre ondas com contagem regressiva central "PRÓXIMA ONDA EM X" / "ONDA X COMEÇANDO"
        -> Onda de boss a cada 5 ondas: minotauro 5x HP, maior, mais lento
        -> Três tipos de inimigos: fantasma (rápido/frágil), minotauro (lento/forte), arqueiro (à distância)
        -> Barras de HP presas acima da cabeça de cada inimigo
        -> Todas as configurações centralizadas em COOP_CONFIG no topo do arquivo
    (15:45) Testes de regressão atualizados para nova API (_spawnInimigo, _initialSpawnQueue, etc.)
    (18:00) Melhorias no modo cooperativo local (2 jogadores)
        -> Revive por proximidade: parceiro fica 3s perto (80px) com barra de progresso circular
        -> Game over apenas quando ambos caídos simultaneamente
        -> Sem fogo amigo: jogadores não colidem entre si
        -> Tether: jogadores não se afastam mais que 1 tela (força de 120 puxando juntos)
        -> Visuais distintos: P1 com detalhe azul, P2 com detalhe rosa (combinando HUD)
        -> Almas compartilhadas entre jogadores
        -> Números de dano flutuantes subindo acima dos inimigos
        -> Inimigos piscam branco ao tomar dano + knockback leve (200)
        -> Hit-stop de 50ms (2-3 frames) pausando a física
        -> Partículas de morte + almas voando até contador ALMAS no HUD
        -> Screen shake unificado (mesmo offset em câmera + HUD calculado 1x/frame)
        -> Loja entre ondas: gasta almas em vida máxima, dano, velocidade, stamina (navegável P1: W/S/Q, P2: ↑/↓/Num1)
        -> COOP_CONFIG expandido com todas as novas constantes (revive, tether, shop, visual, combat)
        -> Testes atualizados e passando (398/398)

[20/05]
    (18:30)Criação de arquivos e publicação no GitHub

[21/05]
    (09:43)Criação de menu
    Botoes iniciais funcionando
    Redirecionamento pro jogo funcionando
    Protótipo de movimentação funcionando
        ->bloco branco e chão com física criados
    (11:58)Bug infernal do player colidir no meio da tela
    (12:56)Origem do bug encontrada
    Câmera não esta seguindo corretamente
    (13:30)Conclusão: Não era bug.
    O gênio que estava codando esqueceu que se você tem um chão plano parece que o player ta parado
    (13:36) Teste de plataformas com fisica
    (17:52) Feito o efeito de paralaxe na Página Inicial
    (19:29) Botão de Controles feito

[21/05]
    (21:35) criaçao do inventario, e esc, com botao menu principal e continuar e pulo duplo e tela cheia, muitos bugs de inventario e bugs de menu de hitbox
    (22:36) Inimigos criados, sistema de ataque criado
    (23:10) Foi feito o html de stamina e vida
    (23:12) ataque melhorado
    (23:49) Foi feito a aprimoração visual da barra de stamina e vida

[22/05]
    (19:26) Reformulação do créditos em questão das cores da área de creditos, e na parte dos controles foi integrado os controles normais com os controles planejados, unindo todos em um só
    (20:20) fazendo sistema de stamina e vida descer de acordo com o dano do inimigo e staminar descer de acordo que corre e do pulo duplo

[23/05]
    (09:51) Problema no efeito paralax da tela inicial resolvido
    (18:00) Problema com o inventario, crash ao apertar "f" resolvido
    (18:42) Efeito paralaxe do mapa principal aplicado (fase experimental)
    (19:24) bug com pngs no paralaxe
    (21:17) correções de bugs
    (21:55) Foi criada a tela de loading, para dividir iniciar jogo e entrar no jogo
    (22:26) Criado o sistema de carregamento de volta para o menu principal, JOGO > Menu principal aparece uma tela preta e logo aparece o menu
    
[25/05]
    (17:22) Foi mexido na velocidade e no metódo de corrida do personagem para se adequadar com a animação
    (17:45) Agora o menu e o inventario se sobrepõem sobre o personagem
    
[25/05]
    (17:55) Sistema de itens na mão e usar itens adicionado
    (18:11) Sistema de hud integrado
    Itens integrados
    Uso dos itens integrados
    (20:09) sistema de inventario novo, com upgrades de arma.    
    (21:06) sistema de upgrade integrado com hud de stamina e vida
    barra de vida dos inimigos adicionada
    sistema de dano atualizado
    sistema da agua benta atualizado
    separei arquivos
    (22:02) primeiros sprites de inimigos adicionados e animados

[26/05] 
    (18:12) hitbox dos inimigos base ajustada
    tela de debug (adm) adicionada
    sistema de stamina melhorado
    (18:28) ia dos inimigos melhorada
    (19:16) lateral concertada
    (19:49) filtros adicionados

[27/05]
    (18:12) Atualização das imagens dos itens: Agua benta e cruz
    (21:42) Adicionado a Aba controles no Menu do Jogo
    (22:19) Bug resolvido da stamina e da vida na tela de carregamento
        
[28/05]
    (20:31) adicionado cena inicial em casa
    bug com a cena, background não funcionando e player estranho
    (21:27) bugs resolvidos, redimensionado, esc sem bugar mais
    primeira cena adicionada com sucesso

[29/05]
    (18:47) sprites do player adicionados no jogo principal
    bug do cenário que quebrou completamente
    (20:28) bugs resolvidos
    (23:03) Estrutura de fase 1 criada
    Baú criado com drop de alma e itens

[30/05]
    (12:17) Descrição de itens adicionada
    (13:02) Orda adicionada, inimigos aumentados, bugs resolvidos
    (12:24) sprite do player adicionado a cena inicial

[31/05]
    (16:27) Sistema de checkpoint integrado
    Bugs na stamina e estátua de checkpoint
    (17:37) bugs resolvidos

[01/06]
    (17:44) Agora e possível editar o nome do save
    (18:13) botao de continuar no menu inicial, e botao de novo jogo no carregar saves
    (19:40) bug do sofa, bug da estatua arrumados, tela final com o texto para continuar a fase

[03/06]
    (18:30) bug do inventário resolvido
    (19:49) botão continuar finalmente adicionado
    (21:06) bugs com checkpoints resolvidos
    (22:23) paralaxe da tela inicial implementado
    (23:32) Foi adicionado a logo do jogo na guia do chrome
    (00:15) arrumado quase todos os bugs  da fase 1

[04/06]
    (14:23) bug do sofa e drop dos mobs e ajuste no final da fase
    (16:11) bugs da fase 2 arrumados
    (17:30) base do sistema de loucura
    (17:50) terço na cena da casa
    (17:54) boss adicionado com sucesso

[06/06]
    (11:18) bug agua benta boss arrumado
    (11:20) velocidade do boss ajustada
    (11:37) sistema de respawn do boss ajustado
    (12:58) sistema de segundo ataque pra boss adicionado
    (13:11) efeito de dano adicionado ao player
    (15:42) bug da tela preta resolvido

[07/06]
    (13:12) fase 3 base implementada
    (19:21) checkpoint fase 2 implementado
    (21:52) Aprimoramento da tela de loading

[08/06]
    (17:43) setas e k adicionado
    (17:44) sistema de stamina ajustado na fase 2
    (17:56) respawn fase 2 reajustado
    (18:05) sistema de correr com setas adicionados na fase 1 e 2
    (21:05) feature de loucura com 30% e tremores
    (19:52) agora na tela de loading e gerado um versículo aleatório

[09/06]
    (18:53) plataforma adicionada
    (21:40) 10% de loucura feita

[10/06]
    (17:50) todas colisões da fase 2 implementada
    (18:05) scroll mudando itens e bug com "k" ajustado
    (21:23) ajuste no sistema de alma

[12/06]
    (18:55) arrumei a loucura na fase 2 e tentei fazer o inventario a parte que aumenta o nivel funcionar mas n foi
    
[11/06]
    (17:39) fase 3 removida
    (20:31) boss aumentado porém ainda fora da hitbox

[12/06]
    (20:35)sprite do boss arrumado
    (23:28) base do sistema de combate pronto

[13/06]
    (9:28) efeito de combate aprimorado com efeitos e "delays"
    (18:10) segunda parte do boss adicionada porém há bugs
    (21:48) segunda parte do boss 100% feita
    (22:22) sons de passo e corte adicionados com sucesso

[14/06]
    (20:35) Adicionado Cena final depois da Fase 2 encerrar
    (21:03) Controles sendo atualizado e reajustado
    (21:09) Balanceamento geral do jogo feito

[15/06] Dia final para entrega (ajustes)
    (17:36) FX efeito de poeira shake de ataque e film grain adicionado
    (18:50) tremor de loucura ajustado
    (19:02) hud removido da cutscene
    (19:13) som de vento adicionado
    (19:20) inventário removido da fase 2
    (19:55) som na tela inicial
    (20:39) Cutscene finalizada

[17/06]
    (17:02) sistema prévio de esquiva adicionado
    (17:30) "animação" prévia de matar o boss adicionada
    (18:00) piano na tela final adicionado
    (18:30) sistema de combate aprimorado (player vira atacando)

[18/06]
    (18:08) Sistema de esquiva e cotra ataque integrado
    sistema de fúria integrado
    (18:50) bug final arrumado

[20/06]
    (00:05) minotauro adicionado (bug de ataque)
    (12:22) bug do minotauro arrumado, atacando normalmente e dropando almas
    player atacando dos dois lados
    (16:20) sistema de esquiva ajustado e knockback do boss ajustado também

[21/06]
    (12:54) animações de pulo e minotauro ajustado
    (16:40) fase 2 arrumada
    (21:35) jogo otimizado
[22/06]
    (18:50) animaçao de morte
    (19:40) animaçao de defesa e mecanica adicionada

[23/06]
    (18:05) ajuste mobs da fase 2 não caem mais
    (18:30) debug melhorado e mobs ajustados
    (18:35) bug idle boss ajustado
    (19:00) animação de defesa adicionada na fase 2
    (19:11) tela de creditos e tela de controles ajustadas
    (21:00) Ultimos ajustes de sprite adicionados e bugs solucionados
    (22:30) Jogo executável

[24/06]
    (11:18) bug da tela de menu do executavel resolvido
    (11:50) icone adicionado

[27/06]
    (12:00) Problema de resize resolvido em todas as cenas
    Phaser Scale passou de RESIZE para FIT com resolução fixa 1280x720
    Janela Electron trava em tela cheia e suporta F11 para alternar fullscreen
    Todos os resize handlers atualizados para usar resolução lógica do jogo
    Fallback de window.innerWidth/innerHeight removido do redimensionarTelaDoJogo
    Partículas de poeira ajustadas para a resolução correta
    (14:00) Menu de configurações adicionado
    SettingsManager.js criado para gerenciar configurações com persistência em localStorage
    Toggle de tela cheia / modo janela funcional (Electron IPC + fallback browser API)
    Slider de volume master integrado no pause menu e na página inicial
    Aba "Configurações" no menu de pausa (ESC) com toggle e slider visuais em Phaser
    Overlay HTML de configurações na página inicial com estética industrial
    Electron.webPreferences com nodeIntegration habilitado para IPC funcionar
    CSS image-rendering override para suavizar texto no canvas
    Resolução de texto aumentada (mínimo 4x) para nitidez em qualquer display
    Itens futuros listados: Efeitos Sonoros, Música, Brilho, FPS, Idioma, Screen Shake
    getCenaGameplayAtiva atualizado para incluir Fase3Scene

    (16:00) Otimização de performance geral
    HUD updates condicionais (vida/stamina/loucura só atualizam quando o valor muda)
    DevTools removido do Electron
    Early-returns adicionados no updateEnemies, filmGrain e motionBlur
    Partículas de poeira reduzidas (350ms -> 600ms)
    FPS counter adicionado (canto inferior direito, toggle nas configurações)
    Toggle "Mostrar FPS" funcional no menu inicial e no pause menu

[28/06]
    (20:04) Orbes de almas adicionadas
    (20:08) Orbes melhoradas

[01/11]
    (22:13) Reformulação do inventário e sistema de progressão
        -> InventarioManager unificado: itens, almas e progressão em fonte única
        -> Progressão linear de 5 níveis para Arma, Vida e Stamina gastando almas
        -> Cada nó de progressão tem descrição e lore próprios
        -> ITEM_DATA expandido com descrição, lore, ícone e limite de pilha
        -> Overlay do inventário redesenhado em pixel art (fonte Press Start 2P)
        -> Navegação por teclado: TAB alterna abas, setas navegam, ENTER confirma
        -> Tooltips com descrição prática e lore de cada item
        -> Novos ícones de progressão em assets/ui (placeholders SVG)
        -> SaveManager sincronizado com itens, almas e bônus de progressão
        -> Testes de progressão adicionados e suíte completa atualizada

[02/11]
    (14:30) Redesign completo do HUD (Vida, Vigor, Loucura)
        -> Estética pixel-art industrial/decadente condizente com o tema pós-apocalíptico bíblico
        -> Painel com cantos decorativos, borda dourada (#c89733) e textura de scanline sutil
        -> Barras com gradientes temáticos: sangue seco (Vida), âmbar/dourado (Vigor), vinho corrompido (Loucura)
        -> Marcadores de threshold visuais na barra de Loucura (10%, 30%, 45%) que pulsam ao serem atingidos
        -> Estado crítico (≤30% vida) com pulso vermelho e label alerta
        -> Modo Loucura 100% (boss final): painel corrompe, borda pulsa vermelho, barra queima
        -> Integração nativa com LoucuraOverlay: vida/vigor somem suavemente, loucura ganha foco
        -> Suporte a prefers-reduced-motion para acessibilidade
        -> API preservada (atualizarVida, atualizarStamina, atualizarLoucura, setLoucuraOverlayActive)
        -> LoucuraOverlay simplificado: delega controle visual para CSS do HUD

[02/11]
    (16:45) HUD: controle de visibilidade por cena + painel mais largo e funcional
        -> HUD só aparece em cenas de gameplay (CenaJogo, Fase2Scene, Fase3Scene)
        -> Oculto em Loading, CenaCutscene, CasaScene, CenaFinal
        -> Controlador centralizado em main.js escuta scenestart/scenestop
        -> Painel expandido (min-width 280px, max-width 340px) com header "STATUS"
        -> Ícones decorativos por stat (coração, hexágono, círculo corrompido)
        -> Animação de entrada suave (slide-in) ao aparecer
        -> Inicialização automática de valores máximos ao entrar na gameplay

[02/11]
    (18:20) HUD: correção de overflow + estética orgânica/atmosférica
        -> HUD oculto em CenaCutscene e CasaScene (lista de cenas bloqueadas expandida)
        -> Barras internas contidas: overflow:hidden + border-radius no fundo e preenchimento
        -> Removidos marcadores de threshold da Vida (visual noise)
        -> Cores mais terrosas/decadentes: sangue seco, âmbar envelhecido, vinho corrompido
        -> Scanlines mais sutis, cantos menores, bordas mais orgânicas
        -> Sombras e brilhos internos suavizados para sensação de "peso" e idade

[02/11]
    (20:15) HUD: sistema de fade automático por inatividade
        -> HUD some após 5s sem atacar, tomar dano, boss fight ou apertar Tab
        -> Fade out suave (800ms) e fade in rápido (400ms)
        -> Mostra HUD ao: atacar (combo), tomar dano (hitPlayer), iniciar boss fight, apertar Tab
        -> Mantém HUD visível durante boss fights (força visível)
        -> Controlador centralizado em main.js (__hudFadeManager)
        -> API no iframe HUD: hudFadeCommand('fadeIn'|'fadeOut')
        -> Não afeta cenas onde HUD já é oculto (Loading, Cutscene, Casa, Final)

[02/11]
    (22:30) HUD: correção do sistema de fade - unificação de controle de visibilidade
        -> Removido sistema antigo setHudVisible/setHudVisible que conflitava com fade system
        -> Agora apenas __hudFadeManager controla visibilidade (onSceneAllowsHud, onActivity, onBossFight)
        -> Atraso de auto-hide corrigido para 15 segundos (era 5s)
        -> hudFadeCommand no HUD.html atualiza corretamente estado hudVisible
        -> Painel HUD inicia oculto (display: none) sem animação de entrada forçada
        -> Removida animação CSS .entering obsoleta
        -> 5 testes automatizados adicionados em tests/gameplay/hudFade.test.js

[02/11]
    (23:45) HUD: correção de fila de comandos para iframe não pronto
        -> Restaurado rastreamento de prontidão do iframe (_hudIframeReady, _pendingHudFadeCommands)
        -> Comandos de fade agora são enfileirados se iframe ainda não carregou
        -> HUD.html notifica parent via __hudController.markIframeReady() no onload
        -> _checkIframeReady() verifica prontidão na inicialização do jogo
        -> Flush automático da fila quando iframe sinaliza ready

[02/11]
    (23:59) HUD: causa raiz corrigida - eventos de cena do Phaser
        -> Removida assinatura inválida game.events.on("scenestart"/"scenestop") (nunca disparava)
        -> Phaser emite START/SHUTDOWN no emitter de cada cena (scene.events), não em game.events
        -> _attachHudSceneListeners() anexa listeners start/shutdown/destroy em todas as cenas no ready
        -> Sync inicial aplica o estado da cena já ativa (CenaLoading inicia antes do hook)
        -> Como sceneAllowsHud ficava false, onActivity() (ataque/dano/Tab) retornava cedo e não mostrava HUD
        -> _markIframeReady() agora também exibe o iframe no parent (não depende de window.frameElement)
        -> _setupHudIframe() adiciona listener de load + retry de 100ms até o iframe ficar pronto
        -> Testes: tests/gameplay/hudSceneEvents.test.js (diagnóstico + integração scene start -> fadeIn)
[05/11]
    (09:54) Iluminação: fade por tipo de luz e luz da cruz (WIP)
        -> usingCruz no estado do player para iluminação
        -> Fades configuráveis por ataque, defesa, pulo duplo e cruz
        -> Pipeline EdgeGaussianBlur experimental (ainda não registrado)
        -> Nota: suíte de regressão a ser corrigida no próximo commit

[05/11]
    (10:05) Correções de save, iluminação e respawn
        -> Novo jogo não usa mais localStorage.clear(); preserva atf_settings, atf_save e checkpoints
        -> Fade da iluminação corrigido: config por tipo + fade-in/fade-out funcional
        -> Checkpoint restaura a progressão (arma, vida, stamina) do slot
        -> Respawn usa vida máxima evoluída e reseta esquiva, contra-ataque e stamina
        -> Testes novos: novo jogo, fade, progressão de checkpoint e respawn

[10/11]
    (12:34) Correção do vazamento de progresso entre jornadas
        -> Nova jornada agora limpa atf_save, almas, itens e níveis de progressão
        -> Vida, stamina, dano e custos voltam aos valores iniciais ao começar do zero
        -> Configurações e slots de checkpoint continuam preservados
        -> Carregamento ignora autosave/checkpoint corrompido em vez de quebrar
        -> Progressão inválida é normalizada ao carregar o inventário
        -> Testes novos: reset de nova jornada, save corrompido e normalização
    (12:34) Apartamento passa pelo corredor antes do mundo exterior
        -> Nova CorredorScene com transição para CenaJogo
        -> CasaScene carrega Apartamento.png e nuvens animadas

[11/11]
    (14:00) Reformulação completa do sistema de configurações (menu e pausa)
        -> AudioManager centraliza barramentos master/música/efeitos e áudios HTML
        -> Sliders de música e efeitos agora afetam o áudio real; volume geral respeitado
        -> Screen Shake e Reduzir Movimento ligados a todos os tremores de câmera
        -> Fullscreen unificado; Electron honra o valor salvo ao iniciar e sincroniza com o SO
        -> Brilho aplicado ao alvo correto e percentual corrigido no menu de pausa
        -> Opção de resolução removida (resolução lógica fixa 1280x720 com FIT)
        -> Menu de pausa: fundo restaurado ao fechar config e opções ocultas não clicáveis
        -> Navegação por teclado nas configurações do pause; toggles com ARIA no menu
        -> Botão Restaurar Padrões nos dois menus; validação e migração de settings
        -> SettingsManager carregado nas páginas de saves, controles e créditos
        -> Testes novos: AudioManager, migração, validação, shake e fullscreen

[12/11]
    (15:30) Modo sobrevivência cooperativo local (2 jogadores) implementado
        -> CoopSurvivalSystem.js: ondas progressivas (10 fases), escalonamento de HP/dano/velocidade
        -> Spawn de fantasmas e minotauros com IA, power-ups, vida compartilhada, revive por almas
        -> Combo attacks, esquiva, defesa para ambos jogadores (teclado + gamepad)
        -> CoopSurvivalScene.js: HUD dual, background paralaxe, partículas, input unificado
        -> CoopPauseScene.js: menu pausa com continuar/reiniciar/menu principal
        -> Integração em jogo.html (ordem de scripts) e main.js (cenas registradas)
        -> Testes: 22 testes unitários (coopSurvival.test.js) + 8 testes de cena (coopSurvivalScene.test.js)
        -> Assets: allowlist opcional atualizada para placeholders de som
        -> Suíte completa: 393 testes passando (regressão zero)
    (16:15) Botão "Sobrevivência Cooperativa" adicionado à página inicial
        -> Pg_inicial.html: link direto para jogo.html?mode=survival
        -> main.js: irParaProximaCena detecta mode=survival e inicia CoopSurvivalScene
    (17:00) Correção: CoopSurvivalScene carrega spritesheets do player e cria animações
        -> preload() adicionado com idle, walk, run, jump, jump2, morte, defesa, ataque_2, ataque_3
        -> _criarAnimacoes() replica animações da CenaJogo (player, fantasmas, minotauros)
        -> Corrigido tela preta / players invisíveis / movimento não funcionando

[23/11]
    (14:30) Correção tela preta no modo sobrevivência + simplificação de controles
        -> CoopSurvivalScene.preload(): adicionado fx_poeira, nuvens, cruz, agua_benta
        -> CoopSurvivalSystem: removido suporte a gamepad e p2alt (IJKL)
        -> Controles simplificados: P1 = WASD + Q/E/Space/Shift/L | P2 = Setas + Num1/2/Enter/Num0/Num9
        -> Power-ups reduzidos para apenas cruz e agua_benta (ícones inexistentes removidos)
        -> HUD de controles atualizado com layout simplificado
        -> Testes atualizados (coopSurvival.test.js, coopSurvivalScene.test.js)
        -> Suíte completa: 393 testes passando
    (16:45) Correção definitiva tela preta: tratamento de erro WebGL para texturas grandes
        -> CoopSurvivalScene.preload(): listener 'loaderror' para nuvens.png (6000x720 excede limite WebGL em alguns dispositivos)
        -> _criarBackground(): fallback procedural com graphics se nuvens falhar ao carregar
        -> _desenharNevoaProcedural(): névoa animada leve sem depender de textura grande
        -> CoopSurvivalSystem: removido código de gamepad não utilizado (usarGamepad, gamepadConnected, gamepads)
        -> Suíte completa: 393 testes passando
    (19:30) Modernização completa da experiência visual e gameplay do modo sobrevivência
        -> Fundo multi-camadas: 3 camadas de estrelas, lua com glow, montanhas, névoa animada, partículas atmosféricas
        -> Chão detalhado: rachaduras, destroços, poças, linha de glow na borda superior
        -> Inimigos melhorados: stats base aumentados, animações de spawn, flash de hit, partículas de dano, explosões de morte com alma, barras de HP com glow
        -> Sistema de ondas: partículas de celebração, flash de tela, anel expansivo, mensagem secundária "Prepare-se para a próxima onda"
        -> HUD redesenhado (graphics-based): barra de vida com borda animada, badges de onda/almas com ícones, painéis de jogador com stamina glow
        -> Game over cinemático: título animado com shake/glow, painel de estatísticas, botões interativos (Reiniciar/Menu) com hover/teclado
        -> Mapa expandido: largura de 18000 para 50000, escalonamento de ondas e contagem de inimigos aumentados
        -> Físicas corrigidas: fantasmas flutuam com onda senoidal, minotauros clampados ao chão
        -> Suíte completa: 393 testes passando (regressão zero)
    (20:15) Correção câmera: posicionamento imediato no spawn dos jogadores
        -> CoopSurvivalScene.create(): força scrollX/scrollY da câmera para o cameraTarget após init()
        -> Evita transição longa do lerp (0.1) que mostrava céu vazio enquanto câmera viajava de (0,0) para x=25000
        -> Jogadores, chão, inimigos e HUD agora aparecem instantaneamente
        -> Suíte completa: 393 testes passando
    (21:00) Correções no Game Over e Menu Pausa (coop survival)
        -> CoopPauseScene._menuPrincipal(): redireciona para Pg_inicial.html (antes usava MenuScene inexistente)
        -> CoopSurvivalScene._voltarAoMenu(): redireciona para Pg_inicial.html (antes usava PgInicialScene inexistente)
        -> _onGameOver(): removido fadeOut(1000) que causava tela preta; game over aparece imediatamente
        -> _mostrarTelaGameOver(): título "VOCÊ MORREU", botões "RESPAWN (R)" (verde) e "MENU PRINCIPAL (ESC)"
        -> Suíte completa: 393 testes passando
    (23/11)
        (21:30) Balanceamento e polimento do modo sobrevivência cooperativa
            -> Knockback reduzido: 400→150 (X), -200→-100 (Y) — fantasmas não empurram mais o jogador eternamente
            -> HP inimigos reduzido: Fantasma 120→80, Minotauro 800→450
            -> Dano base jogador aumentado: 25→35
            -> Escalonamento de onda mais leve: Fantasma 1.07→1.05, Minotauro 1.1→1.07
            -> Removidos todos os camera.shake() (tremor de tela)
            -> Removida mensagem "JOGADOR X CAIU!"
            -> HUD verificado: container com scrollFactor(0), posições P1(30)/P2(w-230)
            -> Testes atualizados para novos valores de HP
            -> Suíte completa: 393 testes passando
        (23:00) Correções de colisão, HUD e visibilidade (coop survival)
            -> Collision groups: players e inimigos não colidem fisicamente (evita empurrão do fantasma)
            -> Fallback condicional para testes (fake Phaser não tem setCollisionGroup)
            -> Vida individual P1/P2 funcionando: barras de HP nos painéis laterais atualizam corretamente
            -> Textos do HUD mais legíveis: fills brancos/brilhantes, strokes 3-5px, cores saturadas
            -> Posicionamento HUD: P1(30), P2(w-230), badges onda/almas centralizados
            -> Suíte completa: 393 testes passando
        (23:15) HUD totalmente refeito - painéis visíveis, textos brancos, sem cutoff
            -> Painéis P1/P2 reposicionados: P1 centro em x=140, P2 centro em w-140 (totalmente on-screen)
            -> Background dos painéis mais claro (0x1a1a2e @ 0.98), bordas grossas coloridas (3px)
            -> Barras de HP/Stamina com fundo visível (0x0d0d1a @ 0.9), borda 2px
            -> Textos todos brancos (#ffffff) com stroke preto 3px, negrito
            -> Badges Onda/Almas com bordas coloridas brilhantes (azul/rosa) e glow interno
            -> Barra de vida compartilhada fundo mais claro (0x1a1a2e), borda 3px
            -> Suíte completa: 393 testes passando
        (23:30) Textos brancos em todas as telas (HUD, pausa, game over, mensagens)
            -> PauseScene: opções, stats e controles com fill branco + stroke preto 3px
            -> GameOver: título, subtítulo, stats, botões com fill branco + stroke preto
            -> Mensagens centrais/secundárias: stroke preto 5px garantido
            -> _atualizarOnda usa novos tamanhos de badge (180x50) e cor azul correta
            -> Suíte completa: 393 testes passando
        (23:45) Correção definitiva de cor dos textos - setFill explícito em todos objetos
            -> Adicionado .setFill('#ffffff') em todos textos do HUD (paineis P1/P2, badges, vida, controles)
            -> Adicionado .setFill() em PauseScene (título, stats, opções, controles)  
            -> Adicionado .setFill() em GameOver (título, subtítulo, stats, botões)
            -> Ícone de arma (⚔) agora tem fill branco + stroke preto
            -> Garante cor branca mesmo se renderer Phaser não aplicar fill do construtor
            -> Suíte completa: 393 testes passando
        (24:00) Textos brancos em TODAS as telas HTML/CSS (menu, controles, saves, créditos)
            -> Pg_inicial.css: botões menu (#ffffff), configs (#ffffff), exit overlay (#ffffff)
            -> controles.html: body (#ffffff), ações (#ffffff), descrições (#cccccc), voltar (#ffffff)
            -> saves.html: body (#ffffff), slots (#ffffff), botões (#ffffff), dialogs (#ffffff)
            -> creditos.html: título (#ffffff), funções (#ffffff), nomes (#ffffff), rodapé (#ffffff)
            -> Todos com text-shadow preto para legibilidade sobre fundos escuros
            -> Suíte completa: 393 testes passando
        (24:15) HUD Coop Survival - constantes centralizadas e screen shake no container inteiro
            -> CoopSurvivalScene: HUD_TEXT_COLOR, HUD_TEXT_STROKE, HUD_TEXT_STROKE_THICKNESS, HUD_TEXT_FONT, HUD_TEXT_FONT_STYLE
            -> Todos textos do HUD usam constantes: vida compartilhada, badges onda/almas, painéis P1/P2 (nome, HP, stamina, arma, status), controles, mensagem central
            -> CoopPauseScene e Game Over referenciam as mesmas constantes para consistência
            -> Screen shake: hudContainer com setScrollFactor(0) recebe offset manual da câmera em _aplicarShakeHUD()
            -> Graphics e textos filhos NÃO têm setScrollFactor(0) individual - só o container pai
            -> Resultado: molduras, fundos, barras, ícones e textos tremem juntos como uma unidade
            -> Suíte completa: 393 testes passando
        (24:30) Correção do bug de texto preto - stroke fino (1px) e fill branco garantido
            -> Causa: HUD_TEXT_STROKE_THICKNESS = 3 era grosso demais para fontes pequenas (11-12px), cobria o fill branco
            -> Sintoma: todo texto aparecia preto; apenas ":" (caractere estreito) mostrava fill branco no centro
            -> Fix: HUD_TEXT_STROKE_THICKNESS reduzido de 3 para 1 em CoopSurvivalScene
            -> Todos strokeThickness hardcoded (4, 5, 6) substituídos pela constante ou valores proporcionais (2 para textos grandes)
            -> CoopPauseScene: setStroke hardcoded 3 → constante
            -> Game Over: título 72px (3), subtítulo 24px (2), stats valores 48/36px (2), labels 14px (1)
            -> Ordem de desenho Phaser: stroke (atrás) → fill (frente) - agora visível com stroke fino
            -> Suíte completa: 393 testes passando
        (24:45) Legibilidade total do HUD - todos textos brancos, status vibrantes, controles reposicionados
            -> INIMIGOS: 5 já usava HUD_TEXT_COLOR (branco) - confirmado funcionando
            -> Stamina "120 / 120" já usava HUD_TEXT_COLOR (branco) - confirmado
            -> ESPADA já usava HUD_TEXT_COLOR (branco) - confirmado
            -> Status VIVO: #44ff44 → #55ff55 (verde mais claro/vibrante)
            -> Status CAÍDO: #ff3333 → #ff5555 (vermelho mais claro/vibrante)
            -> Nome P1/P2 caído: #ff3333 → #ff5555 (vermelho claro)
            -> Cores de status guardadas no objeto hud (STATUS_VIVO_COLOR, STATUS_CAIDO_COLOR)
            -> Controles rodapé: fonte 10px→9px, posição h-20→h-5 (abaixo dos painéis, sem sobreposição)
            -> Todos textos usam HUD_TEXT_FONT ('Courier New') consistentemente
            -> Suíte completa: 393 testes passando
        (25:00) Varredura completa de TODOS os textos do CoopSurvivalScene - consistência total
            -> Ícones (⚔, ✦): fontFamily 'Arial' → HUD_TEXT_FONT (Courier New) para consistência
            -> mensagemCentral: strokeThickness 2 → constante (1px)
            -> _mostrarMensagemSecundaria: 'Courier New' hardcoded → HUD_TEXT_FONT, fontStyle 'bold' → HUD_TEXT_FONT_STYLE, strokeThickness 5 → 2, stroke '#000000' → HUD_TEXT_STROKE
            -> Game Over TÍTULO: #ff3333 (vermelho escuro) → #ff5555 (vermelho claro/alerta), strokeThickness 3 → 2
            -> Game Over SUBTÍTULO: #cccccc (cinza) → HUD_TEXT_COLOR (branco), fontStyle 'italic' → HUD_TEXT_FONT_STYLE, strokeThickness 2 → 1
            -> Game Over ONDAS SOBREVIVIDAS label: strokeThickness 2 → 1
            -> Game Over ALMAS COLETADAS label: strokeThickness 2 → 1 (já usava constante)
            -> Game Over valores (ondas/almas): mantidos dourado/ciano como destaque, strokeThickness 2
            -> Botões Game Over: já usavam constantes
            -> _criarHUDPlayer armaIcon: 'Arial' → HUD_TEXT_FONT
            -> Todos textos agora usam: fill branco (#FFFFFF) por padrão, stroke preto 1px, fonte Courier New bold
            -> Exceções permitidas: VIVO (#55FF55), CAÍDO (#FF5555), alertas (título Game Over #FF5555, powerText #FFFF55), destaques (ondasValor #C89733, almasValor #44DDFF)
            -> Ordem de desenho Phaser: barras (graphics) → texto (depth 1004) → sem clipping
            -> Suíte completa: 393 testes passando
        (25:15) Barras de vida/stamina - texto branco garantido sobre qualquer cor de barra
            -> Problema: texto "200 / 200", "110 / 200", "120 / 120" aparecia preto na renderização real
            -> Causa: depth do texto (1003/1004) insuficiente para garantir renderização acima do graphics da barra em containers
            -> Fix: depth de todos os textos de barra aumentado para 2000 (muito acima de graphics 1000-1003)
            -> Fix: setColor(HUD_TEXT_COLOR) explícito nas funções de atualização (atualizarVida, _atualizarVidaHUD, _atualizarStaminaHUD) como segurança
            -> Textos afetados: vidaText (barra central), hpText (P1/P2), staminaText (P1/P2)
            -> Ordem final: bg (1000) → bar (1001) → glow (1002/1003) → texto (2000) → sem clipping, legível em verde/amarelo/vermelho/preto
            -> Suíte completa: 393 testes passando
        (25:30) Sistema centralizado TextStyle.js - consistência total de textos no projeto
            -> Criado js/systems/TextStyle.js como única fonte de verdade para estilos de texto
            -> Constantes: BASE (fill #FFFFFF, stroke #000000 1px, Courier New bold), STATUS (VIVO #55FF55, CAÍDO #FF5555), SIZE (TINY 9px até MASSIVE 72px)
            -> Helpers: drawText, drawHUDText, drawBarText, drawStatusText, drawControlsText, drawTitleText, drawSubtitleText, drawHighlightValue, drawHighlightLabel, drawButtonText, drawDebugText, drawCutsceneText, drawPromptText
            -> Profundidade 2000 para textos de barra (acima de graphics 1000-1003)
            -> CoopSurvivalScene: todos textos HUD migrados (vidaText, ondaIcon, ondaText, inimigosText, almasIcon, almasText, controlesText, mensagemCentral, painéis P1/P2: nome, hpText, staminaText, armaIcon, armaText, statusText, powerText, debugText, game over textos)
            -> CoopPauseScene: título, statsText, textos de botões, controlesText migrados
            -> TextStyle.js adicionado em html/jogo.html antes das cenas
            -> Ordem de desenho: stroke atrás → fill frente (Phaser); stroke 1px em fontes 11-12px mostra fill branco
            -> Suíte completa: 393 testes passando
        (25:45) Sistema unificado GroundBackgroundSystem.js - chão contínuo, parallax, sombras e depth sorting
            -> Criado js/systems/GroundBackgroundSystem.js como sistema centralizado de chão e background
            -> Chão contínuo uniforme: linha de chão única (y=680) em toda largura do mapa, textura procedural pedra/terra escura com rachaduras, pedras, musgo, poças
            -> Background 5 camadas com parallax: estrelas distantes (0.03), médias (0.1), próximas (0.25), lua (0.08), montanhas/silhuetas (0.35), névoa procedural (0.7)
            -> Sombras ovais semitransparentes sob player e inimigos (alpha 0.35, escala com altura do pulo)
            -> Depth sorting por Y: entidades com Y maior (mais embaixo) renderizam na frente (depth base 10 + índice)
            -> HUD panels semi-transparentes (bg 0x0a0806 @ 0.75, bordas 0.8) para não esconder chão/inimigos atrás
            -> Escala responsiva: canvas ajusta a 98% da janela para evitar barra de tarefas cobrindo rodapé
            -> Integrado em main.js (CenaJogo) e CoopSurvivalScene.js
            -> GroundBackgroundSystem.js adicionado em html/jogo.html antes das cenas
            -> Suíte completa: 393 testes passando
    [28/11]
        (13:52) Estrutura inicial de suporte a celular
            -> Criado js/systems/MobileSupport.js: detecção por ?mobile=1/0, userAgentData, pointer coarse e userAgent
            -> Botões touch convertidos em eventos de teclado virtuais (A/D, ESPAÇO, SHIFT, K, L, Q, F, E, 1/2/3, ESC)
            -> Criado css/mobile.css: controles na tela, touch-action none e aviso para girar o celular
            -> jogo.html carrega MobileSupport.js e css/mobile.css antes de main.js
            -> Pg_inicial.html esconde "Sobrevivência Cooperativa" e "Sair" no celular
            -> main.js esconde controles fora das cenas de gameplay e bloqueia ?mode=survival no celular
            -> Novos testes: mobileSupport.test.js, mobileWeb.test.js e mobileCoop.test.js
        (14:20) Correções no suporte mobile
            -> D-pad com cima/baixo para menus e inventário; botões com feedback visual e pointerleave
            -> sessionStorage preserva ?mobile=1/0 entre páginas do menu/jogo
            -> Controles ocultos durante pausa; toque no canvas não dispara ataque no mobile
            -> Prompts de interação mostram USAR no mobile; loading aceita toque
            -> viewport-fit=cover e safe-area para notch; layout responsivo dos botões
            -> Suíte completa: 473 testes passando
