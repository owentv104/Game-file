import {addHint, buildHud, getBest, playTone, setBest} from './dom-helpers.js';

const TILE_PALETTE = {
  0: ['#1E293B', '#1E293B'],
  2: ['#334155', '#F1F5F9'],
  4: ['#475569', '#F8FAFC'],
  8: ['#D97706', '#0B111E'],
  16: ['#EA580C', '#FFF7ED'],
  32: ['#DC2626', '#FEF2F2'],
  64: ['#B91C1C', '#FFFFFF'],
  128: ['#F59E0B', '#0B111E'],
  256: ['#FBBF24', '#0B111E'],
  512: ['#10B981', '#0B111E'],
  1024: ['#0EA5E9', '#0B111E'],
  2048: ['#FDE047', '#0B111E'],
  4096: ['#A855F7', '#FFFFFF'],
};

function start2048(root, cfg) {
  const N = cfg.size || 4;
  const targetTile = cfg.target || 2048;
  const bestKey = `2048_${cfg.variant}`;
  let best = getBest(bestKey);
  let board, score, wonOnce;

  const {statEls} = buildHud(root, {
    title: cfg.title,
    subtitle: `${N}×${N} Grid · Goal: ${targetTile}`,
    stats: [
      {key: 'score', label: 'Score', initial: 0},
      {key: 'best', label: 'Best', initial: best},
    ],
    onRestart: () => init(),
  });

  const stage = document.createElement('div');
  stage.className = 'stage-box';
  const gridEl = document.createElement('div');
  gridEl.className = 'board-grid';
  gridEl.style.gridTemplateColumns = `repeat(${N}, 1fr)`;

  const overlay = document.createElement('div');
  overlay.className = 'stage-overlay hidden';
  const ovTitle = document.createElement('h2');
  const ovSub = document.createElement('p');
  const playAgain = document.createElement('button');
  playAgain.type = 'button';
  playAgain.className = 'btn';
  playAgain.textContent = 'Play Again';
  playAgain.addEventListener('click', () => init());
  overlay.append(ovTitle, ovSub, playAgain);

  stage.append(gridEl, overlay);
  root.appendChild(stage);
  addHint(root, 'Arrow Keys, WASD, or swipe to merge matching tiles');

  function spawn() {
    const empty = [];
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        if (board[r][c] === 0) empty.push([r, c]);
      }
    }
    if (!empty.length) return;
    const [r, c] = empty[Math.floor(Math.random() * empty.length)];
    board[r][c] = Math.random() < 0.85 ? 2 : 4;
  }

  function render() {
    gridEl.innerHTML = '';
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        const val = board[r][c];
        const cell = document.createElement('div');
        cell.className = 'tile-btn';
        const [bg, fg] = TILE_PALETTE[val] || ['#F59E0B', '#0B111E'];
        cell.style.background = bg;
        cell.style.color = fg;
        cell.style.fontSize = N >= 5 ? '18px' : val >= 1024 ? '20px' : '24px';
        cell.textContent = val ? String(val) : '';
        gridEl.appendChild(cell);
      }
    }
    statEls.score.textContent = String(score);
    if (score > best) {
      best = score;
      setBest(bestKey, best);
      statEls.best.textContent = String(best);
    }
  }

  function slideLine(row) {
    const nums = row.filter((v) => v !== 0);
    const out = [];
    let gained = 0;
    for (let i = 0; i < nums.length; i++) {
      if (nums[i] === nums[i + 1]) {
        const merged = nums[i] * 2;
        out.push(merged);
        gained += merged;
        i++;
      } else {
        out.push(nums[i]);
      }
    }
    while (out.length < N) out.push(0);
    return {out, gained};
  }

  function canMove() {
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        if (board[r][c] === 0) return true;
        if (r < N - 1 && board[r][c] === board[r + 1][c]) return true;
        if (c < N - 1 && board[r][c] === board[r][c + 1]) return true;
      }
    }
    return false;
  }

  function move(dir) {
    if (!overlay.classList.contains('hidden')) return;
    const prev = JSON.stringify(board);

    if (dir === 'left' || dir === 'right') {
      for (let r = 0; r < N; r++) {
        const line = dir === 'right' ? [...board[r]].reverse() : [...board[r]];
        const {out, gained} = slideLine(line);
        score += gained;
        board[r] = dir === 'right' ? out.reverse() : out;
      }
    } else {
      for (let c = 0; c < N; c++) {
        const col = board.map((row) => row[c]);
        const line = dir === 'down' ? col.reverse() : col;
        const {out, gained} = slideLine(line);
        score += gained;
        const finalCol = dir === 'down' ? out.reverse() : out;
        for (let r = 0; r < N; r++) board[r][c] = finalCol[r];
      }
    }

    if (JSON.stringify(board) !== prev) {
      playTone(420, 0.03);
      spawn();
      if (cfg.mode === 'double-spawn') spawn();
      render();
      if (!wonOnce && board.some((row) => row.includes(targetTile))) {
        wonOnce = true;
        ovTitle.textContent = `Reached ${targetTile}!`;
        ovSub.textContent = `Score: ${score}`;
        overlay.classList.remove('hidden');
      } else if (!canMove()) {
        ovTitle.textContent = 'No Moves Left';
        ovSub.textContent = `Final Score: ${score}`;
        overlay.classList.remove('hidden');
      }
    }
  }

  function init() {
    board = Array.from({length: N}, () => Array(N).fill(0));
    score = 0;
    wonOnce = false;
    overlay.classList.add('hidden');
    spawn();
    spawn();
    render();
  }

  document.addEventListener('keydown', (e) => {
    const map = {
      ArrowLeft: 'left', a: 'left', A: 'left',
      ArrowRight: 'right', d: 'right', D: 'right',
      ArrowUp: 'up', w: 'up', W: 'up',
      ArrowDown: 'down', s: 'down', S: 'down',
    };
    if (map[e.key]) {
      e.preventDefault();
      move(map[e.key]);
    }
  });

  let sx = 0;
  let sy = 0;
  stage.addEventListener('pointerdown', (e) => {
    sx = e.clientX;
    sy = e.clientY;
  });
  stage.addEventListener('pointerup', (e) => {
    const dx = e.clientX - sx;
    const dy = e.clientY - sy;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 22) return;
    if (Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? 'right' : 'left');
    else move(dy > 0 ? 'down' : 'up');
  });

  init();
}

