# ASCII RPG Game Architecture

## Overview

A roguelike ASCII dungeon crawler built with vanilla JavaScript (ES modules) and Python (FastAPI server). The game uses a 2D tile-based map with ASCII glyphs rendered to a full-screen HTML canvas with camera following the player.

## Project Structure

```
ai-rpg-game/
├── src/
│   └── server.py          # FastAPI server (static file serving)
├── static/
│   ├── index.html          # Entry point, loads main.js as ES module
│   ├── style.css           # Full-screen layout, HUD, message log, game-over overlay
│   └── js/
│       ├── main.js         # Game loop, update logic, state management
│       ├── world.js        # Map constants, dungeon generation, enemy/loot definitions
│       ├── player.js       # Player creation, damage, healing
│       ├── enemies.js      # Enemy creation, damage, alive check
│       ├── render.js       # Canvas rendering, visibility, particles, floating text
│       ├── combat.js       # Projectile system (creation, update, collision)
│       ├── input.js        # Keyboard input handling (movement, shooting, pause)
│       └── ui.js           # HUD updates, message log
└── architecture.md         # This file
```

## Core Concepts

### Game State (`gameState` in `main.js`)

All mutable game state lives in a single global `gameState` object:

```js
const gameState = {
    map: null,           // 2D array: MAP_H x MAP_W, values are TILE constants
    rooms: null,         // Array of {x, y, w, h} room definitions
    player: null,        // Player object (see player.js)
    enemies: [],         // Array of enemy objects (see enemies.js)
    loot: [],            // Array of loot objects {x, y, glyph, color, type}
    running: boolean,    // Game is active
    over: boolean,       // Game over screen shown
    lastMoveTime: 0,     // Timestamp of last player move (ms)
    shootCooldown: 0,    // Remaining shoot cooldown (seconds)
    attackTimer: 0,      // Enemy attack cooldown (seconds)
};
```

**Important:** When destructuring arrays from `gameState` (e.g., `let { enemies, loot } = gameState`), the local reference must be re-synced after mutations because `gameState.enemies` may be reassigned (e.g., via `filter()`). Always do `enemies = gameState.enemies` after any mutation.

### Game Loop (`main.js`)

```
requestAnimationFrame(gameLoop)
  └── dt = (timestamp - lastTime) / 1000  (clamped to 0.016)
  └── update(dt)
        ├── Player movement (150ms cooldown)
        ├── Combat (melee attack on adjacent enemy)
        ├── Loot pickup (on move into tile)
        ├── Shooting (spacebar, 0.3s cooldown, only when not moving)
        ├── Enemy AI (chase/wander)
        ├── Projectile update
        ├── Enemy respawn (when all dead)
  └── render(gameState, projectiles)
  └── updateParticles()
  └── updateHUD(player)
```

### Map System (`world.js`)

- **Grid:** 80 wide x 50 tall tiles, each 32x32 pixels
- **Tile types:** `FLOOR(0)`, `WALL(1)`, `GRASS(2)`, `WATER(3)`, `DOOR(4)`
- **Dungeon generation:**
  1. Fill map with walls
  2. Place up to 14 non-overlapping rooms (4-10 tiles wide/tall)
  3. Guarantee minimum 8 rooms
  4. Connect rooms with L-shaped corridors (random orientation)
  5. Scatter grass (8%), water (4%), and doors (3%) on floor tiles

### Enemy System (`enemies.js` + `world.js`)

**Enemy definitions** (`ENEMY_DEFS` in `world.js`):
```js
{
    glyph: 'g',       // ASCII character
    hp: 4,
    attack: 1,
    gold: 3,          // Gold reward on death
    color: '#4a9a2a', // Render color
    name: 'Goblin'
}
```

**Enemy object:**
```js
{
    type: 'goblin',
    x, y,              // Grid position
    hp, maxHp,
    attack,
    glyph, color, name,
    hitFlash: 0,       // Flash frames remaining (white flash on hit)
    idleTimer: 0,      // Wander timer
    moveTimer: 0       // Unused
}
```

**Enemy AI:**
- **Detection range:** Manhattan distance <= 8 from player
- **Chase:** Move along axis with largest distance, prefer X then Y. Avoid wall tiles and other enemies.
- **Attack:** When adjacent to player and `attackTimer <= 0`, deal damage. `attackTimer` resets to enemy's attack value.
- **Wander:** When out of detection range, move randomly every 2 seconds. Avoid walls and other enemies.
- **Respawn:** When all enemies are dead, spawn 3 new random enemies.

