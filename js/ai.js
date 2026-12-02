const GREEDY_LIMIT = 0.5;
const SHORTCUT_LIMIT = 0.5;
const TAIL_GAP = 1;

let cycles, adjacent, grid, target, stuck = 0, lastLength = 0;

const sides = ['up', 'down', 'left', 'right'];

const cellOf = ({x, y}) => (y - 1) * width + x - 1;

const sideOf = (from, to) => [from - width, from + width, from - 1, from + 1].indexOf(to);

const directionTo = (from, to) => sides[sideOf(from, to)];

const moveTo = (cells, cell, goal) => cell == goal ? [cell, ...cells] : [cell, ...cells.slice(0, -1)];

const rowCycle = () => {

    let path = [];

    for (let y = 1; y <= height; y++) {
        for (let i = 2; i <= width; i++) path.push({x: y % 2 ? i : width + 2 - i, y});
    }

    for (let y = height; y > 0; y--) path.push({x: 1, y});

    return {path};
}

const columnCycle = () => {

    let path = [];

    for (let x = 1; x <= width; x++) {
        for (let i = 2; i <= height; i++) path.push({x, y: x % 2 ? i : height + 2 - i});
    }

    for (let x = width; x > 0; x--) path.push({x, y: 1});

    return {path};
}

const oddCycle = () => {

    let path = [];

    for (let x = 2; x <= width; x++) {
        for (let i = 2; i <= height; i++) {

            let y = x % 2 ? height + 2 - i : i;

            path.push({x, y});

            if (x == 2 && y % 2 == 0) path.push({x: 1, y}, {x: 1, y: y + 1});
        }
    }

    for (let x = width; x > 1; x--) path.push({x, y: 1});

    return {path, twin: [{x: 1, y: 1}, {x: 2, y: 2}]};
}

const makeCycle = ({path, twin}, flipX, flipY, reverse) => {

    let flip = ({x, y}) => cellOf({x: flipX ? width + 1 - x : x, y: flipY ? height + 1 - y : y});
    let order = path.map(flip);
    let index = Array(width * height).fill(0);

    if (reverse) order.reverse();

    order.forEach((cell, i) => index[cell] = i);

    if (twin) index[flip(twin[0])] = index[flip(twin[1])];

    return {index, size: order.length};
}

const prepareAI = () => {

    let flips = [[false, false], [true, false], [false, true], [true, true]];
    let bases = [];
    let keys = new Set();

    adjacent = [];
    cycles = [];

    for (let cell = 0; cell < width * height; cell++) {

        let x = cell % width;
        let y = Math.floor(cell / width);
        let cells = [];

        if (y > 0) cells.push(cell - width);
        if (y < height - 1) cells.push(cell + width);
        if (x > 0) cells.push(cell - 1);
        if (x < width - 1) cells.push(cell + 1);

        adjacent.push(cells);
    }

    if (height % 2 == 0) bases.push(rowCycle());
    if (width % 2 == 0) bases.push(columnCycle());
    if (bases.length == 0) bases.push(oddCycle());

    for (let base of bases) {
        for (let [flipX, flipY] of flips) {
            for (let reverse of [false, true]) {

                let cycle = makeCycle(base, flipX, flipY, reverse);
                let key = cycle.index.map(i => (i - cycle.index[0] + cycle.size) % cycle.size).join();

                if (keys.has(key)) continue;

                keys.add(key);
                cycles.push(cycle);
            }
        }
    }

    grid = `${width}x${height}`;
}

const isAligned = ({index, size}, cells) => {

    let span = 0;

    for (let i = 1; i < cells.length && span < size; i++) {
        span += (index[cells[i - 1]] - index[cells[i]] + size) % size;
    }

    return span < size;
}

const pathLengths = (goal, rel, headRel, body) => {

    let lengths = Array(body.length).fill(-1);
    let queue = [goal];

    lengths[goal] = 0;

    for (let cell of queue) {
        for (let prev of adjacent[cell]) {

            let r = rel(prev);

            if (lengths[prev] >= 0 || body[prev] || r <= headRel || r >= rel(cell)) continue;

            lengths[prev] = lengths[cell] + 1;
            queue.push(prev);
        }
    }

    return lengths;
}

