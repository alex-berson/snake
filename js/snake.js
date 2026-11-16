let width, height;
let snake, food, score;
let currentDirection, newDirection, speed;
let startX, startY, collisionDelay;
let paused, playing, unpause;
let tapX, tapY, tapTime, lastTap;

const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

const checkBrowser = () => {

    let position = document.querySelector('#middle');
    
    if (document.URL.startsWith('http://') || document.URL.startsWith('https://')) {

        position.classList.add('browser');
    }
}

const setGridSize = () => {

    let min = 16;
    let max = 20;
    let cellSize, boardWidth = 0;
    let outer = document.querySelector('#outer');
    let viewWidth = outer.clientWidth;
    let viewHeight = outer.clientHeight;

    for (let size = max; size >= min; size--) {

        // let fitWidth = Math.floor(window.innerWidth / size) * size;
        let fitWidth = Math.floor(viewWidth / size) * size;

        if (fitWidth > boardWidth) [boardWidth, cellSize] = [fitWidth, size];
    }

    let nCols = boardWidth / cellSize;
    // let nRows = Math.floor(window.innerHeight / cellSize);
    let nRows = Math.floor(viewHeight / cellSize);
    let boardHeight = nRows * cellSize;

    height = nRows;
    width = nCols;

    let style = document.documentElement.style;

    style.setProperty('--board-width', boardWidth + 'px');
    style.setProperty('--board-height', boardHeight + 'px');
    style.setProperty('--segment-size', cellSize + 'px');
    style.setProperty('--n-rows', nRows);
    style.setProperty('--n-cols', nCols);

    // alert(`${boardWidth} ${boardHeight} ${cellSize} ${nCols} ${nRows}`);
}

const startGame = async () => {

    let x = Math.floor(width / 2);
    let y = height;

    score = 0;
    speed = 150;
    collisionDelay = false;
    paused = false;
    lastTap = 0;
    currentDirection = newDirection = 'up';
    snake = [{x: x, y: y - 2}, {x: x, y: y - 1}, {x: x, y: y}];
    food = randomPosition();

    let data = JSON.parse(localStorage.getItem('snake-board'));

    if (data && data.width == width && data.height == height) {

        score = data.score;
        speed = data.speed;
        snake = data.snake;
        food = data.food;
        currentDirection = newDirection = data.direction;
        paused = true;
    }

    document.removeEventListener('keydown', startGame);
    document.body.removeEventListener('touchstart', startGame);
    document.body.removeEventListener('mousedown', startGame);

    drawBoard();
    await sleep(speed);
    playing = true;
    playGame();
}

const randomPosition = () => {

    const random = (max) => Math.floor(Math.random() * max) + 1;

    do {
        food = {x: random(width), y: random(height)};
    } while (snake.some(segment => segment.x == food.x && segment.y == food.y));

    return food;
}

const drawBoard = () => {

    let board = document.querySelector('.board');
    let scoreEl = document.querySelector('.score');
    let designed = document.querySelector('#designed');

    board.replaceChildren();

    scoreEl.innerText = `${score}`;

    board.appendChild(scoreEl);
    board.appendChild(designed);

    snake.forEach(segment => addElement('snake', segment.x, segment.y));

    if (paused) board.querySelector('.snake').classList.add('head', currentDirection);

    if (food) addElement('food', food.x, food.y);
}

const addElement = (type, x, y) => {

    let board = document.querySelector('.board');
    let div = document.createElement('div');

    div.classList.add(type);
    div.style.gridColumn = x;
    div.style.gridRow = y;

    board.appendChild(div);
}

const playGame = async () => {

    while (paused) await new Promise(resolve => unpause = resolve);

    moveSnake();

    if (collision()) {
        endGame();
        return;
    }

    if (snake.length == width * height) {
        drawBoard();
        endGame('win');
        return;
    }

    drawBoard();

    if (snake.length > 3) saveBoard();

    await sleep(speed);
    playGame();
}

const pauseGame = () => {

    if (!playing) return;

    paused = true;

    drawBoard();
}

const resumeGame = () => {

    paused = false;

    if (unpause) unpause();
}

const moveSnake = () => {

    if (newDirection != currentDirection && !isSafe(newDirection)) newDirection = currentDirection;

    let head = nextHead(newDirection);

    if (!isSafe(newDirection) && !collisionDelay) {
        collisionDelay = true;
        return;
    }

    collisionDelay = false;

    snake.unshift(head);

    currentDirection = newDirection;

    if (snake[0].x != food.x || snake[0].y != food.y) return snake.pop();

    score++;

    food = snake.length < width * height ? randomPosition() : null;

    // increaseSpeed();
}

