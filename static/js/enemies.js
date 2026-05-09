import { ENEMY_DEFS } from './world.js';

function createEnemy(type, x, y) {
    let def = ENEMY_DEFS[type];
    return {
        type,
        x, y,
        hp: def.hp,
        maxHp: def.hp,
        attack: def.attack,
        glyph: def.glyph,
        color: def.color,
        name: def.name,
        speed: def.speed,
        hitFlash: 0,
        idleTimer: 0,
        moveTimer: 0,
        moveCooldown: 0,
    };
}

function damageEnemy(enemy, amount) {
    enemy.hp = Math.max(0, enemy.hp - amount);
    enemy.hitFlash = 8;
    return amount;
}

function isEnemyAlive(enemy) {
    return enemy.hp > 0;
}

export { createEnemy, damageEnemy, isEnemyAlive };
