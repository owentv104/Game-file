import {addHint, buildHud, createCanvasStage, getBest, playTone, setBest} from './dom-helpers.js';

function startFootball(root, cfg) {
  const W = 500;
  const H = 360;
  const difficulty = cfg.speed || 1;
  const isBlitz = cfg.mode === 'blitz';
  const bestKey = `football_${cfg.variant}`;
  let best = getBest(bestKey);

  let homeScore = 0;
  let awayScore = 0;
  let quarter = 1;
  let playsLeft = isBlitz ? 8 : 12;
  let down = 1;
  let toGo = 10;
  let yardLine = 25; // 0..100 (100 = opponent endzone)
  let phase = 'PLAY_CALL'; // 'PLAY_CALL' | 'PASS_AIM' | 'BALL_CARRIER' | 'GAME_OVER'
  let playType = 'pass';
  let qb, receivers, defenders, ball, carrier, raf;
  const keys = {};

  const {statEls} = buildHud(root, {
    title: cfg.title,
    subtitle: 'Retro Gridiron · Click Pass/Run, aim throws, dodge tacklers',
    stats: [
      {key: 'score', label: 'You', initial: 0},
      {key: 'cpu', label: 'Rival', initial: 0},
      {key: 'down', label: 'Down', initial: '1st & 10'},
      {key: 'best', label: 'Best', initial: best},
    ],
    onRestart: () => initGame(),
  });

  const stage = createCanvasStage(root, W, H, {
    title: cfg.title,
    subtitle: 'Call plays, click downfield to throw passes, and sprint with Arrow Keys / WASD.',
    buttonLabel: 'Kickoff',
    onStart: () => initGame(),
  });

  const controlsRow = document.createElement('div');
  controlsRow.style.display = 'flex';
  controlsRow.style.flexWrap = 'wrap';
  controlsRow.style.gap = '8px';
  controlsRow.style.justifyContent = 'center';

  const btnShort = document.createElement('button');
  btnShort.type = 'button';
  btnShort.className = 'btn';
  btnShort.textContent = 'Short Pass';
  btnShort.addEventListener('click', () => startPlay('short'));

  const btnDeep = document.createElement('button');
  btnDeep.type = 'button';
  btnDeep.className = 'btn';
  btnDeep.textContent = 'Deep Bomb';
  btnDeep.addEventListener('click', () => startPlay('deep'));

  const btnRun = document.createElement('button');
  btnRun.type = 'button';
  btnRun.className = 'btn btn-sec';
  btnRun.textContent = 'HB Sweep Run';
  btnRun.addEventListener('click', () => startPlay('run'));

  const btnFg = document.createElement('button');
  btnFg.type = 'button';
  btnFg.className = 'btn btn-sec';
  btnFg.textContent = 'Kick FG (3 pts)';
  btnFg.addEventListener('click', () => kickFieldGoal());

  controlsRow.append(btnShort, btnDeep, btnRun, btnFg);
  root.appendChild(controlsRow);

  const hint = addHint(root, 'Choose a play below to snap the ball');

  function updateHud() {
    statEls.score.textContent = String(homeScore);
    statEls.cpu.textContent = String(awayScore);
    const ord = ['1st', '2nd', '3rd', '4th'][down - 1] || `${down}th`;
    statEls.down.textContent = `${ord} & ${yardLine + toGo >= 100 ? 'Goal' : toGo} (Own ${yardLine})`;
    btnFg.disabled = phase !== 'PLAY_CALL' || yardLine < 55;
    btnShort.disabled = phase !== 'PLAY_CALL';
    btnDeep.disabled = phase !== 'PLAY_CALL';
    btnRun.disabled = phase !== 'PLAY_CALL';
  }

  function initGame() {
    cancelAnimationFrame(raf);
    homeScore = 0;
    awayScore = 0;
    quarter = 1;
    playsLeft = isBlitz ? 8 : 12;
    down = 1;
    toGo = 10;
    yardLine = 25;
    phase = 'PLAY_CALL';
    stage.hideOverlay();
    setupFormation();
    updateHud();
    hint.textContent = `Q${quarter} · Ball on the ${yardLine}-yard line. Pick your play!`;
    draw();
  }

  function setupFormation() {
    const losX = 90;
    qb = {x: losX - 24, y: H / 2, r: 9};
    receivers = [
      {x: losX, y: 80, vx: 2.3, vy: 0.4, r: 8},
      {x: losX, y: H - 80, vx: 2.4, vy: -0.4, r: 8},
    ];
    const defCount = cfg.mode === 'heisman' ? 6 : 5;
    defenders = Array.from({length: defCount}, (_, i) => ({
      x: losX + 75 + (i % 3) * 70,
      y: 64 + i * ((H - 128) / Math.max(1, defCount - 1)),
      speed: (1.55 + (i % 2) * 0.25) * difficulty,
      r: 9,
    }));
    ball = null;
    carrier = null;
  }

  function startPlay(type) {
    if (phase !== 'PLAY_CALL') return;
    playType = type;
    setupFormation();
    playTone(500, 0.05);

    if (type === 'run') {
      carrier = {x: qb.x + 12, y: qb.y, r: 9, speed: 3.1};
      phase = 'BALL_CARRIER';
      hint.textContent = 'Use Arrow Keys / WASD or drag to sprint past tacklers!';
    } else {
      if (type === 'deep') {
        receivers[0].vx = 3.0;
        receivers[1].vx = 3.1;
      }
      phase = 'PASS_AIM';
      hint.textContent = 'Click ahead of a receiver on the field to throw the pass!';
    }
    updateHud();
    loop();
  }

  function kickFieldGoal() {
    if (phase !== 'PLAY_CALL' || yardLine < 55) return;
    const distance = 100 - yardLine + 17;
    const chance = Math.max(0.35, 1.05 - distance * 0.01);
    if (Math.random() <= chance) {
      homeScore += 3;
      playTone(660, 0.14);
      hint.textContent = `Field goal from ${distance} yards is GOOD (+3)!`;
    } else {
      playTone(170, 0.18);
      hint.textContent = `${distance}-yard field goal missed wide.`;
    }
    endPossession(false);
  }

  function throwBall(tx, ty) {
    if (phase !== 'PASS_AIM') return;
    const angle = Math.atan2(ty - qb.y, tx - qb.x);
    ball = {
      x: qb.x,
      y: qb.y,
      vx: Math.cos(angle) * 6.5,
      vy: Math.sin(angle) * 6.5,
      tx,
      ty,
      ticks: 0,
    };
    playTone(580, 0.04);
  }

  function finishPlay(yardsGained, scoredTd, turnover) {
    cancelAnimationFrame(raf);
    playsLeft--;

    if (scoredTd) {
      homeScore += 7;
      playTone(720, 0.18);
      if (homeScore > best) {
        best = homeScore;
        setBest(bestKey, best);
        statEls.best.textContent = String(best);
      }
      hint.textContent = 'TOUCHDOWN (+7)! Rival gets a drive...';
      endPossession(true);
      return;
    }

    if (turnover) {
      playTone(150, 0.18);
      hint.textContent = 'Pass intercepted! Rival takes over.';
      endPossession(false);
      return;
    }

    yardLine = Math.max(5, Math.min(99, yardLine + yardsGained));
    toGo -= yardsGained;

    if (toGo <= 0) {
      down = 1;
      toGo = Math.min(10, 100 - yardLine);
      hint.textContent = `Gain of ${yardsGained} yds — FIRST DOWN!`;
    } else {
      down++;
      if (down > 4) {
        hint.textContent = `Turnover on downs after ${yardsGained} yds.`;
        endPossession(false);
        return;
      }
      hint.textContent = `Gain of ${yardsGained} yds. Pick next play.`;
    }

    if (playsLeft <= 0) {
      finishQuarter();
      return;
    }

    phase = 'PLAY_CALL';
    setupFormation();
    updateHud();
    draw();
  }

  function endPossession(scored) {
    const cpuScoringChance = (scored ? 0.35 : 0.48) * Math.min(1.25, difficulty);
    if (Math.random() < cpuScoringChance) {
      awayScore += Math.random() > 0.35 ? 7 : 3;
    }
    yardLine = 25;
    down = 1;
    toGo = 10;
    if (playsLeft <= 0) {
      finishQuarter();
      return;
    }
    phase = 'PLAY_CALL';
    setupFormation();
    updateHud();
    draw();
  }

  function finishQuarter() {
    if (quarter < 4) {
      quarter++;
      playsLeft = isBlitz ? 8 : 12;
      phase = 'PLAY_CALL';
      setupFormation();
      updateHud();
      hint.textContent = `Quarter ${quarter} underway! Ball on ${yardLine}.`;
      draw();
      return;
    }

    phase = 'GAME_OVER';
    updateHud();
    if (homeScore > best) {
      best = homeScore;
      setBest(bestKey, best);
      statEls.best.textContent = String(best);
    }
    const result = homeScore > awayScore ? 'Victory!' : homeScore === awayScore ? 'Overtime Draw' : 'Rival Wins';
    stage.showOverlay(result, `Final Score: You ${homeScore} – ${awayScore} Rival`, 'Play Rematch');
  }

  function draw() {
    const ctx = stage.ctx;
    ctx.fillStyle = cfg.mode === 'snow' ? '#1E293B' : '#0F5132';
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = '#141C2F';
    ctx.fillRect(W - 42, 0, 42, H);

    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 2;
    for (let x = 90; x < W - 40; x += 65) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }

    ctx.strokeStyle = '#F59E0B';
    ctx.beginPath();
    ctx.moveTo(90, 0);
    ctx.lineTo(90, H);
    ctx.stroke();

    if (phase === 'PASS_AIM' || phase === 'PLAY_CALL') {
      ctx.fillStyle = '#F1F5F9';
      ctx.beginPath();
      ctx.arc(qb.x, qb.y, qb.r, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = cfg.color;
      for (const rec of receivers) {
        ctx.beginPath();
        ctx.arc(rec.x, rec.y, rec.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (carrier) {
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.arc(carrier.x, carrier.y, carrier.r + 2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#EF4444';
    for (const def of defenders) {
      ctx.fillRect(def.x - def.r, def.y - def.r, def.r * 2, def.r * 2);
    }

    if (ball) {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.ellipse(ball.x, ball.y, 7, 4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function loop() {
    if (phase !== 'PASS_AIM' && phase !== 'BALL_CARRIER') return;

    if (phase === 'PASS_AIM') {
      receivers[0].x = Math.min(W - 18, receivers[0].x + receivers[0].vx);
      receivers[0].y = Math.max(24, Math.min(H - 24, receivers[0].y + receivers[0].vy));
      receivers[1].x = Math.min(W - 18, receivers[1].x + receivers[1].vx);
      receivers[1].y = Math.max(24, Math.min(H - 24, receivers[1].y + receivers[1].vy));

      for (const def of defenders) {
        const target = Math.hypot(def.x - receivers[0].x, def.y - receivers[0].y) < Math.hypot(def.x - receivers[1].x, def.y - receivers[1].y)
          ? receivers[0]
          : receivers[1];
        const a = Math.atan2(target.y - def.y, target.x - def.x);
        def.x += Math.cos(a) * def.speed * 0.72;
        def.y += Math.sin(a) * def.speed * 0.72;
      }

      if (ball) {
        ball.x += ball.vx;
        ball.y += ball.vy;
        ball.ticks++;

        for (const rec of receivers) {
          if (Math.hypot(ball.x - rec.x, ball.y - rec.y) < 18) {
            ball = null;
            carrier = {x: rec.x, y: rec.y, r: 9, speed: 3.1};
            phase = 'BALL_CARRIER';
            playTone(620, 0.06);
            hint.textContent = 'CAUGHT! Sprint for the end zone with Arrow Keys / WASD!';
            break;
          }
        }

        if (ball) {
          for (const def of defenders) {
            if (Math.hypot(ball.x - def.x, ball.y - def.y) < 13 && ball.ticks > 8) {
              finishPlay(0, false, true);
              return;
            }
          }
        }

        if (ball && (ball.x < 0 || ball.x > W || ball.y < 0 || ball.y > H || ball.ticks > 55)) {
          finishPlay(0, false, false);
          return;
        }
      }
    } else if (phase === 'BALL_CARRIER' && carrier) {
      if (keys.ArrowRight || keys.d || keys.D) carrier.x += carrier.speed;
      if (keys.ArrowLeft || keys.a || keys.A) carrier.x -= carrier.speed * 0.8;
      if (keys.ArrowUp || keys.w || keys.W) carrier.y -= carrier.speed;
      if (keys.ArrowDown || keys.s || keys.S) carrier.y += carrier.speed;
      carrier.x = Math.max(12, Math.min(W - 10, carrier.x));
      carrier.y = Math.max(14, Math.min(H - 14, carrier.y));

      for (const def of defenders) {
        const a = Math.atan2(carrier.y - def.y, carrier.x - def.x);
        def.x += Math.cos(a) * def.speed;
        def.y += Math.sin(a) * def.speed;
        if (Math.hypot(carrier.x - def.x, carrier.y - def.y) < carrier.r + def.r) {
          const gained = Math.max(0, Math.round((carrier.x - 90) / 8));
          finishPlay(gained, false, false);
          return;
        }
      }

      if (carrier.x >= W - 42) {
        finishPlay(100 - yardLine, true, false);
        return;
      }
    }

    draw();
    raf = requestAnimationFrame(loop);
  }

  stage.canvas.addEventListener('pointerdown', (e) => {
    const rect = stage.canvas.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * W;
    const py = ((e.clientY - rect.top) / rect.height) * H;
    if (phase === 'PASS_AIM' && !ball) {
      throwBall(px, py);
    }
  });

  stage.canvas.addEventListener('pointermove', (e) => {
    if (phase !== 'BALL_CARRIER' || !carrier || e.buttons === 0) return;
    const rect = stage.canvas.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * W;
    const py = ((e.clientY - rect.top) / rect.height) * H;
    const a = Math.atan2(py - carrier.y, px - carrier.x);
    carrier.x += Math.cos(a) * carrier.speed;
    carrier.y += Math.sin(a) * carrier.speed;
  });

  document.addEventListener('keydown', (e) => {
    keys[e.key] = true;
    if (phase === 'PASS_AIM' && !ball && e.code === 'Space') {
      e.preventDefault();
      throwBall(receivers[0].x + 28, receivers[0].y);
    }
  });
  document.addEventListener('keyup', (e) => {
    keys[e.key] = false;
  });

  setupFormation();
  updateHud();
  draw();
}

export const footballEngines = {
  football: startFootball,
};
