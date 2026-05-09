# Minimal ASCII RPG Prototype
Build a self-contained ASCII-style top-down RPG where the player character is represented by `@`. The game should feel like a classic terminal roguelike but run in the browser using HTML5 Canvas.
---
# Project Layout (strict)
```text
project_root/
├── src/
│   └── server.py
├── static/
│   ├── index.html
│   ├── style.css
│   └── js/
│       ├── main.js
│       ├── world.js
│       ├── player.js
│       ├── enemies.js
│       ├── combat.js
│       ├── ui.js
│       ├── render.js
│       └── input.js
└── requirements.txt
```
---
# Server (`src/server.py`)
- Use `FastAPI` + `uvicorn`
- Start with:
```bash
python src/server.py
```
- Add argparse support:
  - `--host` default `127.0.0.1`
  - `--port` default `8000`
- Serve:
  - `/` → `static/index.html`
  - `/static/...` → all static files
- Resolve static path using:
```python
Path(__file__).resolve().parent.parent / "static"
```
- Run server using:
```python
uvicorn.run(app, host=args.host, port=args.port)
```
- `requirements.txt`:
```text
fastapi
uvicorn[standard]
```
---
# Frontend Tech (strict)
- Vanilla JavaScript ES Modules
- HTML5 Canvas only
- No frameworks
- No build step
- No external libraries
- No images, fonts, or audio assets
- Entire game rendered using text glyphs and primitive rectangles
---
# Visual Style
ASCII-inspired fantasy roguelike.
Everything rendered as text characters:
| Entity | Character |
|---|---|
| Player | `@` |
| Wall | `#` |
| Floor | `.` |
| Grass | `,` |
| Water | `~` |
| Enemy Goblin | `g` |
| Enemy Skeleton | `s` |
| Chest | `C` |
| Potion | `!` |
| Sword | `/` |
| Door | `+` |
Use:
- Dark background
- Monospace font
- Large crisp glyphs
- Slight color tinting per entity type
- Retro terminal aesthetic
Canvas should scale cleanly with browser resize.
---
# World
- Tile-based world
- Grid size: `80 x 50`
- Tile size: `16 px`
Generate dungeon procedurally using:
- Random rooms + corridors
Requirements:
- Outer walls sealed
- At least:
  - 8 rooms
  - 1 starting room
  - 1 treasure room
- Random enemy placement
- Random loot placement
---
# Player
Player is represented by:
```text
@
```
Starting stats:
| Stat | Value |
|---|---|
| HP | 10 |
| Attack | 2 |
| Defense | 1 |
| Gold | 0 |
Movement:
- WASD or Arrow Keys
- 4-directional
Player cannot walk through walls.
---
# Combat
Walking into enemies attacks them.
Combat rules:
- Turn-based movement
- Player acts first
- Damage formula:
```text
damage = max(1, attack - defense)
```
Enemies flash briefly when hit.
Show floating damage numbers.
When HP reaches 0:
- Enemy disappears
- Player gains gold
- Small particle burst effect
---
# Enemies
Include at least:
| Enemy | Glyph | HP | Attack |
|---|---|---|---|
| Goblin | `g` | 4 | 1 |
| Skeleton | `s` | 6 | 2 |
| Slime | `o` | 3 | 1 |
Enemy AI:
- Wander randomly
- Chase player within radius
- Attack when adjacent
Enemies cannot overlap walls.
---
# Loot
Random loot drops:
- Potions (`!`)
- Gold (`$`)
- Weapons (`/`)
Effects:
- Potion restores HP
- Gold increases score
- Weapons increase attack stat
Pickup occurs when player steps onto item tile.
---
# UI
Top HUD should display:
```text
HP: 10/10
ATK: 2
DEF: 1
GOLD: 14
```
Bottom message log:
- "You hit Goblin for 2"
- "Skeleton attacks you"
- "You found a potion"
Keep last 5 messages visible.
---
# Camera
- Camera follows player
- Smooth scrolling
- Clamp to map bounds
---
# Game Loop
Use:
- `requestAnimationFrame`
- Fixed timestep update
- Delta time clamp
Pause game when browser tab loses focus.
---
# Game Over
When player dies:
- Fade screen darker
- Show centered text:
```text
YOU DIED
```
- Press any key to restart
- Regenerate new dungeon
---
# Code Quality
- Modular ES modules
- Single shared game state object
- No globals except exported game state
- No console errors
- Comment non-obvious logic
- No eval
- No innerHTML
---
# Optional Enhancements
- Fog of war
- Inventory system
- Magic spells
- Boss enemy
- Shops and NPCs
- Stairs to next dungeon level
- Procedural weapon names
- Lighting effects
- Minimap
---
# Definition of Done
1. Server launches successfully
2. Browser opens directly into playable game
3. Procedural dungeon generates every restart
4. Player `@` can move and fight
5. Enemies chase and attack
6. Loot pickups work
7. UI updates correctly
8. Game over and restart function properly
9. Smooth rendering at 60 FPS
10. Entire game playable with keyboard only 