const planMove = ({index, size}, {cells, body, head, tail, goal, moves, shortcuts}) => {

    let rel = cell => (index[cell] - index[tail] + size) % size;
    let headRel = rel(head);
    let goalRel = rel(goal);
    let options = moves.filter(cell => rel(cell) > headRel || rel(cell) == 0 && (cell == tail || cell != goal));
    let ahead = options.filter(cell => rel(cell) > headRel).sort((a, b) => rel(a) - rel(b));
    let next = ahead[0] ?? options.find(cell => cell == tail) ?? options[0];
    let costs = new Map();

    if (goalRel == headRel + 1 && options.includes(goal)) next = goal;

    if (goalRel > headRel && shortcuts) {

        let lengths = pathLengths(goal, rel, headRel, body);

        ahead.forEach(cell => lengths[cell] >= 0 && costs.set(cell, lengths[cell] + 1));

    } else if (goalRel > headRel) {

        costs.set(next, goalRel - headRel);

    } else {

        let wait = cells.filter(cell => rel(cell) < goalRel).length;

        let far = ahead.filter(cell => rel(cell) < size - TAIL_GAP);

        costs.set(shortcuts && far.length ? far[far.length - 1] : next, size + wait);
    }

    return {options, costs};
}

const floodFill = (start, {cells, body, tail, goal}) => {

    let end = start == goal ? tail : cells[cells.length - 2];
    let blocked = body.slice();
    let queue = [start];
    let reached = false;

    blocked[tail] = start == goal;
    blocked[start] = true;

    for (let cell of queue) {
        for (let next of adjacent[cell]) {

            if (next == end) reached = true;
            if (blocked[next]) continue;

            blocked[next] = true;
            queue.push(next);
        }
    }

    return {area: queue.length, reached};
}

const syncMove = (state, hungry) => {

    let {cells, head, goal, moves} = state;
    let spans = cycles.map(({index, size}) => cells.slice(1).reduce((span, cell, i) => span + (index[cells[i]] - index[cell] + size) % size, 0));
    let safe = [];

    for (let gap = TAIL_GAP; gap >= 0 && safe.length == 0; gap--) {
        safe = moves.filter(cell => escapeRoom(cells, cell, goal, gap) > 0);
    }

    let open = ({index, size}) => safe.some(cell => index[cell] == (index[head] + 1) % size);
    let closest = list => list.reduce((a, b) => spans[cycles.indexOf(b)] < spans[cycles.indexOf(a)] ? b : a);

    if (!cycles.includes(target) || hungry) target = closest(cycles);
    if (!hungry && !open(target) && cycles.some(open)) target = closest(cycles.filter(open));

    let {index, size} = target;
    let forward = cell => (index[cell] - index[head] + size) % size;
    let distance = cell => Math.abs(cell % width - goal % width) + Math.abs(Math.floor(cell / width) - Math.floor(goal / width));
    let score = cell => hungry ? distance(cell) * size + forward(cell) : forward(cell);

    if (safe.length) return safe.reduce((a, b) => score(b) < score(a) ? b : a);

    return moves.reduce((a, b) => floodFill(b, state).area > floodFill(a, state).area ? b : a);
}

const freeTimes = (cells, gap = 0) => {

    let times = Array(width * height).fill(0);

    cells.forEach((cell, i) => times[cell] = cells.length - i + gap);

    return times;
}

const explore = (cells, side, gap) => {

    let times = freeTimes(cells, gap);
    let arrival = Array(width * height).fill(-1);
    let turns = Array(width * height * 4).fill(-1);
    let back = Array(width * height * 4).fill(-1);
    let layer = [cells[0] * 4 + side];

    arrival[cells[0]] = 0;
    turns[layer[0]] = 0;

    for (let step = 1; layer.length; step++) {

        let next = [];

        for (let state of layer) {

            let from = Math.floor(state / 4);

            for (let cell of adjacent[from]) {

                if (step < times[cell] || arrival[cell] >= 0 && arrival[cell] < step) continue;

                let s = sideOf(from, cell);
                let id = cell * 4 + s;
                let t = turns[state] + (s == state % 4 ? 0 : 1);

                arrival[cell] = step;

                if (turns[id] >= 0 && turns[id] <= t) continue;
                if (turns[id] < 0) next.push(id);

                turns[id] = t;
                back[id] = state;
            }
        }

        layer = next;
    }

    return {turns, back};
}

