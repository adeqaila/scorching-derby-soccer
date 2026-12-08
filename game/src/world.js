// World — the match simulation for Scorching Derby.
//
// A decision match: each play is one possession. The clock moves about
// three minutes per play. Stamina is the resource: the midday sun drains
// it, heat waves double the drain, and three substitutions refresh it.
// Everything runs on the seeded generator from random.js, so a given
// seed always plays the same match — no clock, no Math.random.

import { MATCH, HEAT_WAVES, STAMINA } from './config.js';
import { makeRng, clamp } from './random.js';

function cap(side) {
  return side === 'home' ? 'Home' : 'Away';
}

function staminaOf(w, side) {
  return w['stamina' + cap(side)];
}

function setStamina(w, side, v) {
  w['stamina' + cap(side)] = clamp(v, 0, 100);
}

function spend(w, side, amount) {
  setStamina(w, side, staminaOf(w, side) - amount);
  w['staminaSpent' + cap(side)] += amount;
}

function other(side) {
  return side === 'home' ? 'away' : 'home';
}

export function makeWorld(seed) {
  return {
    seed,
    rng: makeRng(seed),
    minute: 0,
    home: 0,
    away: 0,
    phase: 'title',
    possession: 'home',
    staminaHome: STAMINA.start,
    staminaAway: STAMINA.start,
    subsHome: 0,
    subsAway: 0,
    shotsHome: 0,
    shotsAway: 0,
    onTargetHome: 0,
    onTargetAway: 0,
    passesHome: 0,
    passesAway: 0,
    passesOkHome: 0,
    passesOkAway: 0,
    sprintsHome: 0,
    sprintsAway: 0,
    staminaSpentHome: 0,
    staminaSpentAway: 0,
    heatWaves: 0,
    heatNow: false,
    momentum: 0,
    burst: false,
    events: [],
    lastAction: null,
    threat: null,
    dilemma: null,
    goalFlash: 0,
    over: false,
    result: '',
  };
}

/** Which heat wave (0-based) covers this minute, or -1. */
export function heatWaveAt(minute) {
  for (let i = 0; i < HEAT_WAVES.length; i++) {
    if (minute >= HEAT_WAVES[i].start && minute < HEAT_WAVES[i].end) return i;
  }
  return -1;
}

/** Heat index in Celsius, computed from the minute (for the banner). */
export function heatIndex(minute) {
  const wave = heatWaveAt(minute);
  if (wave === 0) return 41;
  if (wave === 1) return 43;
  if (wave === 2) return 44;
  if (minute < 15) return 36;
  if (minute < 45) return 38;
  // After the last heat wave the sun stays brutal to the final whistle:
  // the temperature holds at the peak instead of dropping for no reason.
  if (minute >= 88) return 44;
  return 40;
}

/** Chance the side in possession scores if it shoots now. */
export function shootOdds(w) {
  const side = w.possession;
  let odds = 0.3;
  const edge = side === 'home' ? w.momentum : -w.momentum;
  odds += edge * 0.002;
  const st = staminaOf(w, side);
  if (st < STAMINA.lowThreshold) odds -= 0.1;
  if (st < STAMINA.exhaustedThreshold) odds -= 0.08;
  if (w.heatNow) odds -= 0.06;
  if (w.burst) odds += 0.12;
  return clamp(odds, 0.05, 0.75);
}

function pushEvent(w, text, kind) {
  w.events.push({ minute: Math.floor(w.minute), text, kind: kind || 'info' });
  if (w.events.length > 8) w.events.shift();
}

export function updateThreat(w) {
  if (w.over) {
    w.threat = null;
    return;
  }
  if (w.possession === 'away') {
    const danger = -w.momentum;
    if (danger > 15) {
      w.threat = {
        intent: danger > 45 ? 'Through ball to the striker' : 'Cross to the far post',
        distance: danger > 45 ? '18 m from goal' : '28 m from goal',
        status: w.staminaAway < STAMINA.lowThreshold ? 'Their striker is tiring' : 'Keeper set, 2 back',
        counter: 'Drop back and hold tempo',
      };
    } else {
      w.threat = null;
    }
    return;
  }
  if (w.momentum > 30) {
    w.threat = {
      intent: 'Cut inside and shoot',
      distance: '20 m from goal',
      status: 'Keeper diving, one defender back',
      counter: 'Shoot now, or recycle the ball',
    };
  } else {
    w.threat = null;
  }
}

