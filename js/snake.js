let width, height;
let snake, food, score;
let currentDirection, newDirection, speed;
let startX, startY;

// let time = Date.now();
// let timer;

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

    for (let size = max; size >= min; size--) {

        let fitWidth = Math.floor(window.innerWidth / size) * size;

        if (fitWidth > boardWidth) [boardWidth, cellSize] = [fitWidth, size];
    }

    let nCols = boardWidth / cellSize;
    let nRows = Math.floor(window.innerHeight / cellSize);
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
    currentDirection = newDirection = 'up';
    snake = [{x: x, y: y - 2}, {x: x, y: y - 1}, {x: x, y: y}];
    food = randomPosition();

    document.removeEventListener('keydown', startGame);
    document.body.removeEventListener('touchstart', startGame);
    document.body.removeEventListener('mousedown', startGame);

    drawBoard();
    await sleep(speed);
    playGame();
}

const randomPosition = () => {


    // food = foods.shift();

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

    addElement('food', food.x, food.y);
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

    moveSnake();

    if (collision()) {
        endGame();
        return;
    }

    drawBoard();
    await sleep(speed);
    playGame();
}

const moveSnake = () => {

    let move = {up: [0,-1], down: [0,1], left: [-1,0], right: [1,0]}[newDirection];
    let head = {...snake[0]};

    head.x += move[0];
    head.y += move[1];

    snake.unshift(head);

    currentDirection = newDirection;

    if (snake[0].x != food.x || snake[0].y != food.y) return snake.pop();

    score++;

    food = randomPosition();

    // increaseSpeed();
}

const collision = (position = snake[0]) => {
    
    if (position.x < 1 || position.x > width || position.y < 1 || position.y > height) return true;

    for (let i = 1; i < snake.length; i++) {
        if (position.x == snake[i].x && position.y == snake[i].y) return true;
    }

    return false;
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

// const moveSnake = () => {

//     interval = setTimeout(playGame, speed);

//     snake.unshift({...snake[0]});

//     switch (direction) {

//         case 'up':
//             snake[0].y--;
//             break;
//         case 'down':
//             snake[0].y++;
//             break;
//         case 'left':
//             snake[0].x--;
//             break;
//         case 'right':
//             snake[0].x++;
//             break;
//       }
    
//     if (snake[0].x != food.x || snake[0].y != food.y) {
//         snake.pop();
//         return;
//     } 
    
//     score++;

//     if (score > maxScore) {
//         maxScore = score;
//         localStorage.setItem('snake-score', maxScore);
//     }

//     food = randomPosition();

//     increaseSpeed();
// }

const touchStart = (e) => {


    // let n = [...e.touches].findIndex(touch => e.currentTarget == touch.target);

    // console.log(n);

    // startX = e.touches[n].clientX;
    // startY = e.touches[n].clientY;


    // startX = e.touches[0].clientX;
    // startY = e.touches[0].clientY;



    let board = document.querySelector('.board');

    startX = e.touches[e.touches.length - 1].clientX;
    startY = e.touches[e.touches.length - 1].clientY;

    board.addEventListener('touchend', touchEnd);
    board.addEventListener('touchcancel', touchEnd);

    // touchID = e.touches[e.touches.length - 1].identifier;

    // console.log(startX, startY);
}

const touchMove = (e) => {

    // let n = [...e.touches].findIndex(touch => e.currentTarget == touch.target);


    // let n = 0;

    // while (e.touches[n].identifier != touchID && n < e.touches.length) n++;
    // while (e.currentTarget != e.touches[n].target) n++;

    let n = e.touches.length - 1;
    let currentX = e.touches[n].clientX;
    let currentY = e.touches[n].clientY;
    let dx = currentX - startX;
    let dy = currentY - startY;
    let absDx = Math.abs(dx);
    let absDy = Math.abs(dy);

    if (newDirection != currentDirection) return;

    if (Math.max(absDx, absDy) > 10) {
        if (absDx > absDy) {
            if (dx > 0 && currentDirection != 'left') {
                newDirection = 'right';
            } else if (dx < 0 && currentDirection != 'right') {
                newDirection = 'left';
            }
        } else {
            if (dy > 0 && currentDirection != 'up') {
                newDirection = 'down';
            } else if (dy < 0 && currentDirection != 'down') {
                newDirection = 'up';
            }
        }

        startX = currentX;
        startY = currentY;
    }

    // console.log(direction);
}

const touchEnd = (e) => {

    if (e.touches.length > 0) {
        startX = e.touches[e.touches.length - 1].clientX;
        startY = e.touches[e.touches.length - 1].clientY;
    }
}

const endGame = async () => { 
    
    let snake = document.querySelectorAll('.snake');
    // let designed = document.querySelector('#designed');

    // designed.classList.add('show');


    for (let segment of snake) {
        await sleep(50);
        segment.classList.add('dead');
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

    if (direction in opposites && currentDirection != opposites[direction]) newDirection = direction;
});

// const enableKeys = () => window.addEventListener('keydown', (e) => {

//     switch (e.key) {

//         case 'ArrowUp':
//             if (direction != 'down') direction = 'up';
//             break;

//         case 'ArrowDown':
//             if (direction != 'up') direction = 'down';
//             break;

//         case 'ArrowLeft':
//             if (direction != 'right') direction = 'left';
//             break;

//         case 'ArrowRight':
//             if (direction != 'left') direction = 'right';
//             break;
//     }
// });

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
    startGame();
}

window.onload = () => document.fonts.ready.then(init);