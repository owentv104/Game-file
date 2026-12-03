import {addHint, buildHud, createCanvasStage, getBest, playTone, setBest} from './dom-helpers.js';

function startSnake(root, cfg) {
  const GRID = cfg.size || 20;
  const W = 400;
  const CELL = W / GRID;
  const tickMs = Math.max(55, Math.round(125 / (cfg.speed || 1)));
  const bestKey = `snake_${cfg.variant}`;
  let best = getBest(bestKey);
  let snake, dir, nextDir, food, obstacles, score, timer, running = false;

  const {statEls} = buildHud(root, {
    title: cfg.title,
    subtitle: cfg.mode === 'wrap' ? 'Portal Borders' : cfg.mode === 'obstacles' ? 'Blocked Arena' : 'Classic Arena',
    stats: [
      {key: 'score', label: 'Score', initial: 0},
      {key: 'best', label: 'Best', initial: best},
    ],
    onRestart: () => reset(true),
  });

  const stage = createCanvasStage(root, W, W, {
    title: cfg.title,
    subtitle: 'Use Arrow Keys, WASD, or D-Pad below to steer.',
    buttonLabel: 'Start Game',
    onStart: () => reset(true),
  });

  const dpad = document.createElement('div');
  dpad.className = 'dpad-row';
  const buttons = [
    ['', null],
    ['▲', [0, -1]],
    ['', null],
    ['◀', [-1, 0]],
    ['▼', [0, 1]],
    ['▶', [1, 0]],
  ];
  for (const [label, vec] of buttons) {
    if (!vec) {
      dpad.appendChild(document.createElement('div'));
    } else {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = label;
      b.addEventListener('click', () => steer(vec[0], vec[1]));
      dpad.appendChild(b);
    }
  }
  root.appendChild(dpad);

  function buildObstacles() {
    if (cfg.mode !== 'obstacles') return [];
    const mid = Math.floor(GRID / 2);
    return [
      {x: 4, y: 4}, {x: 5, y: 4}, {x: 4, y: 5},
      {x: GRID - 5, y: 4}, {x: GRID - 6, y: 4}, {x: GRID - 5, y: 5},
      {x: 4, y: GRID - 5}, {x: 5, y: GRID - 5}, {x: 4, y: GRID - 6},
      {x: GRID - 5, y: GRID - 5}, {x: GRID - 6, y: GRID - 5}, {x: GRID - 5, y: GRID - 6},
      {x: mid, y: mid - 3}, {x: mid, y: mid + 3},
    ];
  }

  function spawnFood() {
    for (let i = 0; i < 400; i++) {
      const x = Math.floor(Math.random() * GRID);
      const y = Math.floor(Math.random() * GRID);
      if (!snake.some((s) => s.x === x && s.y === y) && !obstacles.some((o) => o.x === x && o.y === y)) {
        food = {x, y};
        return;
      }
    }
  }

  function draw() {
    const ctx = stage.ctx;
    ctx.fillStyle = '#080D18';
    ctx.fillRect(0, 0, W, W);

    ctx.strokeStyle = '#111A2E';
    ctx.lineWidth = 1;
    for (let i = 1; i < GRID; i++) {
      ctx.beginPath();
      ctx.moveTo(i * CELL, 0);
      ctx.lineTo(i * CELL, W);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i * CELL);
      ctx.lineTo(W, i * CELL);
      ctx.stroke();
    }

    ctx.fillStyle = '#475569';
    for (const o of obstacles) {
      ctx.fillRect(o.x * CELL + 1, o.y * CELL + 1, CELL - 2, CELL - 2);
    }

    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.arc(food.x * CELL + CELL / 2, food.y * CELL + CELL / 2, CELL * 0.36, 0, Math.PI * 2);
    ctx.fill();

    snake.forEach((seg, idx) => {
      ctx.fillStyle = idx === 0 ? '#FFFFFF' : cfg.color;
      ctx.fillRect(seg.x * CELL + 2, seg.y * CELL + 2, CELL - 4, CELL - 4);
    });
  }

  function tick() {
    dir = nextDir;
    let nx = snake[0].x + dir.x;
    let ny = snake[0].y + dir.y;

    if (cfg.mode === 'wrap') {
      nx = (nx + GRID) % GRID;
      ny = (ny + GRID) % GRID;
    }

    const hitWall = nx < 0 || ny < 0 || nx >= GRID || ny >= GRID;
    const hitSelf = snake.some((s) => s.x === nx && s.y === ny);
    const hitObs = obstacles.some((o) => o.x === nx && o.y === ny);

    if (hitWall || hitSelf || hitObs) {
      running = false;
      clearInterval(timer);
      playTone(170, 0.16);
      stage.showOverlay('Game Over', `Final Score: ${score}`);
      return;
    }

    snake.unshift({x: nx, y: ny});
    if (nx === food.x && ny === food.y) {
      score += 10;
      statEls.score.textContent = String(score);
      if (score > best) {
        best = score;
        setBest(bestKey, best);
        statEls.best.textContent = String(best);
      }
      playTone(540, 0.06);
      spawnFood();
    } else {
      snake.pop();
    }
    draw();
  }

  function reset(autoStart) {
    clearInterval(timer);
    const mid = Math.floor(GRID / 2);
    snake = [{x: mid, y: mid}, {x: mid - 1, y: mid}, {x: mid - 2, y: mid}];
    dir = {x: 1, y: 0};
    nextDir = {x: 1, y: 0};
    obstacles = buildObstacles();
    score = 0;
    statEls.score.textContent = '0';
    spawnFood();
    draw();
    if (autoStart) {
      running = true;
      stage.hideOverlay();
      timer = setInterval(tick, tickMs);
    } else {
      running = false;
    }
  }

  function steer(dx, dy) {
    if (!running) reset(true);
    if (dx !== -dir.x || dy !== -dir.y) {
      nextDir = {x: dx, y: dy};
    }
  }

  document.addEventListener('keydown', (e) => {
    const map = {
      ArrowUp: [0, -1], w: [0, -1], W: [0, -1],
      ArrowDown: [0, 1], s: [0, 1], S: [0, 1],
      ArrowLeft: [-1, 0], a: [-1, 0], A: [-1, 0],
      ArrowRight: [1, 0], d: [1, 0], D: [1, 0],
    };
    if (map[e.key]) {
      e.preventDefault();
      steer(...map[e.key]);
    }
  });

  reset(false);
}

