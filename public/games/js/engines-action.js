import {addHint, buildHud, createCanvasStage, getBest, playTone, setBest} from './dom-helpers.js';

function startShooter(root, cfg) {
  const W = 480;
  const H = 380;
  const speedMul = cfg.speed || 1;
  const bestKey = `shooter_${cfg.variant}`;
  let best = getBest(bestKey);
  let ship, bullets, enemies, enemyBullets, dir, score, wave, lives, frame, raf, running = false;
  const keys = {};

  const {statEls} = buildHud(root, {
    title: cfg.title,
    subtitle: 'Clear incoming enemy formations',
    stats: [
      {key: 'score', label: 'Score', initial: 0},
      {key: 'wave', label: 'Wave', initial: 1},
      {key: 'lives', label: 'Lives', initial: 3},
    ],
    onRestart: () => start(),
  });

  const stage = createCanvasStage(root, W, H, {
    title: cfg.title,
    subtitle: 'Move with A/D or Arrows, or drag with mouse. Auto-fires upward.',
    buttonLabel: 'Launch Fighter',
    onStart: () => start(),
  });
  addHint(root, 'Arrow Keys / A & D / Mouse to steer · Spacebar for burst shot');

  function makeWave() {
    const rows = Math.min(3 + Math.floor(wave / 2), 5);
    const cols = 8;
    enemies = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        enemies.push({x: 56 + c * 48, y: 40 + r * 30, w: 28, h: 18, alive: true});
      }
    }
    dir = 1;
  }

  function init() {
    ship = {x: W / 2 - 18, y: H - 34, w: 36, h: 16};
    bullets = [];
    enemyBullets = [];
    score = 0;
    wave = 1;
    lives = 3;
    frame = 0;
    makeWave();
    statEls.score.textContent = '0';
    statEls.wave.textContent = '1';
    statEls.lives.textContent = '3';
    draw();
  }

  function fire() {
    bullets.push({x: ship.x + ship.w / 2 - 2, y: ship.y - 8, w: 4, h: 10});
    if (cfg.mode === 'spread') {
      bullets.push({x: ship.x + 4, y: ship.y - 4, w: 4, h: 10, vx: -1.2});
      bullets.push({x: ship.x + ship.w - 8, y: ship.y - 4, w: 4, h: 10, vx: 1.2});
    }
  }

  function draw() {
    const ctx = stage.ctx;
    ctx.fillStyle = '#080D18';
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = cfg.color;
    for (const e of enemies) {
      if (!e.alive) continue;
      ctx.fillRect(e.x, e.y, e.w, e.h);
    }

    ctx.fillStyle = '#38BDF8';
    for (const b of bullets) ctx.fillRect(b.x, b.y, b.w, b.h);

    ctx.fillStyle = '#EF4444';
    for (const eb of enemyBullets) ctx.fillRect(eb.x, eb.y, eb.w, eb.h);

    ctx.fillStyle = '#F1F5F9';
    ctx.beginPath();
    ctx.moveTo(ship.x + ship.w / 2, ship.y);
    ctx.lineTo(ship.x + ship.w, ship.y + ship.h);
    ctx.lineTo(ship.x, ship.y + ship.h);
    ctx.closePath();
    ctx.fill();
  }

  function loop() {
    if (!running) return;
    frame++;
    if (keys.ArrowLeft || keys.a || keys.A) ship.x -= 5.2;
    if (keys.ArrowRight || keys.d || keys.D) ship.x += 5.2;
    ship.x = Math.max(8, Math.min(W - ship.w - 8, ship.x));

    const fireRate = cfg.mode === 'rapid' ? 11 : 18;
    if (frame % fireRate === 0) fire();

    bullets.forEach((b) => {
      b.y -= 7;
      b.x += b.vx || 0;
    });
    bullets = bullets.filter((b) => b.y > -12);

    let hitEdge = false;
    const stepX = (1.1 + wave * 0.15) * speedMul * dir;
    for (const e of enemies) {
      if (!e.alive) continue;
      e.x += stepX;
      if (e.x < 12 || e.x + e.w > W - 12) hitEdge = true;
    }
    if (hitEdge) {
      dir *= -1;
      for (const e of enemies) e.y += 14;
    }

    if (frame % Math.max(24, Math.round(48 / speedMul)) === 0) {
      const alive = enemies.filter((e) => e.alive);
      if (alive.length) {
        const shooter = alive[Math.floor(Math.random() * alive.length)];
        enemyBullets.push({x: shooter.x + shooter.w / 2 - 2, y: shooter.y + shooter.h, w: 4, h: 10});
      }
    }

    enemyBullets.forEach((eb) => {
      eb.y += 4.2 * speedMul;
    });
    enemyBullets = enemyBullets.filter((eb) => eb.y < H + 12);

    for (const b of bullets) {
      for (const e of enemies) {
        if (!e.alive) continue;
        if (b.x < e.x + e.w && b.x + b.w > e.x && b.y < e.y + e.h && b.y + b.h > e.y) {
          e.alive = false;
          b.y = -100;
          score += 20;
          if (score > best) {
            best = score;
            setBest(bestKey, best);
          }
          statEls.score.textContent = String(score);
          playTone(540, 0.03);
        }
      }
    }

    for (const eb of enemyBullets) {
      if (eb.x < ship.x + ship.w && eb.x + eb.w > ship.x && eb.y < ship.y + ship.h && eb.y + eb.h > ship.y) {
        eb.y = H + 100;
        lives--;
        statEls.lives.textContent = String(lives);
        playTone(170, 0.15);
        if (lives <= 0) {
          running = false;
          stage.showOverlay('Ship Destroyed', `Score: ${score} · Best: ${best}`);
          draw();
          return;
        }
      }
    }

    if (enemies.some((e) => e.alive && e.y + e.h >= ship.y)) {
      running = false;
      stage.showOverlay('Invasion Reached Base', `Score: ${score}`);
      draw();
      return;
    }

    if (enemies.every((e) => !e.alive)) {
      wave++;
      statEls.wave.textContent = String(wave);
      makeWave();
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
    ship.x = Math.max(8, Math.min(W - ship.w - 8, px - ship.w / 2));
  });

  document.addEventListener('keydown', (e) => {
    keys[e.key] = true;
    if (e.code === 'Space' && running) {
      e.preventDefault();
      fire();
    }
  });
  document.addEventListener('keyup', (e) => {
    keys[e.key] = false;
  });

  init();
}

