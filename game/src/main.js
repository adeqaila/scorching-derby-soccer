// Main — boots Scorching Derby, runs the repaint loop, drives the
// away AI, and stages the four screenshot scenes.
//
// ?shot=cover|kickoff|goal|final&seed=N renders one staged scene,
// paints it twice, and sets window.__shotReady for the capture.
// Without ?shot=, the game is interactive: keyboard 1-6, mouse
// clicks, Enter to kick off, P to pause.

import { FIELD, BEST_KEY } from './config.js';
import { makeWorld, advance, aiPick } from './world.js';
import { attachInput } from './input.js';
import { loadPhotos, draw } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || (shot ? '1' : String(Date.now() % 100000)));

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = FIELD.width;
canvas.height = FIELD.height;

let world = null;
let photos = {};
let aiTimer = null;

function loadBest() {
  try {
    const raw = localStorage.getItem(BEST_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function newWorld() {
  const w = makeWorld(seed);
  const best = loadBest();
  w.best = best ? best.line : null;
  return w;
}

function afterPlay() {
  if (!world) return;
  if (world.over) {
    finishMatch();
    return;
  }
  if (world.possession === 'away' && world.phase === 'play') {
    clearTimeout(aiTimer);
    aiTimer = setTimeout(() => {
      if (!world || world.phase !== 'play' || world.over) return;
      if (world.possession === 'away') {
        advance(world, aiPick(world));
        afterPlay();
      }
    }, 1400);
  }
}

function onAction(key) {
  if (!world || world.phase !== 'play' || world.over) return;
  advance(world, key);
  afterPlay();
}

function finishMatch() {
  if (!world || !world.over) return;
  const pts = world.result === 'WIN' ? 3 : world.result === 'DRAW' ? 1 : 0;
  const gd = world.home - world.away;
  const entry = {
    pts,
    gd,
    line: 'Scorching ' + world.home + '-' + world.away + ' Blue — ' + world.result,
  };
  const prev = loadBest();
  if (!prev || entry.pts > prev.pts || (entry.pts === prev.pts && entry.gd > prev.gd)) {
    try {
      localStorage.setItem(BEST_KEY, JSON.stringify(entry));
    } catch {
      // Storage unavailable — the result still shows on screen.
    }
    world.best = entry.line;
  } else {
    world.best = prev.line;
  }
}

function startMatch() {
  clearTimeout(aiTimer);
  world = newWorld();
  world.phase = 'play';
  world.events = [{ minute: 0, text: 'Kick off — Scorching start the match', kind: 'info' }];
}

async function boot() {
  photos = await loadPhotos();

  if (shot) {
    world = stageShot(shot, seed);
    draw(ctx, world, photos);
    draw(ctx, world, photos);
    window.__shotReady = true;
    return;
  }

  world = newWorld();
  attachInput(canvas, () => world, {
    onAction,
    onStart: () => startMatch(),
    onRestart: () => startMatch(),
    onPause: () => {
      if (world && world.phase === 'play') world.phase = 'paused';
    },
    onResume: () => {
      if (world && world.phase === 'paused') {
        world.phase = 'play';
        afterPlay();
      }
    },
  });

  setInterval(() => {
    if (world) draw(ctx, world, photos);
  }, 100);
  draw(ctx, world, photos);
}

boot();