function startBreaker(root, cfg) {
  const W = 500;
  const H = 380;
  const speedMul = cfg.speed || 1;
  const paddleW = cfg.mode === 'narrow' ? 66 : cfg.mode === 'wide' ? 124 : 92;
  const rowsBase = cfg.size || 5;
  let paddle, ball, bricks, score, lives, level, raf, running = false;
  const keys = {left: false, right: false};
  const COLORS = ['#EA580C', cfg.color, '#F1F5F9', '#64748B', '#38BDF8'];

  const {statEls} = buildHud(root, {
    title: cfg.title,
    subtitle: 'Deflect the ball and shatter every block',
    stats: [
      {key: 'score', label: 'Score', initial: 0},
      {key: 'lives', label: 'Lives', initial: 3},
      {key: 'level', label: 'Level', initial: 1},
    ],
    onRestart: () => start(),
  });

  const stage = createCanvasStage(root, W, H, {
    title: cfg.title,
    subtitle: 'Move paddle with Mouse, Touch, or A / D keys.',
    buttonLabel: 'Start Game',
    onStart: () => start(),
  });
  addHint(root, 'Clear all bricks to advance to the next stage');

  function makeBricks() {
    const rows = Math.min(rowsBase + level - 1, 7);
    const cols = 8;
    const bw = 54;
    const bh = 16;
    const pad = 6;
    const ox = 16;
    const oy = 32;
    const list = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        list.push({
          x: ox + c * (bw + pad),
          y: oy + r * (bh + pad),
          w: bw,
          h: bh,
          hp: cfg.mode === 'armored' && r === 0 ? 2 : 1,
          color: COLORS[r % COLORS.length],
        });
      }
    }
    return list;
  }

  function resetBall() {
    const baseV = (3.2 + level * 0.25) * speedMul;
    ball = {
      x: W / 2,
      y: H - 46,
      r: 7,
      dx: (Math.random() > 0.5 ? 1 : -1) * baseV,
      dy: -baseV,
    };
  }

  function init() {
    score = 0;
    lives = 3;
    level = 1;
    paddle = {w: paddleW, h: 12, x: W / 2 - paddleW / 2, y: H - 24};
    bricks = makeBricks();
    resetBall();
    updateHud();
    draw();
  }

  function updateHud() {
    statEls.score.textContent = String(score);
    statEls.lives.textContent = String(lives);
    statEls.level.textContent = String(level);
  }

  function draw() {
    const ctx = stage.ctx;
    ctx.fillStyle = '#080D18';
    ctx.fillRect(0, 0, W, H);

    for (const b of bricks) {
      if (b.hp <= 0) continue;
      ctx.fillStyle = b.hp > 1 ? '#FFFFFF' : b.color;
      ctx.fillRect(b.x, b.y, b.w, b.h);
    }

    ctx.fillStyle = '#CBD5E1';
    ctx.fillRect(paddle.x, paddle.y, paddle.w, paddle.h);

    ctx.fillStyle = cfg.color;
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
    ctx.fill();
  }

  function loop() {
    if (!running) return;
    if (keys.left) paddle.x -= 6.5;
    if (keys.right) paddle.x += 6.5;
    paddle.x = Math.max(8, Math.min(W - paddle.w - 8, paddle.x));

    ball.x += ball.dx;
    ball.y += ball.dy;

    if (ball.x - ball.r < 0 || ball.x + ball.r > W) ball.dx *= -1;
    if (ball.y - ball.r < 0) ball.dy *= -1;

    if (
      ball.dy > 0 &&
      ball.y + ball.r >= paddle.y &&
      ball.y - ball.r <= paddle.y + paddle.h &&
      ball.x >= paddle.x &&
      ball.x <= paddle.x + paddle.w
    ) {
      const hit = (ball.x - (paddle.x + paddle.w / 2)) / (paddle.w / 2);
      const speed = Math.hypot(ball.dx, ball.dy);
      const angle = hit * (Math.PI / 3);
      ball.dx = speed * Math.sin(angle);
      ball.dy = -Math.abs(speed * Math.cos(angle));
      playTone(420, 0.04);
    }

    for (const b of bricks) {
      if (b.hp <= 0) continue;
      if (ball.x + ball.r > b.x && ball.x - ball.r < b.x + b.w && ball.y + ball.r > b.y && ball.y - ball.r < b.y + b.h) {
        b.hp -= 1;
        ball.dy *= -1;
        score += 15;
        playTone(580, 0.05);
        updateHud();
        break;
      }
    }

    if (bricks.every((b) => b.hp <= 0)) {
      level++;
      bricks = makeBricks();
      resetBall();
      updateHud();
    }

    if (ball.y - ball.r > H) {
      lives--;
      updateHud();
      playTone(180, 0.14);
      if (lives <= 0) {
        running = false;
        stage.showOverlay('Game Over', `Final Score: ${score}`);
        draw();
        return;
      }
      resetBall();
    }

    draw();
    raf = requestAnimationFrame(loop);
  }

  function start() {
    cancelAnimationFrame(raf);
    init();
    running = true;
    stage.hideOverlay();
    loop();
  }

  stage.canvas.addEventListener('pointermove', (e) => {
    const rect = stage.canvas.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * W;
    paddle.x = Math.max(8, Math.min(W - paddle.w - 8, px - paddle.w / 2));
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = true;
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = true;
  });
  document.addEventListener('keyup', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = false;
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = false;
  });

  init();
}

