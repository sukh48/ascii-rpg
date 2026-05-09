const TILE = { FLOOR: 0, WALL: 1, GRASS: 2, WATER: 3, DOOR: 4 };
const TILE_GLYPHS = { [TILE.FLOOR]: '.', [TILE.WALL]: '#', [TILE.GRASS]: ',', [TILE.WATER]: '~', [TILE.DOOR]: '+' };
const TILE_COLORS = { [TILE.FLOOR]: '#1a1a1a', [TILE.WALL]: '#0a0a0a', [TILE.GRASS]: '#1a2a1a', [TILE.WATER]: '#1a1a3a', [TILE.DOOR]: '#2a2a1a' };
const TILE_FG_COLORS = { [TILE.FLOOR]: '#666666', [TILE.WALL]: '#333333', [TILE.GRASS]: '#4a8a4a', [TILE.WATER]: '#4a4aaa', [TILE.DOOR]: '#aa8a3a' };
const MAP_W = 80, MAP_H = 50, TILE_SIZE = 32;

const ENEMY_DEFS = {
    goblin: { glyph: 'g', hp: 4, attack: 1, gold: 3, xp: 3, color: '#4a9a2a', name: 'Goblin', speed: 0.35 },
    skeleton: { glyph: 's', hp: 6, attack: 2, gold: 5, xp: 5, color: '#aaaaaa', name: 'Skeleton', speed: 0.45 },
    slime: { glyph: 'o', hp: 3, attack: 1, gold: 2, xp: 2, color: '#6a6aaa', name: 'Slime', speed: 0.6 },
};

const LEVEL_CONFIG = {
    baseXpToNext: 10,
    xpGrowth: 15,
    hpGain: 3,
    atkGain: 1,
    defGain: 1,
};

const LOOT_DEFS = {
    chest: { glyph: 'C', color: '#daa520' },
    potion: { glyph: '!', color: '#ff4444' },
    gold: { glyph: '$', color: '#ffd700' },
    sword: { glyph: '/', color: '#88ccff' },
};

const GOAL_ITEM_DEFS = {
    void_crystal: { glyph: '✦', color: '#00ffff', name: 'Void Crystal' },
    flame_ruby: { glyph: '◆', color: '#ff3344', name: 'Flame Ruby' },
    shadow_orb: { glyph: '◉', color: '#aa44ff', name: 'Shadow Orb' },
    storm_shard: { glyph: '✧', color: '#ffff44', name: 'Storm Shard' },
    frost_essence: { glyph: '❄', color: '#44ddff', name: 'Frost Essence' },
};

function getGoalItemForLevel(level) {
    const goalItems = ['void_crystal', 'flame_ruby', 'shadow_orb', 'storm_shard', 'frost_essence'];
    const idx = (level - 1) % goalItems.length;
    return GOAL_ITEM_DEFS[goalItems[idx]];
}

function getDifficultyMultiplier(level) {
    const hpMult = 1 + (level - 1) * 0.3;
    const atkMult = 1 + (level - 1) * 0.2;
    const enemyCount = Math.min(8 + (level - 1) * 2, 30);
    return { hpMult, atkMult, enemyCount };
}

function getScaledEnemyDef(type, level) {
    const base = ENEMY_DEFS[type];
    const { hpMult, atkMult } = getDifficultyMultiplier(level);
    return {
        ...base,
        hp: Math.ceil(base.hp * hpMult),
        attack: Math.ceil(base.attack * atkMult),
        gold: base.gold + Math.floor((level - 1) * 0.5),
        xp: base.xp + Math.floor((level - 1) * 0.5),
    };
}

function generateDungeon() {
    let map = Array.from({ length: MAP_H }, () => Array.from({ length: MAP_W }, () => TILE.WALL));
    let rooms = [];
    for (let attempt = 0; attempt < 300 && rooms.length < 14; attempt++) {
        let rw = 4 + Math.floor(Math.random() * 7);
        let rh = 4 + Math.floor(Math.random() * 7);
        let rx = 1 + Math.floor(Math.random() * (MAP_W - rw - 2));
        let ry = 1 + Math.floor(Math.random() * (MAP_H - rh - 2));
        let ok = true;
        for (let r of rooms) {
            if (rx - 1 < r.x + r.w && rx + rw + 1 > r.x && ry - 1 < r.y + r.h && ry + rh + 1 > r.y) { ok = false; break; }
        }
        if (!ok) continue;
        rooms.push({ x: rx, y: ry, w: rw, h: rh });
        for (let y = ry; y < ry + rh; y++) for (let x = rx; x < rx + rw; x++) map[y][x] = TILE.FLOOR;
    }
    while (rooms.length < 8) {
        let rw = 4 + Math.floor(Math.random() * 4), rh = 4 + Math.floor(Math.random() * 4);
        let rx = 1 + Math.floor(Math.random() * (MAP_W - rw - 2)), ry = 1 + Math.floor(Math.random() * (MAP_H - rh - 2));
        rooms.push({ x: rx, y: ry, w: rw, h: rh });
        for (let y = ry; y < ry + rh; y++) for (let x = rx; x < rx + rw; x++) map[y][x] = TILE.FLOOR;
    }
    for (let i = 1; i < rooms.length; i++) {
        let a = rooms[i - 1], b = rooms[i];
        let ax = Math.floor(a.x + a.w / 2), ay = Math.floor(a.y + a.h / 2);
        let bx = Math.floor(b.x + b.w / 2), by = Math.floor(b.y + b.h / 2);
        if (Math.random() < 0.5) {
            for (let x = Math.min(ax, bx); x <= Math.max(ax, bx); x++) if (ay >= 0 && ay < MAP_H) map[ay][x] = TILE.FLOOR;
            for (let y = Math.min(ay, by); y <= Math.max(ay, by); y++) if (bx >= 0 && bx < MAP_W) map[y][bx] = TILE.FLOOR;
        } else {
            for (let y = Math.min(ay, by); y <= Math.max(ay, by); y++) if (ax >= 0 && ax < MAP_W) map[y][ax] = TILE.FLOOR;
            for (let x = Math.min(ax, bx); x <= Math.max(ax, bx); x++) if (by >= 0 && by < MAP_H) map[by][x] = TILE.FLOOR;
        }
    }
    for (let y = 1; y < MAP_H - 1; y++) for (let x = 1; x < MAP_W - 1; x++) {
        if (map[y][x] === TILE.FLOOR) { let r = Math.random(); if (r < 0.08) map[y][x] = TILE.GRASS; else if (r < 0.12) map[y][x] = TILE.WATER; }
    }
    for (let y = 1; y < MAP_H - 1; y++) for (let x = 1; x < MAP_W - 1; x++) {
        if (map[y][x] === TILE.FLOOR && Math.random() < 0.03) map[y][x] = TILE.DOOR;
    }
    return { map, rooms };
}

function getFloorTiles(rooms) {
    let tiles = [];
    for (let r of rooms) for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) tiles.push({ x, y });
    return tiles;
}

export { TILE, TILE_GLYPHS, TILE_COLORS, TILE_FG_COLORS, MAP_W, MAP_H, TILE_SIZE, ENEMY_DEFS, LOOT_DEFS, LEVEL_CONFIG, GOAL_ITEM_DEFS, generateDungeon, getFloorTiles, getGoalItemForLevel, getDifficultyMultiplier, getScaledEnemyDef };
