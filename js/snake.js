let width, height;
let snake, food, score;
let speed, direction, interval;
let startX, startY, touchID;

const setGridSize = () => {

    let min = 16;
    let max = 20;
    let elementSize;
    let windowWidth = window.innerWidth;

    outer: do {

        for (let i = max; i >= min; i--) {
            if ((windowWidth) % i == 0) {
                elementSize = i;
                // console.log(windowWidth, i);
                break outer;
            }
        }

        windowWidth--;

    } while (windowWidth > 0);

    let windowHeight = Math.floor(window.innerHeight / elementSize) * elementSize;
    let nRows = windowHeight / elementSize;
    let nCols = windowWidth / elementSize;

    height = nRows;
    width = nCols;

    // console.log(windowWidth, windowHeight, elementSize, nRows, nCols);

    document.documentElement.style.setProperty('--board-width', windowWidth + 'px');
    document.documentElement.style.setProperty('--board-height', windowHeight + 'px');
    document.documentElement.style.setProperty('--segment-size', elementSize + 'px');
    document.documentElement.style.setProperty('--n-rows', nRows);
    document.documentElement.style.setProperty('--n-cols', nCols);
}

const checkCollision = () => {
    
    if (snake[0].x < 1 || snake[0].x > width || snake[0].y < 1 || snake[0].y > height) {
        clearTimeout(interval);
        startGame();
    }

    for (let i = 1; i < snake.length; i++) {
        if (snake[0].x == snake[i].x && snake[0].y == snake[i].y) {
            clearTimeout(interval);
            startGame();
        }
    }
}

const randomPosition = () => {

    const random = (max) => Math.floor(Math.random() * max) + 1;

    do {
        food = {x: random(width), y: random(height)};
    } while (snake.some(segment => segment.x == food.x && segment.y == food.y));

    return food;
}

const increaseSpeed = () => {
    
    if (speed > 150) {
        speed -= 5;
    } else if (speed > 100) {
        speed -= 3;
    } else if (speed > 50) {
        speed -= 2;
    } else if (speed > 25) {
        speed -= 1;
    }
}

const moveSnake = () => {

    snake.unshift({...snake[0]});

    switch (direction) {

        case 'up':
            snake[0].y--;
            break;
        case 'down':
            snake[0].y++;
            break;
        case 'left':
            snake[0].x--;
            break;
        case 'right':
            snake[0].x++;
            break;
      }
    
    if (snake[0].x != food.x || snake[0].y != food.y) {
        snake.pop();
    } else {
        score++;
        food = randomPosition();
        increaseSpeed();
    }

    interval = setTimeout(playGame, speed);
}

const addElement = (type, x, y) => {

    let board = document.querySelector('.board');
    let div = document.createElement('div');

    div.classList.add(type);
    div.style.gridColumn = x;
    div.style.gridRow = y;

    board.appendChild(div);
}

const drawBoard = () => {

    let board = document.querySelector('.board');
    let scoreEl = document.querySelector('.score');

    board.innerHTML = '';

    // scoreEl.innerText = score.toString().padStart(3, '0');

    scoreEl.innerText = score;

    board.appendChild(scoreEl);

    snake.forEach(segment => {
        addElement('snake', segment.x, segment.y);
    }); 

    addElement('food', food.x, food.y);
}


const playGame = () => {
    moveSnake();
    checkCollision();
    drawBoard();
}

const startGame = () => {

    let x = Math.floor(width / 2);
    let y = height;

    score = 0;
    speed = 200;
    direction = 'up';
    snake = [{x: x, y: y - 2}, {x: x, y: y - 1}, {x: x, y: y}];
    food = randomPosition();

    drawBoard();
    interval = setTimeout(playGame, speed);
};

const touchMove = (e) => {

    let n = 0;

    // while (e.touches[n].identifier != touchID && n < e.touches.length) n++;
    // while (e.currentTarget != e.touches[n].target) n++;
    // let n = e.touches.length - 1;

    let currentX = e.touches[n].clientX;
    let currentY = e.touches[n].clientY;
    let dx = currentX - startX;
    let dy = currentY - startY;
    let absDx = Math.abs(dx);
    let absDy = Math.abs(dy);

    if (Math.max(absDx, absDy) > 10) {
        if (absDx > absDy) {
            if (dx > 0 && direction !== 'left') {
                direction = 'right';
            } else if (dx < 0 && direction !== 'right') {
                direction = 'left';
            }
        } else {
            if (dy > 0 && direction !== 'up') {
                direction = 'down';
            } else if (dy < 0 && direction !== 'down') {
                direction = 'up';
            }
        }

        startX = currentX;
        startY = currentY;
    }
}

const touchStart = (e) => {

    startX = e.touches[0].clientX;
    startY = e.touches[0].clientY;
    
    // startX = e.touches[e.touches.length - 1].clientX;
    // startY = e.touches[e.touches.length - 1].clientY;

    // touchID = e.touches[e.touches.length - 1].identifier;

    // console.log(startX, startY);

    window.addEventListener('touchmove', touchMove);
};

const enableTouch = () => {
    window.addEventListener('touchstart', touchStart);
}

const enableKeys = () => window.addEventListener('keydown', (e) => {

    switch (e.key) {

        case 'ArrowUp':
            if (direction != 'down') direction = 'up';
            break;

        case 'ArrowDown':
            if (direction != 'up') direction = 'down';
            break;

        case 'ArrowLeft':
            if (direction != 'right') direction = 'left';
            break;

        case 'ArrowRight':
            if (direction != 'left') direction = 'right';
            break;
    }
});

const disableTapZoom = () => {

    const preventDefault = (e) => e.preventDefault();
    
    document.body.addEventListener('touchstart', preventDefault, {passive: false});
    document.body.addEventListener('mousedown', preventDefault, {passive: false});
}

const init = () => {
    disableTapZoom();
    setGridSize();
    enableTouch();
    enableKeys();
    startGame();
}

window.onload = () => document.fonts.ready.then(init);