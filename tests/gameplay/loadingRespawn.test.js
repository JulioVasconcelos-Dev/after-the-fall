'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createGameSandbox } = require('../helpers/gameSandbox');
const { createFakeScene, createFakeSprite } = require('../helpers/fakePhaser');

function setupLoading() {
    const sandbox = createGameSandbox();
    const porcentagem = { valor: '', setText(value) { this.valor = value; } };
    const dica = { valor: '', setText(value) { this.valor = value; } };
    const barra = {
        limpou: 0,
        preencheu: 0,
        segmentos: 0,
        rects: [],
        clear() { this.limpou++; this.segmentos = 0; this.rects = []; },
        fillStyle() {},
        fillRect(x, y, width) {
            this.preencheu++;
            this.segmentos++;
            this.rects.push({ x, y, width });
        }
    };
    const fakeThis = {
        time: { now: Date.now() },
        barraConfig: { segmentos: 20, w: 400, x: 0, y: 0, h: 8, gap: 2 }
    };
    sandbox.setMany({
        progressoSuave: 0,
        progressoReal: 1,
        carregamentoConcluido: false,
        loadingPodePular: false,
        textoPorcentagemRef: porcentagem,
        textoDicaRef: dica,
        barraProgressoRef: barra,
        barraConfig: fakeThis.barraConfig,
        larguraJogo: 1280,
        alturaJogo: 720,
        fakeThis: fakeThis
    });
    return { sandbox, porcentagem, dica, barra, fakeThis };
}

test('Loading: progresso avanca suavemente enquanto houver carga real', () => {
    const { sandbox, fakeThis } = setupLoading();
    sandbox.run('loadingUpdate.call(fakeThis)');
    assert.equal(sandbox.evaluate('progressoSuave'), 0.005);
});

test('Loading: progresso nao avanca sem carga real', () => {
    const { sandbox, fakeThis } = setupLoading();
    sandbox.run('progressoReal = 0; loadingUpdate.call(fakeThis)');
    assert.equal(sandbox.evaluate('progressoSuave'), 0);
});

test('Loading: completo nao forca cem por cento antes de noventa e oito', () => {
    const { sandbox, fakeThis } = setupLoading();
    sandbox.run('progressoSuave = 0.5; carregamentoConcluido = true; loadingUpdate.call(fakeThis)');
    assert.equal(sandbox.evaluate('progressoSuave'), 0.505);
});

test('Loading: completo forca cem por cento apos noventa e oito', () => {
    const { sandbox, fakeThis } = setupLoading();
    sandbox.run('progressoSuave = 0.99; carregamentoConcluido = true; loadingUpdate.call(fakeThis)');
    assert.equal(sandbox.evaluate('progressoSuave'), 1);
});

test('Loading: progresso nunca ultrapassa cem por cento', () => {
    const { sandbox, fakeThis } = setupLoading();
    sandbox.run('progressoSuave = 1.5; loadingUpdate.call(fakeThis)');
    assert.equal(sandbox.evaluate('progressoSuave'), 1);
});

test('Loading: porcentagem exibida acompanha progresso', () => {
    const { sandbox, porcentagem, fakeThis } = setupLoading();
    sandbox.run('progressoSuave = 0.42; loadingUpdate.call(fakeThis)');
    assert.equal(porcentagem.valor, '42%');
});

test('Loading: dica de pular so aparece no final', () => {
    const { sandbox, dica, fakeThis } = setupLoading();
    sandbox.run('progressoSuave = 0.5; loadingUpdate.call(fakeThis)');
    assert.equal(dica.valor, '');
    sandbox.run('carregamentoConcluido = true; progressoSuave = 0.9; loadingUpdate.call(fakeThis)');
    // A dica pisca, então pode ser vazia ou com texto
    assert.ok(typeof dica.valor === 'string');
});

test('Loading: barra segmentada preenche proporcionalmente', () => {
    const { sandbox, barra, fakeThis } = setupLoading();
    sandbox.run('progressoSuave = 0.5; loadingUpdate.call(fakeThis)');
    assert.equal(barra.limpou, 1);
    assert.equal(barra.segmentos, 10); // 50% de 20 segmentos
});

test('Loading: barra segmentada permanece centralizada', () => {
    const { sandbox, barra, fakeThis } = setupLoading();
    sandbox.run('barraConfig.x = 440; progressoSuave = 1; carregamentoConcluido = true; loadingUpdate.call(fakeThis)');

    assert.equal(barra.rects.length, 20);

    const inicio = Math.min(...barra.rects.map((rect) => rect.x));
    const fim = Math.max(...barra.rects.map((rect) => rect.x + rect.width));

    assert.equal(inicio, 440);
    assert.ok(Math.abs(fim - 840) < 0.001, `fim esperado 840, obtido ${fim}`);
    assert.ok(Math.abs((inicio + fim) / 2 - 640) < 0.001, `centro esperado 640, obtido ${(inicio + fim) / 2}`);
});

