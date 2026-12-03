'use strict';

class FakeGame {
    constructor(config = {}) {
        this.config = config;
        this.events = {
            once() {},
            on() {},
            emit() {}
        };
        this.scene = {
            getScene() {
                return null;
            },
            getScenes() {
                return [];
            },
            start() {},
            stop() {}
        };
        this.sound = { volume: 1, sounds: [], add() { return createFakeSound(); } };
        this.loop = { delta: 16 };
        this.scale = { width: 1280, height: 720 };
        this.time = { now: 0 };
    }
}

function createPhaserStub() {
    return {
        AUTO: 'AUTO',
        Scene: class FakeScene {},
        BlendModes: { ADD: 1, NORMAL: 0, ERASE: 2 },
        Textures: { FilterMode: { LINEAR: 0, NEAREST: 1 } },
        Scale: { FIT: 'FIT', CENTER_BOTH: 'CENTER_BOTH' },
        Input: {
            Keyboard: {
                KeyCodes: {
                    E: 69, F: 70, ESC: 27, SPACE: 32, SHIFT: 16,
                    UP: 38, DOWN: 40, LEFT: 37, RIGHT: 39,
                    W: 87, A: 65, S: 83, D: 68,
                    ENTER: 13, ONE: 49, TWO: 50, THREE: 51
                },
                JustDown(key) {
                    return !!(key && key._justDown);
                }
            }
        },
        Math: {
            Distance: {
                Between(x1, y1, x2, y2) {
                    return Math.hypot(x2 - x1, y2 - y1);
                }
            },
            Angle: {
                Between(x1, y1, x2, y2) {
                    return Math.atan2(y2 - y1, x2 - x1);
                }
            },
            Between(min, max) {
                return Math.floor(min + Math.random() * (max - min + 1));
            },
            Clamp(value, min, max) {
                return Math.max(min, Math.min(max, value));
            }
        },
        Game: FakeGame
    };
}

function createFakeSound(overrides = {}) {
    return {
        volume: 1,
        paused: true,
        duration: 10,
        currentTime: 0,
        play() {
            this.paused = false;
            return Promise.resolve();
        },
        pause() {
            this.paused = true;
        },
        load() {},
        ...overrides
    };
}

function createFakeBody(overrides = {}) {
    return {
        velocity: { x: 0, y: 0 },
        blocked: { down: false, up: false, left: false, right: false },
        enable: true,
        checkCollision: { none: false },
        allowGravity: true,
        setVelocity(x, y) {
            this.velocity.x = x;
            this.velocity.y = y;
        },
        setVelocityX(x) {
            this.velocity.x = x;
        },
        setVelocityY(y) {
            this.velocity.y = y;
        },
        setAllowGravity(value) {
            this.allowGravity = value;
        },
        setImmovable() {},
        setCollideWorldBounds() {},
        setSize() {},
        setOffset() {},
        setBounce() {},
        setMaxVelocity() {},
        setCircle() {},
        ...overrides
    };
}

function createFakeAnims(overrides = {}) {
    const anims = {
        currentAnim: null,
        isPlaying: false,
        timeScale: 1,
        paused: false,
        getName() {
            return anims.currentAnim ? anims.currentAnim.key : null;
        },
        stop() {
            anims.isPlaying = false;
        },
        pause() {
            anims.paused = true;
        },
        resume() {
            anims.paused = false;
        },
        play(key) {
            anims.currentAnim = { key };
            anims.isPlaying = true;
            return anims;
        },
        ...overrides
    };
    return anims;
}

