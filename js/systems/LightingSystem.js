const LIGHTING_CONFIG = {
    textureKey: "atf_light_soft",
    textureSize: 128,
    resolutionDivisor: 2,
    darkness: 0.1,
    overlayDepth: 80,
    glowDepth: 81,
    maxGlows: 64,
    maxItemsPerSource: 40,
    defaultColor: 0xffcc44,
    defaultRadius: 120,
    defaultIntensity: 0.45,
    defaultGlowAlpha: 0.15,
    goldColor: 0xffcc44,
    soulColor: 0x9b59b6,
    swordRadius: 140,
    defenseRadius: 130,
    doubleJumpRadius: 130,
    soulRadius: 60,
    soulIntensity: 0.15,
    cruzRadius: 180,
    cruzIntensity: 0.85,
    swordOffsets: {
        1: [{ dx: 58, dy: 0 }],
        2: [{ dx: 54, dy: -38 }],
        3: [{ dx: 68, dy: 0 }, { dx: -54, dy: 0 }]
    },
    fade: {
        attack: { fadeInMs: 30, fadeOutMs: 180 },
        defenseIn: { fadeInMs: 80, fadeOutMs: 200 },
        defenseOut: { fadeInMs: 0, fadeOutMs: 200 },
        doubleJump: { fadeInMs: 40, fadeOutMs: 250 },
        cruz: { fadeInMs: 60, fadeOutMs: 350 }
    }
};

function clampLighting(value, min, max) {
    return Math.max(min, Math.min(max, value));
}

function computePlayerLights(state) {
    if (!state) return [];

    const lights = [];
    const x = typeof state.x === "number" ? state.x : 0;
    const y = typeof state.y === "number" ? state.y : 0;
    const direction = state.direction === -1 ? -1 : 1;
    const now = typeof state.time === "number" ? state.time : 0;
    const attackStart = typeof state.attackStartTime === "number" ? state.attackStartTime : 0;

    if (state.attacking) {
        const offsets = LIGHTING_CONFIG.swordOffsets[state.comboStep];
        if (offsets) {
            if (state.comboStep === 3) {
                const elapsed = now - attackStart;
                if (elapsed >= 0) {
                    const front = offsets[0];
                    lights.push({
                        id: `sword_3_front`,
                        lightId: `player_sword_3_front`,
                        fadeConfig: 'attack',
                        x: x + front.dx * direction,
                        y: y + front.dy,
                        radius: LIGHTING_CONFIG.swordRadius,
                        color: LIGHTING_CONFIG.goldColor,
                        intensity: 0.7,
                        flicker: 0.03,
                        glowAlpha: LIGHTING_CONFIG.defaultGlowAlpha
                    });
                }
                if (elapsed >= 300) {
                    const rear = offsets[1];
                    lights.push({
                        id: `sword_3_rear`,
                        lightId: `player_sword_3_rear`,
                        fadeConfig: 'attack',
                        x: x + rear.dx * direction,
                        y: y + rear.dy,
                        radius: LIGHTING_CONFIG.swordRadius * 0.7,
                        color: LIGHTING_CONFIG.goldColor,
                        intensity: 0.55,
                        flicker: 0.03,
                        glowAlpha: LIGHTING_CONFIG.defaultGlowAlpha
                    });
                }
            } else {
                offsets.forEach((offset, index) => {
                    lights.push({
                        id: `sword_${state.comboStep}_${index}`,
                        lightId: `player_sword_${state.comboStep}_${index}`,
                        fadeConfig: 'attack',
                        x: x + offset.dx * direction,
                        y: y + offset.dy,
                        radius: LIGHTING_CONFIG.swordRadius,
                        color: LIGHTING_CONFIG.goldColor,
                        intensity: 0.7,
                        flicker: 0.03,
                        glowAlpha: LIGHTING_CONFIG.defaultGlowAlpha
                    });
                });
            }
        }
    }

    if (state.defending || state.defendingRelease) {
        lights.push({
            id: "defense",
            lightId: "player_defense",
            fadeConfig: state.defending ? 'defenseIn' : 'defenseOut',
            x: x,
            y: y - 8,
            radius: LIGHTING_CONFIG.defenseRadius,
            color: LIGHTING_CONFIG.goldColor,
            intensity: 0.6,
            flicker: 0,
            glowAlpha: LIGHTING_CONFIG.defaultGlowAlpha
        });
    }

    if (state.jumpCount >= 2 && !state.onGround) {
        lights.push({
            id: "double_jump",
            lightId: "player_double_jump",
            fadeConfig: 'doubleJump',
            x: x,
            y: y - 6,
            radius: LIGHTING_CONFIG.doubleJumpRadius,
            color: LIGHTING_CONFIG.goldColor,
            intensity: 0.65,
            flicker: 0.04,
            glowAlpha: LIGHTING_CONFIG.defaultGlowAlpha
        });
    }

    if (state.usingCruz) {
        lights.push({
            id: "cruz",
            lightId: "player_cruz",
            fadeConfig: 'cruz',
            x: x,
            y: y - 10,
            radius: LIGHTING_CONFIG.cruzRadius,
            color: LIGHTING_CONFIG.goldColor,
            intensity: LIGHTING_CONFIG.cruzIntensity,
            flicker: 0.05,
            glowAlpha: LIGHTING_CONFIG.defaultGlowAlpha * 1.5
        });
    }

    return lights;
}

