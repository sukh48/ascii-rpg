import { particles, floatingTexts, updateParticles as updateParticlesCore, addFloatingText as addFloatingTextCore } from './particles.js';
import { TILE_SIZE } from './world.js';

const FONT_SIZE = 32;
const FONT_FAMILY = 'Courier New, monospace';

let canvas, ctx;
let cameraX = 0, cameraY = 0;

function initCanvas(c) {
    canvas = c;
    ctx = canvas.getContext('2d');
    resizeCanvas();
}

function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}

function darkenColor(hex, factor) {
    let r = parseInt(hex.slice(1, 3), 16);
    let g = parseInt(hex.slice(3, 5), 16);
    let b = parseInt(hex.slice(5, 7), 16);
    r = Math.floor(r * factor);
    g = Math.floor(g * factor);
    b = Math.floor(b * factor);
    return `rgb(${r},${g},${b})`;
}

function hasLineOfSight(map, x0, y0, x1, y1) {
    let dx = Math.abs(x1 - x0);
    let dy = Math.abs(y1 - y0);
    let sx = x0 < x1 ? 1 : -1;
    let sy = y0 < y1 ? 1 : -1;
    let err = dx - dy;
    let x = x0;
    let y = y0;

    while (true) {
        if (x === x1 && y === y1) return true;
        if ((x !== x1 && map[y][x] === 1) || (y !== y1 && map[y][x] === 1)) return false;
        let e2 = 2 * err;
        if (e2 > -dy) { err -= dy; x += sx; }
        if (e2 < dx) { err += dx; y += sy; }
    }
}

function computeVisibility(map, player) {
    let visibleTiles = new Set();
    let radius = 24;

    for (let dy = -radius; dy <= radius; dy++) {
        for (let dx = -radius; dx <= radius; dx++) {
            let tx = player.x + dx;
            let ty = player.y + dy;
            if (tx < 0 || tx >= 80 || ty < 0 || ty >= 50) continue;
            let dist = Math.sqrt(dx * dx + dy * dy);
            if (dist <= radius && hasLineOfSight(map, player.x, player.y, tx, ty)) {
                visibleTiles.add(`${tx},${ty}`);
            }
        }
    }

    let camX = player.x * TILE_SIZE - canvas.width / 2 + TILE_SIZE / 2;
    let camY = player.y * TILE_SIZE - canvas.height / 2 + TILE_SIZE / 2;
    camX = Math.max(0, Math.min(80 * TILE_SIZE - canvas.width, camX));
    camY = Math.max(0, Math.min(50 * TILE_SIZE - canvas.height, camY));

    return { visibleTiles, camera: { x: camX, y: camY } };
}

const TILE_COLORS = [
    '#1a1a1a', '#0a0a0a', '#1a2a1a', '#1a1a3a', '#2a2a1a',
];

const TILE_FG_COLORS = [
    '#666666', '#333333', '#4a8a4a', '#4a4aaa', '#aa8a3a',
];

const TILE_GLYPHS = ['.', '#', ',', '~', '+'];

function render(game, projList) {
    let { map, player, enemies, loot, over } = game;
    let { visibleTiles, camera } = computeVisibility(map, player);

    cameraX = camera.x;
    cameraY = camera.y;

    ctx.fillStyle = '#0a0a0a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.font = `${FONT_SIZE}px ${FONT_FAMILY}`;
    ctx.textBaseline = 'top';

    let tileW = Math.ceil(canvas.width / TILE_SIZE) + 2;
    let tileH = Math.ceil(canvas.height / TILE_SIZE) + 2;
    let startTileX = Math.floor(cameraX / TILE_SIZE);
    let startTileY = Math.floor(cameraY / TILE_SIZE);

    for (let ty = 0; ty < tileH; ty++) {
        for (let tx = 0; tx < tileW; tx++) {
            let mx = startTileX + tx;
            let my = startTileY + ty;

            if (mx < 0 || mx >= 80 || my < 0 || my >= 50) continue;

            let tile = map[my][mx];
            let visible = visibleTiles.has(`${mx},${my}`);
            let brightness = visible ? 1.0 : 0.15;

            ctx.fillStyle = darkenColor(TILE_COLORS[tile], brightness);
            ctx.fillRect(mx * TILE_SIZE - cameraX, my * TILE_SIZE - cameraY, TILE_SIZE, TILE_SIZE);

            ctx.fillStyle = darkenColor(TILE_FG_COLORS[tile], brightness);
            ctx.fillText(TILE_GLYPHS[tile], mx * TILE_SIZE - cameraX, my * TILE_SIZE - cameraY);
        }
    }

    for (let item of loot) {
        if (!visibleTiles.has(`${item.x},${item.y}`)) continue;
        let sx = item.x * TILE_SIZE - cameraX;
        let sy = item.y * TILE_SIZE - cameraY;
        ctx.fillStyle = item.color;
        ctx.fillText(item.glyph, sx, sy);
    }

    for (let enemy of enemies) {
        if (!visibleTiles.has(`${enemy.x},${enemy.y}`)) continue;
        let sx = enemy.x * TILE_SIZE - cameraX;
        let sy = enemy.y * TILE_SIZE - cameraY;

        if (enemy.hitFlash > 0) {
            ctx.fillStyle = '#ffffff';
            enemy.hitFlash--;
        } else {
            ctx.fillStyle = enemy.color;
        }
        ctx.fillText(enemy.glyph, sx, sy);
    }

    {
        let sx = player.x * TILE_SIZE - cameraX;
        let sy = player.y * TILE_SIZE - cameraY;
        ctx.fillStyle = player.color;
        ctx.fillText(player.glyph, sx, sy);
    }

    for (let ft of floatingTexts) {
        let alpha = ft.life / ft.maxLife;
        let offsetY = (1 - alpha) * 30;
        ctx.fillStyle = ft.color;
        ctx.globalAlpha = alpha;
        ctx.fillText(ft.text, ft.x - cameraX, ft.y - cameraY - offsetY);
        ctx.globalAlpha = 1;
    }

    for (let p of particles) {
        let alpha = p.life / p.maxLife;
        ctx.fillStyle = p.color;
        ctx.globalAlpha = alpha;
        ctx.fillRect(p.x - cameraX, p.y - cameraY, p.size, p.size);
        ctx.globalAlpha = 1;
    }

    for (let proj of projList) {
        let sx = proj.x * TILE_SIZE - cameraX;
        let sy = proj.y * TILE_SIZE - cameraY;
        ctx.fillStyle = proj.color;
        ctx.fillText(proj.glyph, sx, sy);
    }

    if (over) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.75)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#ff3333';
        ctx.font = 'bold 72px "Courier New", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('YOU DIED', canvas.width / 2, canvas.height / 2 - 20);
        ctx.fillStyle = '#888';
        ctx.font = '18px "Courier New", monospace';
        ctx.fillText('Press any key to restart', canvas.width / 2, canvas.height / 2 + 30);
        ctx.textAlign = 'start';
    }
}