function createFakeSprite(overrides = {}) {
    const sprite = {
        x: 0,
        y: 0,
        active: true,
        visible: true,
        alpha: 1,
        scaleX: 1,
        scaleY: 1,
        flipX: false,
        direction: 1,
        tint: null,
        displayWidth: 140,
        displayHeight: 140,
        body: createFakeBody(),
        anims: createFakeAnims(),
        setPosition(x, y) {
            this.x = x;
            this.y = y;
            return this;
        },
        setTint(value) {
            this.tint = value;
            return this;
        },
        clearTint() {
            this.tint = null;
            return this;
        },
        setFlipX(value) {
            this.flipX = value;
            return this;
        },
        setRotation(value) {
            this.rotation = value;
            return this;
        },
        play(key) {
            this.anims.currentAnim = { key };
            this.anims.isPlaying = true;
            return this;
        },
        setDepth(value) {
            this.depth = value;
            return this;
        },
        setOrigin(x, y) {
            this.originX = x === undefined ? 0.5 : x;
            this.originY = y === undefined ? this.originX : y;
            return this;
        },
        setScale(sx, sy) {
            this.scaleX = sx;
            this.scaleY = sy === undefined ? sx : sy;
            return this;
        },
        setDisplaySize(w, h) {
            this.displayWidth = w;
            this.displayHeight = h;
            return this;
        },
        setAlpha(value) {
            this.alpha = value;
            return this;
        },
        setText(value) {
            this.text = value;
            return this;
        },
        setColor(value) {
            this.color = value;
            return this;
        },
        setLineSpacing() {
            return this;
        },
        setWordWrapWidth() {
            return this;
        },
        setBlendMode() {
            return this;
        },
        setVisible(value = true) {
            this.visible = value;
            return this;
        },
        setInteractive() {
            this.interactive = true;
            return this;
        },
        disableInteractive() {
            this.interactive = false;
            return this;
        },
        setScrollFactor(x, y) {
            this.scrollFactorX = x === undefined ? 0 : x;
            this.scrollFactorY = y === undefined ? this.scrollFactorX : y;
            return this;
        },
        setTexture() {
            return this;
        },
        setFillStyle() {
            return this;
        },
        setStrokeStyle() {
            return this;
        },
        setSize() {
            return this;
        },
        setOffset() {
            return this;
        },
        refreshBody() {
            return this;
        },
        once() {
            return this;
        },
        on() {
            return this;
        },
        destroy() {
            this.active = false;
            return this;
        },
        ...overrides
    };
    return sprite;
}

function createFakeGraphics() {
    return {
        active: true,
        fillStyle() {
            return this;
        },
        lineStyle() {
            return this;
        },
        fillRoundedRect() {
            return this;
        },
        strokeRoundedRect() {
            return this;
        },
        fillRect() {
            return this;
        },
        strokeRect() {
            return this;
        },
        clear() {
            return this;
        },
        beginPath() {
            return this;
        },
        moveTo() {
            return this;
        },
        lineTo() {
            return this;
        },
        strokePath() {
            return this;
        },
        setRotation() {
            return this;
        },
        setPosition() {
            return this;
        },
        setScale() {
            return this;
        },
        setDepth() {
            return this;
        },
        setVisible(value = true) {
            this.visible = value;
            return this;
        },
        destroy() {
            this.active = false;
            return this;
        }
    };
}

function createFakeTimer() {
    const timers = [];
    return {
        now: 0,
        timers,
        delayedCall(ms, callback) {
            const timer = {
                ms,
                callback,
                destroyed: false,
                remove() {
                    timer.destroyed = true;
                },
                destroy() {
                    timer.destroyed = true;
                }
            };
            timers.push(timer);
            return timer;
        },
        addEvent(config) {
            const timer = {
                delay: config.delay,
                callback: config.callback,
                repeat: config.repeat,
                loop: config.loop,
                destroyed: false,
                remove() {
                    timer.destroyed = true;
                },
                destroy() {
                    timer.destroyed = true;
                }
            };
            timers.push(timer);
            return timer;
        },
        runAll() {
            const pending = timers.splice(0, timers.length);
            pending.forEach((timer) => {
                if (!timer.destroyed) timer.callback();
            });
        }
    };
}

