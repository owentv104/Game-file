let sharedAudio = null;

export function playTone(freq, duration = 0.08, type = 'triangle', enabled = true) {
  if (!enabled) return;
  try {
    if (!sharedAudio) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      sharedAudio = new Ctx();
    }
    const osc = sharedAudio.createOscillator();
    const gain = sharedAudio.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.value = 0.05;
    osc.connect(gain);
    gain.connect(sharedAudio.destination);
    osc.start();
    osc.stop(sharedAudio.currentTime + duration);
  } catch {
    // ignore audio block
  }
}

export function getBest(key) {
  try {
    return Number(localStorage.getItem(`arcade_js_best_${key}`) || 0);
  } catch {
    return 0;
  }
}

export function setBest(key, val) {
  try {
    localStorage.setItem(`arcade_js_best_${key}`, String(val));
  } catch {
    // ignore storage errors
  }
}

export function buildHud(root, {title, subtitle, stats, onRestart, extraButton}) {
  root.innerHTML = '';

  const hud = document.createElement('div');
  hud.className = 'runner-hud';

  const titleWrap = document.createElement('div');
  titleWrap.className = 'runner-title-wrap';
  const h1 = document.createElement('div');
  h1.className = 'runner-title';
  h1.textContent = title;
  const sub = document.createElement('div');
  sub.className = 'runner-subtitle';
  sub.textContent = subtitle || '';
  titleWrap.append(h1, sub);

  const right = document.createElement('div');
  right.className = 'runner-stats';

  const statEls = {};
  for (const st of stats) {
    const pill = document.createElement('div');
    pill.className = 'stat-pill';
    pill.append(document.createTextNode(`${st.label} `));
    const strong = document.createElement('strong');
    strong.textContent = String(st.initial ?? 0);
    pill.appendChild(strong);
    right.appendChild(pill);
    statEls[st.key] = strong;
  }

  if (extraButton) {
    const extBtn = document.createElement('button');
    extBtn.type = 'button';
    extBtn.className = 'btn btn-sec';
    extBtn.textContent = extraButton.label;
    extBtn.addEventListener('click', () => extraButton.onClick(extBtn));
    right.appendChild(extBtn);
  }

  const restartBtn = document.createElement('button');
  restartBtn.type = 'button';
  restartBtn.className = 'btn';
  restartBtn.textContent = 'Restart';
  restartBtn.addEventListener('click', onRestart);
  right.appendChild(restartBtn);

  hud.append(titleWrap, right);
  root.appendChild(hud);

  return {statEls};
}

export function createCanvasStage(root, width, height, overlayOpts) {
  const stage = document.createElement('div');
  stage.className = 'stage-box';

  const canvas = document.createElement('canvas');
  canvas.className = 'game-canvas';
  canvas.width = width;
  canvas.height = height;
  stage.appendChild(canvas);

  const overlay = document.createElement('div');
  overlay.className = 'stage-overlay';

  const ovTitle = document.createElement('h2');
  ovTitle.textContent = overlayOpts.title;
  const ovSub = document.createElement('p');
  ovSub.textContent = overlayOpts.subtitle;
  const startBtn = document.createElement('button');
  startBtn.type = 'button';
  startBtn.className = 'btn';
  startBtn.textContent = overlayOpts.buttonLabel || 'Start Game';
  startBtn.addEventListener('click', overlayOpts.onStart);

  overlay.append(ovTitle, ovSub, startBtn);
  stage.appendChild(overlay);
  root.appendChild(stage);

  return {
    stage,
    canvas,
    ctx: canvas.getContext('2d'),
    showOverlay(t, s, btnLabel = 'Play Again') {
      ovTitle.textContent = t;
      ovSub.textContent = s;
      startBtn.textContent = btnLabel;
      overlay.classList.remove('hidden');
    },
    hideOverlay() {
      overlay.classList.add('hidden');
    },
  };
}

export function addHint(root, text) {
  const hint = document.createElement('p');
  hint.className = 'runner-hint';
  hint.textContent = text;
  root.appendChild(hint);
  return hint;
}
