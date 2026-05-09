import { damageEnemy, isEnemyAlive } from './enemies.js';
import { damagePlayer } from './player.js';
import { createFloatingText, createParticle } from './particles.js';

const COMBAT = {
    ATTACK_SPEED: 12,
    DAMAGE_DISPLAY_DURATION: 45,
    SHOOT_COOLDOWN: 0.3,
    PROJECTILE_SPEED: 12,
    PROJECTILE_RANGE: 12,
    PROJECTILE_GLYPH: '*',
    PROJECTILE_COLOR: '#ffcc44',
};

let projectiles = [];

function createProjectile(x, y, dx, dy, damage) {
    return {
        x, y,
        dx, dy,
        damage,
        glyph: COMBAT.PROJECTILE_GLYPH,
        color: COMBAT.PROJECTILE_COLOR,
        life: COMBAT.PROJECTILE_RANGE,
        hitSet: new Set(),
    };
}

function updateProjectile(proj, map, enemies) {
    proj.x += proj.dx;
    proj.y += proj.dy;
    proj.life--;

    let tileX = Math.round(proj.x);
    let tileY = Math.round(proj.y);
    if (tileX < 0 || tileX >= 80 || tileY < 0 || tileY >= 50) return { removed: true, hit: null };
    if (map[tileY][tileX] === 1) return { removed: true, hit: null };

    for (let enemy of enemies) {
        if (!isEnemyAlive(enemy)) continue;
        let key = enemy.x + ',' + enemy.y;
        if (proj.hitSet.has(key)) continue;
        let dist = Math.abs(enemy.x - tileX) + Math.abs(enemy.y - tileY);
        if (dist < 1) {
            proj.hitSet.add(key);
            let dmg = damageEnemy(enemy, proj.damage);
            return { removed: false, hit: { enemy, dmg } };
        }
    }

    return { removed: proj.life <= 0, hit: null };
}

export { COMBAT, createFloatingText, createParticle, createProjectile, updateProjectile, projectiles };