function startMinesweeper(root, cfg) {
  const N = cfg.size || 9;
  const MINES = cfg.target || 10;
  const NUM_COLORS = ['', '#38BDF8', '#10B981', '#F87171', '#A78BFA', '#F59E0B', '#2DD4BF', '#E2E8F0', '#94A3B8'];
  let grid, revealedCount, flagsUsed, gameOver, firstClick, flagMode = false, seconds = 0, timer = null;

  const {statEls} = buildHud(root, {
    title: cfg.title,
    subtitle: `${N}×${N} Grid · ${MINES} Mines`,
    stats: [
      {key: 'mines', label: 'Mines', initial: MINES},
      {key: 'time', label: 'Time', initial: 0},
    ],
    extraButton: {
      label: 'Flag: Off',
      onClick: (btn) => {
        flagMode = !flagMode;
        btn.classList.toggle('active', flagMode);
        btn.textContent = flagMode ? 'Flag: On' : 'Flag: Off';
      },
    },
    onRestart: () => init(),
  });

  const stage = document.createElement('div');
  stage.className = 'stage-box';
  const boardEl = document.createElement('div');
  boardEl.className = 'board-grid';
  boardEl.style.gap = N >= 11 ? '3px' : '5px';
  boardEl.style.gridTemplateColumns = `repeat(${N}, 1fr)`;
  stage.appendChild(boardEl);
  root.appendChild(stage);
  const hint = addHint(root, 'Left-click to reveal · Right-click to flag');

  function placeMines(sr, sc) {
    let placed = 0;
    while (placed < MINES) {
      const r = Math.floor(Math.random() * N);
      const c = Math.floor(Math.random() * N);
      if ((r === sr && c === sc) || grid[r][c].mine) continue;
      grid[r][c].mine = true;
      placed++;
    }
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        if (grid[r][c].mine) continue;
        let count = 0;
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            const nr = r + dr;
            const nc = c + dc;
            if (nr >= 0 && nr < N && nc >= 0 && nc < N && grid[nr][nc].mine) count++;
          }
        }
        grid[r][c].adj = count;
      }
    }
    timer = setInterval(() => {
      seconds++;
      statEls.time.textContent = String(seconds);
    }, 1000);
  }

  function reveal(r, c) {
    if (gameOver) return;
    const cell = grid[r][c];
    if (cell.revealed || cell.flagged) return;

    if (firstClick) {
      firstClick = false;
      placeMines(r, c);
    }

    cell.revealed = true;
    revealedCount++;

    if (cell.mine) {
      gameOver = true;
      clearInterval(timer);
      playTone(150, 0.2);
      for (let rr = 0; rr < N; rr++) {
        for (let cc = 0; cc < N; cc++) {
          if (grid[rr][cc].mine) grid[rr][cc].revealed = true;
        }
      }
      hint.textContent = 'Mine detonated — press Restart to try again.';
      render();
      return;
    }

    if (cell.adj === 0) {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr >= 0 && nr < N && nc >= 0 && nc < N) reveal(nr, nc);
        }
      }
    }

    if (revealedCount === N * N - MINES) {
      gameOver = true;
      clearInterval(timer);
      playTone(620, 0.14);
      hint.textContent = `Board cleared in ${seconds}s!`;
    }
    render();
  }

  function toggleFlag(r, c) {
    if (gameOver || grid[r][c].revealed) return;
    grid[r][c].flagged = !grid[r][c].flagged;
    flagsUsed += grid[r][c].flagged ? 1 : -1;
    statEls.mines.textContent = String(MINES - flagsUsed);
    render();
  }

  function render() {
    boardEl.innerHTML = '';
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        const cell = grid[r][c];
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'tile-btn';
        btn.style.fontSize = N >= 11 ? '12px' : '15px';
        if (cell.revealed) {
          btn.style.background = cell.mine ? '#991B1B' : '#0B111E';
          if (cell.mine) {
            btn.textContent = '*';
          } else if (cell.adj > 0) {
            btn.style.color = NUM_COLORS[cell.adj];
            btn.textContent = String(cell.adj);
          }
        } else if (cell.flagged) {
          btn.style.color = '#F59E0B';
          btn.textContent = 'F';
        }
        btn.addEventListener('click', () => (flagMode ? toggleFlag(r, c) : reveal(r, c)));
        btn.addEventListener('contextmenu', (e) => {
          e.preventDefault();
          toggleFlag(r, c);
        });
        boardEl.appendChild(btn);
      }
    }
  }

  function init() {
    clearInterval(timer);
    seconds = 0;
    revealedCount = 0;
    flagsUsed = 0;
    gameOver = false;
    firstClick = true;
    statEls.time.textContent = '0';
    statEls.mines.textContent = String(MINES);
    hint.textContent = 'Left-click to reveal · Right-click to flag';
    grid = Array.from({length: N}, () =>
      Array.from({length: N}, () => ({mine: false, revealed: false, flagged: false, adj: 0})),
    );
    render();
  }

  init();
}