### Combat System

**Melee combat (player -> enemy):**
- Player moves into an adjacent enemy tile
- Damage = `enemy.attack - player.defense` (min 1)
- Enemy flashes white for 8 frames

**Projectile combat (player shoots):**
- Spacebar triggers projectile in last movement direction
- 0.3s cooldown
- Projectile glyph: `*`, color: `#ffcc44`
- Speed: 12 tiles/sec, range: 12 tiles
- Hits first enemy in path (each enemy can only be hit once per projectile)
- Damage = player.attack

**Important:** Enemy definitions MUST have a `gold` property. Missing `gold` causes `player.gold += undefined` -> `NaN`, which breaks the HUD.

### Rendering System (`render.js`)

**Visibility:**
- Radius: 24 tiles from player
- Uses Bresenham line-of-sight algorithm
- Visible tiles at full brightness (1.0), invisible tiles at 15% brightness

**Camera:**
- Follows player centered on screen
- Clamped to map bounds

**Render order (back to front):**
1. Background (black)
2. Tiles (visible then dim)
3. Loot items
4. Enemies (white flash if hit)
5. Player
6. Floating texts (fade + float up)
7. Particles (fade)
8. Projectiles
9. Game over overlay (if `gameState.over`)

### Input System (`input.js`)

**Movement:** Arrow keys or WASD. Supports key repeat via 150ms cooldown in `gameState.lastMoveTime`.

**Shooting:** Spacebar. One-shot per press (flag cleared on read). Uses `getLastMoveDir()` for direction.

**Pause:** Window blur/focus events toggle pause state.

**Direction tracking:** `lastMoveDir` stores the last movement direction for projectile shooting when no keys are pressed.

### UI System (`ui.js`)

**HUD:** DOM element at top center showing HP/ATK/DEF/GOLD with colored spans. Updated every frame.

**Message log:** DOM element at bottom center, shows last 5 game messages. Newest message is white, older ones are gray.

### Player Object (`player.js`)

```js
{
    x, y,
    hp: 10,
    maxHp: 10,
    attack: 2,
    defense: 1,
    gold: 0,
    glyph: '@',
    color: '#ffffff'
}
```

### Loot System

**Loot definitions** (`LOOT_DEFS` in `world.js`):
```js
{
    chest:  { glyph: 'C', color: '#daa520' },
    potion: { glyph: '!', color: '#ff4444' },
    gold:   { glyph: '$', color: '#ffd700' },
    sword:  { glyph: '/', color: '#88ccff' }
}
```

**Loot object:**
```js
{ x, y, glyph, color, type }
```

**Pickup effects:**
- `potion`: +4 HP (capped at maxHp)
- `gold`: +1-5 random gold
- `sword`: +1 attack

### Combat Effects (`combat.js`)

**Projectile:**
```js
{
    x, y,          // Grid position (float for interpolation)
    dx, dy,        // Direction
    damage,
    glyph, color,
    life,          // Remaining tiles to travel
    hitSet: Set    // Enemies already hit by this projectile
}
```

**Particle:**
```js
{
    x, y,          // Pixel position
    vx, vy,        // Velocity (px/frame)
    life, maxLife,
    color, size
}
```

**Floating text:**
```js
{
    x, y,          // Pixel position
    text, color,
    life, maxLife
}
```

## File Dependencies

```
main.js
  ├── world.js        (TILE, ENEMY_DEFS, LOOT_DEFS, generateDungeon, getFloorTiles)
  ├── player.js       (createPlayer, damagePlayer)
  ├── enemies.js      (createEnemy, damageEnemy, isEnemyAlive)
  ├── ui.js           (updateHUD, addMessage)
  ├── input.js        (initInput, getHeldDir, getShootRequested, getPaused, getLastMoveDir)
  ├── render.js       (initCanvas, resizeCanvas, render, updateParticles, addParticles, addFloatingText)
  └── combat.js       (createProjectile, updateProjectile, projectiles, createFloatingText, createParticle)

render.js
  ├── world.js        (TILE_SIZE)
  ├── particles.js    (particles, floatingTexts, updateParticles, addFloatingText)
  (no other imports - uses globals canvas/ctx)

combat.js
  ├── enemies.js      (damageEnemy, isEnemyAlive)
  └── player.js       (damagePlayer)

particles.js
  └── world.js        (TILE_SIZE)

enemies.js
  └── world.js        (ENEMY_DEFS)

ui.js
  └── world.js        (TILE, TILE_GLYPHS, TILE_COLORS, TILE_FG_COLORS, MAP_W, MAP_H, TILE_SIZE)
```

