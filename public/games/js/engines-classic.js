import {addHint, buildHud, createCanvasStage, getBest, playTone, setBest} from './dom-helpers.js';

function startTetris(root, cfg) {
  const COLS = 10;
  const ROWS = 20;
  const BLOCK = 20;
  const W = COLS * BLOCK;
  const H = ROWS * BLOCK;
  const speedMul = cfg.speed || 1;
  const bestKey = `tetris_${cfg.variant}`;
  let best = getBest(bestKey);

  const SHAPES = [
    [[1, 1, 1, 1]],
    [[1, 1], [1, 1]],
    [[0, 1, 0], [1, 1, 1]],
    [[1, 0, 0], [1, 1, 1]],
    [[0, 0, 1], [1, 1, 1]],
    [[0, 1, 1], [1, 1, 0]],
    [[1, 1, 0], [0, 1, 1]],
  ];
  const COLORS = ['#38BDF8', '#F59E0B', '#A855F7', '#EA580C', '#3B82F6', '#10B981', '#EF4444'];

  let board, piece, score, lines, timer, running = false;

  const {statEls} = buildHud(root, {
    title: cfg.title,
    subtitle: 'Stack blocks and clear full rows',
    stats: [
      {key: 'score', label: 'Score', initial: 0},
      {key: 'lines', label: 'Lines', initial: 0},
      {key: 'best', label: 'Best', initial: best},
    ],
    onRestart: () => start(),
  });

  const stage = createCanvasStage(root, W, H, {
    title: cfg.title,
    subtitle: 'Arrows/WASD to move & rotate · Space to hard drop.',
    buttonLabel: 'Start Stack',
    onStart: () => start(),
  });
  stage.canvas.style.maxWidth = '280px';
  stage.canvas.style.margin = '0 auto';
  addHint(root, 'Left/Right move · Up rotate · Down soft drop · Space hard drop');

  function newPiece() {
    const idx = Math.floor(Math.random() * SHAPES.length);
    const shape = SHAPES[idx].map((r) => [...r]);
    piece = {shape, color: COLORS[idx], x: Math.floor(COLS / 2 - shape[0].length / 2), y: 0};
    if (collides(piece.x, piece.y, piece.shape)) {
      running = false;
      clearInterval(timer);
      playTone(160, 0.18);
      stage.showOverlay('Stack Topped Out', `Score: ${score} · Lines: ${lines}`);
    }
  }

  function collides(px, py, shape) {
    for (let r = 0; r < shape.length; r++) {
      for (let c = 0; c < shape[r].length; c++) {
        if (!shape[r][c]) continue;
        const nx = px + c;
        const ny = py + r;
        if (nx < 0 || nx >= COLS || ny >= ROWS) return true;
        if (ny >= 0 && board[ny][nx]) return true;
      }
    }
    return false;
  }

  function merge() {
    piece.shape.forEach((row, r) => {
      row.forEach((val, c) => {
        if (val && piece.y + r >= 0) {
          board[piece.y + r][piece.x + c] = piece.color;
        }
      });
    });

    let cleared = 0;
    for (let r = ROWS - 1; r >= 0; r--) {
      if (board[r].every(Boolean)) {
        board.splice(r, 1);
        board.unshift(Array(COLS).fill(null));
        cleared++;
        r++;
      }
    }
    if (cleared > 0) {
      lines += cleared;
      score += [0, 100, 300, 500, 800][cleared] || cleared * 200;
      if (score > best) {
        best = score;
        setBest(bestKey, best);
        statEls.best.textContent = String(best);
      }
      statEls.score.textContent = String(score);
      statEls.lines.textContent = String(lines);
      playTone(600, 0.08);
    }
    newPiece();
  }

  function rotate() {
    const rotated = piece.shape[0].map((_, c) => piece.shape.map((row) => row[c]).reverse());
    if (!collides(piece.x, piece.y, rotated)) {
      piece.shape = rotated;
    }
  }

  function drop() {
    if (!running) return;
    if (!collides(piece.x, piece.y + 1, piece.shape)) {
      piece.y++;
    } else {
      merge();
    }
    draw();
  }

  function draw() {
    const ctx = stage.ctx;
    ctx.fillStyle = '#080D18';
    ctx.fillRect(0, 0, W, H);

    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (board[r][c]) {
          ctx.fillStyle = board[r][c];
          ctx.fillRect(c * BLOCK + 1, r * BLOCK + 1, BLOCK - 2, BLOCK - 2);
        }
      }
    }
    if (piece) {
      ctx.fillStyle = piece.color;
      piece.shape.forEach((row, r) => {
        row.forEach((val, c) => {
          if (val) {
            ctx.fillRect((piece.x + c) * BLOCK + 1, (piece.y + r) * BLOCK + 1, BLOCK - 2, BLOCK - 2);
          }
        });
      });
    }
  }

  function start() {
    clearInterval(timer);
    board = Array.from({length: ROWS}, () => Array(COLS).fill(null));
    score = 0;
    lines = 0;
    statEls.score.textContent = '0';
    statEls.lines.textContent = '0';
    running = true;
    stage.hideOverlay();
    newPiece();
    draw();
    timer = setInterval(drop, Math.max(140, Math.round(460 / speedMul)));
  }

  document.addEventListener('keydown', (e) => {
    if (!running) return;
    if (e.key === 'ArrowLeft' || e.key === 'a') {
      if (!collides(piece.x - 1, piece.y, piece.shape)) piece.x--;
    } else if (e.key === 'ArrowRight' || e.key === 'd') {
      if (!collides(piece.x + 1, piece.y, piece.shape)) piece.x++;
    } else if (e.key === 'ArrowDown' || e.key === 's') {
      drop();
    } else if (e.key === 'ArrowUp' || e.key === 'w') {
      rotate();
    } else if (e.code === 'Space') {
      e.preventDefault();
      while (!collides(piece.x, piece.y + 1, piece.shape)) piece.y++;
      merge();
    }
    draw();
  });

  board = Array.from({length: ROWS}, () => Array(COLS).fill(null));
  draw();
}

