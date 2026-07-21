(() => {
  const canvas = document.querySelector("#tetris-canvas");
  if (!canvas) return;

  const ctx = canvas.getContext("2d");
  const columns = 10;
  const rows = 20;
  const cellSize = canvas.width / columns;
  const colors = ["#78e1c0", "#ff9d68", "#c6a7ff", "#f1e28a", "#72b7ff", "#f28fb5", "#b9d98c"];
  const shapes = [
    [[1, 1, 1, 1]],
    [[1, 1], [1, 1]],
    [[0, 1, 0], [1, 1, 1]],
    [[1, 0, 0], [1, 1, 1]],
    [[0, 0, 1], [1, 1, 1]],
    [[1, 1, 0], [0, 1, 1]],
    [[0, 1, 1], [1, 1, 0]]
  ];
  const startButton = document.querySelector("#tetris-start-button");
  const pauseButton = document.querySelector("#tetris-pause-button");
  const restartButton = document.querySelector("#tetris-restart-button");
  const overlay = document.querySelector("#tetris-overlay");
  let board = [];
  let active = null;
  let timer = null;
  let running = false;
  let paused = false;
  let gameOver = false;

  function emptyBoard() {
    return Array.from({ length: rows }, () => Array(columns).fill(0));
  }

  function cloneShape(shape) {
    return shape.map((line) => [...line]);
  }

  function newPiece() {
    const index = Math.floor(Math.random() * shapes.length);
    const shape = cloneShape(shapes[index]);
    return { shape, color: colors[index], x: Math.floor((columns - shape[0].length) / 2), y: 0 };
  }

  function collides(piece, offsetX = 0, offsetY = 0, shape = piece.shape) {
    return shape.some((line, y) => line.some((filled, x) => {
      if (!filled) return false;
      const nextX = piece.x + x + offsetX;
      const nextY = piece.y + y + offsetY;
      return nextX < 0 || nextX >= columns || nextY >= rows || nextY >= 0 && board[nextY][nextX];
    }));
  }

  function mergePiece() {
    active.shape.forEach((line, y) => line.forEach((filled, x) => {
      if (filled && active.y + y >= 0) board[active.y + y][active.x + x] = active.color;
    }));
  }

  function clearLines() {
    board = board.filter((line) => line.some((cell) => !cell));
    while (board.length < rows) board.unshift(Array(columns).fill(0));
  }

  function spawnPiece() {
    active = newPiece();
    if (collides(active)) endGame();
  }

  function moveDown() {
    if (collides(active, 0, 1)) {
      mergePiece();
      clearLines();
      spawnPiece();
    } else {
      active.y += 1;
    }
    render();
  }

  function moveSideways(offset) {
    if (!collides(active, offset, 0)) {
      active.x += offset;
      render();
    }
  }

  function rotate() {
    const rotated = active.shape[0].map((_, index) => active.shape.map((line) => line[index]).reverse());
    if (!collides(active, 0, 0, rotated)) {
      active.shape = rotated;
      render();
    }
  }

  function resetState() {
    board = emptyBoard();
    active = newPiece();
    gameOver = false;
    render();
  }

  function startTimer() {
    if (timer === null) timer = window.setInterval(moveDown, 700);
  }

  function stopTimer() {
    if (timer !== null) {
      window.clearInterval(timer);
      timer = null;
    }
  }

  function startGame() {
    if (running && !paused) return;
    if (!running || gameOver) resetState();
    running = true;
    paused = false;
    startTimer();
    canvas.focus();
    render();
  }

  function togglePause() {
    if (!running || gameOver) return;
    paused = !paused;
    if (paused) stopTimer();
    else startTimer();
    render();
  }

  function restartGame() {
    stopTimer();
    resetState();
    running = true;
    paused = false;
    startTimer();
    canvas.focus();
    render();
  }

  function endGame() {
    stopTimer();
    running = false;
    paused = false;
    gameOver = true;
    render();
  }

  function drawCell(x, y, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x * cellSize + 1, y * cellSize + 1, cellSize - 2, cellSize - 2);
  }

  function render() {
    ctx.fillStyle = "#061015";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = "rgba(120, 225, 192, 0.08)";
    for (let x = 1; x < columns; x += 1) {
      ctx.beginPath();
      ctx.moveTo(x * cellSize, 0);
      ctx.lineTo(x * cellSize, canvas.height);
      ctx.stroke();
    }
    for (let y = 1; y < rows; y += 1) {
      ctx.beginPath();
      ctx.moveTo(0, y * cellSize);
      ctx.lineTo(canvas.width, y * cellSize);
      ctx.stroke();
    }
    board.forEach((line, y) => line.forEach((color, x) => { if (color) drawCell(x, y, color); }));
    if (active) active.shape.forEach((line, y) => line.forEach((filled, x) => { if (filled && active.y + y >= 0) drawCell(active.x + x, active.y + y, active.color); }));
    pauseButton.disabled = !running || gameOver;
    pauseButton.textContent = paused ? "Resume" : "Pause";
    startButton.textContent = running && !gameOver ? "Running" : "Start";
    if (gameOver) showOverlay("GAME OVER · Restart to try again.");
    else if (paused) showOverlay("PAUSED · Resume when ready.");
    else if (running) hideOverlay();
    else showOverlay("시작 버튼을 눌러 블록을 배치하세요.");
  }

  function showOverlay(message) {
    overlay.textContent = message;
    overlay.classList.remove("is-hidden");
  }

  function hideOverlay() {
    overlay.classList.add("is-hidden");
  }

  canvas.addEventListener("click", () => canvas.focus());
  document.addEventListener("keydown", (event) => {
    if (document.activeElement !== canvas || !running || paused || gameOver) return;
    if (["ArrowLeft", "ArrowRight", "ArrowDown", "ArrowUp"].includes(event.key)) event.preventDefault();
    if (event.key === "ArrowLeft") moveSideways(-1);
    if (event.key === "ArrowRight") moveSideways(1);
    if (event.key === "ArrowDown") moveDown();
    if (event.key === "ArrowUp") rotate();
  });
  startButton.addEventListener("click", startGame);
  pauseButton.addEventListener("click", togglePause);
  restartButton.addEventListener("click", restartGame);
  resetState();
})();