const collision = (position = snake[0]) => {
    
    if (position.x < 1 || position.x > width || position.y < 1 || position.y > height) return true;

    for (let i = 1; i < snake.length; i++) {
        if (position.x == snake[i].x && position.y == snake[i].y) return true;
    }

    return false;
}

const nextHead = (direction) => {

    let move = {up: [0,-1], down: [0,1], left: [-1,0], right: [1,0]}[direction];

    return {x: snake[0].x + move[0], y: snake[0].y + move[1]};
}

const isSafe = (direction) => {

    let head = nextHead(direction);
    let tail = snake[snake.length - 1];

    return !collision(head) || (head.x == tail.x && head.y == tail.y);
}

// const increaseSpeed = () => {
    
//     if (speed > 150) {
//         speed -= 5;
//     } else if (speed > 100) {
//         speed -= 3;
//     } else if (speed > 50) {
//         speed -= 2;
//     } else if (speed > 25) {
//         speed -= 1;
//     }

//     // speed = 15;
// }

const touchStart = (e) => {

    let board = document.querySelector('.board');

    startX = e.touches[e.touches.length - 1].clientX;
    startY = e.touches[e.touches.length - 1].clientY;

    tapX = startX;
    tapY = startY;
    tapTime = playing && !paused ? Date.now() : 0;

    if (paused) resumeGame();

    board.addEventListener('touchend', touchEnd);
    board.addEventListener('touchcancel', touchEnd);
}

const touchMove = (e) => {

    if (newDirection != currentDirection) return;

    let touch = e.touches[e.touches.length - 1];
    let dx = touch.clientX - startX;
    let dy = touch.clientY - startY;

    if (Math.max(Math.abs(dx), Math.abs(dy)) <= 10) return;

    let direction = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
    let opposites = {up: 'down', down: 'up', left: 'right', right: 'left'};

    if (currentDirection != opposites[direction]) newDirection = direction;

    startX = touch.clientX;
    startY = touch.clientY;
}

const touchEnd = (e) => {

    if (e.touches.length > 0) {
        startX = e.touches[e.touches.length - 1].clientX;
        startY = e.touches[e.touches.length - 1].clientY;
    }

    let touch = e.changedTouches[0];
    let now = Date.now();
    let tap = tapTime && now - tapTime < 300 && Math.abs(touch.clientX - tapX) <= 10 && Math.abs(touch.clientY - tapY) <= 10;

    if (e.type != 'touchend' || !tap) return;

    if (tapTime - lastTap < 300) {
        lastTap = 0;
        pauseGame();
    } else {
        lastTap = now;
    }
}

const saveBoard = () => {

    let data = {score, speed, snake, food, direction: currentDirection, width, height};

    localStorage.setItem('snake-board', JSON.stringify(data));
}

const endGame = async (result = 'dead') => {

    playing = false;

    localStorage.removeItem('snake-board');

    let snake = document.querySelectorAll('.snake');

    for (let segment of snake) {
        await sleep(50);
        segment.classList.add(result);
    }
            
    document.addEventListener('keydown', startGame);
    document.body.addEventListener('touchstart', startGame);
    document.body.addEventListener('mousedown', startGame);
}

const enableTouch = () => {

    let board = document.querySelector('.board');

    board.addEventListener('touchstart', touchStart);
    board.addEventListener('touchmove', touchMove);
}

const enableKeys = () => window.addEventListener('keydown', e => {

    let opposites = {up: 'down', down: 'up', left: 'right', right: 'left'};
    let direction = e.key.replace('Arrow', '').toLowerCase();
    let modifier = ['Shift', 'Control', 'Alt', 'Meta'].includes(e.key);

    if (paused) {
        if (e.repeat || modifier) return;
        resumeGame();
    } else if (e.key == ' ') {
        if (!e.repeat) pauseGame();
        return;
    }

    if (direction in opposites && currentDirection != opposites[direction]) newDirection = direction;
});

const enableAutoPause = () => document.addEventListener('visibilitychange', () => {

    if (document.hidden) pauseGame();
});

const disableScreen = () => {

    const preventDefault = (e) => e.preventDefault();
    
    document.addEventListener('touchstart', preventDefault, {passive: false});
    document.addEventListener('mousedown', preventDefault, {passive: false});
}

const init = () => {
    disableScreen();
    checkBrowser();
    setGridSize();
    enableTouch();
    enableKeys();
    enableAutoPause();
    startGame();
}

window.onload = () => document.fonts.ready.then(init);