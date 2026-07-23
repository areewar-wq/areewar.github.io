(() => {
  const SIZE = 20;
  const TICK_MS = 135;
  const board = document.querySelector('#game-board');
  const scoreLabel = document.querySelector('#score');
  const bestLabel = document.querySelector('#best-score');
  const statusLabel = document.querySelector('#game-status');
  const startButton = document.querySelector('#start-game');
  const pauseButton = document.querySelector('#pause-game');
  const restartButton = document.querySelector('#restart-game');
  const controlButtons = document.querySelectorAll('[data-direction]');

  if (!board || !scoreLabel || !bestLabel || !statusLabel || !startButton || !pauseButton || !restartButton) return;

  const directions = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };
  let snake;
  let direction;
  let queuedDirection;
  let food;
  let enemy;
  let score = 0;
  let best = readBest();
  let timer = null;
  let running = false;
  let paused = false;
  let gameOver = false;

  function readBest() {
    try { return Number(localStorage.getItem('snake-best-score')) || 0; } catch { return 0; }
  }

  function writeBest() {
    try { localStorage.setItem('snake-best-score', String(best)); } catch { /* storage can be unavailable */ }
  }

  function sameCell(a, b) { return a.x === b.x && a.y === b.y; }
  function inside(cell) { return cell.x >= 0 && cell.x < SIZE && cell.y >= 0 && cell.y < SIZE; }
  function cellKey(cell) { return `${cell.x},${cell.y}`; }

  function randomFreeCell() {
    const occupied = new Set(snake.map(cellKey));
    if (enemy) occupied.add(cellKey(enemy));
    const free = [];
    for (let y = 0; y < SIZE; y += 1) for (let x = 0; x < SIZE; x += 1) if (!occupied.has(`${x},${y}`)) free.push({ x, y });
    return free[Math.floor(Math.random() * free.length)] || { x: 0, y: 0 };
  }

  function resetState() {
    snake = [{ x: 10, y: 10 }, { x: 9, y: 10 }, { x: 8, y: 10 }];
    direction = directions.right;
    queuedDirection = direction;
    enemy = { x: 3, y: 3 };
    food = randomFreeCell();
    score = 0;
    running = false;
    paused = false;
    gameOver = false;
    clearInterval(timer);
    timer = null;
    updateLabels('Ready');
    render();
    pauseButton.disabled = true;
  }

  function updateLabels(status) {
    scoreLabel.textContent = String(score);
    bestLabel.textContent = String(best);
    statusLabel.textContent = status;
  }

  function render() {
    board.replaceChildren();
    const snakeCells = new Set(snake.map(cellKey));
    for (let y = 0; y < SIZE; y += 1) {
      for (let x = 0; x < SIZE; x += 1) {
        const cell = document.createElement('span');
        const point = { x, y };
        cell.className = 'game-cell';
        if (snakeCells.has(cellKey(point))) cell.classList.add('snake');
        if (food && sameCell(food, point)) cell.classList.add('food');
        if (enemy && sameCell(enemy, point)) cell.classList.add('enemy');
        board.append(cell);
      }
    }
  }

  function requestDirection(next) {
    if (!next || (next.x === -direction.x && next.y === -direction.y)) return;
    queuedDirection = next;
    if (!running && !gameOver) startGame();
  }

  function moveEnemy() {
    const options = Object.values(directions).map((step) => ({ x: enemy.x + step.x, y: enemy.y + step.y })).filter(inside);
    const safe = options.filter((candidate) => !snake.some((segment) => sameCell(segment, candidate)));
    const choices = safe.length ? safe : options;
    enemy = choices[Math.floor(Math.random() * choices.length)];
  }

  function step() {
    direction = queuedDirection;
    const head = { x: snake[0].x + direction.x, y: snake[0].y + direction.y };
    if (!inside(head) || snake.some((segment) => sameCell(segment, head)) || sameCell(head, enemy)) return endGame();
    snake.unshift(head);
    if (sameCell(head, food)) {
      score += 10;
      if (score > best) { best = score; writeBest(); }
      food = randomFreeCell();
    } else {
      snake.pop();
    }
    moveEnemy();
    if (snake.some((segment) => sameCell(segment, enemy))) return endGame();
    render();
    updateLabels(paused ? 'Paused' : 'Running');
  }

  function startGame() {
    if (gameOver) resetState();
    if (running && !paused) return;
    running = true;
    paused = false;
    pauseButton.disabled = false;
    clearInterval(timer);
    timer = setInterval(step, TICK_MS);
    updateLabels('Running');
  }

  function togglePause() {
    if (!running || gameOver) return;
    paused = !paused;
    if (paused) { clearInterval(timer); timer = null; updateLabels('Paused'); }
    else { clearInterval(timer); timer = setInterval(step, TICK_MS); updateLabels('Running'); }
  }

  function endGame() {
    clearInterval(timer);
    timer = null;
    running = false;
    paused = false;
    gameOver = true;
    pauseButton.disabled = true;
    updateLabels('Game over');
  }

  document.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    const map = { arrowup: 'up', w: 'up', arrowdown: 'down', s: 'down', arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right' };
    if (key === 'p') { event.preventDefault(); togglePause(); return; }
    if (map[key]) { event.preventDefault(); requestDirection(directions[map[key]]); }
  });
  controlButtons.forEach((button) => button.addEventListener('click', () => requestDirection(directions[button.dataset.direction])));
  startButton.addEventListener('click', startGame);
  pauseButton.addEventListener('click', togglePause);
  restartButton.addEventListener('click', resetState);
  resetState();
})();
