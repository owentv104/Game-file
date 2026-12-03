import {arcadeEngines} from './engines-arcade.js';
import {puzzleEngines} from './engines-puzzle.js';
import {actionEngines} from './engines-action.js';
import {classicEngines} from './engines-classic.js';
import {footballEngines} from './engines-football.js';

const ALL_ENGINES = {
  ...arcadeEngines,
  ...puzzleEngines,
  ...actionEngines,
  ...classicEngines,
  ...footballEngines,
};

function parseParams() {
  const params = new URLSearchParams(window.location.search);
  const engine = params.get('engine') || 'snake';
  const title = params.get('title') || 'Arcade Game';
  const variant = params.get('variant') || 'classic';
  const speed = Number(params.get('speed') || '1');
  const size = Number(params.get('size') || '0');
  const color = params.get('color') || '#F59E0B';
  const mode = params.get('mode') || 'normal';
  const target = Number(params.get('target') || '0');
  return {engine, title, variant, speed, size, color, mode, target};
}

const root = document.getElementById('game-root');
const config = parseParams();
document.title = config.title;

const startEngine = ALL_ENGINES[config.engine];

if (!root) {
  throw new Error('Missing game root element.');
}

if (!startEngine) {
  root.innerHTML = '';
  const box = document.createElement('div');
  box.className = 'stage-box';
  const heading = document.createElement('h2');
  heading.textContent = 'Engine Not Found';
  const msg = document.createElement('p');
  msg.className = 'runner-hint';
  msg.textContent = `Unknown game engine "${config.engine}".`;
  box.append(heading, msg);
  root.appendChild(box);
} else {
  startEngine(root, config);
}