function startMemory(root, cfg) {
  const totalCards = cfg.size || 16;
  const cols = totalCards === 24 ? 6 : 4;
  const pairsTotal = totalCards / 2;
  const SYMBOL_BANK = ['◆', '▲', '●', '■', '★', '✦', '⬡', '✚', '❖', '⬢', '◈', '◉'];
  let cards, flipped, moves, matched, locked;

  const {statEls} = buildHud(root, {
    title: cfg.title,
    subtitle: `Match all ${pairsTotal} pairs`,
    stats: [
      {key: 'moves', label: 'Moves', initial: 0},
      {key: 'pairs', label: 'Pairs', initial: `0/${pairsTotal}`},
    ],
    onRestart: () => init(),
  });

  const stage = document.createElement('div');
  stage.className = 'stage-box';
  const gridEl = document.createElement('div');
  gridEl.className = 'board-grid';
  gridEl.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;
  stage.appendChild(gridEl);
  root.appendChild(stage);
  const hint = addHint(root, `Flip cards to pair all ${pairsTotal} symbols`);

  function render() {
    gridEl.innerHTML = '';
    for (const card of cards) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tile-btn';
      btn.style.fontSize = cols === 6 ? '20px' : '26px';
      if (card.matched) {
        btn.style.background = '#064E3B';
        btn.style.borderColor = '#10B981';
        btn.style.color = '#34D399';
      } else if (card.open) {
        btn.style.background = '#0F172A';
        btn.style.borderColor = cfg.color;
      }
      btn.textContent = card.open || card.matched ? card.sym : '';
      btn.addEventListener('click', () => flip(card));
      gridEl.appendChild(btn);
    }
  }

  function flip(card) {
    if (locked || card.open || card.matched) return;
    card.open = true;
    flipped.push(card);
    playTone(440, 0.03);
    render();

    if (flipped.length === 2) {
      moves++;
      statEls.moves.textContent = String(moves);
      const [a, b] = flipped;
      if (a.sym === b.sym) {
        a.matched = true;
        b.matched = true;
        matched++;
        flipped = [];
        statEls.pairs.textContent = `${matched}/${pairsTotal}`;
        playTone(620, 0.08);
        if (matched === pairsTotal) {
          hint.textContent = `Completed in ${moves} moves!`;
        }
        render();
      } else {
        locked = true;
        setTimeout(() => {
          a.open = false;
          b.open = false;
          flipped = [];
          locked = false;
          render();
        }, 500);
      }
    }
  }

  function init() {
    const syms = SYMBOL_BANK.slice(0, pairsTotal);
    const deck = [...syms, ...syms].sort(() => Math.random() - 0.5);
    cards = deck.map((sym, id) => ({id, sym, open: false, matched: false}));
    flipped = [];
    moves = 0;
    matched = 0;
    locked = false;
    statEls.moves.textContent = '0';
    statEls.pairs.textContent = `0/${pairsTotal}`;
    hint.textContent = `Flip cards to pair all ${pairsTotal} symbols`;
    render();
  }

  init();
}

