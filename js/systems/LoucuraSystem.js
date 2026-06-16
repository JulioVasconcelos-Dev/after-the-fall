/**
 * LoucuraOverlay.js — After The Fall
 *
 * Sistema de efeitos visuais ativado quando a loucura chega a 100% (fase 2 do boss).
 *
 * COMO USAR:
 *   1. Adicione no jogo.html ANTES do </body>:
 *        <script src="../js/systems/LoucuraOverlay.js"></script>
 *
 *   2. Ative quando a fase 2 do boss começar (já integrado no Boss.js):
 *        if (window.LoucuraOverlay) window.LoucuraOverlay.ativar();
 *
 *   3. Para desativar (morte do boss):
 *        if (window.LoucuraOverlay) window.LoucuraOverlay.desativar();
 *
 * EFEITOS:
 *   - Vinheta escura fechando as bordas
 *   - Respiração da tela (pulso sutil)
 *   - Flashes brancos aleatórios (falhas de memória)
 *   - HUD some exceto a barra de LOUCURA que pisca
 *   - Borda vermelha pulsando lentamente nas bordas
 *   - Ruído estático vermelho nas bordas em pulsos
 */

(function () {
    'use strict';

    let _ativo = false;
    let _timers = [];
    let _root = null;

    let _elVinheta    = null;
    let _elFlash      = null;
    let _elBordaVerm  = null;
    let _canvasEst    = null;
    let _ctxEst       = null;

    let _intensidade = 0;
    let _iniciadoEm  = 0;
    const RAMP_MS = 40000;

    // IDs dos elementos da HUD (dentro do iframe hud-jogo)
    const HUD_ESCONDER = ['hud-container']; // container inteiro some...
    // ...mas a linha de loucura fica visível e piscando via classe injetada


    // ─── CRIAR OVERLAY ───────────────────────────────────────────────────────
    function _criarOverlay() {
        _root = document.createElement('div');
        _root.id = 'loucura-overlay-root';
        _root.style.cssText = `
            position: fixed;
            top: 0; left: 0;
            width: 100vw; height: 100vh;
            pointer-events: none;
            z-index: 99990;
            overflow: hidden;
        `;

        // 1. VINHETA — escurecimento das bordas
        _elVinheta = document.createElement('div');
        _elVinheta.style.cssText = `
            position: absolute;
            inset: 0;
            background: radial-gradient(ellipse at center,
                transparent 25%,
                rgba(0,0,0,0.50) 65%,
                rgba(0,0,0,0.90) 100%
            );
            opacity: 0;
            transition: opacity 3s ease;
        `;

        // 2. BORDA VERMELHA — anel vermelho nas extremidades, pulso lento
        _elBordaVerm = document.createElement('div');
        _elBordaVerm.style.cssText = `
            position: absolute;
            inset: 0;
            background: radial-gradient(ellipse at center,
                transparent 55%,
                rgba(140, 0, 0, 0.22) 78%,
                rgba(180, 0, 0, 0.55) 92%,
                rgba(200, 0, 0, 0.75) 100%
            );
            opacity: 0;
        `;

        // 3. FLASH BRANCO
        _elFlash = document.createElement('div');
        _elFlash.style.cssText = `
            position: absolute;
            inset: 0;
            background: #ffffff;
            opacity: 0;
        `;

        // 4. CANVAS ESTÁTICO
        _canvasEst = document.createElement('canvas');
        _canvasEst.style.cssText = `
            position: absolute;
            inset: 0;
            width: 100%; height: 100%;
            opacity: 0;
        `;
        _ctxEst = _canvasEst.getContext('2d');

        // Injeta CSS de animação da borda e da barra de loucura piscando
        const styleEl = document.createElement('style');
        styleEl.id = 'lo-style';
        styleEl.textContent = `
            @keyframes loBordaPulso {
                0%   { opacity: 0.15; }
                50%  { opacity: 0.90; }
                100% { opacity: 0.15; }
            }
            @keyframes loRespira {
                0%   { transform: scale(1);     }
                45%  { transform: scale(1.007); }
                100% { transform: scale(1);     }
            }
            @keyframes loLoucuraPisca {
                0%   { opacity: 1;    box-shadow: 0 0 8px rgba(255,60,60,0.6); }
                50%  { opacity: 0.35; box-shadow: 0 0 18px rgba(255,60,60,1);  }
                100% { opacity: 1;    box-shadow: 0 0 8px rgba(255,60,60,0.6); }
            }
            @keyframes loLoucuraTextoPisca {
                0%   { color: #ffcc66; }
                50%  { color: #ff3333; }
                100% { color: #ffcc66; }
            }
            #loucura-overlay-root.respirando {
                animation: loRespira 3.4s ease-in-out infinite;
            }
            #lo-borda-verm.ativo {
                animation: loBordaPulso 2.8s ease-in-out infinite;
            }
            /* Aplicado ao container da HUD de loucura dentro do iframe */
            .lo-loucura-row-ativo {
                animation: loLoucuraPisca 1.6s ease-in-out infinite !important;
                border-radius: 2px;
            }
            .lo-loucura-texto-ativo {
                animation: loLoucuraTextoPisca 1.6s ease-in-out infinite !important;
            }
        `;
        document.head.appendChild(styleEl);

        _elBordaVerm.id = 'lo-borda-verm';

        _root.appendChild(_elVinheta);
        _root.appendChild(_elBordaVerm);
        _root.appendChild(_elFlash);
        _root.appendChild(_canvasEst);

        document.body.appendChild(_root);
    }


    // ─── HUD — ESCONDE TUDO EXCETO LOUCURA ───────────────────────────────────
    function _manipularHud(esconder) {
        const iframe = document.getElementById('hud-jogo');
        if (!iframe) return;

        const aplicar = () => {
            try {
                const doc = iframe.contentDocument || iframe.contentWindow?.document;
                if (!doc) return;

                const container = doc.getElementById('hud-container');

                // Identifica linhas por IDs (robusto contra mudança de ordem no HTML)
                const boxVida = doc.getElementById('status-vida-box');
                const boxStamina = doc.querySelector('#hud-container #status-stamina-box') || doc.getElementById('status-stamina-box');
                // no HUD.html não existe status-stamina-box, então fallback para pegar o 2o bloco por estrutura:
                // vida: #status-vida-box existe, loucura: não tem id de box, então usamos o terceiro .hud-status.
                const linhas = Array.from(doc.querySelectorAll('.hud-status'));

                const linhaVida = boxVida ? boxVida.closest('.hud-status') : linhas[0] || null;
                const linhaStamina = boxStamina ? boxStamina.closest('.hud-status') : (linhas[1] || null);
                const linhaLoucura = linhas[2] || null;

                if (esconder) {
                    if (linhaVida) {
                        linhaVida.style.transition = 'opacity 4s ease';
                        linhaVida.style.opacity = '0';
                    }
                    if (linhaStamina) {
                        linhaStamina.style.transition = 'opacity 4s ease';
                        linhaStamina.style.opacity = '0';
                    }

                    if (linhaLoucura) {
                        linhaLoucura.style.transition = 'opacity 0.3s ease';
                        linhaLoucura.style.opacity = '1';
                        linhaLoucura.classList.add('lo-loucura-row-ativo');
                        const texto = linhaLoucura.querySelector('.hud-valores');
                        if (texto) texto.classList.add('lo-loucura-texto-ativo');
                    }

                    if (container) {
                        container.style.transition = 'background 4s ease, border-color 4s ease, box-shadow 4s ease';
                        container.style.background = 'transparent';
                        container.style.borderColor = 'transparent';
                        container.style.boxShadow = 'none';
                    }
                } else {
                    linhas.forEach(row => {
                        row.style.transition = 'opacity 1.5s ease';
                        row.style.opacity = '1';
                        row.classList.remove('lo-loucura-row-ativo');
                        const texto = row.querySelector('.hud-valores');
                        if (texto) texto.classList.remove('lo-loucura-texto-ativo');
                    });

                    if (container) {
                        container.style.transition = 'background 1.5s ease, border-color 1.5s ease, box-shadow 1.5s ease';
                        container.style.background = '';
                        container.style.borderColor = '';
                        container.style.boxShadow = '';
                    }
                }
            } catch (e) {
                console.warn('[LoucuraOverlay] Erro ao acessar iframe da HUD:', e);
            }
        };

        const aplicarComTempo = () => {
            // garante que DOM do iframe já estabilizou
            requestAnimationFrame(() => {
                requestAnimationFrame(() => {
                    requestAnimationFrame(aplicar);
                });
            });
        };

        // Se o iframe já carregou, aplica direto; senão espera
        if (iframe.contentDocument && iframe.contentDocument.readyState === 'complete') {
            const t = setTimeout(aplicarComTempo, esconder ? 500 : 0);
            _timers.push(t);
        } else {
            iframe.addEventListener('load', () => {
                const t = setTimeout(aplicarComTempo, esconder ? 500 : 0);
                _timers.push(t);
            }, { once: true });
        }
    }


    // ─── BORDA VERMELHA ───────────────────────────────────────────────────────
    function _ativarBordaVermelha() {
        // Entra suavemente depois de 0.5s
        const t = setTimeout(() => {
            if (!_elBordaVerm || !_ativo) return;
            _elBordaVerm.classList.add('ativo');
        }, 500);
        _timers.push(t);
    }


    // ─── ESTÁTICO NAS BORDAS ─────────────────────────────────────────────────
    function _redimensionarCanvas() {
        if (!_canvasEst) return;
        _canvasEst.width  = window.innerWidth;
        _canvasEst.height = window.innerHeight;
    }

    function _desenharEstatico() {
        if (!_ctxEst || !_canvasEst) return;
        const w = _canvasEst.width;
        const h = _canvasEst.height;
        _ctxEst.clearRect(0, 0, w, h);

        const espessura = 70 + _intensidade * 100;
        const imageData = _ctxEst.createImageData(w, h);
        const data = imageData.data;

        for (let y = 0; y < h; y++) {
            for (let x = 0; x < w; x++) {
                const distBorda = Math.min(x, y, w - x, h - y);
                if (distBorda > espessura) continue;
                const fator = 1 - (distBorda / espessura);
                if (Math.random() > fator * 0.55) continue;
                const i = (y * w + x) * 4;
                const v = Math.random() > 0.5 ? 200 : 0;
                data[i]     = v;
                data[i + 1] = 0;
                data[i + 2] = 0;
                data[i + 3] = Math.floor(fator * _intensidade * 160);
            }
        }
        _ctxEst.putImageData(imageData, 0, 0);
    }

    function _tickEstatico() {
        if (!_ativo) return;
        _canvasEst.style.opacity = (0.35 + _intensidade * 0.45).toString();
        _desenharEstatico();

        const t1 = setTimeout(() => {
            if (_canvasEst) _canvasEst.style.opacity = '0';
        }, 120 + Math.random() * 130);

        // Pulsa mais raramente — aparece de vez em quando, não toda hora
        const intervalo = 2500 + Math.random() * 3500 * (1 - _intensidade * 0.5);
        const t2 = setTimeout(_tickEstatico, intervalo);
        _timers.push(t1, t2);
    }


    // ─── FLASH BRANCO ────────────────────────────────────────────────────────
    function _tickFlash() {
        if (!_ativo) return;

        _elFlash.style.transition = 'none';
        _elFlash.style.opacity = (0.25 + Math.random() * 0.45).toString();

        const t1 = setTimeout(() => {
            if (_elFlash) {
                _elFlash.style.transition = 'opacity 0.12s ease-out';
                _elFlash.style.opacity = '0';
            }
        }, 35 + Math.random() * 55);

        // Flash raro — não deve ser frequente
        const intervalo = 9000 - (_intensidade * 5000) + Math.random() * 5000;
        const t2 = setTimeout(_tickFlash, intervalo);
        _timers.push(t1, t2);
    }


    // ─── RESPIRAÇÃO ──────────────────────────────────────────────────────────
    function _iniciarRespiracao() {
        const t = setTimeout(() => {
            if (_root && _ativo) _root.classList.add('respirando');
        }, 2000);
        _timers.push(t);
    }


    // ─── RAMP DE INTENSIDADE ─────────────────────────────────────────────────
    function _tickIntensidade() {
        if (!_ativo) return;
        const elapsed = Date.now() - _iniciadoEm;
        _intensidade = Math.min(1, elapsed / RAMP_MS);

        if (_elVinheta) {
            _elVinheta.style.opacity = Math.min(0.88, _intensidade * 0.82).toString();
        }

        const t = setTimeout(_tickIntensidade, 500);
        _timers.push(t);
    }


    // ─── ATIVAR / DESATIVAR ──────────────────────────────────────────────────
    function ativar() {
        if (_ativo) return;
        _ativo = true;
        _intensidade = 0;
        _iniciadoEm = Date.now();

        _criarOverlay();
        _redimensionarCanvas();

        // Vinheta entra
        requestAnimationFrame(() => {
            if (_elVinheta) _elVinheta.style.opacity = '0.45';
        });

        _ativarBordaVermelha();
        _iniciarRespiracao();
        _manipularHud(true);

        const t1 = setTimeout(() => { if (_ativo) _tickEstatico(); }, 2000);
        const t2 = setTimeout(() => { if (_ativo) _tickFlash(); }, 3500);
        _timers.push(t1, t2);

        _tickIntensidade();
        console.log('[LoucuraOverlay] Ativado.');
    }

    function desativar() {
        if (!_ativo) return;
        _ativo = false;

        _timers.forEach(t => clearTimeout(t));
        _timers = [];

        _manipularHud(false);

        if (_root) {
            _root.classList.remove('respirando');
            _root.style.transition = 'opacity 1.5s ease-out';
            _root.style.opacity = '0';
            setTimeout(() => {
                if (_root && _root.parentNode) _root.parentNode.removeChild(_root);
                const styleEl = document.getElementById('lo-style');
                if (styleEl) styleEl.remove();
                _root = _elVinheta = _elFlash = _elBordaVerm =
                _canvasEst = _ctxEst = null;
            }, 1600);
        }

        console.log('[LoucuraOverlay] Desativado.');
    }

    window.addEventListener('resize', () => {
        if (_ativo) _redimensionarCanvas();
    });

    window.LoucuraOverlay = {
        ativar,
        desativar,
        get ativo() { return _ativo; }
    };

})();