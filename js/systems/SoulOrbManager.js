// ============================================================
// SoulOrbManager.js — Sistema de Orbs de Alma (estilo God of War)
// Depende de: Phaser game instance, player global
// Uso:
//   1. Chamar createSoulOrbTexture(scene) no create() da CenaJogo
//   2. Chamar updateSoulOrbs(delta) no update()
//   3. Chamar spawnSoulOrbs(scene, x, y, soulCount) ao matar inimigo
// ============================================================

const SOUL_ORB_CONFIG = {
    soulsPerOrb: 10,
    maxActiveOrbs: 40,
    orbRadius: 8,
    orbColor: 0x9b59b6,
    orbGlowColor: 0xc084fc,
    trailInterval: 60,
    trailLifetime: 400,
    floatUpDuration: 600,
    floatUpDistance: 60,
    hoverDuration: 300,
    attractSpeed: 350,
    attractStartDistance: 250,
    collectDistance: 35,
    collectSpeed: 700,
    spreadX: 40,
    spreadY: 30,
    fadeOutDuration: 150
};

let _soulOrbs = [];
let _soulOrbTrailTimer = 0;

function createSoulOrbTexture(scene) {
    if (scene.textures.exists('soul_orb')) return;

    let size = SOUL_ORB_CONFIG.orbRadius * 4;
    let canvasTexture = scene.textures.createCanvas('soul_orb', size, size);
    let ctx = canvasTexture.getContext();
    let cx = size / 2;
    let cy = size / 2;

    let gradOuter = ctx.createRadialGradient(cx, cy, 0, cx, cy, size / 2);
    gradOuter.addColorStop(0, 'rgba(192, 132, 252, 1)');
    gradOuter.addColorStop(0.3, 'rgba(155, 89, 182, 0.9)');
    gradOuter.addColorStop(0.6, 'rgba(128, 0, 200, 0.5)');
    gradOuter.addColorStop(1, 'rgba(80, 0, 160, 0)');
    ctx.fillStyle = gradOuter;
    ctx.fillRect(0, 0, size, size);

    let gradCore = ctx.createRadialGradient(cx, cy, 0, cx, cy, size * 0.25);
    gradCore.addColorStop(0, 'rgba(230, 200, 255, 1)');
    gradCore.addColorStop(0.5, 'rgba(200, 160, 255, 0.8)');
    gradCore.addColorStop(1, 'rgba(155, 89, 182, 0)');
    ctx.fillStyle = gradCore;
    ctx.beginPath();
    ctx.arc(cx, cy, size * 0.3, 0, Math.PI * 2);
    ctx.fill();

    canvasTexture.refresh();
}

function spawnSoulOrbs(scene, x, y, soulCount) {
    if (!scene || !scene.sys || !scene.sys.isActive()) return;

    let orbCount = Math.max(1, Math.floor(soulCount / SOUL_ORB_CONFIG.soulsPerOrb));
    orbCount = Math.min(orbCount, SOUL_ORB_CONFIG.maxActiveOrbs - _soulOrbs.length);
    if (orbCount <= 0) return;

    for (let i = 0; i < orbCount; i++) {
        let offsetX = (Math.random() - 0.5) * SOUL_ORB_CONFIG.spreadX;
        let offsetY = (Math.random() - 0.5) * SOUL_ORB_CONFIG.spreadY;

        let orb = scene.add.image(x + offsetX, y + offsetY, 'soul_orb');
        orb.setDepth(15);
        orb.setScale(0.5);
        orb.setAlpha(0);
        orb.setBlendMode(Phaser.BlendModes.ADD);

        orb.soulValue = SOUL_ORB_CONFIG.soulsPerOrb;
        orb.state = 'spawning';
        orb.stateTimer = 0;
        orb.spawnX = orb.x;
        orb.spawnY = orb.y;
        orb.targetY = orb.y - SOUL_ORB_CONFIG.floatUpDistance - Math.random() * 30;
        orb.collected = false;

        _soulOrbs.push(orb);

        scene.tweens.add({
            targets: orb,
            alpha: 1,
            scaleX: 1.2,
            scaleY: 1.2,
            duration: 200,
            ease: 'Power2'
        });

        scene.tweens.add({
            targets: orb,
            y: orb.targetY,
            alpha: 1,
            duration: SOUL_ORB_CONFIG.floatUpDuration + Math.random() * 200,
            ease: 'Power2',
            onComplete: () => {
                if (orb && orb.active) {
                    orb.state = 'hover';
                    orb.stateTimer = 0;

                    scene.tweens.add({
                        targets: orb,
                        scaleX: 0.9 + Math.random() * 0.2,
                        scaleY: 0.9 + Math.random() * 0.2,
                        duration: 400 + Math.random() * 300,
                        yoyo: true,
                        repeat: -1,
                        ease: 'Sine.easeInOut'
                    });
                }
            }
        });
    }

    let bonusSouls = soulCount - (orbCount * SOUL_ORB_CONFIG.soulsPerOrb);
    if (bonusSouls > 0 && _soulOrbs.length > 0) {
        _soulOrbs[_soulOrbs.length - 1].soulValue += bonusSouls;
    }
}