function startDodge(root, cfg) {
  const W = 460;
  const H = 380;
  const speedMul = cfg.speed || 1;
  const bestKey = `dodge_${cfg.variant}`;
  let best = getBest(bestKey);
  let player, hazards, orbs, score, frame, raf, running = false;
  const keys = {};

  const {statEls} = buildHud(root, {
    title: cfg.title,
    subtitle: 'Collect energy cores · Avoid red hazards',
    stats: [
      {key: 'score', label: 'Score', initial: 0},
      {key: 'best', label: 'Best', initial: best},
    ],
    onRestart: () => start(),
  });

  const stage = createCanvasStage(root, W, H, {
    title: cfg.title,
    subtitle: 'Move in any direction with WASD, Arrow Keys, or Mouse.',
    buttonLabel: 'Enter Arena',
    onStart: () => start(),
  });
  addHint(root, 'WASD / Arrows / Pointer to dodge hazards and collect amber orbs');

  function spawnOrb() {
    orbs.push({x: 30 + Math.random() * (W - 60), y: 30 + Math.random() * (H - 60), r: 8});
  }

  function init() {
    player = {x: W / 2, y: H / 2, r: 11};
    hazards = [];
    orbs = [];
    score = 0;
    frame = 0;
    spawnOrb();
    statEls.score.textContent = '0';
    draw();
  }

  function draw() {
    const ctx = stage.ctx;
    ctx.fillStyle = '#080D18';
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = '#F59E0B';
    for (const o of orbs) {
      ctx.beginPath();
      ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#EF4444';
    for (const h of hazards) {
      ctx.fillRect(h.x - h.s / 2, h.y - h.s / 2, h.s, h.s);
    }

    ctx.fillStyle = cfg.color;
    ctx.beginPath();
    ctx.arc(player.x, player.y, player.r, 0, Math.PI * 2);
    ctx.fill();
  }

  function loop() {
    if (!running) return;
    frame++;
    if (keys.ArrowLeft || keys.a || keys.A) player.x -= 4.5;
    if (keys.ArrowRight || keys.d || keys.D) player.x += 4.5;
    if (keys.ArrowUp || keys.w || keys.W) player.y -= 4.5;
    if (keys.ArrowDown || keys.s || keys.S) player.y += 4.5;
    player.x = Math.max(player.r, Math.min(W - player.r, player.x));
    player.y = Math.max(player.r, Math.min(H - player.r, player.y));

    const spawnEvery = Math.max(14, Math.round(28 / speedMul));
    if (frame % spawnEvery === 0) {
      const fromSide = cfg.mode === 'crossfire' && Math.random() > 0.5;
      if (fromSide) {
        const left = Math.random() > 0.5;
        hazards.push({
          x: left ? -10 : W + 10,
          y: Math.random() * H,
          vx: (left ? 1 : -1) * (2.6 + Math.random() * 1.8) * speedMul,
          vy: (Math.random() - 0.5) * 1.4,
          s: 14,
        });
      } else {
        hazards.push({
          x: Math.random() * W,
          y: -12,
          vx: (Math.random() - 0.5) * (cfg.mode === 'meteor' ? 2.4 : 0.8),
          vy: (2.4 + Math.random() * 2.0) * speedMul,
          s: 14,
        });
      }
    }

    for (const h of hazards) {
      h.x += h.vx;
      h.y += h.vy;
      if (Math.hypot(h.x - player.x, h.y - player.y) < player.r + h.s * 0.45) {
        running = false;
        playTone(160, 0.16);
        stage.showOverlay('Hit Hazard', `Score: ${score} · Best: ${best}`);
        draw();
        return;
      }
    }
    hazards = hazards.filter((h) => h.x > -30 && h.x < W + 30 && h.y > -30 && h.y < H + 30);

    for (let i = orbs.length - 1; i >= 0; i--) {
      if (Math.hypot(orbs[i].x - player.x, orbs[i].y - player.y) < player.r + orbs[i].r) {
        orbs.splice(i, 1);
        score += 25;
        if (score > best) {
          best = score;
          setBest(bestKey, best);
          statEls.best.textContent = String(best);
        }
        statEls.score.textContent = String(score);
        playTone(600, 0.05);
        spawnOrb();
      }
    }

    if (frame % 30 === 0) {
      score += 5;
      if (score > best) {
        best = score;
        setBest(bestKey, best);
        statEls.best.textContent = String(best);
      }
      statEls.score.textContent = String(score);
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
    if (!running) return;
    const rect = stage.canvas.getBoundingClientRect();
    player.x = Math.max(player.r, Math.min(W - player.r, ((e.clientX - rect.left) / rect.width) * W));
    player.y = Math.max(player.r, Math.min(H - player.r, ((e.clientY - rect.top) / rect.height) * H));
  });

  document.addEventListener('keydown', (e) => {
    keys[e.key] = true;
  });
  document.addEventListener('keyup', (e) => {
    keys[e.key] = false;
  });

  init();
}

function startPlatformer(root, cfg) {
  const W = 500;
  const H = 300;
  const GROUND = 248;
  const speedMul = cfg.speed || 1;
  const bestKey = `platformer_${cfg.variant}`;
  let best = getBest(bestKey);
  let runner, obstacles, coins, score, frame, raf, running = false;

  const {statEls} = buildHud(root, {
    title: cfg.title,
    subtitle: 'Double-jump over spikes & collect coins',
    stats: [
      {key: 'score', label: 'Score', initial: 0},
      {key: 'best', label: 'Best', initial: best},
    ],
    onRestart: () => start(),
  });

  const stage = createCanvasStage(root, W, H, {
    title: cfg.title,
    subtitle: 'Press Space, Up Arrow, or Click to Jump (tap twice for double jump).',
    buttonLabel: 'Start Run',
    onStart: () => start(),
  });
  addHint(root, 'Space / Up Arrow / Click to jump & double-jump');

  function init() {
    runner = {x: 72, y: GROUND - 28, w: 24, h: 28, vy: 0, jumps: 0};
    obstacles = [];
    coins = [];
    score = 0;
    frame = 0;
    statEls.score.textContent = '0';
    draw();
  }

  function jump() {
    if (!running) start();
    if (runner.jumps < 2) {
      runner.vy = cfg.mode === 'moon' ? -7.2 : -8.8;
      runner.jumps++;
      playTone(480 + runner.jumps * 90, 0.04);
    }
  }

  function draw() {
    const ctx = stage.ctx;
    ctx.fillStyle = '#080D18';
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = '#1E293B';
    ctx.fillRect(0, GROUND, W, H - GROUND);

    ctx.fillStyle = '#F59E0B';
    for (const c of coins) {
      ctx.beginPath();
      ctx.arc(c.x, c.y, 7, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#EF4444';
    for (const o of obstacles) {
      ctx.fillRect(o.x, o.y, o.w, o.h);
    }

    ctx.fillStyle = cfg.color;
    ctx.fillRect(runner.x, runner.y, runner.w, runner.h);
  }

  function loop() {
    if (!running) return;
    frame++;
    const grav = cfg.mode === 'moon' ? 0.3 : 0.45;
    runner.vy += grav;
    runner.y += runner.vy;
    if (runner.y >= GROUND - runner.h) {
      runner.y = GROUND - runner.h;
      runner.vy = 0;
      runner.jumps = 0;
    }

    const scroll = (4.2 + Math.min(score / 400, 2.5)) * speedMul;

    if (frame % Math.max(46, Math.round(76 / speedMul)) === 0) {
      const h = 22 + Math.random() * 24;
      obstacles.push({x: W + 10, y: GROUND - h, w: 18 + Math.random() * 14, h});
      if (Math.random() > 0.4) {
        coins.push({x: W + 24, y: GROUND - h - 38});
      }
    }

    for (const o of obstacles) {
      o.x -= scroll;
      if (runner.x < o.x + o.w && runner.x + runner.w > o.x && runner.y < o.y + o.h && runner.y + runner.h > o.y) {
        running = false;
        playTone(160, 0.16);
        stage.showOverlay('Run Ended', `Score: ${score} · Best: ${best}`);
        draw();
        return;
      }
    }
    obstacles = obstacles.filter((o) => o.x + o.w > -20);

    for (let i = coins.length - 1; i >= 0; i--) {
      coins[i].x -= scroll;
      if (Math.hypot(coins[i].x - (runner.x + runner.w / 2), coins[i].y - (runner.y + runner.h / 2)) < 20) {
        coins.splice(i, 1);
        score += 30;
        playTone(680, 0.05);
      }
    }
    coins = coins.filter((c) => c.x > -20);

    if (frame % 6 === 0) score += 1;
    if (score > best) {
      best = score;
      setBest(bestKey, best);
      statEls.best.textContent = String(best);
    }
    statEls.score.textContent = String(score);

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

  stage.canvas.addEventListener('pointerdown', jump);
  document.addEventListener('keydown', (e) => {
    if (e.code === 'Space' || e.key === 'ArrowUp' || e.key === 'w') {
      e.preventDefault();
      jump();
    }
  });

  init();
}

function startRacer(root, cfg) {
  const LANES = cfg.size || 4;
  const W = 380;
  const H = 400;
  const LANE_W = W / LANES;
  const speedMul = cfg.speed || 1;
  const bestKey = `racer_${cfg.variant}`;
  let best = getBest(bestKey);
  let playerLane, traffic, fuel, score, frame, raf, running = false;

  const {statEls} = buildHud(root, {
    title: cfg.title,
    subtitle: `${LANES}-Lane Highway Dash`,
    stats: [
      {key: 'score', label: 'Distance', initial: 0},
      {key: 'best', label: 'Best', initial: best},
    ],
    onRestart: () => start(),
  });

  const stage = createCanvasStage(root, W, H, {
    title: cfg.title,
    subtitle: 'Use Left/Right Arrows, A/D, or click lanes to switch lanes.',
    buttonLabel: 'Start Race',
    onStart: () => start(),
  });
  addHint(root, 'Arrow Left / Right or tap lane to weave through traffic');

  function laneX(lane) {
    return lane * LANE_W + LANE_W / 2;
  }

  function init() {
    playerLane = Math.floor(LANES / 2);
    traffic = [];
    fuel = [];
    score = 0;
    frame = 0;
    statEls.score.textContent = '0';
    draw();
  }

  function draw() {
    const ctx = stage.ctx;
    ctx.fillStyle = '#080D18';
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = '#243047';
    ctx.setLineDash([16, 14]);
    for (let i = 1; i < LANES; i++) {
      ctx.beginPath();
      ctx.moveTo(i * LANE_W, (frame * 6) % 30 - 30);
      ctx.lineTo(i * LANE_W, H);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    ctx.fillStyle = '#10B981';
    for (const f of fuel) {
      ctx.beginPath();
      ctx.arc(laneX(f.lane), f.y, 9, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#EF4444';
    for (const car of traffic) {
      const cx = laneX(car.lane);
      ctx.fillRect(cx - 16, car.y, 32, 46);
    }

    const px = laneX(playerLane);
    ctx.fillStyle = cfg.color;
    ctx.fillRect(px - 16, H - 72, 32, 48);
  }

  function loop() {
    if (!running) return;
    frame++;
    const scroll = (4.2 + Math.min(score / 400, 3.2)) * speedMul;

    if (frame % Math.max(22, Math.round(38 / speedMul)) === 0) {
      const lane = Math.floor(Math.random() * LANES);
      traffic.push({lane, y: -56});
      if (Math.random() > 0.65) {
        const fuelLane = (lane + 1) % LANES;
        fuel.push({lane: fuelLane, y: -40});
      }
    }

    for (const car of traffic) {
      car.y += scroll;
      if (car.lane === playerLane && car.y + 46 > H - 72 && car.y < H - 24) {
        running = false;
        playTone(150, 0.18);
        stage.showOverlay('Crash!', `Distance: ${score} · Best: ${best}`);
        draw();
        return;
      }
    }
    traffic = traffic.filter((c) => c.y < H + 60);

    for (let i = fuel.length - 1; i >= 0; i--) {
      fuel[i].y += scroll;
      if (fuel[i].lane === playerLane && Math.abs(fuel[i].y - (H - 48)) < 28) {
        fuel.splice(i, 1);
        score += 40;
        playTone(620, 0.05);
      }
    }
    fuel = fuel.filter((f) => f.y < H + 40);

    if (frame % 5 === 0) score += 2;
    if (score > best) {
      best = score;
      setBest(bestKey, best);
      statEls.best.textContent = String(best);
    }
    statEls.score.textContent = String(score);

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

  function shift(delta) {
    if (!running) return;
    playerLane = Math.max(0, Math.min(LANES - 1, playerLane + delta));
  }

  stage.canvas.addEventListener('pointerdown', (e) => {
    if (!running) {
      start();
      return;
    }
    const rect = stage.canvas.getBoundingClientRect();
    const lx = ((e.clientX - rect.left) / rect.width) * W;
    playerLane = Math.max(0, Math.min(LANES - 1, Math.floor(lx / LANE_W)));
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') shift(-1);
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') shift(1);
  });

  init();
}

export const actionEngines = {
  shooter: startShooter,
  dodge: startDodge,
  platformer: startPlatformer,
  racer: startRacer,
};
