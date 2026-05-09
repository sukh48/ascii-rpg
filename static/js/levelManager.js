import { GOAL_ITEM_DEFS } from './world.js';

const GOAL_ITEM_TYPES = ['void_crystal', 'flame_ruby', 'shadow_orb', 'storm_shard', 'frost_essence'];

const levelState = {
    currentLevel: 1,
    goalType: 'find_item',
    goalItem: null,
    goalComplete: false,
};

function initLevel(levelNum) {
    levelState.currentLevel = levelNum;
    levelState.goalComplete = false;
    const goalIndex = (levelNum - 1) % GOAL_ITEM_TYPES.length;
    const goalType = GOAL_ITEM_TYPES[goalIndex];
    levelState.goalItem = GOAL_ITEM_DEFS[goalType];
}

function isGoalItem(itemType) {
    return levelState.goalItem && itemType === levelState.goalItem.type;
}

function getGoalItemDef() {
    return levelState.goalItem;
}

function getCurrentLevel() {
    return levelState.currentLevel;
}

export { levelState, initLevel, isGoalItem, getGoalItemDef, getCurrentLevel };
