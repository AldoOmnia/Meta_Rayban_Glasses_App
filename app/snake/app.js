(function() {
  'use strict';

  var W = 560;
  var H = 480;
  var CELL = 20;
  var COLS = W / CELL;
  var ROWS = H / CELL;
  var TICK_MS = 115;

  var COL_BG = '#050a06';
  var COL_GRID = 'rgba(40, 90, 45, 0.12)';
  var COL_SNAKE = '#5cff6e';
  var COL_SNAKE_DIM = '#2a8f38';
  var COL_HEAD = '#9fffaa';
  var COL_FOOD = '#ff6644';

  var canvas = document.getElementById('field');
  var ctx = canvas.getContext('2d');
  var scoreEl = document.getElementById('score');
  var hiEl = document.getElementById('hi');
  var overlay = document.getElementById('overlay');
  var overlayMsg = document.getElementById('overlay-msg');
  var overlayBtn = document.getElementById('overlay-btn');
  var hint = document.getElementById('hint');

  var HI_KEY = 'snake_hi_v1';

  var snake;
  var dir;
  var queuedDir;
  var food;
  var score;
  var running = false;
  var paused = false;
  var tickTimer = null;
  var bestAtRoundStart = 0;

  function hiScore() {
    var v = parseInt(sessionStorage.getItem(HI_KEY) || '0', 10);
    return isNaN(v) ? 0 : v;
  }

  function setHiScore(n) {
    sessionStorage.setItem(HI_KEY, String(n));
    hiEl.textContent = 'HI ' + n;
  }

  function emptyCell(excludeSet) {
    var safety = COLS * ROWS * 2;
    while (safety-- > 0) {
      var x = Math.floor(Math.random() * COLS);
      var y = Math.floor(Math.random() * ROWS);
      var key = x + ',' + y;
      if (!excludeSet[key]) return { x: x, y: y };
    }
    return { x: 0, y: 0 };
  }

  function snakeSet() {
    var o = {};
    for (var i = 0; i < snake.length; i++) {
      o[snake[i].x + ',' + snake[i].y] = true;
    }
    return o;
  }

  function spawnFood() {
    food = emptyCell(snakeSet());
  }

  function resetGame() {
    var mx = Math.floor(COLS / 2);
    var my = Math.floor(ROWS / 2);
    snake = [
      { x: mx - 1, y: my },
      { x: mx, y: my },
      { x: mx + 1, y: my }
    ];
    dir = { x: 1, y: 0 };
    queuedDir = null;
    score = 0;
    scoreEl.textContent = '0';
    hiEl.textContent = 'HI ' + hiScore();
    spawnFood();
  }

  function showOverlay(msg, btnText, preserveRunning) {
    if (!preserveRunning) {
      running = false;
      if (tickTimer) {
        clearInterval(tickTimer);
        tickTimer = null;
      }
    }
    overlayMsg.textContent = msg;
    overlayBtn.textContent = btnText || 'Play';
    overlay.classList.remove('hidden');
    hint.classList.add('hidden');
    setTimeout(function() {
      overlayBtn.focus();
    }, 50);
  }

  function hideOverlay() {
    overlay.classList.add('hidden');
    hint.classList.remove('hidden');
    canvas.focus();
  }

  function startPlay() {
    resetGame();
    bestAtRoundStart = hiScore();
    running = true;
    paused = false;
    hideOverlay();
    if (tickTimer) clearInterval(tickTimer);
    tickTimer = setInterval(step, TICK_MS);
    draw();
  }

  function opposite(a, b) {
    return a.x === -b.x && a.y === -b.y;
  }

  function tryQueue(nx, ny) {
    var candidate = { x: nx, y: ny };
    if (opposite(candidate, dir)) return;
    queuedDir = candidate;
  }

  function step() {
    if (!running || paused) return;

    if (queuedDir) {
      if (!opposite(queuedDir, dir)) dir = queuedDir;
      queuedDir = null;
    }

    var head = snake[snake.length - 1];
    var nx = head.x + dir.x;
    var ny = head.y + dir.y;

    if (nx < 0 || nx >= COLS || ny < 0 || ny >= ROWS) {
      endGame('Wall.');
      return;
    }

    var i;
    for (i = 0; i < snake.length; i++) {
      if (snake[i].x === nx && snake[i].y === ny) {
        endGame('You ate your tail.');
        return;
      }
    }

    var ate = nx === food.x && ny === food.y;
    snake.push({ x: nx, y: ny });
    if (ate) {
      score += 10;
      scoreEl.textContent = String(score);
      var hs = hiScore();
      if (score > hs) setHiScore(score);
      spawnFood();
    } else {
      snake.shift();
    }

    draw();
  }

  function endGame(reason) {
    var line = reason + ' Score ' + score + '.';
    if (score > bestAtRoundStart) line += ' New best!';
    showOverlay(line, 'Again');
  }

  function drawGrid() {
    ctx.strokeStyle = COL_GRID;
    ctx.lineWidth = 1;
    var gx;
    for (gx = 0; gx <= COLS; gx++) {
      ctx.beginPath();
      ctx.moveTo(gx * CELL + 0.5, 0);
      ctx.lineTo(gx * CELL + 0.5, H);
      ctx.stroke();
    }
    var gy;
    for (gy = 0; gy <= ROWS; gy++) {
      ctx.beginPath();
      ctx.moveTo(0, gy * CELL + 0.5);
      ctx.lineTo(W, gy * CELL + 0.5);
      ctx.stroke();
    }
  }

  function drawCell(px, py, fill, inset) {
    var pad = inset || 2;
    ctx.fillStyle = fill;
    ctx.fillRect(px * CELL + pad, py * CELL + pad, CELL - pad * 2, CELL - pad * 2);
  }

  function draw() {
    ctx.fillStyle = COL_BG;
    ctx.fillRect(0, 0, W, H);
    drawGrid();

    var i;
    for (i = 0; i < snake.length; i++) {
      var seg = snake[i];
      var isHead = i === snake.length - 1;
      var fill = isHead ? COL_HEAD : (i === 0 ? COL_SNAKE_DIM : COL_SNAKE);
      drawCell(seg.x, seg.y, fill, isHead ? 1 : 3);
    }

    drawCell(food.x, food.y, COL_FOOD, 4);
  }

  document.addEventListener('keydown', function(e) {
    switch (e.key) {
      case 'ArrowUp':
        tryQueue(0, -1);
        e.preventDefault();
        break;
      case 'ArrowDown':
        tryQueue(0, 1);
        e.preventDefault();
        break;
      case 'ArrowLeft':
        tryQueue(-1, 0);
        e.preventDefault();
        break;
      case 'ArrowRight':
        tryQueue(1, 0);
        e.preventDefault();
        break;
      case 'Escape':
        if (!running || !overlay.classList.contains('hidden')) {
          e.preventDefault();
          return;
        }
        if (!paused) {
          paused = true;
          showOverlay('Paused', 'Resume', true);
        }
        e.preventDefault();
        break;
      case 'Enter':
        if (!overlay.classList.contains('hidden')) {
          overlayBtn.click();
          e.preventDefault();
        }
        break;
      default:
        break;
    }
  });

  overlayBtn.addEventListener('click', function() {
    if (overlayBtn.textContent === 'Resume') {
      hideOverlay();
      paused = false;
      return;
    }
    startPlay();
  });

  document.addEventListener('visibilitychange', function() {
    if (document.hidden && running && !paused && overlay.classList.contains('hidden')) {
      paused = true;
      showOverlay('Paused', 'Resume', true);
    }
  });

  hiEl.textContent = 'HI ' + hiScore();
  resetGame();
  draw();
  showOverlay('Retro terminal snake · arrows · grow long', 'Play');

  overlayBtn.focus();
})();