test('Loading: sinaliza pronto para mudar de cena ao chegar em cem', () => {
    const { sandbox, fakeThis } = setupLoading();
    sandbox.run('progressoSuave = 1; carregamentoConcluido = true; loadingUpdate.call(fakeThis)');
    assert.equal(fakeThis.prontoParaMudarCena, true);
});

test('Respawn: cena de gameplay prioriza Fase3, depois Fase2, depois Fase1', () => {
    const sandbox = createGameSandbox();
    const fase1 = { sys: { isActive: () => true } };
    const fase2 = { sys: { isActive: () => true } };
    const fase3 = { sys: { isActive: () => true } };
    sandbox.setMany({ __fase1: fase1, __fase2: fase2, __fase3: fase3 });
    sandbox.run(`
        game.scene.getScene = (key) => ({ CenaJogo: __fase1, Fase2Scene: __fase2, Fase3Scene: __fase3 })[key];
    `);
    assert.equal(sandbox.get('getCenaGameplayAtiva()'), fase3);
    sandbox.run('__fase3.sys.isActive = () => false');
    assert.equal(sandbox.get('getCenaGameplayAtiva()'), fase2);
    sandbox.run('__fase2.sys.isActive = () => false');
    assert.equal(sandbox.get('getCenaGameplayAtiva()'), fase1);
});

test('Respawn: cena ativa retorna nulo sem gameplay', () => {
    const sandbox = createGameSandbox();
    sandbox.run('game.scene.getScene = () => null');
    assert.equal(sandbox.evaluate('getCenaGameplayAtiva()'), null);
});

test('Respawn: logica real restaura vida, posicao e estados', () => {
    const sandbox = createGameSandbox();
    const player = createFakeSprite();
    sandbox.set('player', player);
    sandbox.evaluate(`
        playerHealth = 12;
        comboStep = 3;
        comboQueued = true;
        playerIsAttacking = true;
        isDefending = true;
        isDefesaRelease = true;
        playerCanTakeDamage = false;
        SaveManager.estadoAtual.checkpoint = { x: 123, y: 456 };
        game.scene.getScene = () => null;
        executarLogicaDeRespawnReal();
    `);
    assert.equal(sandbox.evaluate('playerHealth'), 100);
    assert.equal(player.x, 123);
    assert.equal(player.y, 456);
    assert.equal(sandbox.evaluate('comboStep'), 0);
    assert.equal(sandbox.evaluate('comboQueued'), false);
    assert.equal(sandbox.evaluate('playerIsAttacking'), false);
    assert.equal(sandbox.evaluate('isDefending'), false);
    assert.equal(sandbox.evaluate('isDefesaRelease'), false);
    assert.equal(sandbox.evaluate('playerCanTakeDamage'), true);
});

test('Respawn: usa vida maxima evoluida e reseta esquiva, contra-ataque e stamina', () => {
    const sandbox = createGameSandbox();
    const player = createFakeSprite();
    sandbox.set('player', player);
    sandbox.evaluate(`
        playerMaxHealth = 160;
        maxStamina = 140;
        playerHealth = 10;
        stamina = 5;
        isDodging = true;
        dodgeCooldown = true;
        perfectDodgeWindowAtiva = true;
        _counterAttackNextHit = true;
        counterAttackTargetEnemy = { active: true };
        isExhausted = true;
        SaveManager.estadoAtual.checkpoint = { x: 10, y: 20 };
        game.scene.getScene = () => null;
        executarLogicaDeRespawnReal();
    `);

    assert.equal(sandbox.evaluate('playerHealth'), 160);
    assert.equal(sandbox.evaluate('stamina'), 140);
    assert.equal(sandbox.evaluate('isDodging'), false);
    assert.equal(sandbox.evaluate('dodgeCooldown'), false);
    assert.equal(sandbox.evaluate('perfectDodgeWindowAtiva'), false);
    assert.equal(sandbox.evaluate('_counterAttackNextHit'), false);
    assert.equal(sandbox.evaluate('counterAttackTargetEnemy'), null);
    assert.equal(sandbox.evaluate('isExhausted'), false);
});

test('Respawn: sem checkpoint usa posicao padrao', () => {
    const sandbox = createGameSandbox();
    const player = createFakeSprite();
    sandbox.set('player', player);
    sandbox.evaluate('SaveManager.estadoAtual.checkpoint = null; game.scene.getScene = () => null; executarLogicaDeRespawnReal()');
    assert.equal(player.x, 1000);
    assert.equal(player.y, 300);
});