export function updateDilemma(w) {
  if (w.over || w.possession !== 'home' || w.momentum <= 25) {
    w.dilemma = null;
    return;
  }
  const odds = shootOdds(w);
  w.dilemma = {
    title: 'SHOOT OR HOLD?',
    a: 'Shoot now — ' + Math.round(odds * 100) + '% to score',
    b: 'Hold tempo — recover +' + STAMINA.recoverOnHold + ' stamina',
  };
}

/**
 * Resolve one play for the side in possession.
 * act: 'pass' | 'through' | 'shoot' | 'hold' | 'sub' | 'sprint'.
 */
export function advance(w, act) {
  if (w.phase !== 'play' || w.over) return w;
  const rng = w.rng;
  const side = w.possession;
  const foe = other(side);
  const edge = side === 'home' ? w.momentum : -w.momentum;
  const hadBurst = w.burst;

  // Clock moves about three minutes per play.
  const step = MATCH.minutesPerPlay + rng() * MATCH.minutesJitter;
  w.minute = Math.min(MATCH.minutes, w.minute + step);

  // Heat wave check.
  const wave = heatWaveAt(w.minute);
  w.heatNow = wave >= 0;
  if (wave >= 0 && wave + 1 > w.heatWaves) {
    w.heatWaves = wave + 1;
    pushEvent(w, 'HEAT WAVE ' + (wave + 1) + ' — stamina drains ×2', 'heat');
  }

  // The sun drains whoever has the ball.
  const drain = STAMINA.drainPerPlay * (w.heatNow ? STAMINA.waveMultiplier : 1);
  spend(w, side, drain);

  const st = staminaOf(w, side);
  const tired = st < STAMINA.lowThreshold ? 0.12 : 0;
  const spent = st < STAMINA.exhaustedThreshold ? 0.08 : 0;
  const name = side === 'home' ? 'Scorching' : 'Blue';
  let text = '';
  let kind = 'info';

  if (act === 'pass') {
    const p = 0.88 + edge * 0.001 - tired + (hadBurst ? 0.1 : 0);
    w['passes' + cap(side)] += 1;
    if (rng() < clamp(p, 0.4, 0.97)) {
      w['passesOk' + cap(side)] += 1;
      w.momentum += side === 'home' ? 4 : -4;
      text = name + ' keep the ball moving';
    } else {
      w.possession = foe;
      w.momentum += side === 'home' ? -12 : 12;
      text = 'Pass cut out — ' + (side === 'home' ? 'Blue' : 'Scorching') + ' win it back';
      kind = 'warn';
    }
  } else if (act === 'through') {
    const p = 0.62 + edge * 0.002 - tired - spent + (hadBurst ? 0.12 : 0);
    w['passes' + cap(side)] += 1;
    if (rng() < clamp(p, 0.25, 0.9)) {
      w['passesOk' + cap(side)] += 1;
      w.momentum += side === 'home' ? 18 : -18;
      text = 'Through ball splits the defence!';
      kind = 'chance';
    } else {
      w.possession = foe;
      w.momentum += side === 'home' ? -16 : 16;
      text = 'Through ball overhit — out of play';
      kind = 'warn';
    }
  } else if (act === 'shoot') {
    const odds = shootOdds(w);
    w['shots' + cap(side)] += 1;
    if (rng() < odds) {
      w[side] += 1;
      w.goalFlash = 3;
      w.momentum += side === 'home' ? 25 : -25;
      w.possession = foe;
      text = 'GOAL! ' + name + ' score — ' + w.home + '-' + w.away;
      kind = 'goal';
    } else if (rng() < 0.55) {
      w['onTarget' + cap(side)] += 1;
      w.momentum += side === 'home' ? 8 : -8;
      w.possession = foe;
      text = 'Saved! The keeper gets down low';
      kind = 'warn';
    } else {
      w.momentum += side === 'home' ? 6 : -6;
      w.possession = foe;
      text = 'Wide! The shot drifts past the post';
      kind = 'warn';
    }
  } else if (act === 'hold') {
    setStamina(w, side, st + STAMINA.recoverOnHold);
    w.momentum += side === 'home' ? -6 : 6;
    text = name + ' hold the tempo — players catch their breath';
  } else if (act === 'sub') {
    const subsKey = 'subs' + cap(side);
    if (w[subsKey] < MATCH.subs) {
      w[subsKey] += 1;
      setStamina(w, side, st + 40);
      text = 'Substitution — fresh legs on (' + w[subsKey] + '/' + MATCH.subs + ')';
      kind = 'chance';
    } else {
      text = 'No substitutions left';
      kind = 'warn';
    }
  } else if (act === 'sprint') {
    spend(w, side, STAMINA.sprintExtra);
    w['sprints' + cap(side)] += 1;
    w.burst = true;
    w.momentum += side === 'home' ? 10 : -10;
    text = 'Sprint! A burst down the wing';
    kind = 'chance';
  }

  if (act !== 'sprint') w.burst = false;
  w.lastAction = { key: act, text, minute: Math.floor(w.minute) };
  pushEvent(w, text, kind);

  // Momentum drifts back toward level.
  w.momentum = clamp(w.momentum * 0.92, -100, 100);
  if (w.goalFlash > 0) w.goalFlash -= 1;

  updateThreat(w);
  updateDilemma(w);

  if (w.minute >= MATCH.minutes) {
    w.over = true;
    w.phase = 'over';
    w.result = w.home > w.away ? 'WIN' : w.home === w.away ? 'DRAW' : 'LOSS';
    pushEvent(w, 'Full time — Scorching ' + w.home + '-' + w.away + ' Blue', 'goal');
  }
  return w;
}