function startTicTacToe(root, cfg) {
  const N = cfg.size || 3;
  const winLen = N === 3 ? 3 : 4;
  const twoPlayer = cfg.mode === 'two-player';
  let board, turn, over, xWins = 0, oWins = 0;

  const {statEls} = buildHud(root, {
    title: cfg.title,
    subtitle: `${N}×${N} Grid · Connect ${winLen}`,
    stats: [
      {key: 'x', label: 'X', initial: 0},
      {key: 'o', label: twoPlayer ? 'O' : 'CPU', initial: 0},
    ],
    onRestart: () => init(),
  });

  const stage = document.createElement('div');
  stage.className = 'stage-box';
  const gridEl = document.createElement('div');
  gridEl.className = 'board-grid';
  gridEl.style.gridTemplateColumns = `repeat(${N}, 1fr)`;
  stage.appendChild(gridEl);
  root.appendChild(stage);
  const hint = addHint(root, twoPlayer ? 'Player X turn' : 'Click any square to place X');

  function checkWinner(b) {
    const dirs = [[0, 1], [1, 0], [1, 1], [1, -1]];
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        const mark = b[r * N + c];
        if (!mark) continue;
        for (const [dr, dc] of dirs) {
          let ok = true;
          for (let k = 1; k < winLen; k++) {
            const nr = r + dr * k;
            const nc = c + dc * k;
            if (nr < 0 || nr >= N || nc < 0 || nc >= N || b[nr * N + nc] !== mark) {
              ok = false;
              break;
            }
          }
          if (ok) return mark;
        }
      }
    }
    return b.every(Boolean) ? 'DRAW' : null;
  }

  function cpuMove() {
    const empty = board.map((v, i) => (v ? -1 : i)).filter((i) => i >= 0);
    if (!empty.length) return;

    for (const idx of empty) {
      board[idx] = 'O';
      if (checkWinner(board) === 'O') return;
      board[idx] = '';
    }
    for (const idx of empty) {
      board[idx] = 'X';
      if (checkWinner(board) === 'X') {
        board[idx] = 'O';
        return;
      }
      board[idx] = '';
    }
    const pick = empty[Math.floor(Math.random() * empty.length)];
    board[pick] = 'O';
  }

  function handleMove(idx) {
    if (over || board[idx]) return;
    board[idx] = turn;
    playTone(turn === 'X' ? 500 : 380, 0.04);
    let res = checkWinner(board);

    if (!res && !twoPlayer) {
      cpuMove();
      res = checkWinner(board);
    } else if (!res) {
      turn = turn === 'X' ? 'O' : 'X';
      hint.textContent = `Player ${turn} turn`;
    }

    if (res) {
      over = true;
      if (res === 'X') {
        xWins++;
        statEls.x.textContent = String(xWins);
        hint.textContent = 'X wins the round!';
      } else if (res === 'O') {
        oWins++;
        statEls.o.textContent = String(oWins);
        hint.textContent = twoPlayer ? 'O wins the round!' : 'CPU wins the round!';
      } else {
        hint.textContent = 'Draw round!';
      }
    }
    render();
  }

  function render() {
    gridEl.innerHTML = '';
    board.forEach((val, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tile-btn';
      btn.style.fontSize = N >= 5 ? '20px' : '28px';
      btn.style.color = val === 'X' ? '#F59E0B' : val === 'O' ? '#38BDF8' : '#F1F5F9';
      btn.textContent = val;
      btn.addEventListener('click', () => handleMove(idx));
      gridEl.appendChild(btn);
    });
  }

  function init() {
    board = Array(N * N).fill('');
    turn = 'X';
    over = false;
    hint.textContent = twoPlayer ? 'Player X turn' : 'Click any square to place X';
    render();
  }

  init();
}