function createFakeScene(overrides = {}) {
    const time = createFakeTimer();
    const scene = {
        time,
        physics: {
            paused: false,
            pause() {
                scene.physics.paused = true;
            },
            resume() {
                scene.physics.paused = false;
            },
            world: {
                pause() {
                    scene.physics.paused = true;
                },
                resume() {
                    scene.physics.paused = false;
                }
            },
            add: {
                existing() {}
            }
        },
        cameras: {
            main: {
                width: 1280,
                height: 720,
                scrollX: 0,
                scrollY: 0,
                setBackgroundColor() {},
                shake() {},
                flash() {},
                fadeOut() {},
                fadeIn() {},
                once() {}
            }
        },
        add: {
            graphics: createFakeGraphics,
            rectangle() {
                return createFakeSprite();
            },
            circle() {
                return createFakeSprite();
            },
            text(x, y) {
                return createFakeSprite({
                    x: x === undefined ? 0 : x,
                    y: y === undefined ? 0 : y
                });
            },
            sprite() {
                return createFakeSprite();
            },
            image() {
                return createFakeSprite();
            },
            tileSprite() {
                return createFakeSprite();
            },
            container() {
                const container = createFakeSprite();
                container.add = () => {};
                container.getBounds = () => ({ x: 0, y: 0, width: 800, height: 550 });
                return container;
            },
            renderTexture(x, y, width, height) {
                const texture = { filterMode: null, setFilter(value) { this.filterMode = value; } };
                return createFakeSprite({
                    x,
                    y,
                    width,
                    height,
                    texture,
                    clearCalls: 0,
                    fillCalls: 0,
                    eraseCalls: 0,
                    clear() {
                        this.clearCalls++;
                        return this;
                    },
                    fill() {
                        this.fillCalls++;
                        return this;
                    },
                    erase() {
                        this.eraseCalls++;
                        return this;
                    },
                    draw() {
                        return this;
                    }
                });
            }
        },
        make: {
            image(config = {}) {
                return createFakeSprite({
                    x: config.x || 0,
                    y: config.y || 0,
                    textureKey: config.key || null
                });
            }
        },
        tweens: {
            add(config) {
                if (config && typeof config.onComplete === 'function') {
                    config.onComplete.call(config.callbackScope || config);
                }
                return config;
            },
            killTweensOf() {}
        },
        anims: {
            _keys: new Set(),
            exists(key) {
                return this._keys.has(key);
            },
            create(config) {
                this._keys.add(config.key);
                return config;
            },
            generateFrameNumbers() {
                return [];
            }
        },
        textures: {
            _keys: new Set(),
            exists(key) {
                return this._keys.has(key);
            },
            createCanvas(key) {
                if (key !== undefined) this._keys.add(key);
                return {
                    getContext() {
                        return {
                            createRadialGradient() {
                                return { addColorStop() {} };
                            },
                            fillRect() {},
                            beginPath() {},
                            arc() {},
                            fill() {},
                            createImageData(largura, altura) {
                                return { data: new Uint8ClampedArray(largura * altura * 4) };
                            },
                            putImageData() {}
                        };
                    },
                    refresh() {}
                };
            }
        },
        sound: {
            play() {},
            add() {
                return createFakeSound();
            }
        },
        scale: { width: 1280, height: 720 },
        input: {
            enabled: true,
            once() {},
            off() {},
            keyboard: {
                addKey() {
                    return {};
                },
                on() {},
                once() {},
                off() {}
            },
            activePointer: {
                rightButtonDown() {
                    return false;
                }
            }
        },
        scene: {
            start() {},
            stop() {},
            restart() {}
        },
        sys: {
            isActive() {
                return true;
            }
        },
        ...overrides
    };
    return scene;
}

module.exports = {
    FakeGame,
    createPhaserStub,
    createFakeSound,
    createFakeBody,
    createFakeAnims,
    createFakeSprite,
    createFakeGraphics,
    createFakeTimer,
    createFakeScene
};