**Circular dependency note:** `combat.js` imports from `enemies.js` and `player.js`, which export pure functions with no cross-dependencies. This is safe.

## Key Patterns & Conventions

1. **No class-based architecture** - All entities are plain objects with factory functions
2. **Single source of truth** - `gameState` holds all mutable state; local variables are references
3. **Module exports** - Each file exports its public API; `main.js` imports everything
4. **Grid coordinates** - All game logic uses tile grid coordinates (x, y)
5. **Pixel coordinates** - Rendering converts grid to pixel: `sx = x * TILE_SIZE - cameraX` (TILE_SIZE is configurable in world.js)
6. **Delta time** - All movement and cooldowns use `dt` in seconds
7. **Manhattan distance** - Used for enemy detection and projectile collision
8. **Color format** - All colors are hex strings (`#rrggbb`)
9. **Glyph characters** - ASCII characters for rendering on canvas
10. **Array mutation** - Use `splice()` for removal, `findIndex()` + `splice()` for item pickup

## Constants Summary

| Constant | Value | Location |
|----------|-------|----------|
| MAP_W | 80 | world.js |
| MAP_H | 50 | world.js |
| TILE_SIZE | 32 | world.js |
| TILE_WIDTH (visible) | ~41 | render.js (canvas.width / TILE_SIZE) |
| TILE_HEIGHT (visible) | ~23 | render.js (canvas.height / TILE_SIZE) |
| Vision radius | 24 | render.js |
| Move cooldown | 150ms | main.js |
| Shoot cooldown | 0.3s | main.js |
| Enemy detection range | 8 (Manhattan) | main.js |
| Enemy wander interval | 2s | main.js |
| Projectile speed | 12 tiles/s | combat.js |
| Projectile range | 12 tiles | combat.js |
| Hit flash frames | 8 | enemies.js |
| Damage display duration | 45 frames | combat.js |
| Particle lifetime | 30-50 frames | combat.js |
| Max log messages | 5 | ui.js |
| Max enemies respawn | 3 | main.js |
| Initial enemies | 7 (3 goblins, 2 skeletons, 2 slimes) | main.js |
| Initial loot | 6 (2 potions, 3 gold, 1 sword) | main.js |

## Running the Game

```bash
python src/server.py [--host HOST] [--port PORT]
```

Default: `http://127.0.0.1:8000`

The server serves `static/index.html` and all static files. No database, no WebSocket, fully client-side.

## Extending the Game

### Adding a new enemy type
1. Add to `ENEMY_DEFS` in `world.js` with `glyph`, `hp`, `attack`, `gold`, `color`, `name`
2. Add the type string to the enemy type pool in `main.js` `initGame()` and respawn logic

### Adding a new loot type
1. Add to `LOOT_DEFS` in `world.js` with `glyph` and `color`
2. Add the type string to the loot type pool in `main.js` `initGame()`
3. Add pickup handling logic in the loot pickup section of `update()` in `main.js`

### Adding a new tile type
1. Add to `TILE` enum in `world.js`
2. Add glyph to `TILE_GLYPHS`
3. Add color to `TILE_COLORS` and `TILE_FG_COLORS`
4. Update `TILE_COLORS`/`TILE_FG_COLORS` arrays in `render.js` to match indices
5. Update `generateDungeon()` scatter logic in `world.js`

### Adding new projectiles
1. Add properties to `COMBAT` in `combat.js`
2. Add new projectile creation function or extend `createProjectile()`
3. Add rendering in `render.js` if different from existing projectile glyph

### Adding items/equipment
1. Extend player object with new stats/properties
2. Add item definition in `LOOT_DEFS` or a new `ITEM_DEFS` in `world.js`
3. Add pickup handling in `update()` in `main.js`
4. Update HUD in `ui.js` if new stats need display

### Adding levels/floors
1. Add `floor` and `floorLevel` to `gameState`
2. Add `advanceFloor()` function in `main.js` that regenerates dungeon with scaled difficulty
3. Call on reaching a special tile (e.g., stairs)