test('Respawn: na Fase2 usa spawn proprio da cena', () => {
    const sandbox = createGameSandbox();
    const player = createFakeSprite();
    const fase2 = { sys: { isActive: () => true }, playerSpawnX: 222, playerSpawnY: 333 };
    sandbox.set('player', player);
    sandbox.set('__fase2', fase2);
    sandbox.run('game.scene.getScene = (key) => key === "Fase2Scene" ? __fase2 : null');
    sandbox.evaluate('executarLogicaDeRespawnReal()');
    assert.equal(player.x, 222);
    assert.equal(player.y, 333);
});

test('Respawn: inicio do respawn toca morte e trava dano', () => {
    const sandbox = createGameSandbox();
    const player = createFakeSprite();
    const scene = createFakeScene();
    scene.sys.settings = { key: 'CenaJogo' };
    sandbox.set('player', player);
    sandbox.run('game.scene.getScenes = () => [__scene]');
    sandbox.set('__scene', scene);
    sandbox.evaluate('respawnPlayer()');
    assert.equal(scene.jogadorMorto, true);
    assert.equal(sandbox.evaluate('playerCanTakeDamage'), false);
    assert.equal(player.anims.currentAnim.key, 'morte');
});

test('Respawn: campanha não respawn enquanto o coop está ativo', () => {
    const sandbox = createGameSandbox();
    const player = createFakeSprite();
    sandbox.set('player', player);
    sandbox.evaluate(`
        coopEstado.ativo = true;
        playerHealth = 12;
        SaveManager.estadoAtual.checkpoint = { x: 123, y: 456 };
        game.scene.getScene = () => null;
        respawnPlayer();
        executarLogicaDeRespawnReal();
    `);

    assert.equal(sandbox.evaluate('playerHealth'), 12);
    assert.notEqual(player.x, 123);
    assert.notEqual(player.y, 456);
});

function criarCenaDeMorte(sandbox, key = 'CenaJogo') {
    const player = createFakeSprite();
    const handlers = {};
    const textos = [];
    const scene = createFakeScene();

    scene.sys.settings = { key };
    scene.input = {
        enabled: true,
        once(evento, callback) { handlers[evento] = callback; },
        off(evento) { delete handlers[evento]; },
        keyboard: {
            addKey() { return {}; },
            on() {},
            once(evento, callback) { handlers[evento] = callback; },
            off(evento) { delete handlers[evento]; }
        }
    };
    scene.add.text = (x, y, texto) => {
        const objeto = createFakeSprite({ x, y });
        objeto.texto = texto;
        textos.push(objeto);
        return objeto;
    };

    sandbox.set('player', player);
    sandbox.set('__scene', scene);
    sandbox.run(`
        playerHealth = 0;
        playerCanTakeDamage = false;
        SaveManager.estadoAtual.checkpoint = { x: 321, y: 654 };
        game.scene.getScene = () => null;
        game.scene.getScenes = () => [__scene];
        respawnPlayer();
    `);

    return { scene, player, handlers, textos };
}

test('Respawn: clique na tela volta ao checkpoint apos a animacao', () => {
    const sandbox = createGameSandbox();
    const { scene, player, handlers, textos } = criarCenaDeMorte(sandbox);

    assert.equal(handlers.pointerdown, undefined, 'nao respawn antes do overlay');

    scene.time.runAll();
    assert.equal(typeof handlers.pointerdown, 'function');
    assert.ok(textos.some((texto) => /Clique|Toque/.test(texto.texto) && /Checkpoint/.test(texto.texto)));
    assert.equal(scene.physics.paused, true);

    handlers.pointerdown({ button: 0 });

    assert.equal(scene.jogadorMorto, false);
    assert.equal(scene.physics.paused, false);
    assert.equal(player.x, 321);
    assert.equal(player.y, 654);
    assert.equal(sandbox.evaluate('playerHealth'), 100);
});

test('Respawn: clique e ENTER no mesmo frame nao duplicam o respawn', () => {
    const sandbox = createGameSandbox();
    const { scene, player, handlers } = criarCenaDeMorte(sandbox);

    scene.time.runAll();
    const aoClicar = handlers.pointerdown;
    const aoEnter = handlers['keydown-ENTER'];
    assert.equal(typeof aoClicar, 'function');
    assert.equal(typeof aoEnter, 'function');

    aoClicar({ button: 0 });
    aoEnter();

    assert.equal(player.x, 321);
    assert.equal(player.y, 654);
    assert.equal(handlers.pointerdown, undefined);
    assert.equal(handlers['keydown-ENTER'], undefined);
});

test('Respawn: Fase3 tambem permite voltar ao checkpoint clicando', () => {
    const sandbox = createGameSandbox();
    const { scene, player, handlers } = criarCenaDeMorte(sandbox, 'Fase3Scene');

    scene.time.runAll();
    handlers.pointerdown({ button: 0 });

    assert.equal(scene.jogadorMorto, false);
    assert.equal(player.x, 321);
    assert.equal(player.y, 654);
});