function updateSoulOrbs(scene, delta) {
    if (!player || !player.active) return;

    for (let i = _soulOrbs.length - 1; i >= 0; i--) {
        let orb = _soulOrbs[i];
        if (!orb || !orb.active) {
            _soulOrbs.splice(i, 1);
            continue;
        }

        if (orb.collected) continue;

        let distToPlayer = Phaser.Math.Distance.Between(
            orb.x, orb.y,
            player.x, player.y
        );

        if (orb.state === 'spawning') {
            continue;
        }

        if (orb.state === 'hover') {
            orb.stateTimer += delta;

            if (orb.stateTimer > 1200) {
                orb.state = 'attracting';
                orb.stateTimer = 0;
                scene.tweens.killTweensOf(orb);
            }
        }

        if (orb.state === 'attracting') {
            let angle = Phaser.Math.Angle.Between(
                orb.x, orb.y,
                player.x, player.y
            );

            let speed = SOUL_ORB_CONFIG.attractSpeed;
            if (distToPlayer < 80) {
                speed = SOUL_ORB_CONFIG.collectSpeed;
            }

            orb.x += Math.cos(angle) * speed * (delta / 1000);
            orb.y += Math.sin(angle) * speed * (delta / 1000);

            orb.setScale(Math.max(0.3, orb.scaleX - 0.002));
            orb.setAlpha(Math.min(1, orb.alpha + 0.02));

            if (distToPlayer < SOUL_ORB_CONFIG.collectDistance) {
                collectSoulOrb(scene, orb, i);
            }
        }
    }

    _soulOrbTrailTimer += delta;
    if (_soulOrbTrailTimer >= SOUL_ORB_CONFIG.trailInterval) {
        _soulOrbTrailTimer = 0;
        spawnOrbTrails(scene);
    }
}

function spawnOrbTrails(scene) {
    for (let i = 0; i < _soulOrbs.length; i++) {
        let orb = _soulOrbs[i];
        if (!orb || !orb.active || orb.collected) continue;

        let isAttracting = orb.state === 'attracting';
        let chance = isAttracting ? 0.8 : 0.35;
        if (Math.random() > chance) continue;

        let trailSize = isAttracting ? (4 + Math.random() * 4) : (2 + Math.random() * 2);
        let trailAlpha = isAttracting ? 0.9 : 0.6;
        let trailLife = isAttracting ? 500 : SOUL_ORB_CONFIG.trailLifetime;

        let trail = scene.add.circle(
            orb.x + (Math.random() - 0.5) * (isAttracting ? 10 : 6),
            orb.y + (Math.random() - 0.5) * (isAttracting ? 10 : 6),
            trailSize,
            SOUL_ORB_CONFIG.orbGlowColor,
            trailAlpha
        );
        trail.setDepth(14);
        trail.setBlendMode(Phaser.BlendModes.ADD);

        scene.tweens.add({
            targets: trail,
            alpha: 0,
            scaleX: 0.1,
            scaleY: 0.1,
            duration: trailLife,
            ease: 'Power2',
            onComplete: () => {
                if (trail && trail.active) trail.destroy();
            }
        });
    }
}

function collectSoulOrb(scene, orb, index) {
    if (orb.collected) return;
    orb.collected = true;

    adicionarAlmas(orb.soulValue);

    let flash = scene.add.circle(orb.x, orb.y, 12, SOUL_ORB_CONFIG.orbGlowColor, 0.9);
    flash.setDepth(16);
    flash.setBlendMode(Phaser.BlendModes.ADD);

    scene.tweens.add({
        targets: flash,
        alpha: 0,
        scaleX: 2.5,
        scaleY: 2.5,
        duration: SOUL_ORB_CONFIG.fadeOutDuration,
        ease: 'Power2',
        onComplete: () => {
            if (flash && flash.active) flash.destroy();
        }
    });

    scene.tweens.killTweensOf(orb);

    scene.tweens.add({
        targets: orb,
        alpha: 0,
        scaleX: 0,
        scaleY: 0,
        duration: 100,
        ease: 'Power2',
        onComplete: () => {
            if (orb && orb.active) orb.destroy();
            let idx = _soulOrbs.indexOf(orb);
            if (idx !== -1) _soulOrbs.splice(idx, 1);
        }
    });
}

function clearAllSoulOrbs() {
    for (let i = _soulOrbs.length - 1; i >= 0; i--) {
        let orb = _soulOrbs[i];
        if (orb && orb.active) {
            orb.destroy();
        }
    }
    _soulOrbs = [];
}

window.createSoulOrbTexture = createSoulOrbTexture;
window.spawnSoulOrbs = spawnSoulOrbs;
window.updateSoulOrbs = updateSoulOrbs;
window.clearAllSoulOrbs = clearAllSoulOrbs;