function startSliding(root, cfg) {
  const N = cfg.size || 4;
  let tiles, moves, won;

  const {statEls} = buildHud(root, {
    title: cfg.title,
    subtitle: `${N}×${N} Sliding Number Puzzle`,
    stats: [{key: 'moves', label: 'Moves', initial: 0}],
    onRestart: () => init(),
  });

  const stage = document.createElement('div');
  stage.className = 'stage-box';
  const gridEl = document.createElement('div');
  gridEl.className = 'board-grid';
  gridEl.style.gridTemplateColumns = `repeat(${N}, 1fr)`;
  stage.appendChild(gridEl);
  root.appendChild(stage);
  const hint = addHint(root, 'Click any tile adjacent to the empty slot to slide it');

  function isSolved() {
    for (let i = 0; i < N * N - 1; i++) {
      if (tiles[i] !== i + 1) return false;
    }
    return tiles[N * N - 1] === 0;
  }

  function shuffleSolvable() {
    tiles = Array.from({length: N * N - 1}, (_, i) => i + 1);
    tiles.push(0);
    let emptyIdx = N * N - 1;
    const steps = N * N * 18;
    for (let s = 0; s < steps; s++) {
      const r = Math.floor(emptyIdx / N);
      const c = emptyIdx % N;
      const neighbors = [];
      if (r > 0) neighbors.push(emptyIdx - N);
      if (r < N - 1) neighbors.push(emptyIdx + N);
      if (c > 0) neighbors.push(emptyIdx - 1);
      if (c < N - 1) neighbors.push(emptyIdx + 1);
      const pick = neighbors[Math.floor(Math.random() * neighbors.length)];
      [tiles[emptyIdx], tiles[pick]] = [tiles[pick], tiles[emptyIdx]];
      emptyIdx = pick;
    }
  }

  function moveTile(idx) {
    if (won) return;
    const emptyIdx = tiles.indexOf(0);
    const r1 = Math.floor(idx / N);
    const c1 = idx % N;
    const r2 = Math.floor(emptyIdx / N);
    const c2 = emptyIdx % N;
    if (Math.abs(r1 - r2) + Math.abs(c1 - c2) !== 1) return;

    [tiles[idx], tiles[emptyIdx]] = [tiles[emptyIdx], tiles[idx]];
    moves++;
    statEls.moves.textContent = String(moves);
    playTone(460, 0.03);
    if (isSolved()) {
      won = true;
      playTone(680, 0.14);
      hint.textContent = `Solved in ${moves} moves!`;
    }
    render();
  }

  function render() {
    gridEl.innerHTML = '';
    tiles.forEach((val, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tile-btn';
      btn.style.fontSize = N >= 5 ? '18px' : '22px';
      if (val === 0) {
        btn.style.background = '#080D18';
        btn.style.borderColor = '#141C2F';
        btn.disabled = true;
      } else {
        const correct = val === idx + 1;
        btn.style.background = correct ? '#1E293B' : '#141C2F';
        btn.style.borderColor = correct ? cfg.color : '#334155';
        btn.textContent = String(val);
        btn.addEventListener('click', () => moveTile(idx));
      }
      gridEl.appendChild(btn);
    });
  }

  function init() {
    shuffleSolvable();
    moves = 0;
    won = false;
    statEls.moves.textContent = '0';
    hint.textContent = 'Click any tile adjacent to the empty slot to slide it';
    render();
  }

  init();
}

export const puzzleEngines = {
  puzzle2048: start2048,
  minesweeper: startMinesweeper,
  memory: startMemory,
  sliding: startSliding,
};