const pathTo = ({turns, back}, goal) => {

    let ends = [0, 1, 2, 3].map(side => goal * 4 + side).filter(id => turns[id] >= 0);
    let path = [];

    if (ends.length == 0) return null;

    for (let id = ends.reduce((a, b) => turns[b] < turns[a] ? b : a); back[id] >= 0; id = back[id]) {
        path.unshift(Math.floor(id / 4));
    }

    return path;
}

const tailDistance = (cells, gap = 0) => {

    let times = freeTimes(cells, gap);
    let seen = Array(width * height).fill(false);
    let layer = [cells[0]];

    seen[cells[0]] = true;

    for (let step = 1; layer.length; step++) {

        let next = [];

        for (let cell of layer) {
            for (let to of adjacent[cell]) {

                if (seen[to] || step < times[to]) continue;
                if (times[to] > 0) return step;

                seen[to] = true;
                next.push(to);
            }
        }

        layer = next;
    }

    return -1;
}

const escapeRoom = (cells, cell, goal, gap = 0) => tailDistance(moveTo(cells, cell, goal), gap);

const safeMeal = (cells, path) => {

    let meal = [...path].reverse().concat(cells).slice(0, cells.length + 1);

    return meal.length == width * height || tailDistance(meal, TAIL_GAP) > 0;
}

const greedyMove = (state) => {

    let {cells, head, tail, goal, moves} = state;
    let side = sides.indexOf(currentDirection);

    for (let gap = TAIL_GAP; gap >= 0; gap--) {

        let path = pathTo(explore(cells, side, gap), goal);

        if (path && safeMeal(cells, path)) return path[0];
    }

    for (let gap = TAIL_GAP; gap >= 0; gap--) {

        let rooms = new Map(moves.map(cell => [cell, escapeRoom(cells, cell, goal, gap)]));
        let room = cell => rooms.get(cell);
        let safe = moves.filter(cell => room(cell) > 0);
        let open = safe.filter(cell => cell != tail || TAIL_GAP == 0);
        let pool = open.length ? open : safe;

        if (pool.length == 0) continue;

        let best = Math.max(...pool.map(room));
        let options = pool.filter(cell => room(cell) == best);

        return options.find(cell => sideOf(head, cell) == side) ?? options[0];
    }

    return moves.reduce((a, b) => floodFill(b, state).area > floodFill(a, state).area ? b : a);
}

const aiDirection = () => {

    if (grid != `${width}x${height}`) prepareAI();

    let cells = snake.map(cellOf);
    let body = Array(width * height).fill(false);

    cells.forEach(cell => body[cell] = true);

    let head = cells[0];
    let tail = cells[cells.length - 1];
    let goal = food ? cellOf(food) : -1;
    let moves = adjacent[head].filter(cell => !body[cell] || cell == tail);
    let state = {cells, body, head, tail, goal, moves, shortcuts: snake.length < width * height * SHORTCUT_LIMIT};
    let eaten = snake.length != lastLength;

    lastLength = snake.length;

    if (moves.length == 0) return currentDirection;
    if (snake.length == width * height - 1 && moves.includes(goal)) return directionTo(head, goal);

    if (snake.length < width * height * GREEDY_LIMIT) {
        [target, stuck] = [null, 0];
        return directionTo(head, greedyMove(state));
    }

    let plans = cycles.filter(cycle => isAligned(cycle, cells)).map(cycle => planMove(cycle, state));
    let best, bestCost = Infinity, bestFlex = 0;

    for (let cell of moves) {

        let cost = Math.min(...plans.map(plan => plan.costs.get(cell) ?? Infinity));
        let flex = plans.filter(plan => plan.options.includes(cell)).length;

        if (cost < bestCost || cost == bestCost && flex > bestFlex) [best, bestCost, bestFlex] = [cell, cost, flex];
    }

    if (best != undefined) {
        [target, stuck] = [null, 0];
        return directionTo(head, best);
    }

    stuck = eaten ? 0 : stuck + 1;

    return directionTo(head, syncMove(state, stuck > width * height));
}