function startSimon(root, cfg) {
  const count = cfg.size || 4;
  const cols = count === 6 ? 3 : 2;
  const speedMs = Math.max(220, Math.round(520 / (cfg.speed || 1)));
  const PAD_COLORS = ['#10B981', '#EF4444', '#F59E0B', '#38BDF8', '#A855F7', '#EC4899'];
  const FREQS = [330, 392, 440, 523, 587, 659];
  const bestKey = `simon_${cfg.variant}`;
  let best = getBest(bestKey);
  let sequence = [], step = 0, locked = true, buttons = [];

  const {statEls} = buildHud(root, {
    title: cfg.title,
    subtitle: 'Repeat the illuminated tone sequence',
    stats: [
      {key: 'round', label: 'Round', initial: 0},
      {key: 'best', label: 'Best', initial: best},
    ],
    onRestart: () => start(),
  });

  const stage = document.createElement('div');
  stage.className = 'stage-box';
  const gridEl = document.createElement('div');
  gridEl.className = 'board-grid';
  gridEl.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;
  stage.appendChild(gridEl);
  root.appendChild(stage);
  const hint = addHint(root, 'Press Restart or click pads after the sequence plays');

  function flash(idx) {
    const btn = buttons[idx];
    if (!btn) return;
    btn.style.opacity = '1';
    btn.style.transform = 'scale(0.97)';
    playTone(FREQS[idx], 0.14);
    setTimeout(() => {
      btn.style.opacity = '0.55';
      btn.style.transform = 'scale(1)';
    }, Math.round(speedMs * 0.65));
  }

  function playSequence() {
    locked = true;
    hint.textContent = 'Watch the sequence...';
    sequence.forEach((padIdx, i) => {
      setTimeout(() => {
        flash(padIdx);
        if (i === sequence.length - 1) {
          setTimeout(() => {
            locked = false;
            hint.textContent = 'Your turn!';
          }, speedMs * 0.7);
        }
      }, (i + 1) * speedMs);
    });
  }

  function nextRound() {
    sequence.push(Math.floor(Math.random() * count));
    step = 0;
    statEls.round.textContent = String(sequence.length);
    if (sequence.length > best) {
      best = sequence.length;
      setBest(bestKey, best);
      statEls.best.textContent = String(best);
    }
    playSequence();
  }

  function handlePad(idx) {
    if (locked) return;
    flash(idx);
    if (sequence[step] === idx) {
      step++;
      if (step === sequence.length) {
        locked = true;
        setTimeout(nextRound, 450);
      }
    } else {
      locked = true;
      playTone(150, 0.24);
      hint.textContent = `Wrong pad on round ${sequence.length}. Press Restart to play again.`;
    }
  }

  function start() {
    sequence = [];
    nextRound();
  }

  for (let i = 0; i < count; i++) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tile-btn';
    btn.style.background = PAD_COLORS[i];
    btn.style.opacity = '0.55';
    btn.style.minHeight = '96px';
    btn.addEventListener('click', () => handlePad(i));
    gridEl.appendChild(btn);
    buttons.push(btn);
  }

  start();
}

