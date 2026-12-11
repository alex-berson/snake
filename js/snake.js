let width, height;
let snake, food, score;
let currentDirection, newDirection, planned, speed;
let startX, startY, collisionDelay;
let paused, playing, looped, interval, frame, lastStep;
let tapX, tapY, tapTime, lastTap;
let autopilot = new URLSearchParams(location.search).has('ai');

const showBoard = () => document.body.classList.add('visible');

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
    let browser = document.querySelector('.browser');
    let safeArea = document.querySelector('#safe-area');
    let standalone = matchMedia('(display-mode: standalone)').matches;

    document.documentElement.classList.toggle('short', standalone && innerHeight + safeArea.offsetTop == screen.height);

    let viewWidth = safeArea.clientWidth;
    let viewHeight = safeArea.clientHeight;

    for (let size = max; size >= min; size--) {

        let fitWidth = Math.floor(viewWidth / size) * size;

        if (fitWidth > boardWidth) [boardWidth, cellSize] = [fitWidth, size];
    }

    let nCols = boardWidth / cellSize;
    let spare = !browser && viewWidth * viewHeight < screen.width * screen.height ? cellSize / 2 : 0;
    let nRows = Math.floor((viewHeight - spare) / cellSize);
    let boardHeight = nRows * cellSize;

    height = nRows;
    width = nCols;

    let style = document.documentElement.style;

    style.setProperty('--board-width', boardWidth + 'px');
    style.setProperty('--board-height', boardHeight + 'px');
    style.setProperty('--segment-size', cellSize + 'px');
    style.setProperty('--n-rows', nRows);
    style.setProperty('--n-cols', nCols);
}

const startGame = () => {

    clearInterval(interval);
    cancelAnimationFrame(frame);

    let x = Math.ceil(width / 2);
    let y = height;
    let board = document.querySelector('.board');

    score = 0;
    speed = autopilot ? 15 : 150;
    collisionDelay = false;
    paused = false;
    planned = null;
    looped = false;
    lastTap = 0;
    currentDirection = newDirection = 'up';
    snake = [{x: x, y: y - 2}, {x: x, y: y - 1}, {x: x, y: y}];
    food = randomPosition();

    let data = savedBoard();

    if (data) {

        let dy = rowShift(data.height);

        score = data.score;
        snake = data.snake.map(cell => ({x: cell.x, y: cell.y + dy}));
        food = data.food && {x: data.food.x, y: data.food.y + dy};
        currentDirection = newDirection = data.direction;
        paused = true;
    }

    document.removeEventListener('keydown', startGame);
    board.removeEventListener('touchstart', startGame);
    board.removeEventListener('mousedown', startGame);

    drawBoard();

    lastStep = performance.now();
    frame = requestAnimationFrame(tick);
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

    if (paused || looped) board.querySelector('.snake').classList.add('head', planned ?? currentDirection);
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

const tick = (now) => {

    frame = requestAnimationFrame(tick);

    if (now - lastStep < speed - 5) return;

    lastStep = now;

    playGame();
}

const playGame = () => {

    if (paused) return;

    playing = true;

    if (autopilot) [newDirection, planned] = [planned ?? aiDirection(), null];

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
}

const pauseGame = () => {

    if (!playing) return;

    paused = true;

    if (autopilot) planned ??= aiDirection();

    drawBoard();
}

const resumeGame = () => {

    paused = false;
}

const moveSnake = () => {

    if (newDirection != currentDirection && !isSafe(newDirection)) newDirection = currentDirection;

    let head = nextHead(newDirection);

    if (!isSafe(newDirection) && !collisionDelay) {
        collisionDelay = true;
        return;
    }

    collisionDelay = false;

    let tail = snake[snake.length - 1];

    looped = head.x == tail.x && head.y == tail.y;

    snake.unshift(head);

    currentDirection = newDirection;

    if (!food || snake[0].x != food.x || snake[0].y != food.y) return snake.pop();

    score++;

    food = snake.length < width * height ? randomPosition() : null;
}

const collision = (position = snake[0]) => {

    if (position.x < 1 || position.x > width || position.y < 1 || position.y > height) return true;

    for (let i = 1; i < snake.length; i++) {
        if (position.x == snake[i].x && position.y == snake[i].y) return true;
    }

    return false;
}

const nextHead = (direction) => {

    let move = {up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0]}[direction];

    return {x: snake[0].x + move[0], y: snake[0].y + move[1]};
}