function startPong(root, cfg) {
  const W = 500;
  const H = 340;
  const winTarget = cfg.target || 7;
  const twoPlayer = cfg.mode === 'two-player';
  const aiSkill = cfg.mode === 'ai-hard' ? 4.8 : cfg.mode === 'ai-pro' ? 5.8 : 3.2;
  const speedMul = cfg.speed || 1;
  let p1, p2, ball, s1, s2, raf, running = false;
  const keys = {};

  const {statEls} = buildHud(root, {
    title: cfg.title,
    subtitle: twoPlayer ? 'Local 2-Player Match' : `First to ${winTarget} points`,
    stats: [
      {key: 'p1', label: 'P1', initial: 0},
      {key: 'p2', label: twoPlayer ? 'P2' : 'CPU', initial: 0},
    ],
    onRestart: () => start(),
  });

  const stage = createCanvasStage(root, W, H, {
    title: cfg.title,
    subtitle: twoPlayer
      ? 'Player 1: W / S · Player 2: Up / Down Arrows'
      : 'Move paddle with Mouse, Touch, or W / S keys.',
    buttonLabel: 'Start Match',
    onStart: () => start(),
  });
  addHint(root, twoPlayer ? 'W/S vs Arrow Up/Down' : 'Mouse or W/S to control left paddle');

  function resetBall(dir = 1) {
    ball = {
      x: W / 2,
      y: H / 2,
      r: 7,
      dx: dir * 3.8 * speedMul,
      dy: (Math.random() * 4 - 2) * speedMul,
    };
  }

  function init() {
    const ph = cfg.size || 74;
    p1 = {x: 16, y: H / 2 - ph / 2, w: 10, h: ph};
    p2 = {x: W - 26, y: H / 2 - ph / 2, w: 10, h: ph};
    s1 = 0;
    s2 = 0;
    statEls.p1.textContent = '0';
    statEls.p2.textContent = '0';
    resetBall(1);
    draw();
  }

  function draw() {
    const ctx = stage.ctx;
    ctx.fillStyle = '#080D18';
    ctx.fillRect(0, 0, W, H);

    ctx.setLineDash([6, 8]);
    ctx.strokeStyle = '#243047';
    ctx.beginPath();
    ctx.moveTo(W / 2, 0);
    ctx.lineTo(W / 2, H);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#F1F5F9';
    ctx.fillRect(p1.x, p1.y, p1.w, p1.h);
    ctx.fillStyle = cfg.color;
    ctx.fillRect(p2.x, p2.y, p2.w, p2.h);

    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
    ctx.fill();
  }

  function loop() {
    if (!running) return;
    if (keys.w || (!twoPlayer && keys.ArrowUp)) p1.y -= 5.5;
    if (keys.s || (!twoPlayer && keys.ArrowDown)) p1.y += 5.5;
    p1.y = Math.max(6, Math.min(H - p1.h - 6, p1.y));

    if (twoPlayer) {
      if (keys.ArrowUp) p2.y -= 5.5;
      if (keys.ArrowDown) p2.y += 5.5;
    } else {
      const targetY = ball.y - p2.h / 2;
      if (Math.abs(targetY - p2.y) > 4) {
        p2.y += Math.sign(targetY - p2.y) * aiSkill;
      }
    }
    p2.y = Math.max(6, Math.min(H - p2.h - 6, p2.y));

    ball.x += ball.dx;
    ball.y += ball.dy;

    if (ball.y - ball.r < 0 || ball.y + ball.r > H) {
      ball.dy *= -1;
      ball.y = Math.max(ball.r, Math.min(H - ball.r, ball.y));
    }

    if (ball.dx < 0 && ball.x - ball.r <= p1.x + p1.w && ball.x + ball.r >= p1.x && ball.y >= p1.y && ball.y <= p1.y + p1.h) {
      const rel = (ball.y - (p1.y + p1.h / 2)) / (p1.h / 2);
      ball.dx = Math.abs(ball.dx) * 1.04;
      ball.dy = rel * 4.8 * speedMul;
      playTone(460, 0.04);
    }

    if (ball.dx > 0 && ball.x + ball.r >= p2.x && ball.x - ball.r <= p2.x + p2.w && ball.y >= p2.y && ball.y <= p2.y + p2.h) {
      const rel = (ball.y - (p2.y + p2.h / 2)) / (p2.h / 2);
      ball.dx = -Math.abs(ball.dx) * 1.04;
      ball.dy = rel * 4.8 * speedMul;
      playTone(380, 0.04);
    }

    if (ball.x < 0) {
      s2++;
      statEls.p2.textContent = String(s2);
      playTone(210, 0.1);
      if (s2 >= winTarget) {
        running = false;
        stage.showOverlay(twoPlayer ? 'Player 2 Wins!' : 'CPU Wins!', `Score: ${s1} - ${s2}`);
        draw();
        return;
      }
      resetBall(1);
    } else if (ball.x > W) {
      s1++;
      statEls.p1.textContent = String(s1);
      playTone(620, 0.1);
      if (s1 >= winTarget) {
        running = false;
        stage.showOverlay('Player 1 Wins!', `Score: ${s1} - ${s2}`);
        draw();
        return;
      }
      resetBall(-1);
    }

    draw();
    raf = requestAnimationFrame(loop);
  }

  function start() {
    cancelAnimationFrame(raf);
    init();
    running = true;
    stage.hideOverlay();
    loop();
  }

  if (!twoPlayer) {
    stage.canvas.addEventListener('pointermove', (e) => {
      const rect = stage.canvas.getBoundingClientRect();
      const py = ((e.clientY - rect.top) / rect.height) * H;
      p1.y = Math.max(6, Math.min(H - p1.h - 6, py - p1.h / 2));
    });
  }

  document.addEventListener('keydown', (e) => {
    keys[e.key] = true;
  });
  document.addEventListener('keyup', (e) => {
    keys[e.key] = false;
  });

  init();
}