function startWhack(root, cfg) {
  const N = cfg.size || 3;
  const totalTime = cfg.target || 30;
  const intervalMs = Math.max(360, Math.round(780 / (cfg.speed || 1)));
  const bestKey = `whack_${cfg.variant}`;
  let best = getBest(bestKey);
  let activeIdx = -1, isDecoy = false, score = 0, timeLeft = totalTime, popTimer, secTimer, running = false;
  const cells = [];

  const {statEls} = buildHud(root, {
    title: cfg.title,
    subtitle: cfg.mode === 'decoy' ? 'Hit amber targets · Skip red decoys' : 'Strike targets as fast as you can',
    stats: [
      {key: 'score', label: 'Score', initial: 0},
      {key: 'time', label: 'Time', initial: totalTime},
      {key: 'best', label: 'Best', initial: best},
    ],
    onRestart: () => start(),
  });

  const stage = document.createElement('div');
  stage.className = 'stage-box';
  const gridEl = document.createElement('div');
  gridEl.className = 'board-grid';
  gridEl.style.gridTemplateColumns = `repeat(${N}, 1fr)`;
  stage.appendChild(gridEl);
  root.appendChild(stage);
  const hint = addHint(root, 'Click highlighted pads before they vanish');

  for (let i = 0; i < N * N; i++) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tile-btn';
    btn.style.fontSize = '20px';
    btn.addEventListener('click', () => {
      if (!running || i !== activeIdx) return;
      if (isDecoy) {
        score = Math.max(0, score - 15);
        playTone(170, 0.12);
      } else {
        score += 10;
        playTone(620, 0.04);
      }
      activeIdx = -1;
      statEls.score.textContent = String(score);
      if (score > best) {
        best = score;
        setBest(bestKey, best);
        statEls.best.textContent = String(best);
      }
      renderCells();
    });
    gridEl.appendChild(btn);
    cells.push(btn);
  }

  function renderCells() {
    cells.forEach((btn, idx) => {
      if (idx === activeIdx) {
        btn.style.background = isDecoy ? '#991B1B' : cfg.color;
        btn.style.color = isDecoy ? '#FFFFFF' : '#0B111E';
        btn.textContent = isDecoy ? '✕' : '●';
      } else {
        btn.style.background = '#1E293B';
        btn.textContent = '';
      }
    });
  }

  function start() {
    clearInterval(popTimer);
    clearInterval(secTimer);
    score = 0;
    timeLeft = totalTime;
    activeIdx = -1;
    running = true;
    statEls.score.textContent = '0';
    statEls.time.textContent = String(totalTime);
    hint.textContent = cfg.mode === 'decoy' ? 'Hit targets, avoid red X decoys!' : 'Strike targets fast!';

    popTimer = setInterval(() => {
      activeIdx = Math.floor(Math.random() * cells.length);
      isDecoy = cfg.mode === 'decoy' && Math.random() < 0.25;
      renderCells();
    }, intervalMs);

    secTimer = setInterval(() => {
      timeLeft--;
      statEls.time.textContent = String(timeLeft);
      if (timeLeft <= 0) {
        running = false;
        clearInterval(popTimer);
        clearInterval(secTimer);
        activeIdx = -1;
        renderCells();
        hint.textContent = `Time up! Final score: ${score}`;
      }
    }, 1000);
  }

  start();
}

export const classicEngines = {
  tetris: startTetris,
  tictactoe: startTicTacToe,
  simon: startSimon,
  whack: startWhack,
};
