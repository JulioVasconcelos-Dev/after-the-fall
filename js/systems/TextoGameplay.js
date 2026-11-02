var TextoGameplay = (function () {
    var COR = {
        texto: "#ffffff",
        contorno: "#000000",
        seloPreenchido: 0xffffff,
        seloVazio: 0x000000,
        seloBorda: 0x000000
    };

    var DURACAO_ENTRADA = 140;
    var DURACAO_SAIDA = 120;
    var SELO_QUADRADO = 8;
    var SELO_ESPACO = 10;
    var SELO_BORDA = 1;

    var ESTILO_SELO = {
        fontFamily: "Courier New",
        fontSize: "14px",
        fontStyle: "bold",
        color: COR.texto,
        fill: COR.texto,
        align: "center",
        stroke: COR.contorno,
        strokeThickness: 1
    };

    function estiloPrompt(tamanho, expessura) {
        return {
            fontFamily: "Courier New",
            fontSize: tamanho + "px",
            fontStyle: "bold",
            color: COR.texto,
            fill: COR.texto,
            stroke: COR.contorno,
            strokeThickness: expessura
        };
    }

    var ESTILO_PROMPT = estiloPrompt(19, 2);
    var ESTILO_PROMPT_DESTAQUE = estiloPrompt(19, 2);

    var ESTILO_TOAST_TITULO = {
        fontFamily: "Courier New",
        fontSize: "28px",
        fontStyle: "bold",
        color: COR.texto,
        fill: COR.texto,
        align: "center",
        stroke: COR.contorno,
        strokeThickness: 2
    };

    var ESTILO_TOAST_SUBTITULO = {
        fontFamily: "Courier New",
        fontSize: "16px",
        color: COR.texto,
        fill: COR.texto,
        align: "center",
        stroke: COR.contorno,
        strokeThickness: 2
    };

    function garantirEstado(texto) {
        if (typeof texto._atfAtivo === "undefined") {
            texto._atfAtivo = false;
            texto._atfConteudo = null;
            texto._atfDestaque = null;
        }
    }

    function cenaDoTexto(texto) {
        if (texto._atfCena) {
            return texto._atfCena;
        }
        return texto.scene || null;
    }

    function pararTweens(texto) {
        var cena = cenaDoTexto(texto);
        if (cena && cena.tweens && typeof cena.tweens.killTweensOf === "function") {
            cena.tweens.killTweensOf(texto);
        }
    }

    function criarPrompt(cena) {
        var txt = cena.add.text(0, 0, "", ESTILO_PROMPT).setDepth(200);
        txt.setOrigin(0.5, 1);
        txt.setVisible(false);
        txt.setAlpha(0);
        txt._atfCena = cena;
        garantirEstado(txt);
        return txt;
    }

    function aplicarEstilo(texto, destacado) {
        garantirEstado(texto);
        if (texto._atfDestaque === destacado) {
            return;
        }
        texto._atfDestaque = destacado;
        if (typeof texto.setStyle === "function") {
            texto.setStyle(destacado ? ESTILO_PROMPT_DESTAQUE : ESTILO_PROMPT);
        }
    }

    function definirPrompt(texto, conteudo, destacado) {
        if (!texto || texto.active === false) {
            return;
        }
        garantirEstado(texto);
        if (conteudo != null && texto._atfConteudo !== conteudo) {
            texto.setText(conteudo);
            texto._atfConteudo = conteudo;
        }
        aplicarEstilo(texto, !!destacado);
    }

    function atualizarProximidade(texto, ativo, alvo, offsetY, conteudo, destacado) {
        if (!texto || texto.active === false) {
            return;
        }
        garantirEstado(texto);

        if (ativo) {
            if (alvo && isFinite(alvo.x) && isFinite(alvo.y)) {
                texto.setPosition(alvo.x, alvo.y + (isFinite(offsetY) ? offsetY : -60));
            }
            if (conteudo != null) {
                definirPrompt(texto, conteudo, destacado);
            }
            if (!texto._atfAtivo) {
                texto._atfAtivo = true;
                texto.setVisible(true);
                pararTweens(texto);
                texto.setAlpha(0);
                var cenaEntrada = cenaDoTexto(texto);
                if (cenaEntrada && cenaEntrada.tweens) {
                    cenaEntrada.tweens.add({
                        targets: texto,
                        alpha: 1,
                        duration: DURACAO_ENTRADA,
                        ease: "Sine.easeOut"
                    });
                } else {
                    texto.setAlpha(1);
                }
            }
            return;
        }

        if (!texto._atfAtivo) {
            return;
        }

        texto._atfAtivo = false;
        pararTweens(texto);
        var cenaSaida = cenaDoTexto(texto);
        if (cenaSaida && cenaSaida.tweens) {
            cenaSaida.tweens.add({
                targets: texto,
                alpha: 0,
                duration: DURACAO_SAIDA,
                ease: "Sine.easeIn",
                onComplete: function () {
                    if (!texto._atfAtivo) {
                        texto.setVisible(false);
                    }
                }
            });
        } else {
            texto.setAlpha(0);
            texto.setVisible(false);
        }
    }

    function criarIndicadorBau(cena) {
        var graficos = cena.add.graphics().setDepth(209);
        graficos.setVisible(false);

        return {
            graficos: graficos,
            restantes: 0,
            total: 0,
            visivel: false,
            _x: null,
            _y: null
        };
    }

    function atualizarIndicadorBau(indicador, restantes, total, x, y, visivel, textoPrompt) {
        if (!indicador || !indicador.graficos || indicador.graficos.active === false) {
            return;
        }

        if (!visivel || restantes <= 0) {
            if (indicador.visivel) {
                indicador.visivel = false;
                indicador.graficos.setVisible(false);
            }
            return;
        }

        indicador.visivel = true;
        indicador.graficos.setVisible(true);

        if (
            indicador.restantes === restantes &&
            indicador.total === total &&
            indicador._x === x &&
            indicador._y === y
        ) {
            return;
        }

        indicador.restantes = restantes;
        indicador.total = total;
        indicador._x = x;
        indicador._y = y;

        var graficos = indicador.graficos;
        graficos.clear();

        var largura = restantes * SELO_QUADRADO + (restantes - 1) * SELO_ESPACO;
        var inicioX = Math.round(x - largura / 2);
        var baseY = Math.round(y);

        for (var i = 0; i < restantes; i++) {
            var px = inicioX + i * (SELO_QUADRADO + SELO_ESPACO);
            graficos.lineStyle(SELO_BORDA, COR.seloPreenchido, 1);
            graficos.strokeRect(px, baseY, SELO_QUADRADO, SELO_QUADRADO);
        }
    }

    function destruirIndicadorBau(indicador) {
        if (!indicador) {
            return;
        }
        if (indicador.graficos && typeof indicador.graficos.destroy === "function") {
            indicador.graficos.destroy();
        }
    }

    function mostrarToast(cena, titulo, subtitulo, duracao) {
        if (!cena || !cena.add) {
            return null;
        }

        duracao = duracao || 2200;

        var camera = cena.cameras && cena.cameras.main ? cena.cameras.main : null;
        var centroX = camera && isFinite(camera.width) ? camera.width / 2 : 640;
        var centroY = camera && isFinite(camera.height) ? camera.height * 0.32 : 230;

        var container = cena.add.container(centroX, centroY);
        if (typeof container.setDepth === "function") container.setDepth(9000);
        if (typeof container.setScrollFactor === "function") container.setScrollFactor(0);

        var tituloTexto = cena.add.text(0, subtitulo ? -15 : 0, titulo || "", ESTILO_TOAST_TITULO).setOrigin(0.5);
        var subtituloTexto = null;

        if (subtitulo) {
            subtituloTexto = cena.add.text(0, 22, subtitulo, ESTILO_TOAST_SUBTITULO).setOrigin(0.5);
        }

        container.add(tituloTexto);
        if (subtituloTexto) {
            container.add(subtituloTexto);
        }

        container.setAlpha(0);
        container.y = centroY + 12;

        if (cena.tweens) {
            cena.tweens.add({
                targets: container,
                alpha: 1,
                y: centroY,
                duration: 240,
                ease: "Sine.easeOut"
            });
        } else {
            container.setAlpha(1);
            container.y = centroY;
        }

        var fechar = function () {
            if (cena.tweens) {
                cena.tweens.add({
                    targets: container,
                    alpha: 0,
                    y: centroY - 8,
                    duration: 280,
                    ease: "Sine.easeIn",
                    onComplete: function () {
                        if (typeof container.destroy === "function") container.destroy();
                    }
                });
            } else if (typeof container.destroy === "function") {
                container.destroy();
            }
        };

        if (cena.time && typeof cena.time.delayedCall === "function") {
            cena.time.delayedCall(duracao, fechar);
        }

        return container;
    }

    return {
        COR: COR,
        ESTILO_PROMPT: ESTILO_PROMPT,
        ESTILO_PROMPT_DESTAQUE: ESTILO_PROMPT_DESTAQUE,
        criarPrompt: criarPrompt,
        definirPrompt: definirPrompt,
        atualizarProximidade: atualizarProximidade,
        criarIndicadorBau: criarIndicadorBau,
        atualizarIndicadorBau: atualizarIndicadorBau,
        destruirIndicadorBau: destruirIndicadorBau,
        mostrarToast: mostrarToast
    };
})();

if (typeof window !== "undefined") {
    window.TextoGameplay = TextoGameplay;
}