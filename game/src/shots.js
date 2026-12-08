// Shots — the four staged scenes for the dossier screenshots.
// Each scene sets a valid world snapshot (a real state the engine can
// reach) so the screenshot shows a real frame, not a mock. The four
// scenes are: cover (the 88th-minute shot, peak jeopardy), kickoff,
// goal, and final (full time + receipt).

import { makeWorld, updateThreat, updateDilemma } from './world.js';

function base(seed) {
  const w = makeWorld(seed);
  w.phase = 'play';
  return w;
}

export function stageShot(name, seed) {
  const w = base(seed || 1);

  if (name === 'cover') {
    // 88:00, 2-1, heat wave 3, one last chance. Peak jeopardy:
    // the dilemma banner computes the shoot odds live, and the
    // threat panel labels Blue's counter. The score continues the
    // same match as the other frames: 0-0, then 2-1 at 67:00.
    Object.assign(w, {
      minute: 87,
      home: 2,
      away: 1,
      momentum: 60,
      staminaHome: 45,
      staminaAway: 38,
      heatWaves: 3,
      heatNow: true,
      possession: 'home',
      subsHome: 2,
      subsAway: 2,
      shotsHome: 9,
      shotsAway: 7,
      onTargetHome: 5,
      onTargetAway: 3,
      passesHome: 120,
      passesOkHome: 104,
      passesAway: 108,
      passesOkAway: 91,
      sprintsHome: 6,
      sprintsAway: 5,
      staminaSpentHome: 55,
      staminaSpentAway: 62,
      lastAction: { key: 'through', text: 'Through ball splits the defence!', minute: 87 },
    });
    w.events = [
      { minute: 67, text: 'GOAL! Scorching score — 2-1', kind: 'goal' },
      { minute: 72, text: 'Saved! The keeper gets down low', kind: 'warn' },
      { minute: 78, text: 'HEAT WAVE 3 — stamina drains ×2', kind: 'heat' },
      { minute: 84, text: 'Substitution — fresh legs on (2/3)', kind: 'chance' },
      { minute: 87, text: 'Through ball splits the defence!', kind: 'chance' },
    ];
  } else if (name === 'kickoff') {
    // 00:00, 0-0, both teams fresh, full pitch, both goals.
    Object.assign(w, {
      minute: 0,
      home: 0,
      away: 0,
      momentum: 0,
      staminaHome: 100,
      staminaAway: 100,
      heatWaves: 0,
      heatNow: false,
      possession: 'home',
      lastAction: null,
    });
    w.events = [
      { minute: 0, text: 'Kick off — Scorching start the match', kind: 'info' },
    ];
  } else if (name === 'goal') {
    // 67:00, 2-1, the goal just went in — the banner and the
    // celebration photo show at once.
    Object.assign(w, {
      minute: 67,
      home: 2,
      away: 1,
      momentum: 25,
      staminaHome: 55,
      staminaAway: 48,
      heatWaves: 2,
      heatNow: false,
      possession: 'away',
      subsHome: 1,
      subsAway: 1,
      shotsHome: 8,
      shotsAway: 6,
      onTargetHome: 4,
      onTargetAway: 2,
      passesHome: 96,
      passesOkHome: 83,
      passesAway: 88,
      passesOkAway: 74,
      sprintsHome: 5,
      sprintsAway: 4,
      staminaSpentHome: 45,
      staminaSpentAway: 52,
      goalFlash: 3,
      lastAction: { key: 'shoot', text: 'GOAL! Scorching score — 2-1', minute: 67 },
    });
    w.events = [
      { minute: 55, text: 'HEAT WAVE 2 — stamina drains ×2', kind: 'heat' },
      { minute: 61, text: 'Scorching keep the ball moving', kind: 'info' },
      { minute: 64, text: 'Through ball splits the defence!', kind: 'chance' },
      { minute: 67, text: 'GOAL! Scorching score — 2-1', kind: 'goal' },
    ];
  } else if (name === 'final') {
    // 90:00, full time, 2-1 — the receipt adds up every row.
    Object.assign(w, {
      minute: 90,
      home: 2,
      away: 1,
      momentum: 0,
      staminaHome: 31,
      staminaAway: 24,
      heatWaves: 3,
      heatNow: false,
      possession: 'home',
      subsHome: 3,
      subsAway: 2,
      shotsHome: 11,
      shotsAway: 8,
      onTargetHome: 6,
      onTargetAway: 3,
      passesHome: 148,
      passesOkHome: 127,
      passesAway: 132,
      passesOkAway: 108,
      sprintsHome: 8,
      sprintsAway: 6,
      staminaSpentHome: 69,
      staminaSpentAway: 76,
      phase: 'over',
      over: true,
      result: 'WIN',
      best: 'Scorching 2-1 Blue — WIN',
      lastAction: { key: 'hold', text: 'Full time — Scorching 2-1 Blue', minute: 90 },
    });
    w.events = [
      { minute: 67, text: 'GOAL! Scorching score — 2-1', kind: 'goal' },
      { minute: 78, text: 'HEAT WAVE 3 — stamina drains ×2', kind: 'heat' },
      { minute: 85, text: 'Substitution — fresh legs on (3/3)', kind: 'chance' },
      { minute: 90, text: 'Full time — Scorching 2-1 Blue', kind: 'goal' },
    ];
  } else {
    // Unknown shot name: fall back to kickoff.
    Object.assign(w, {
      minute: 0, home: 0, away: 0, momentum: 0,
      staminaHome: 100, staminaAway: 100, heatNow: false, possession: 'home',
    });
    w.events = [{ minute: 0, text: 'Kick off — Scorching start the match', kind: 'info' }];
  }

  updateThreat(w);
  updateDilemma(w);
  return w;
}
