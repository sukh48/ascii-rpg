let heldDir = null;
let lastMoveDir = { dx: 1, dy: 0 };
let shootRequested = false;
let paused = false;
let menuMode = false;
let menuNavUp = false;
let menuNavDown = false;
let menuSelect = false;
let menuBack = false;
let gameoverKey = false;

function initInput(onGameOver, onMenuNavigate, onMenuSelect, onMenuBack) {
    window.addEventListener('keydown', (e) => {
        if (menuMode) {
            e.preventDefault();
            if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
                menuNavUp = true;
                if (onMenuNavigate) onMenuNavigate('up');
            } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
                menuNavDown = true;
                if (onMenuNavigate) onMenuNavigate('down');
            } else if (e.key === 'Enter' || e.key === ' ') {
                menuSelect = true;
                if (onMenuSelect) onMenuSelect();
            } else if (e.key === 'Escape') {
                menuBack = true;
                if (onMenuBack) onMenuBack();
            }
            return;
        }

        if (paused) {
            if (gameState_over) {
                gameoverKey = true;
                if (onGameOver) onGameOver(e);
            }
            return;
        }

        let dir = null;
        if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
            e.preventDefault();
            dir = { dx: 0, dy: -1 };
        } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
            e.preventDefault();
            dir = { dx: 0, dy: 1 };
        } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
            e.preventDefault();
            dir = { dx: -1, dy: 0 };
        } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
            e.preventDefault();
            dir = { dx: 1, dy: 0 };
        } else if (e.key === ' ') {
            e.preventDefault();
            shootRequested = true;
            return;
        }

        if (dir) {
            heldDir = dir;
            lastMoveDir = dir;
        }
    });

    window.addEventListener('keyup', (e) => {
        if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') menuNavUp = false;
        if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') menuNavDown = false;
        if (e.key === 'Enter' || e.key === ' ') menuSelect = false;
        if (e.key === 'Escape') menuBack = false;

        let currentDir = null;
        if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') currentDir = { dx: 0, dy: -1 };
        else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') currentDir = { dx: 0, dy: 1 };
        else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') currentDir = { dx: -1, dy: 0 };
        else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') currentDir = { dx: 1, dy: 0 };

        if (currentDir && heldDir && currentDir.dx === heldDir.dx && currentDir.dy === heldDir.dy) {
            heldDir = null;
        }
    });

    window.addEventListener('blur', () => { paused = true; });
    window.addEventListener('focus', () => { paused = false; });
}

function getHeldDir() {
    return heldDir;
}

function getLastMoveDir() {
    return lastMoveDir;
}

function getShootRequested() {
    let val = shootRequested;
    shootRequested = false;
    return val;
}

function getPaused() {
    return paused;
}

let gameState_over = false;

function setGameOverState(isOver) {
    gameState_over = isOver;
    if (isOver) {
        menuMode = false;
    }
}

function setMenuMode(enabled) {
    menuMode = enabled;
}

function consumeGameOverKey() {
    let val = gameoverKey;
    gameoverKey = false;
    return val;
}

function getMenuSelect() {
    let val = menuSelect;
    menuSelect = false;
    return val;
}

function getMenuBack() {
    let val = menuBack;
    menuBack = false;
    return val;
}

export { initInput, getHeldDir, getLastMoveDir, getShootRequested, getPaused, setMenuMode, setGameOverState, consumeGameOverKey, getMenuSelect, getMenuBack };