function startFlappy(root, cfg) {
  const W = 440;
  const H = 380;
  const gravity = cfg.mode === 'moon' ? 0.22 : cfg.mode === 'heavy' ? 0.48 : 0.34;
  const gapSize = cfg.mode === 'tight' ? 96 : 122;
  const pipeSpeed = 2.5 * (cfg.speed || 1);
  const bestKey = `flappy_${cfg.variant}`;
  let best = getBest(bestKey);
  let bird, pipes, score, frame, raf, running = false;

  const {statEls} = buildHud(root, {
    title: cfg.title,
    subtitle: 'Tap, Click, or press Spacebar to fly',
    stats: [
      {key: 'score', label: 'Score', initial: 0},
      {key: 'best', label: 'Best', initial: best},
    ],
    onRestart: () => start(),
  });

  const stage = createCanvasStage(root, W, H, {
    title: cfg.title,
    subtitle: 'Weave cleanly between vertical barriers.',
    buttonLabel: 'Launch',
    onStart: () => start(),
  });
  addHint(root, 'Spacebar / Up Arrow / Click to flap');

  function init() {
    bird = {x: 96, y: H / 2, vy: 0, r: 12};
    pipes = [];
    score = 0;
    frame = 0;
    statEls.score.textContent = '0';
    draw();
  }

  function flap() {
    if (!running) start();
    bird.vy = cfg.mode === 'moon' ? -5.0 : -6.2;
    playTone(500, 0.04);
  }

  function draw() {
    const ctx = stage.ctx;
    ctx.fillStyle = '#080D18';
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = cfg.color;
    for (const p of pipes) {
      ctx.fillRect(p.x, 0, p.w, p.top);
      ctx.fillRect(p.x, p.top + gapSize, p.w, H - (p.top + gapSize));
    }

    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.arc(bird.x, bird.y, bird.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0B111E';
    ctx.beginPath();
    ctx.arc(bird.x + 5, bird.y - 3, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  function loop() {
    if (!running) return;
    frame++;
    bird.vy += gravity;
    bird.y += bird.vy;

    if (frame % Math.max(55, Math.round(92 / (cfg.speed || 1))) === 0) {
      const top = 40 + Math.random() * (H - gapSize - 80);
      pipes.push({x: W, w: 48, top, passed: false});
    }

    for (const p of pipes) {
      p.x -= pipeSpeed;
      if (!p.passed && p.x + p.w < bird.x) {
        p.passed = true;
        score++;
        statEls.score.textContent = String(score);
        if (score > best) {
          best = score;
          setBest(bestKey, best);
          statEls.best.textContent = String(best);
        }
        playTone(640, 0.05);
      }

      const inX = bird.x + bird.r > p.x && bird.x - bird.r < p.x + p.w;
      const hitTop = bird.y - bird.r < p.top;
      const hitBot = bird.y + bird.r > p.top + gapSize;
      if (inX && (hitTop || hitBot)) {
        endGame();
        return;
      }
    }

    pipes = pipes.filter((p) => p.x + p.w > -10);

    if (bird.y - bird.r < 0 || bird.y + bird.r > H) {
      endGame();
      return;
    }

    draw();
    raf = requestAnimationFrame(loop);
  }

  function endGame() {
    running = false;
    playTone(170, 0.16);
    stage.showOverlay('Flight Ended', `Score: ${score} · Best: ${best}`);
    draw();
  }

  function start() {
    cancelAnimationFrame(raf);
    init();
    running = true;
    stage.hideOverlay();
    loop();
  }

  stage.canvas.addEventListener('pointerdown', flap);
  document.addEventListener('keydown', (e) => {
    if (e.code === 'Space' || e.key === 'ArrowUp' || e.key === 'w') {
      e.preventDefault();
      flap();
    }
  });

  init();
}

export const arcadeEngines = {
  snake: startSnake,
  breaker: startBreaker,
  pong: startPong,
  flappy: startFlappy,
};
