import { TILE_SIZE } from './world.js';

const PARTICLE_CONFIG = {
    DEFAULT_LIFETIME: 50,
    DEFAULT_GRAVITY: 0.05,
    DEFAULT_SIZE_MIN: 2,
    DEFAULT_SIZE_MAX: 4,
    DEFAULT_VELOCITY_SPREAD: 4,
    FLOATING_TEXT_LIFETIME: 45,
    FLOATING_TEXT_RISE: 30,
};

let particles = [];
let floatingTexts = [];

function createParticle(x, y, color, options = {}) {
    const px = x * TILE_SIZE + TILE_SIZE / 2;
    const py = y * TILE_SIZE + TILE_SIZE / 2;
    const spread = options.velocitySpread || PARTICLE_CONFIG.DEFAULT_VELOCITY_SPREAD;
    const life = options.lifetime || PARTICLE_CONFIG.DEFAULT_LIFETIME;
    return {
        x: px,
        y: py,
        vx: (Math.random() - 0.5) * spread,
        vy: (Math.random() - 0.5) * spread - (options.upwardBias || 1),
        life: life + Math.random() * (life * 0.4),
        maxLife: life * 1.4,
        color: color,
        size: (options.sizeMin || PARTICLE_CONFIG.DEFAULT_SIZE_MIN) + Math.random() * ((options.sizeMax || PARTICLE_CONFIG.DEFAULT_SIZE_MAX) - (options.sizeMin || PARTICLE_CONFIG.DEFAULT_SIZE_MIN)),
        gravity: options.gravity !== undefined ? options.gravity : PARTICLE_CONFIG.DEFAULT_GRAVITY,
    };
}

function createFloatingText(x, y, text, color) {
    return {
        x: x * TILE_SIZE,
        y: y * TILE_SIZE - 10,
        text,
        color,
        life: PARTICLE_CONFIG.FLOATING_TEXT_LIFETIME,
        maxLife: PARTICLE_CONFIG.FLOATING_TEXT_LIFETIME,
    };
}

function spawnBurst(x, y, color, count) {
    for (let i = 0; i < count; i++) {
        particles.push(createParticle(x, y, color));
    }
}

function spawnGoalEffect(x, y, primaryColor) {
    const colors = [primaryColor, '#ffd700', '#ffffff', primaryColor, '#ffffff'];
    for (let i = 0; i < 50; i++) {
        const color = colors[Math.floor(Math.random() * colors.length)];
        particles.push(createParticle(x, y, color, {
            velocitySpread: 8,
            lifetime: 70,
            sizeMin: 3,
            sizeMax: 6,
            upwardBias: 2,
            gravity: 0.02,
        }));
    }
}

function addFloatingText(x, y, text, color) {
    floatingTexts.push(createFloatingText(x, y, text, color));
}

function updateParticles() {
    for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += p.gravity;
        p.life--;
        if (p.life <= 0) particles.splice(i, 1);
    }
    for (let i = floatingTexts.length - 1; i >= 0; i--) {
        const ft = floatingTexts[i];
        ft.life--;
        if (ft.life <= 0) floatingTexts.splice(i, 1);
    }
}

export { particles, floatingTexts, createParticle, createFloatingText, spawnBurst, spawnGoalEffect, addFloatingText, updateParticles };