/** The away AI picks its next play (weighted by the situation). */
export function aiPick(w) {
  const rng = w.rng;
  const st = w.staminaAway;
  if (w.subsAway < MATCH.subs && st < 40 && rng() < 0.5) return 'sub';
  if (-w.momentum > 40 && rng() < 0.55) return 'shoot';
  if (-w.momentum > 20 && rng() < 0.4) return 'through';
  const r = rng();
  if (r < 0.5) return 'pass';
  if (r < 0.68) return 'through';
  if (r < 0.82) return 'hold';
  if (r < 0.92) return 'shoot';
  return 'sprint';
}

export function pointsFor(w, side) {
  if (w.result === 'DRAW') return 1;
  if (w.result === 'WIN') return side === 'home' ? 3 : 0;
  if (w.result === 'LOSS') return side === 'home' ? 0 : 3;
  return 0;
}

function passPct(ok, total) {
  return total ? Math.round((ok / total) * 100) + '%' : '—';
}

/** Full-time receipt: every row adds up from the match stats. */
export function ledger(w) {
  return [
    { label: 'GOALS', home: String(w.home), away: String(w.away) },
    { label: 'SHOTS', home: String(w.shotsHome), away: String(w.shotsAway) },
    { label: 'ON TARGET', home: String(w.onTargetHome), away: String(w.onTargetAway) },
    { label: 'PASSES', home: w.passesOkHome + '/' + w.passesHome, away: w.passesOkAway + '/' + w.passesAway },
    { label: 'PASS ACCURACY', home: passPct(w.passesOkHome, w.passesHome), away: passPct(w.passesOkAway, w.passesAway) },
    { label: 'SPRINTS', home: String(w.sprintsHome), away: String(w.sprintsAway) },
    { label: 'STAMINA SPENT', home: String(Math.round(w.staminaSpentHome)), away: String(Math.round(w.staminaSpentAway)) },
    { label: 'SUBS USED', home: w.subsHome + '/' + MATCH.subs, away: w.subsAway + '/' + MATCH.subs },
    { label: 'HEAT WAVES', home: w.heatWaves + '/' + HEAT_WAVES.length, away: '—' },
    { label: 'POINTS', home: String(pointsFor(w, 'home')), away: String(pointsFor(w, 'away')) },
  ];
}

/** One-line summary for the full-time screen. */
export function summaryLine(w) {
  if (w.result === 'WIN') return 'Scorching win ' + w.home + '-' + w.away + ' in the midday heat.';
  if (w.result === 'DRAW') return 'A hard-fought draw under the sun, ' + w.home + '-' + w.away + '.';
  return 'Blue take it ' + w.away + '-' + w.home + ' — the heat won today.';
}
