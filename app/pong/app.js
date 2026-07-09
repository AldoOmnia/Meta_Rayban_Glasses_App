(function() {
  'use strict';

  var WIN = 7;
  var W = 560;
  var H = 480;
  var PW = 12;
  var PH = 72;
  var BS = 10;
  var PAD = 14;
  var BALL_SPEED = 5.2;
  var PADDLE_SPEED = 7.5;
  /* One neural-band flick ≈ one keydown; nudge ~¾ paddle height per flick. */
  var FLICK_STEP = 54;

  var canvas = document.getElementById('court');
  var ctx = canvas.getContext('2d');
  var scoreYou = document.getElementById('score-you');
  var scoreAi = document.getElementById('score-ai');
  var overlay = document.getElementById('overlay');
  var overlayMsg = document.getElementById('overlay-msg');
  var overlayBtn = document.getElementById('overlay-btn');
  var hint = document.getElementById('hint');

  var py = H / 2 - PH / 2;
  var aiY = H / 2 - PH / 2;
  var bx = W / 2;
  var by = H / 2;
  var bvx = BALL_SPEED;
  var bvy = (Math.random() * 1.4 - 0.7) * BALL_SPEED;

  var you = 0;
  var ai = 0;
  var running = false;
  var paused = false;
  var raf = null;

  var keys = { up: false, down: false };

  function resetBall( towardRight) {
    bx = W / 2;
    by = H / 2;
    var sign = towardRight ? 1 : -1;
    var angle = (Math.random() * 0.5 - 0.25) * Math.PI / 2;
    bvx = sign * BALL_SPEED * Math.cos(angle);
    bvy = BALL_SPEED * Math.sin(angle);
  }

  function showOverlay(msg, btnText, preserveRunning) {
    if (!preserveRunning) {
      running = false;
    }
    if (raf) {
      cancelAnimationFrame(raf);
      raf = null;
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

  function startRound() {
    you = 0;
    ai = 0;
    scoreYou.textContent = '0';
    scoreAi.textContent = '0';
    py = H / 2 - PH / 2;
    aiY = H / 2 - PH / 2;
    resetBall(Math.random() < 0.5);
    running = true;
    paused = false;
    hideOverlay();
    tick();
  }

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function nudgePaddle(direction) {
    py += direction * FLICK_STEP;
    py = clamp(py, 0, H - PH);
  }

  function paddleHit(paddleY) {
    var rel = (by - paddleY) / PH;
    bvx = Math.abs(bvx) * 1.04;
    bvy += rel * 3.5;
    var speed = Math.sqrt(bvx * bvx + bvy * bvy);
    var cap = BALL_SPEED * 1.85;
    if (speed > cap) {
      bvx = (bvx / speed) * cap;
      bvy = (bvy / speed) * cap;
    }
  }

  function step() {
    if (keys.up) py -= PADDLE_SPEED;
    if (keys.down) py += PADDLE_SPEED;
    py = clamp(py, 0, H - PH);

    var target = by - PH / 2;
    aiY += (target - aiY) * 0.08;
    aiY = clamp(aiY, 0, H - PH);

    bx += bvx;
    by += bvy;

    if (by < BS / 2) {
      by = BS / 2;
      bvy = Math.abs(bvy);
    }
    if (by > H - BS / 2) {
      by = H - BS / 2;
      bvy = -Math.abs(bvy);
    }

    if (bvx < 0) {
      if (bx - BS / 2 <= PAD + PW && bx > PAD &&
          by >= py - BS / 2 && by <= py + PH + BS / 2) {
        bx = PAD + PW + BS / 2;
        paddleHit(py);
        bvx = Math.abs(bvx);
      }
    }

    if (bvx > 0) {
      if (bx + BS / 2 >= W - PAD - PW && bx < W - PAD + PW &&
          by >= aiY - BS / 2 && by <= aiY + PH + BS / 2) {
        bx = W - PAD - PW - BS / 2;
        bvx = -Math.abs(bvx);
        var relAi = (by - aiY) / PH;
        bvy += relAi * 2.5;
      }
    }

    if (bx < -BS) {
      ai++;
      scoreAi.textContent = String(ai);
      if (ai >= WIN) {
        showOverlay('AI wins ' + ai + '–' + you, 'Rematch');
        return;
      }
      resetBall(true);
    } else if (bx > W + BS) {
      you++;
      scoreYou.textContent = String(you);
      if (you >= WIN) {
        showOverlay('You win ' + you + '–' + ai, 'Rematch');
        return;
      }
      resetBall(false);
    }
  }

  function draw() {
    ctx.fillStyle = '#0d0d14';
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = '#1f1f2e';
    ctx.setLineDash([8, 12]);
    ctx.beginPath();
    ctx.moveTo(W / 2, 0);
    ctx.lineTo(W / 2, H);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#00d4ff';
    ctx.fillRect(PAD, py, PW, PH);

    ctx.fillStyle = '#ff6b6b';
    ctx.fillRect(W - PAD - PW, aiY, PW, PH);

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(bx, by, BS / 2, 0, Math.PI * 2);
    ctx.fill();
  }

  function tick() {
    if (!running || paused) return;
    step();
    draw();
    raf = requestAnimationFrame(tick);
  }

  document.addEventListener('keydown', function(e) {
    if (e.key === 'ArrowUp') {
      keys.up = true;
      if (!e.repeat) nudgePaddle(-1);
      e.preventDefault();
    }
    if (e.key === 'ArrowDown') {
      keys.down = true;
      if (!e.repeat) nudgePaddle(1);
      e.preventDefault();
    }
    if (e.key === 'Escape') {
      if (!running || !overlay.classList.contains('hidden')) {
        e.preventDefault();
        return;
      }
      if (!paused) {
        paused = true;
        showOverlay('Paused', 'Resume', true);
      }
      e.preventDefault();
    }
    if (e.key === 'Enter' && !overlay.classList.contains('hidden')) {
      overlayBtn.click();
      e.preventDefault();
    }
  });

  document.addEventListener('keyup', function(e) {
    if (e.key === 'ArrowUp') keys.up = false;
    if (e.key === 'ArrowDown') keys.down = false;
  });

  overlayBtn.addEventListener('click', function() {
    if (overlayBtn.textContent === 'Resume') {
      hideOverlay();
      paused = false;
      tick();
      return;
    }
    startRound();
  });

  document.addEventListener('visibilitychange', function() {
    if (document.hidden && running && !paused && overlay.classList.contains('hidden')) {
      paused = true;
      showOverlay('Paused', 'Resume', true);
    }
  });

  draw();
  showOverlay('You: left (cyan) · flick ↑ ↓ · First to ' + WIN, 'Play');

  overlayBtn.focus();
})();
