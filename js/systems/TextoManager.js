var TextoManager = (function () {
    var ID_OVERLAY = "atf-texto-overlay";
    var Z_INDEX_OVERLAY = 9000;
    var LARGURA_PADRAO = 1280;
    var ALTURA_PADRAO = 720;

    var espelhos = [];
    var overlay = null;
    var jogo = null;
    var stepInstalado = false;
    var resizeInstalado = false;
    var instalado = false;

    function obterJogo() {
        if (jogo) {
            return jogo;
        }

        try {
            if (typeof game !== "undefined" && game) {
                return game;
            }
        } catch (erro) {
            return null;
        }

        return null;
    }

    function corCss(valor) {
        if (!valor) {
            return "transparent";
        }

        if (typeof valor === "number") {
            return "#" + valor.toString(16).padStart(6, "0");
        }

        return String(valor);
    }

    function numero(valor, padrao) {
        var n = parseFloat(valor);
        return isFinite(n) ? n : padrao;
    }

    function garantirOverlay() {
        if (overlay) {
            return overlay;
        }

        if (typeof document === "undefined" || !document.body) {
            return null;
        }

        overlay = document.createElement("div");
        overlay.id = ID_OVERLAY;
        overlay.style.position = "fixed";
        overlay.style.top = "0";
        overlay.style.left = "0";
        overlay.style.width = "100vw";
        overlay.style.height = "100vh";
        overlay.style.overflow = "hidden";
        overlay.style.pointerEvents = "none";
        overlay.style.zIndex = String(Z_INDEX_OVERLAY);
        document.body.appendChild(overlay);

        return overlay;
    }

    function raizDoTexto(texto) {
        var raiz = null;
        var atual = texto.parentContainer;

        while (atual) {
            raiz = atual;
            atual = atual.parentContainer;
        }

        return raiz;
    }

    function visivelNoContainer(texto) {
        var atual = texto.parentContainer;

        while (atual) {
            if (atual.visible === false) {
                return false;
            }
            atual = atual.parentContainer;
        }

        return true;
    }

    function alphaNoContainer(texto) {
        var alpha = 1;
        var atual = texto.parentContainer;

        while (atual) {
            alpha *= isFinite(atual.alpha) ? atual.alpha : 1;
            atual = atual.parentContainer;
        }

        return alpha;
    }

    function scrollDoTexto(texto) {
        var raiz = raizDoTexto(texto);

        if (raiz) {
            return {
                x: isFinite(raiz.scrollFactorX) ? raiz.scrollFactorX : 1,
                y: isFinite(raiz.scrollFactorY) ? raiz.scrollFactorY : 1
            };
        }

        return {
            x: isFinite(texto.scrollFactorX) ? texto.scrollFactorX : 1,
            y: isFinite(texto.scrollFactorY) ? texto.scrollFactorY : 1
        };
    }

    function profundidadeDoTexto(texto) {
        var raiz = raizDoTexto(texto);

        if (raiz && isFinite(raiz.depth)) {
            return raiz.depth;
        }

        return isFinite(texto.depth) ? texto.depth : 0;
    }

    function cenaVisivel(texto) {
        var sys = texto.scene && texto.scene.sys;

        if (!sys) {
            return true;
        }

        if (typeof sys.isSleeping === "function" && sys.isSleeping()) {
            return false;
        }

        if (typeof sys.isActive === "function" && !sys.isActive()) {
            if (typeof sys.isPaused === "function" && sys.isPaused()) {
                return true;
            }
            return false;
        }

        return true;
    }

    function opacidadeCamera(camera) {
        if (!camera || !camera.fadeEffect) {
            return 1;
        }

        var fade = camera.fadeEffect;
        var ativo = fade.isRunning || fade.isComplete;

        if (!ativo) {
            return 1;
        }

        var alpha = Number(fade.alpha);

        if (!isFinite(alpha)) {
            return 1;
        }

        return Math.max(0, Math.min(1, 1 - alpha));
    }

    function obterRetanguloCanvas() {
        var referencia = obterJogo();
        var canvas = referencia && referencia.canvas;

        if (canvas && typeof canvas.getBoundingClientRect === "function") {
            return canvas.getBoundingClientRect();
        }

        return { left: 0, top: 0, width: LARGURA_PADRAO, height: ALTURA_PADRAO };
    }

    function obterTamanhoCanvas() {
        var referencia = obterJogo();
        var canvas = referencia && referencia.canvas;

        return {
            largura: canvas && canvas.width ? canvas.width : LARGURA_PADRAO,
            altura: canvas && canvas.height ? canvas.height : ALTURA_PADRAO
        };
    }

    function projetarPonto(worldX, worldY, scrollX, scrollY, camera, retangulo, tamanho) {
        var zoomX = camera && isFinite(camera.zoomX) ? camera.zoomX : 1;
        var zoomY = camera && isFinite(camera.zoomY) ? camera.zoomY : 1;
        var origemX = camera ? (camera.width || 0) * (camera.originX || 0) : 0;
        var origemY = camera ? (camera.height || 0) * (camera.originY || 0) : 0;
        var cameraX = camera && isFinite(camera.x) ? camera.x : 0;
        var cameraY = camera && isFinite(camera.y) ? camera.y : 0;

        var canvasX = (worldX - scrollX - origemX) * zoomX + cameraX + origemX;
        var canvasY = (worldY - scrollY - origemY) * zoomY + cameraY + origemY;

        var escalaX = retangulo.width / (tamanho.largura || LARGURA_PADRAO);
        var escalaY = retangulo.height / (tamanho.altura || ALTURA_PADRAO);

        return {
            x: retangulo.left + canvasX * escalaX,
            y: retangulo.top + canvasY * escalaY,
            escalaX: escalaX * zoomX,
            escalaY: escalaY * zoomY
        };
    }

    function assinaturaConteudo(texto) {
        var estilo = texto.style || {};

        return [
            texto.text,
            estilo.fontFamily,
            estilo.fontSize,
            estilo.fontStyle,
            estilo.wordWrapWidth,
            estilo.wordWrapUseAdvanced,
            texto.width,
            texto.letterSpacing
        ].join("|");
    }

    function atualizarConteudo(registro) {
        var texto = registro.texto;
        var estilo = texto.style || {};

        var assinatura = assinaturaConteudo(texto);

        if (assinatura === registro.conteudoAssinatura) {
            return;
        }

        registro.conteudoAssinatura = assinatura;

        var conteudo = texto.text;

        if ((estilo.wordWrapWidth || estilo.wordWrapCallback) && typeof texto.getWrappedText === "function") {
            try {
                conteudo = texto.getWrappedText(texto.text).join("\n");
            } catch (erro) {
                conteudo = texto.text;
            }
        }

        registro.elemento.textContent = conteudo;
    }

    function assinaturaEstilo(texto) {
        var estilo = texto.style || {};
        var padding = texto.padding || {};

        return [
            estilo.fontFamily,
            estilo.fontSize,
            estilo.fontStyle,
            estilo.color,
            estilo.backgroundColor,
            estilo.align,
            estilo.stroke,
            estilo.strokeThickness,
            estilo.shadowOffsetX,
            estilo.shadowOffsetY,
            estilo.shadowColor,
            estilo.shadowBlur,
            texto.letterSpacing,
            texto.lineSpacing,
            texto.width,
            texto.height,
            padding.left,
            padding.top,
            padding.right,
            padding.bottom
        ].join("|");
    }

    function atualizarEstilo(registro) {
        var texto = registro.texto;
        var estilo = texto.style || {};
        var padding = texto.padding || {};
        var elemento = registro.elemento;

        var assinatura = assinaturaEstilo(texto);

        if (assinatura === registro.estiloAssinatura) {
            return;
        }

        registro.estiloAssinatura = assinatura;

        var fontStyle = estilo.fontStyle || "";
        var tamanhoFonte = estilo.fontSize;
        if (typeof tamanhoFonte === "number") {
            tamanhoFonte = tamanhoFonte + "px";
        }
        var metrica = estilo.metrics && isFinite(estilo.metrics.fontSize)
            ? estilo.metrics.fontSize
            : numero(estilo.fontSize, 16);
        var strokeThickness = numero(estilo.strokeThickness, 0);

        elemento.style.fontFamily = estilo.fontFamily || "Courier";
        elemento.style.fontSize = tamanhoFonte || "16px";
        elemento.style.fontStyle = fontStyle.indexOf("italic") !== -1 ? "italic" : "normal";
        elemento.style.fontWeight = fontStyle.indexOf("bold") !== -1 ? "bold" : "normal";
        elemento.style.color = corCss(estilo.color);
        elemento.style.backgroundColor = estilo.backgroundColor ? corCss(estilo.backgroundColor) : "transparent";
        elemento.style.textAlign = estilo.align || "left";
        elemento.style.letterSpacing = (texto.letterSpacing || 0) + "px";
        elemento.style.lineHeight = (metrica + strokeThickness + (texto.lineSpacing || 0)) + "px";
        elemento.style.padding = [
            numero(padding.top, 0) + "px",
            numero(padding.right, 0) + "px",
            numero(padding.bottom, 0) + "px",
            numero(padding.left, 0) + "px"
        ].join(" ");
        elemento.style.width = Math.max(0, numero(texto.width, 0)) + "px";
        elemento.style.height = Math.max(0, numero(texto.height, 0)) + "px";
        elemento.style.boxSizing = "border-box";
        elemento.style.whiteSpace = "pre";
        elemento.style.overflow = "visible";
        elemento.style.webkitTextStroke = strokeThickness > 0
            ? strokeThickness + "px " + corCss(estilo.stroke || "#fff")
            : "0";

        if (estilo.shadowColor && (estilo.shadowOffsetX || estilo.shadowOffsetY || estilo.shadowBlur)) {
            elemento.style.textShadow = [
                numero(estilo.shadowOffsetX, 0) + "px",
                numero(estilo.shadowOffsetY, 0) + "px",
                numero(estilo.shadowBlur, 0) + "px",
                corCss(estilo.shadowColor)
            ].join(" ");
        } else {
            elemento.style.textShadow = "none";
        }
    }

    function atualizarPosicao(registro, camera, retangulo, tamanho) {
        var texto = registro.texto;
        var elemento = registro.elemento;

        if (typeof texto.getWorldTransformMatrix !== "function") {
            return;
        }

        var matriz = texto.getWorldTransformMatrix();
        var originX = numero(texto.displayOriginX, 0);
        var originY = numero(texto.displayOriginY, 0);
        var localX = -originX;
        var localY = -originY;

        var worldX = matriz.a * localX + matriz.c * localY + matriz.tx;
        var worldY = matriz.b * localX + matriz.d * localY + matriz.ty;
        var scroll = scrollDoTexto(texto);

        var ponto = projetarPonto(
            worldX,
            worldY,
            scroll.x * (camera && isFinite(camera.scrollX) ? camera.scrollX : 0),
            scroll.y * (camera && isFinite(camera.scrollY) ? camera.scrollY : 0),
            camera,
            retangulo,
            tamanho
        );

        var escalaX = Math.hypot(matriz.a, matriz.b) * ponto.escalaX;
        var escalaY = Math.hypot(matriz.c, matriz.d) * ponto.escalaY;
        var rotacao = Math.atan2(matriz.b, matriz.a);

        elemento.style.transform = "translate(" + ponto.x + "px, " + ponto.y + "px) " +
            "rotate(" + rotacao + "rad) scale(" + escalaX + ", " + escalaY + ")";
        elemento.style.zIndex = String(Math.round(profundidadeDoTexto(texto)));
    }

    function atualizarEspelho(registro, retangulo, tamanho) {
        var texto = registro.texto;
        var elemento = registro.elemento;

        if (!texto || texto.active === false) {
            if (elemento && elemento.parentNode) {
                elemento.parentNode.removeChild(elemento);
            }
            return false;
        }

        var camera = texto.scene && texto.scene.cameras ? texto.scene.cameras.main : null;
        var alpha = (isFinite(texto.alpha) ? texto.alpha : 1) * alphaNoContainer(texto) * opacidadeCamera(camera);
        var visivel = texto.visible !== false && visivelNoContainer(texto) && cenaVisivel(texto) && alpha > 0;

        if (!visivel) {
            elemento.style.display = "none";
            return true;
        }

        atualizarConteudo(registro);
        atualizarEstilo(registro);
        atualizarPosicao(registro, camera, retangulo, tamanho);

        elemento.style.display = "block";
        elemento.style.opacity = String(Math.max(0, Math.min(1, alpha)));

        return true;
    }

    function atualizarTodos() {
        if (!espelhos.length) {
            return;
        }

        var retangulo = obterRetanguloCanvas();
        var tamanho = obterTamanhoCanvas();

        for (var i = espelhos.length - 1; i >= 0; i--) {
            if (!atualizarEspelho(espelhos[i], retangulo, tamanho)) {
                espelhos.splice(i, 1);
            }
        }
    }

    function criarEspelho(texto) {
        var raiz = garantirOverlay();

        if (!raiz) {
            return null;
        }

        var elemento = document.createElement("div");
        elemento.style.position = "absolute";
        elemento.style.left = "0";
        elemento.style.top = "0";
        elemento.style.margin = "0";
        elemento.style.transformOrigin = "0 0";
        elemento.style.willChange = "transform, opacity";
        elemento.style.pointerEvents = "none";

        var registro = {
            texto: texto,
            elemento: elemento,
            conteudoAssinatura: "",
            estiloAssinatura: ""
        };

        raiz.appendChild(elemento);
        espelhos.push(registro);

        return registro;
    }

    function registrar(texto) {
        if (!texto || texto._atfTextoEspelho) {
            return texto;
        }

        var registro = criarEspelho(texto);

        if (!registro) {
            return texto;
        }

        texto._atfTextoEspelho = registro;
        texto.updateText();

        return texto;
    }

    function instalarFactory(PhaserRef) {
        if (!PhaserRef || !PhaserRef.GameObjects || !PhaserRef.GameObjects.GameObjectFactory) {
            return false;
        }

        var proto = PhaserRef.GameObjects.GameObjectFactory.prototype;

        if (proto._atfTextoFactory) {
            return true;
        }

        var criarTextoOriginal = proto.text;

        if (typeof criarTextoOriginal !== "function") {
            return false;
        }

        proto.text = function (x, y, conteudo, estilo) {
            var texto = criarTextoOriginal.call(this, x, y, conteudo, estilo);
            registrar(texto);
            return texto;
        };

        proto._atfTextoFactory = true;
        return true;
    }

    function instalarTransparencia(PhaserRef) {
        if (!PhaserRef || !PhaserRef.GameObjects || !PhaserRef.GameObjects.Text) {
            return false;
        }

        var proto = PhaserRef.GameObjects.Text.prototype;

        if (proto._atfTextoTransparente) {
            return true;
        }

        var atualizarOriginal = proto.updateText;

        if (typeof atualizarOriginal !== "function") {
            return false;
        }

        proto.updateText = function () {
            if (!this._atfTextoEspelho) {
                return atualizarOriginal.call(this);
            }

            var estilo = this.style;
            var cor = estilo.color;
            var strokeThickness = estilo.strokeThickness;
            var backgroundColor = estilo.backgroundColor;
            var shadowFill = estilo.shadowFill;
            var shadowStroke = estilo.shadowStroke;

            estilo.color = null;
            estilo.strokeThickness = 0;
            estilo.backgroundColor = null;
            estilo.shadowFill = false;
            estilo.shadowStroke = false;

            try {
                return atualizarOriginal.call(this);
            } finally {
                estilo.color = cor;
                estilo.strokeThickness = strokeThickness;
                estilo.backgroundColor = backgroundColor;
                estilo.shadowFill = shadowFill;
                estilo.shadowStroke = shadowStroke;
            }
        };

        proto._atfTextoTransparente = true;
        return true;
    }

    function instalarJogo(referencia) {
        if (referencia) {
            jogo = referencia;
        }

        if (!jogo) {
            jogo = obterJogo();
        }

        if (!stepInstalado && jogo && jogo.events && typeof jogo.events.on === "function" && typeof Phaser !== "undefined" && Phaser.Core && Phaser.Core.Events) {
            jogo.events.on(Phaser.Core.Events.POST_RENDER, atualizarTodos);
            stepInstalado = true;
        }

        if (!resizeInstalado && typeof window !== "undefined" && typeof window.addEventListener === "function") {
            window.addEventListener("resize", atualizarTodos);
            resizeInstalado = true;
        }

        atualizarTodos();
    }

    function instalar() {
        if (instalado) {
            return;
        }

        instalado = true;

        var PhaserRef = typeof Phaser !== "undefined" ? Phaser : null;

        garantirOverlay();
        instalarFactory(PhaserRef);
        instalarTransparencia(PhaserRef);
        instalarJogo(obterJogo());
    }

    var api = {
        instalar: instalar,
        instalarJogo: instalarJogo,
        registrar: registrar,
        atualizarTodos: atualizarTodos,
        projetarPonto: projetarPonto,
        obterJogo: obterJogo,
        obterEspelhos: function () {
            return espelhos;
        },
        obterOverlay: function () {
            return overlay;
        }
    };

    instalar();

    return api;
})();

if (typeof window !== "undefined") {
    window.TextoManager = TextoManager;
}
