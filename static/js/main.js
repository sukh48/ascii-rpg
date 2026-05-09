import { TILE, TILE_GLYPHS, TILE_COLORS, TILE_FG_COLORS, MAP_W, MAP_H, TILE_SIZE, ENEMY_DEFS, LOOT_DEFS, GOAL_ITEM_DEFS, generateDungeon, getFloorTiles, getGoalItemForLevel, getScaledEnemyDef } from './world.js';
import { createPlayer, damagePlayer, gainXp } from './player.js';
import { createEnemy, damageEnemy, isEnemyAlive } from './enemies.js';
import { updateHUD, addMessage } from './ui.js';
import { initInput, getHeldDir, getShootRequested, getPaused, getLastMoveDir, setMenuMode, setGameOverState, consumeGameOverKey, getMenuSelect, getMenuBack } from './input.js';
import { initCanvas, resizeCanvas, render, renderMenu, renderControls, updateParticles, addParticles, addFloatingText } from './render.js';
import { createProjectile, updateProjectile, projectiles as combatProjectiles } from './combat.js';
import { spawnBurst, spawnGoalEffect } from './particles.js';
import { initLevel, isGoalItem, getGoalItemDef, getCurrentLevel } from './levelManager.js';

const gameState = {
    map: null,
    rooms: null,
    player: null,
    enemies: [],
    loot: [],
    running: false,
    over: false,
    lastMoveTime: 0,
    shootCooldown: 0,
    attackTimer: 0,
    currentLevel: 1,
};

let menuScreen = 'menu';
let menuSelection = 0;

const menuItems = document.querySelectorAll('.menu-item');
const mainMenuEl = document.getElementById('main-menu');
const controlsScreenEl = document.getElementById('controls-screen');
const gameOverEl = document.getElementById('game-over');
const hudEl = document.getElementById('hud');
const messageLogEl = document.getElementById('message-log');

function updateMenuSelection() {
    menuItems.forEach((item, i) => {
        if (i === menuSelection) {
            item.classList.add('selected');
        } else {
            item.classList.remove('selected');
        }
    });
}

function showScreen(screen) {
    menuScreen = screen;
    mainMenuEl.classList.toggle('hidden', screen !== 'menu');
    controlsScreenEl.classList.toggle('hidden', screen !== 'controls');
    gameOverEl.classList.toggle('hidden', screen !== 'gameover');
    hudEl.style.display = screen === 'playing' ? '' : 'none';
    messageLogEl.style.display = screen === 'playing' ? '' : 'none';
    setMenuMode(screen === 'menu' || screen === 'controls');
    setGameOverState(screen === 'gameover');
}

function spawnLevelContent(level) {
    let dungeon = generateDungeon();
    gameState.map = dungeon.map;
    gameState.rooms = dungeon.rooms;
    gameState.enemies = [];
    gameState.loot = [];

    initLevel(level);

    let floorTiles = getFloorTiles(dungeon.rooms);
    let startTile = floorTiles[Math.floor(Math.random() * floorTiles.length)];
    if (!gameState.player) {
        gameState.player = createPlayer(startTile.x, startTile.y);
    } else {
        gameState.player.x = startTile.x;
        gameState.player.y = startTile.y;
    }

    let enemyCount = 8 + (level - 1) * 2;
    if (enemyCount > 30) enemyCount = 30;
    let enemyPool = ['goblin', 'goblin', 'skeleton', 'skeleton', 'slime', 'slime'];
    for (let i = 0; i < enemyCount; i++) {
        let typeName = enemyPool[Math.floor(Math.random() * enemyPool.length)];
        let tile = floorTiles[Math.floor(Math.random() * floorTiles.length)];
        if (tile.x === gameState.player.x && tile.y === gameState.player.y) continue;
        let scaledDef = getScaledEnemyDef(typeName, level);
        let enemy = createEnemy(typeName, tile.x, tile.y);
        enemy.hp = scaledDef.hp;
        enemy.maxHp = scaledDef.hp;
        enemy.attack = scaledDef.attack;
        gameState.enemies.push(enemy);
    }

    let lootTypes = ['potion', 'potion', 'gold', 'gold', 'gold', 'sword'];
    for (let type of lootTypes) {
        let tile = floorTiles[Math.floor(Math.random() * floorTiles.length)];
        if (tile.x === gameState.player.x && tile.y === gameState.player.y) continue;
        let def = LOOT_DEFS[type];
        gameState.loot.push({ x: tile.x, y: tile.y, glyph: def.glyph, color: def.color, type });
    }

    let goalItem = getGoalItemForLevel(level);
    let goalTile = floorTiles[Math.floor(Math.random() * floorTiles.length)];
    while (goalTile.x === gameState.player.x && goalTile.y === gameState.player.y) {
        goalTile = floorTiles[Math.floor(Math.random() * floorTiles.length)];
    }
    gameState.loot.push({
        x: goalTile.x,
        y: goalTile.y,
        glyph: goalItem.glyph,
        color: goalItem.color,
        type: goalItem.type,
        isGoal: true,
    });
}

