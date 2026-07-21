(() => {
  const menuToggle = document.querySelector(".menu-toggle");
  const siteNav = document.querySelector("#site-nav");

  menuToggle?.addEventListener("click", () => {
    const isOpen = siteNav.classList.toggle("is-open");
    menuToggle.setAttribute("aria-expanded", String(isOpen));
  });

  siteNav?.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      siteNav.classList.remove("is-open");
      menuToggle?.setAttribute("aria-expanded", "false");
    });
  });

  const canvas = document.querySelector("#game-canvas");
  if (!canvas) return;

  const ctx = canvas.getContext("2d");
  const gridSize = 20;
  const cellSize = canvas.width / gridSize;
  const directions = {
    up: { x: 0, y: -1 },
    down: { x: 0, y: 1 },
    left: { x: -1, y: 0 },
    right: { x: 1, y: 0 }
  };
  const scoreValue = document.querySelector("#score-value");
  const bestValue = document.querySelector("#best-value");
  const objectValue = document.querySelector("#object-value");
  const overlay = document.querySelector("#game-overlay");
  const startButton = document.querySelector("#start-button");
  const pauseButton = document.querySelector("#pause-button");
  const restartButton = document.querySelector("#restart-button");

  let snake = [];
  let food = { x: 14, y: 10 };
  let direction = directions.right;
  let queuedDirection = directions.right;
  let score = 0;
  let bestScore = readBestScore();
  let gameTimer = null;
  let objectExpiresAt = 0;
  let running = false;
  let paused = false;
  let gameOver = false;

  function readBestScore() {
    try {
      return Number(window.localStorage.getItem("yeorok-worm-best")) || 0;
    } catch {
      return 0;
    }
  }

  function saveBestScore() {
    try {
      window.localStorage.setItem("yeorok-worm-best", String(bestScore));
    } catch {
      // Storage is optional for the game to remain playable.
    }
  }

  function resetState() {
    const initialLength = Math.floor(Math.random() * 7) + 3;
    snake = Array.from({ length: initialLength }, (_, index) => ({ x: 10 - index, y: 10 }));
    direction = directions.right;
    queuedDirection = directions.right;
    score = 0;
    gameOver = false;
    spawnFood();
    render();
  }

  function spawnFood() {
    const available = [];
    for (let y = 0; y < gridSize; y += 1) {
      for (let x = 0; x < gridSize; x += 1) {
        if (!snake.some((segment) => segment.x === x && segment.y === y)) available.push({ x, y });
      }
    }
    food = available[Math.floor(Math.random() * available.length)] || { x: 1, y: 1 };
    objectExpiresAt = Date.now() + 5000;
  }

  function startTimers() {
    if (gameTimer === null) gameTimer = window.setInterval(update, 120);
  }

  function stopTimers() {
    if (gameTimer !== null) {
      window.clearInterval(gameTimer);
      gameTimer = null;
    }
  }

  function startGame() {
    if (running && !paused) return;
    if (!running || gameOver) resetState();
    running = true;
    paused = false;
    startTimers();
    render();
  }

  function togglePause() {
    if (!running || gameOver) return;
    paused = !paused;
    if (paused) stopTimers();
    else startTimers();
    render();
  }

  function restartGame() {
    stopTimers();
    resetState();
    running = true;
    paused = false;
    startTimers();
    render();
  }

  function setDirection(nextName) {
    const next = directions[nextName];
    if (!next || next.x + direction.x === 0 && next.y + direction.y === 0) return;
    queuedDirection = next;
  }

  function update() {
    if (!running || paused || gameOver) return;
    if (Date.now() >= objectExpiresAt) spawnFood();
    direction = queuedDirection;
    const head = { x: snake[0].x + direction.x, y: snake[0].y + direction.y };
    const hitWall = head.x < 0 || head.x >= gridSize || head.y < 0 || head.y >= gridSize;
    const hitSelf = snake.some((segment) => segment.x === head.x && segment.y === head.y);
    if (hitWall || hitSelf) {
      endGame();
      return;
    }
    snake.unshift(head);
    const ateFood = head.x === food.x && head.y === food.y;
    if (ateFood) {
      score += 1;
      if (score > bestScore) {
        bestScore = score;
        saveBestScore();
      }
      spawnFood();
    } else {
      snake.pop();
    }
    render();
  }

  function endGame() {
    running = false;
    gameOver = true;
    paused = false;
    stopTimers();
    render();
  }

  function drawGrid() {
    ctx.fillStyle = "#061015";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = "rgba(120, 225, 192, 0.08)";
    ctx.lineWidth = 1;
    for (let index = 1; index < gridSize; index += 1) {
      const position = index * cellSize;
      ctx.beginPath();
      ctx.moveTo(position, 0);
      ctx.lineTo(position, canvas.height);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, position);
      ctx.lineTo(canvas.width, position);
      ctx.stroke();
    }
  }

  function drawFood() {
    const center = (food.x + 0.5) * cellSize;
    const radius = cellSize * 0.28;
    ctx.fillStyle = "#ff9d68";
    ctx.beginPath();
    ctx.arc(center, (food.y + 0.5) * cellSize, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 157, 104, 0.5)";
    ctx.stroke();
  }

  function drawSnake() {
    snake.forEach((segment, index) => {
      ctx.fillStyle = index === 0 ? "#edf4f6" : "#78e1c0";
      ctx.fillRect(segment.x * cellSize + 2, segment.y * cellSize + 2, cellSize - 4, cellSize - 4);
    });
  }

  function render() {
    drawGrid();
    drawFood();
    drawSnake();
    scoreValue.textContent = String(score);
    bestValue.textContent = String(bestScore);
    const remaining = objectExpiresAt ? Math.max(0, Math.ceil((objectExpiresAt - Date.now()) / 1000)) : 5;
    objectValue.textContent = `${remaining}s`;
    pauseButton.disabled = !running || gameOver;
    pauseButton.textContent = paused ? "Resume" : "Pause";
    startButton.textContent = running && !gameOver ? "Running" : "Start";
    if (gameOver) showOverlay("GAME OVER · Restart to try again.");
    else if (paused) showOverlay("PAUSED · Resume when ready.");
    else if (running) hideOverlay();
    else showOverlay("시작 버튼을 눌러 탐사를 시작하세요.");
  }

  function showOverlay(message) {
    overlay.textContent = message;
    overlay.classList.remove("is-hidden");
  }

  function hideOverlay() {
    overlay.classList.add("is-hidden");
  }

  document.addEventListener("keydown", (event) => {
    if (event.target.closest?.("#tetris-game") || document.activeElement?.closest?.("#tetris-game")) return;
    const keyMap = { ArrowUp: "up", ARROWUP: "up", ARROW_UP: "up", w: "up", W: "up", ArrowDown: "down", ARROWDOWN: "down", ARROW_DOWN: "down", s: "down", S: "down", ArrowLeft: "left", ARROWLEFT: "left", ARROW_LEFT: "left", a: "left", A: "left", ArrowRight: "right", ARROWRIGHT: "right", ARROW_RIGHT: "right", d: "right", D: "right" };
    const next = keyMap[event.key];
    if (!next) return;
    event.preventDefault();
    setDirection(next);
  });

  document.querySelectorAll("[data-direction]").forEach((button) => {
    button.addEventListener("click", () => setDirection(button.dataset.direction));
  });
  startButton.addEventListener("click", startGame);
  pauseButton.addEventListener("click", togglePause);
  restartButton.addEventListener("click", restartGame);

  resetState();
})();
