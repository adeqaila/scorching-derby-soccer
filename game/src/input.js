// Input — keyboard (1-6, Enter, Space, P) and mouse clicks on the
// action bar. The player only acts while Scorching have the ball;
// the away side is driven by the AI in main.js.

import { ACTIONS, ACTION_BAR } from './config.js';

function buttonAt(x, y) {
  const bar = ACTION_BAR;
  const n = ACTIONS.length;
  const bw = (bar.width - bar.gap * (n - 1)) / n;
  if (y < bar.y || y > bar.y + bar.height) return null;
  for (let i = 0; i < n; i++) {
    const bx = bar.x + i * (bw + bar.gap);
    if (x >= bx && x <= bx + bw) return ACTIONS[i].id;
  }
  return null;
}

/**
 * hooks: { onAction(key), onStart(), onRestart(), onPause(), onResume() }
 * getWorld: () => the current world object.
 */
export function attachInput(canvas, getWorld, hooks) {
  function act(key) {
    const w = getWorld();
    if (!w) return;
    if (w.phase === 'title') {
      hooks.onStart();
      return;
    }
    if (w.phase === 'over') {
      hooks.onRestart();
      return;
    }
    if (w.phase !== 'play') return;
    if (!key) return;
    if (w.possession !== 'home') return;
    hooks.onAction(key);
  }

  canvas.addEventListener('click', (e) => {
    const r = canvas.getBoundingClientRect();
    const x = (e.clientX - r.left) * (canvas.width / r.width);
    const y = (e.clientY - r.top) * (canvas.height / r.height);
    const key = buttonAt(x, y);
    if (key) {
      act(key);
      return;
    }
    const w = getWorld();
    if (w && (w.phase === 'title' || w.phase === 'over')) act(null);
  });

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const k = e.key;
    if (k >= '1' && k <= '6') {
      const idx = Number(k) - 1;
      if (idx < ACTIONS.length) act(ACTIONS[idx].id);
    } else if (k === 'Enter' || k === ' ') {
      e.preventDefault();
      act(null);
    } else if (k === 'p' || k === 'P' || k === 'Escape') {
      const w = getWorld();
      if (!w) return;
      if (w.phase === 'play') hooks.onPause();
      else if (w.phase === 'paused') hooks.onResume();
    }
  });
}