function advanceToNextLevel() {
    gameState.currentLevel++;
    spawnLevelContent(gameState.currentLevel);
    let goalItem = getGoalItemDef();
    addMessage('');
    addMessage(`=== ENTERING LEVEL ${gameState.currentLevel} ===`);
    addMessage(`Goal: Find the ${goalItem.name} ${goalItem.glyph}`);
    addMessage('');
    spawnBurst(gameState.player.x, gameState.player.y, '#ffd700', 40);
    gameState.running = true;
}

function initGame() {
    gameState.currentLevel = 1;
    gameState.over = false;
    gameState.running = true;
    gameState.player = null;

    let goalItem = getGoalItemForLevel(1);
    addMessage('=== LEVEL 1 ===');
    addMessage(`Goal: Find the ${goalItem.name} ${goalItem.glyph}`);

    spawnLevelContent(1);
}

function update(dt) {
    if (gameState.over) {
        if (consumeGameOverKey()) {
            restartGame();
        }
        return;
    }
    if (!gameState.running) return;

    let paused = getPaused();
    if (paused) return;

    let { player, map, enemies, loot } = gameState;
    gameState.attackTimer = Math.max(0, gameState.attackTimer - dt);
    gameState.shootCooldown = Math.max(0, gameState.shootCooldown - dt);

    enemies = gameState.enemies;
    loot = gameState.loot;

    let heldDir = getHeldDir();
    let now = performance.now();

    let moved = false;
    if (heldDir && now - gameState.lastMoveTime > 150) {
        let nx = player.x + heldDir.dx;
        let ny = player.y + heldDir.dy;

        let targetEnemy = enemies.find(e => e.x === nx && e.y === ny && isEnemyAlive(e));
        if (targetEnemy) {
            let result = damageEnemy(targetEnemy, player.attack);
            addFloatingText(nx, ny, `-${result}`, '#ff4444');
            addMessage(`You hit ${ENEMY_DEFS[targetEnemy.type].name} for ${result}`);

            if (!isEnemyAlive(targetEnemy)) {
                let scaledDef = getScaledEnemyDef(targetEnemy.type, gameState.currentLevel);
                let goldReward = scaledDef.gold;
                let xpReward = scaledDef.xp;
                player.gold += goldReward;
                let xpResult = gainXp(player, xpReward);
                let idx = enemies.indexOf(targetEnemy);
                if (idx >= 0) enemies.splice(idx, 1);
                addMessage(`Defeated ${ENEMY_DEFS[targetEnemy.type].name}! +${goldReward} gold, +${xpReward} xp`);
                addParticles(nx, ny, ENEMY_DEFS[targetEnemy.type].color, 15);
                if (xpResult.leveled) {
                    addMessage(`*** LEVEL UP! You are now level ${xpResult.level}! ***`);
                    addFloatingText(player.x, player.y, 'LEVEL UP!', '#ffd700');
                    addParticles(player.x, player.y, '#ffd700', 30);
                }
            }

            gameState.lastMoveTime = now;
        } else if (nx >= 0 && nx < MAP_W && ny >= 0 && ny < MAP_H && map[ny][nx] !== TILE.WALL) {
            player.x = nx;
            player.y = ny;
            gameState.lastMoveTime = now;
            moved = true;

            let lootIdx = loot.findIndex(l => l.x === nx && l.y === ny);
            if (lootIdx >= 0) {
                let item = loot[lootIdx];
                if (item.type === 'potion') {
                    player.hp = Math.min(player.maxHp, player.hp + 4);
                    addMessage('You found a potion! +4 HP');
                } else if (item.type === 'gold') {
                    let amount = 1 + Math.floor(Math.random() * 5);
                    player.gold += amount;
                    addMessage(`You found ${amount} gold!`);
                } else if (item.type === 'sword') {
                    player.attack += 1;
                    addMessage('You found a sword! +1 ATK');
                }

                if (item.isGoal) {
                    let goalDef = getGoalItemDef();
                    addMessage('');
                    addMessage(`*** You found the ${goalDef.name}! ***`);
                    addMessage('The dungeon trembles... a new level forms!');
                    addMessage('');
                    spawnGoalEffect(nx, ny, goalDef.color);
                    addFloatingText(nx, ny, goalDef.glyph, goalDef.color);
                    loot.splice(lootIdx, 1);
                    setTimeout(() => advanceToNextLevel(), 800);
                    gameState.running = false;
                    return;
                }

                loot.splice(lootIdx, 1);
                addFloatingText(nx, ny, '+', '#44ff44');
            }
        }
    }

    if (!moved && getShootRequested() && gameState.shootCooldown <= 0) {
        let dir = getLastMoveDir();
        let proj = createProjectile(player.x, player.y, dir.dx, dir.dy, player.attack);
        combatProjectiles.push(proj);
        gameState.shootCooldown = 0.3;
    }

    for (let enemy of enemies) {
        if (!isEnemyAlive(enemy)) continue;
        enemy.moveCooldown = Math.max(0, enemy.moveCooldown - dt);
        let dist = Math.abs(enemy.x - player.x) + Math.abs(enemy.y - player.y);

        if (dist <= 8) {
            let dx = Math.sign(player.x - enemy.x);
            let dy = Math.sign(player.y - enemy.y);
            let moveX = dx !== 0 && map[enemy.y][enemy.x + dx] !== TILE.WALL ? dx : 0;
            let moveY = dy !== 0 && map[enemy.y + dy][enemy.x] !== TILE.WALL ? dy : 0;

            if (moveX !== 0 || moveY !== 0) {
                let nx = enemy.x + moveX;
                let ny = enemy.y + moveY;
                if (nx === player.x && ny === player.y) {
                    if (gameState.attackTimer <= 0) {
                        let dmg = damagePlayer(player, enemy.attack);
                        addMessage(`${ENEMY_DEFS[enemy.type].name} attacks you for ${dmg}`);
                        addFloatingText(player.x, player.y, `-${dmg}`, '#ff0000');
                        gameState.attackTimer = ENEMY_DEFS[enemy.type].attack;
                        if (player.hp <= 0) {
                            gameState.over = true;
                        }
                    }
                } else if (enemy.moveCooldown <= 0) {
                    if (moveX !== 0 && map[enemy.y][nx] !== TILE.WALL && !enemies.some(e => e.x === nx && e.y === enemy.y && isEnemyAlive(e))) {
                        enemy.x = nx;
                        enemy.moveCooldown = enemy.speed;
                    } else if (moveY !== 0 && map[ny][enemy.x] !== TILE.WALL && !enemies.some(e => e.x === enemy.x && e.y === ny && isEnemyAlive(e))) {
                        enemy.y = ny;
                        enemy.moveCooldown = enemy.speed;
                    }
                }
            }
        } else {
            enemy.idleTimer = (enemy.idleTimer || 0) + dt;
            if (enemy.idleTimer > 2) {
                enemy.idleTimer = 0;
                let dirs = [{ dx: 1, dy: 0 }, { dx: -1, dy: 0 }, { dx: 0, dy: 1 }, { dx: 0, dy: -1 }];
                let d = dirs[Math.floor(Math.random() * dirs.length)];
                let nx = enemy.x + d.dx;
                let ny = enemy.y + d.dy;
                if (nx >= 0 && nx < MAP_W && ny >= 0 && ny < MAP_H && map[ny][nx] !== TILE.WALL && !enemies.some(e => e.x === nx && e.y === ny && isEnemyAlive(e) && e !== enemy)) {
                    enemy.x = nx;
                    enemy.y = ny;
                }
            }
        }
    }

    for (let i = combatProjectiles.length - 1; i >= 0; i--) {
        let proj = combatProjectiles[i];
        let result = updateProjectile(proj, map, enemies);
        if (result.removed) {
            combatProjectiles.splice(i, 1);
            continue;
        }
        if (result.hit) {
            addFloatingText(result.hit.enemy.x, result.hit.enemy.y, `-${result.hit.dmg}`, '#ffcc44');
            if (!isEnemyAlive(result.hit.enemy)) {
                let scaledDef = getScaledEnemyDef(result.hit.enemy.type, gameState.currentLevel);
                let goldReward = scaledDef.gold;
                let xpReward = scaledDef.xp;
                player.gold += goldReward;
                let xpResult = gainXp(player, xpReward);
                let idx = enemies.indexOf(result.hit.enemy);
                if (idx >= 0) enemies.splice(idx, 1);
                addMessage(`Defeated ${ENEMY_DEFS[result.hit.enemy.type]?.name || 'enemy'}! +${goldReward} gold, +${xpReward} xp`);
                addParticles(result.hit.enemy.x, result.hit.enemy.y, '#ffcc44', 15);
                if (xpResult.leveled) {
                    addMessage(`*** LEVEL UP! You are now level ${xpResult.level}! ***`);
                    addFloatingText(player.x, player.y, 'LEVEL UP!', '#ffd700');
                    addParticles(player.x, player.y, '#ffd700', 30);
                }
            }
            combatProjectiles.splice(i, 1);
        }
    }

    if (enemies.length === 0) {
        let floorTiles = getFloorTiles(gameState.rooms);
        let enemyPool = ['goblin', 'skeleton', 'slime'];
        for (let i = 0; i < 3; i++) {
            let typeName = enemyPool[Math.floor(Math.random() * enemyPool.length)];
            let scaledDef = getScaledEnemyDef(typeName, gameState.currentLevel);
            let tile = floorTiles[Math.floor(Math.random() * floorTiles.length)];
            let enemy = createEnemy(typeName, tile.x, tile.y);
            enemy.hp = scaledDef.hp;
            enemy.maxHp = scaledDef.hp;
            enemy.attack = scaledDef.attack;
            gameState.enemies.push(enemy);
        }
        addMessage('New enemies appear...');
    }
}