function addParticles(x, y, color, count) {
    for (let i = 0; i < count; i++) {
        particles.push({
            x: x * TILE_SIZE + TILE_SIZE / 2,
            y: y * TILE_SIZE + TILE_SIZE / 2,
            vx: (Math.random() - 0.5) * 4,
            vy: (Math.random() - 0.5) * 4 - 1,
            life: 30 + Math.random() * 20,
            maxLife: 50,
            color,
            size: 2 + Math.random() * 2,
            gravity: 0.05,
        });
    }
}

function addFloatingText(x, y, text, color) {
    floatingTexts.push({
        x: x * TILE_SIZE,
        y: y * TILE_SIZE - 10,
        text,
        color,
        life: 45,
        maxLife: 45,
    });
}

function updateParticles() {
    updateParticlesCore();
}

let menuParticleTimer = 0;

function renderMenu() {
    ctx.fillStyle = '#0a0a0a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    menuParticleTimer++;

    if (menuParticleTimer % 5 === 0) {
        particles.push({
            x: Math.random() * canvas.width,
            y: canvas.height + 10,
            vx: (Math.random() - 0.5) * 0.5,
            vy: -0.5 - Math.random() * 1.5,
            life: 80 + Math.random() * 40,
            maxLife: 120,
            color: ['#ffd700', '#ff8844', '#44ff44', '#4488ff', '#ff44ff'][Math.floor(Math.random() * 5)],
            size: 1 + Math.random() * 2,
            gravity: 0,
        });
    }

    for (let p of particles) {
        let alpha = p.life / p.maxLife;
        ctx.fillStyle = p.color;
        ctx.globalAlpha = alpha * 0.4;
        ctx.fillRect(p.x, p.y, p.size, p.size);
        ctx.globalAlpha = 1;
    }

    let cx = canvas.width / 2;
    let cy = canvas.height / 2;

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    let glow = Math.sin(menuParticleTimer * 0.03) * 0.3 + 0.7;

    ctx.shadowColor = '#ffd700';
    ctx.shadowBlur = 20 * glow;
    ctx.fillStyle = '#ffd700';
    ctx.font = `bold 48px "Courier New", monospace`;
    ctx.fillText('ASCII ROGUE RPG', cx, cy - 100);
    ctx.shadowBlur = 0;

    ctx.fillStyle = '#888';
    ctx.font = `16px "Courier New", monospace`;
    ctx.fillText('A dungeon crawler adventure', cx, cy - 50);

    ctx.textAlign = 'start';
    ctx.textBaseline = 'top';
}

function renderControls() {
    ctx.fillStyle = '#0a0a0a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    let cx = canvas.width / 2;
    let cy = canvas.height / 2;

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.fillStyle = '#ffd700';
    ctx.font = `bold 36px "Courier New", monospace`;
    ctx.fillText('CONTROLS', cx, cy - 120);

    ctx.fillStyle = '#ccc';
    ctx.font = `20px "Courier New", monospace`;
    ctx.fillText('WASD / Arrow Keys  -  Move', cx, cy - 50);
    ctx.fillText('Space  -  Shoot projectile', cx, cy - 20);
    ctx.fillText('ESC  -  Return to menu', cx, cy + 10);

    ctx.fillStyle = '#666';
    ctx.font = `16px "Courier New", monospace`;
    ctx.fillText('Press ESC to go back', cx, cy + 80);

    ctx.textAlign = 'start';
    ctx.textBaseline = 'top';
}

export { initCanvas, resizeCanvas, render, updateParticles, addParticles, addFloatingText, renderMenu, renderControls };
