import { TILE, TILE_GLYPHS, TILE_COLORS, TILE_FG_COLORS, MAP_W, MAP_H, TILE_SIZE } from './world.js';
import { getCurrentLevel, getGoalItemDef } from './levelManager.js';

const HUD_EL = document.getElementById('hud');
const LOG_EL = document.getElementById('message-log');

const HUD_COLORS = {
    hp: '#ff4444',
    atk: '#ff8844',
    def: '#4488ff',
    gold: '#ffd700',
    level: '#44ff44',
    xp: '#ff44ff',
    dungeonLevel: '#00ffff',
    goal: '#ffdd44',
};

function updateHUD(player) {
    const dLevel = getCurrentLevel();
    const goalItem = getGoalItemDef();
    const goalText = goalItem ? ` ${goalItem.glyph} ${goalItem.name}` : '';
    HUD_EL.innerHTML =
        `<span style="color:${HUD_COLORS.dungeonLevel}">DUNGEON LVL: ${dLevel}</span>` +
        `<span style="color:${HUD_COLORS.goal}">GOAL:${goalText}</span>` +
        `<span style="color:${HUD_COLORS.level}">LVL: ${player.level}</span>` +
        `<span style="color:${HUD_COLORS.xp}">XP: ${player.xp}/${player.xpToNext}</span>` +
        `<span style="color:${HUD_COLORS.hp}">HP: ${player.hp}/${player.maxHp}</span>` +
        `<span style="color:${HUD_COLORS.atk}">ATK: ${player.attack}</span>` +
        `<span style="color:${HUD_COLORS.def}">DEF: ${player.defense}</span>` +
        `<span style="color:${HUD_COLORS.gold}">GOLD: ${player.gold}</span>`;
}

let logMessages = [];

function addMessage(text) {
    logMessages.push(text);
    if (logMessages.length > 5) logMessages.shift();
    renderLog();
}

function renderLog() {
    LOG_EL.innerHTML = logMessages.map((m, i) =>
        `<span class="msg" style="color:${i === logMessages.length - 1 ? '#fff' : '#aaa'}">${m}</span>`
    ).join('');
}

function getTileGlyph(map, x, y) {
    if (x < 0 || x >= MAP_W || y < 0 || y >= MAP_H) return '#';
    return TILE_GLYPHS[map[y][x]];
}

function getTileColor(map, x, y) {
    if (x < 0 || x >= MAP_W || y < 0 || y >= MAP_H) return '#000';
    return TILE_COLORS[map[y][x]];
}

function getTileFgColor(map, x, y) {
    if (x < 0 || x >= MAP_W || y < 0 || y >= MAP_H) return '#000';
    return TILE_FG_COLORS[map[y][x]];
}

export { updateHUD, addMessage, getTileGlyph, getTileColor, getTileFgColor };