function restartGame() {
    initGame();
    showScreen('playing');
}

function startNewGame() {
    initGame();
    showScreen('playing');
}

let lastTime = performance.now();

function gameLoop(timestamp) {
    let dt = (timestamp - lastTime) / 1000;
    lastTime = timestamp;

    if (dt > 0.1) dt = 0.016;

    if (menuScreen === 'playing') {
        update(dt);

        if (gameState.over) {
            showScreen('gameover');
        }

        render(gameState, combatProjectiles);
        updateParticles();

        if (gameState.player && !gameState.over) {
            updateHUD(gameState.player);
        }
    } else if (menuScreen === 'menu') {
        renderMenu();
        updateParticles();
    } else if (menuScreen === 'controls') {
        renderControls();
        updateParticles();
    } else if (menuScreen === 'gameover') {
        render(gameState, combatProjectiles);
        updateParticles();
    }

    requestAnimationFrame(gameLoop);
}

const canvasEl = document.getElementById('game-canvas');
initCanvas(canvasEl);
showScreen('menu');

initInput(
    () => {
        restartGame();
    },
    (direction) => {
        if (direction === 'up') {
            menuSelection = (menuSelection - 1 + 3) % 3;
            updateMenuSelection();
        } else if (direction === 'down') {
            menuSelection = (menuSelection + 1) % 3;
            updateMenuSelection();
        }
    },
    () => {
        if (menuScreen === 'menu') {
            if (menuSelection === 0) {
                startNewGame();
            } else if (menuSelection === 1) {
                showScreen('controls');
            } else if (menuSelection === 2) {
                showScreen('menu');
                canvasEl.focus();
            }
        }
    },
    () => {
        if (menuScreen === 'controls') {
            showScreen('menu');
        }
    }
);

window.addEventListener('resize', resizeCanvas);
requestAnimationFrame(gameLoop);

export { gameState, initGame, update, restartGame, initInput, initCanvas, resizeCanvas, render, addParticles, addFloatingText, combatProjectiles as projectiles };