const isSafe = (direction) => {

    let head = nextHead(direction);
    let tail = snake[snake.length - 1];

    return !collision(head) || (head.x == tail.x && head.y == tail.y);
}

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

    if (autopilot) return;

    let data = {score, snake, food, direction: currentDirection, width, height};

    try {
        localStorage.setItem('snake-board', JSON.stringify(data));
    } catch {}
}

const savedBoard = () => {

    if (autopilot) return null;

    try {
        let data = JSON.parse(localStorage.getItem('snake-board'));

        return data && data.width == width && data.height <= height ? data : null;
    } catch {
        return null;
    }
}

const clearBoard = () => {

    try {
        localStorage.removeItem('snake-board');
    } catch {}
}

const rowShift = (rows) => {

    let browser = document.querySelector('.browser');

    return browser ? height - rows : Math.floor((height - rows) / 2);
}

const expandBoard = (rows) => {

    let dy = rowShift(rows);
    let elements = document.querySelectorAll('.snake, .food');

    snake = snake.map(cell => ({x: cell.x, y: cell.y + dy}));

    if (food) food = {x: food.x, y: food.y + dy};

    elements.forEach(div => div.style.gridRow = parseInt(div.style.gridRow) + dy);
}

const endGame = (result = 'dead') => {

    cancelAnimationFrame(frame);

    let board = document.querySelector('.board');
    let head = document.querySelector('.head');

    playing = false;

    if (!autopilot) clearBoard();
    if (head) head.classList.remove('head');

    let i = 0;
    let segments = document.querySelectorAll('.snake');

    interval = setInterval(() => {

        segments[i++].classList.add(result);

        if (i < segments.length) return;

        clearInterval(interval);

        document.addEventListener('keydown', startGame);
        board.addEventListener('touchstart', startGame);
        board.addEventListener('mousedown', startGame);

    }, 50);
}

const enableTouch = () => {

    let board = document.querySelector('.board');

    board.addEventListener('touchstart', touchStart);
    board.addEventListener('touchmove', touchMove);
}

const enableKeys = () => {

    window.addEventListener('keydown', e => {

        let opposites = {up: 'down', down: 'up', left: 'right', right: 'left'};
        let direction = e.key.replace('Arrow', '').toLowerCase();
        let modifier = ['Shift', 'Control', 'Alt', 'Meta'].includes(e.key) || e.metaKey || e.ctrlKey || e.altKey;

        if (paused) {
            if (e.repeat || modifier) return;
            resumeGame();
        } else if (e.key == ' ') {
            if (!e.repeat) pauseGame();
            return;
        }

        if (direction in opposites && currentDirection != opposites[direction]) newDirection = direction;
    });
}

const enableAutoPause = () => {

    document.addEventListener('visibilitychange', () => {
        if (document.hidden && !autopilot) pauseGame();
    });
}

const watchSafeArea = () => {

    let timer;
    let safeArea = document.querySelector('#safe-area');

    new ResizeObserver(() => {

        clearTimeout(timer);

        timer = setTimeout(() => {

            if (!safeArea.clientWidth || !safeArea.clientHeight) return;

            let [prevWidth, prevHeight] = [width, height];

            setGridSize();

            if (!snake) {
                showBoard();
                startGame();
                return;
            }

            if (width == prevWidth && height == prevHeight) return;

            if (width == prevWidth && height > prevHeight && (snake.length > 3 || !savedBoard())) {
                expandBoard(prevHeight);
            } else {
                startGame();
            }

        }, 250);

    }).observe(safeArea);
}

const disableScreen = () => {

    const preventDefault = (e) => e.preventDefault();

    document.addEventListener('touchstart', preventDefault, {passive: false});
    document.addEventListener('mousedown', preventDefault, {passive: false});
}

const registerServiceWorker = () => {
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('service-worker.js');
}

const init = () => {
    registerServiceWorker();
    disableScreen();
    checkBrowser();
    enableTouch();
    enableKeys();
    enableAutoPause();
    watchSafeArea();
}

window.onload = () => document.fonts.ready.then(init);
