function createPlayer(x, y) {
    return {
        x, y,
        hp: 10,
        maxHp: 10,
        attack: 2,
        defense: 1,
        gold: 0,
        level: 1,
        xp: 0,
        xpToNext: 10,
        glyph: '@',
        color: '#ffffff',
    };
}

function damagePlayer(player, amount) {
    let damage = Math.max(1, amount - player.defense);
    player.hp = Math.max(0, player.hp - damage);
    return damage;
}

function healPlayer(player, amount) {
    player.hp = Math.min(player.maxHp, player.hp + amount);
}

function getXpToNext(level) {
    return 10 + (level - 1) * 15;
}

function gainXp(player, amount) {
    player.xp += amount;
    let leveled = false;
    let newLevel = 0;

    while (player.xp >= player.xpToNext) {
        player.xp -= player.xpToNext;
        player.level++;
        player.maxHp += 3;
        player.hp = player.maxHp;
        player.attack += 1;
        player.defense += 1;
        player.xpToNext = getXpToNext(player.level);
        leveled = true;
        newLevel = player.level;
    }

    return { leveled, level: newLevel };
}

export { createPlayer, damagePlayer, healPlayer, gainXp };