const LightingSystem = {
    config: LIGHTING_CONFIG,
    _state: null,
    _sources: [],
    _nextId: 1,
    _lightTrackers: new Map(),
    _activeLightIds: new Set(),

    init(scene, options = {}) {
        if (!scene || !scene.add || !scene.add.renderTexture) return null;

        // RenderTexture + blend ERASE/ADD variam muito entre GPUs de celular.
        // Em modo mobile, Canvas renderer ou navegadores problemáticos (Samsung Internet),
        // o overlay pode virar um retângulo preto. Melhor desligar.
        const isSamsungInternet = typeof navigator !== "undefined" &&
            navigator.userAgent && /SamsungBrowser/i.test(navigator.userAgent);

        const modoSeguro =
            (typeof jogoUsaControlesMobile === "function" && jogoUsaControlesMobile()) ||
            isSamsungInternet ||
            (typeof game !== "undefined" && game && game.renderer &&
                typeof Phaser !== "undefined" && Phaser.WEBGL !== undefined &&
                game.renderer.type !== Phaser.WEBGL);

        if (modoSeguro) {
            this._destroyState();
            return null;
        }

        this._destroyState();
        this._sources = [];
        this._lightTrackers.clear();

        this._ensureTexture(scene);

        const width = (scene.scale && scene.scale.width) || 1280;
        const height = (scene.scale && scene.scale.height) || 720;
        const divisor = Math.max(1, Math.floor(options.resolutionDivisor || LIGHTING_CONFIG.resolutionDivisor));
        const darkness = clampLighting(
            typeof options.darkness === "number" ? options.darkness : LIGHTING_CONFIG.darkness,
            0,
            1
        );
        const textureWidth = Math.ceil(width / divisor);
        const textureHeight = Math.ceil(height / divisor);

        const rt = scene.add.renderTexture(0, 0, textureWidth, textureHeight);
        rt.setOrigin(0, 0);
        rt.setScrollFactor(0);
        rt.setDepth(LIGHTING_CONFIG.overlayDepth);
        rt.setAlpha(darkness);
        if (rt.setScale) rt.setScale(divisor);
        if (rt.texture && rt.texture.setFilter) {
            const filterMode = (typeof Phaser !== "undefined" && Phaser.Textures && Phaser.Textures.FilterMode)
                ? Phaser.Textures.FilterMode.NEAREST
                : 1;
            rt.texture.setFilter(filterMode);
        }

        let stamp = null;
        if (scene.make && typeof scene.make.image === "function") {
            stamp = scene.make.image({ x: 0, y: 0, key: LIGHTING_CONFIG.textureKey, add: false });
        } else if (scene.add && typeof scene.add.image === "function") {
            stamp = scene.add.image(0, 0, LIGHTING_CONFIG.textureKey);
            if (stamp.setVisible) stamp.setVisible(false);
        }
        if (stamp && stamp.setOrigin) stamp.setOrigin(0.5);

        this._state = {
            scene,
            rt,
            stamp,
            glowSprites: [],
            width,
            height,
            divisor,
            darkness,
            time: 0,
            activeLights: 0
        };

        try {
            if (scene.events && typeof scene.events.once === "function") {
                scene.events.once("shutdown", () => {
                    if (this._state && this._state.scene === scene) this._destroyState();
                });
            }
        } catch (error) {}

        return this._state;
    },

    isActive() {
        return !!this._state;
    },

    shutdown(scene) {
        if (!this._state) return;
        if (scene && this._state.scene !== scene) return;
        this._destroyState();
    },

    addLight(config) {
        if (!config) return null;
        const light = Object.assign({}, config);
        if (!light.id) light.id = `light_${this._nextId++}`;
        this._sources.push({
            id: light.id,
            color: light.color,
            radius: light.radius,
            intensity: light.intensity,
            flicker: light.flicker,
            glowAlpha: light.glowAlpha,
            offsetX: light.offsetX,
            offsetY: light.offsetY,
            getItems: () => [light]
        });
        return light;
    },

    addSource(config) {
        if (!config) return null;
        const source = Object.assign({}, config);
        if (!source.id) source.id = `source_${this._nextId++}`;
        this._sources.push(source);
        return source;
    },

    removeLight(id) {
        this._sources = this._sources.filter((source) => source.id !== id);
    },

    clearLights() {
        this._sources = [];
    },

    computePlayerLights,

    _getFadeFactor(tracker, now, config) {
        if (!tracker) return 1;
        const elapsed = now - tracker.startTime;
        if (tracker.active) {
            if (elapsed < config.fadeInMs) {
                return Phaser.Math.Clamp(elapsed / config.fadeInMs, 0, 1);
            }
            return 1;
        } else {
            if (elapsed < config.fadeOutMs) {
                return Phaser.Math.Clamp(1 - elapsed / config.fadeOutMs, 0, 1);
            }
            return 0;
        }
    },

    _updateTracker(lightId, shouldBeActive, now, fadeConfig) {
        let tracker = this._lightTrackers.get(lightId);
        if (!tracker) {
            tracker = { active: false, startTime: now, fadeInMs: fadeConfig.fadeInMs, fadeOutMs: fadeConfig.fadeOutMs };
            this._lightTrackers.set(lightId, tracker);
        }
        if (tracker.active !== shouldBeActive) {
            tracker.active = shouldBeActive;
            tracker.startTime = now;
        }
        const factor = this._getFadeFactor(tracker, now, fadeConfig);
        if (!tracker.active && factor <= 0) {
            this._lightTrackers.delete(lightId);
            return 0;
        }
        return factor;
    },

    update(scene, delta) {
        const state = this._state;
        if (!state || !scene || state.scene !== scene) return;
        if (!scene.cameras || !scene.cameras.main) return;

        const camera = scene.cameras.main;
        const viewWidth = camera.width || state.width;
        const viewHeight = camera.height || state.height;
        state.time += typeof delta === "number" ? delta : 16;
        const now = state.time;

        this._activeLightIds = new Set();
        const lights = this._resolveLights(camera, viewWidth, viewHeight);
        this._appendFadingLights(lights, camera);

        // Se não há luzes ativas, não renderiza overlay de escuridão.
        // O efeito de iluminação só aparece durante ações (ataque, defesa, cruz, pulo duplo).
        if (lights.length === 0) {
            state.activeLights = 0;
            // Limpa o render texture para não deixar resíduo de frames anteriores
            const rt = state.rt;
            if (rt && rt.clear) {
                try { rt.clear(); } catch (e) { this._destroyState(); }
            }
            return;
        }

        const rt = state.rt;
        const stamp = state.stamp;
        const textureSize = LIGHTING_CONFIG.textureSize;

        try {
            if (rt && rt.clear) rt.clear();
            if (rt && rt.fill) rt.fill(0x000000, 1);
        } catch (e) {
            this._destroyState();
            return;
        }

        if (rt && stamp) {
            for (const light of lights) {
                const radiusInTexture = (light.radius * 2) / state.divisor;
                stamp.setPosition(light.screenX, light.screenY);
                stamp.setScale(radiusInTexture / textureSize);
                stamp.setAlpha(light.intensity);
                if (stamp.setVisible) stamp.setVisible(true);
                try {
                    rt.erase(stamp);
                } catch (e) {
                    // Samsung Internet e alguns GPUs mobile falham no ERASE.
                    // Desliga o sistema de iluminação para evitar tela preta.
                    this._destroyState();
                    return;
                }
            }
        }

        try {
            this._updateGlows(lights, textureSize);
        } catch (e) {
            this._destroyState();
            return;
        }
        state.activeLights = lights.length;
    },

_resolveLights(camera, viewWidth, viewHeight) {
        const state = this._state;
        const lights = [];
        const left = camera.scrollX;
        const top = camera.scrollY;
        const right = left + viewWidth;
        const bottom = top + viewHeight;
        const divisor = state.divisor;

        const now = state.time;

        const pushLight = (source, item, phase) => {
            if (!item) return;

            const x = typeof item.x === "number" ? item.x + (source.offsetX || 0) : null;
            const y = typeof item.y === "number" ? item.y + (source.offsetY || 0) : null;
            if (x === null || y === null) return;

            const baseRadius = item.radius !== undefined ? item.radius
                : (source.radius !== undefined ? source.radius : LIGHTING_CONFIG.defaultRadius);
            const flicker = item.flicker !== undefined ? item.flicker
                : (source.flicker !== undefined ? source.flicker : 0);
            const color = item.color !== undefined ? item.color
                : (source.color !== undefined ? source.color : LIGHTING_CONFIG.defaultColor);
            const baseIntensity = clampLighting(
                item.intensity !== undefined ? item.intensity
                    : (source.intensity !== undefined ? source.intensity : LIGHTING_CONFIG.defaultIntensity),
                0,
                1
            );
            const baseGlowAlpha = clampLighting(
                item.glowAlpha !== undefined ? item.glowAlpha
                    : (source.glowAlpha !== undefined ? source.glowAlpha : LIGHTING_CONFIG.defaultGlowAlpha),
                0,
                1
            );

            let radius = Math.max(1, baseRadius);
            if (flicker > 0) {
                radius *= 1 - flicker * (0.5 + 0.5 * Math.sin(state.time * 0.012 + phase));
            }

            if (x + radius < left || x - radius > right || y + radius < top || y - radius > bottom) {
                return;
            }

            const lightId = item.lightId || item.id;
            const fadeConfig = item.fadeConfig ? LIGHTING_CONFIG.fade[item.fadeConfig] : null;
            let fadeFactor = 1;

            if (fadeConfig) {
                fadeFactor = this._updateTracker(lightId, true, now, fadeConfig);
                const tracker = this._lightTrackers.get(lightId);
                if (tracker) {
                    tracker.fadeConfig = fadeConfig;
                    tracker.lastLight = {
                        x,
                        y,
                        radius,
                        color,
                        intensity: baseIntensity,
                        glowAlpha: baseGlowAlpha
                    };
                }
                this._activeLightIds.add(lightId);
            }

            lights.push({
                x,
                y,
                radius,
                color,
                intensity: baseIntensity * fadeFactor,
                glowAlpha: baseGlowAlpha,
                screenX: (x - left) / divisor,
                screenY: (y - top) / divisor
            });
        };

        this._sources.forEach((source, sourceIndex) => {
            if (!source) return;

            if (typeof source.isVisible === "function" && !source.isVisible()) return;

            let items = [];
            try {
                items = typeof source.getItems === "function" ? source.getItems() : source.items;
            } catch (error) {
                items = [];
            }
            if (!Array.isArray(items)) items = items ? [items] : [];

            const limit = Math.min(items.length, source.maxItems || LIGHTING_CONFIG.maxItemsPerSource);
            for (let index = 0; index < limit; index++) {
                const item = items[index];
                if (!item) continue;
                if (item.active === false || item.visible === false || item.collected) continue;
                pushLight(source, item, sourceIndex * 2.3 + index * 1.37);
            }
        });

        return lights;
    },

    _appendFadingLights(lights, camera) {
        if (!this._lightTrackers || this._lightTrackers.size === 0) return;

        const state = this._state;
        const now = state.time;
        const left = camera.scrollX;
        const top = camera.scrollY;
        const divisor = state.divisor;

        for (const [lightId, tracker] of Array.from(this._lightTrackers.entries())) {
            if (this._activeLightIds.has(lightId)) continue;

            if (tracker.active) {
                tracker.active = false;
                tracker.startTime = now;
            }

            const fadeConfig = tracker.fadeConfig;
            if (!fadeConfig || !tracker.lastLight) {
                this._lightTrackers.delete(lightId);
                continue;
            }

            const factor = this._getFadeFactor(tracker, now, fadeConfig);
            if (factor <= 0) {
                this._lightTrackers.delete(lightId);
                continue;
            }

            const last = tracker.lastLight;
            lights.push({
                x: last.x,
                y: last.y,
                radius: last.radius,
                color: last.color,
                intensity: last.intensity * factor,
                glowAlpha: last.glowAlpha,
                screenX: (last.x - left) / divisor,
                screenY: (last.y - top) / divisor
            });
        }
    },

    _updateGlows(lights, textureSize) {
        const state = this._state;
        if (!state.scene || !state.scene.add || !state.scene.add.image) return;

        let used = 0;
        for (const light of lights) {
            if (used >= LIGHTING_CONFIG.maxGlows) break;

            let glow = state.glowSprites[used];
            if (!glow) {
                glow = state.scene.add.image(0, 0, LIGHTING_CONFIG.textureKey);
                glow.setBlendMode(Phaser.BlendModes.ADD);
                glow.setScrollFactor(1);
                glow.setDepth(LIGHTING_CONFIG.glowDepth);
                glow.setOrigin(0.5);
                state.glowSprites.push(glow);
            }

            glow.setPosition(light.x, light.y);
            glow.setScale((light.radius * 2.2) / textureSize);
            glow.setTint(light.color);
            glow.setAlpha(clampLighting(light.intensity * light.glowAlpha, 0, 1));
            glow.setVisible(true);
            used++;
        }

        for (let index = used; index < state.glowSprites.length; index++) {
            const glow = state.glowSprites[index];
            if (glow && glow.setVisible) glow.setVisible(false);
        }
    },

    _ensureTexture(scene) {
        if (!scene.textures || scene.textures.exists(LIGHTING_CONFIG.textureKey)) return;
        if (typeof scene.textures.createCanvas !== "function") return;

        const size = LIGHTING_CONFIG.textureSize;
        const center = size / 2;
        const canvasTexture = scene.textures.createCanvas(LIGHTING_CONFIG.textureKey, size, size);
        const context = canvasTexture.getContext();
        const gradient = context.createRadialGradient(center, center, 0, center, center, center);

        gradient.addColorStop(0, "rgba(255, 255, 255, 1)");
        gradient.addColorStop(0.25, "rgba(255, 255, 255, 0.92)");
        gradient.addColorStop(0.55, "rgba(255, 255, 255, 0.55)");
        gradient.addColorStop(0.8, "rgba(255, 255, 255, 0.2)");
        gradient.addColorStop(1, "rgba(255, 255, 255, 0)");

        context.fillStyle = gradient;
        context.fillRect(0, 0, size, size);
        canvasTexture.refresh();

        if (canvasTexture.setFilter) {
            const filterMode = (typeof Phaser !== "undefined" && Phaser.Textures && Phaser.Textures.FilterMode)
                ? Phaser.Textures.FilterMode.LINEAR
                : 0;
            canvasTexture.setFilter(filterMode);
        }
    },

    _destroyState() {
        const state = this._state;
        this._state = null;
        if (!state) return;

        state.glowSprites.forEach((glow) => {
            try {
                if (glow && glow.destroy) glow.destroy();
            } catch (error) {}
        });

        try {
            if (state.rt && state.rt.destroy) state.rt.destroy();
        } catch (error) {}

        try {
            if (state.stamp && state.stamp.destroy) state.stamp.destroy();
        } catch (error) {}
    }
};

if (typeof window !== "undefined") {
    window.LightingSystem = LightingSystem;
}
