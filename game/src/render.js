// Render — the photo IS the scene, drawn full-bleed; the code only
// draws UI layers on top (scoreboard, clock, stamina, threat panel,
// dilemma banner, action panel, event feed, receipt). No vector
// players, no vector ball — the players and the ball live inside the
// photograph as state variants (C4).

import {
  FIELD, HOME, AWAY, MATCH, HEAT_WAVES, STAMINA, ACTIONS,
  ACTION_BAR, PHOTOS, PALETTE, FONT,
} from './config.js';
import { heatIndex, shootOdds, ledger, summaryLine } from './world.js';

export function loadPhotos() {
  const out = {};
  const jobs = Object.entries(PHOTOS).map(([key, file]) => new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      out[key] = img;
      resolve();
    };
    img.onerror = () => resolve();
    img.src = file;
  }));
  return Promise.all(jobs).then(() => out);
}

/** Which photo shows the current state of the match. */
export function photoKey(w) {
  if (w.phase === 'over') return 'final';
  if (w.goalFlash > 0) return 'goal';
  if (w.minute < 1) return 'kickoff';
  if (w.lastAction && w.lastAction.key === 'shoot') return 'shot';
  if (w.momentum > 40) return 'shot';
  return 'kickoff';
}

function clockText(minute) {
  const total = Math.floor(minute * 60);
  const mm = String(Math.floor(total / 60)).padStart(2, '0');
  const ss = String(total % 60).padStart(2, '0');
  return mm + ':' + ss;
}

function panel(ctx, x, y, w, h, alpha) {
  ctx.save();
  ctx.fillStyle = 'rgba(8, 12, 20,' + (alpha === undefined ? 0.78 : alpha) + ')';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
}

function text(ctx, str, x, y, size, color, align, weight) {
  ctx.save();
  ctx.font = (weight || 600) + ' ' + size + 'px ' + FONT;
  ctx.fillStyle = color;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
  ctx.restore();
}

function staminaColor(v) {
  if (v < STAMINA.exhaustedThreshold) return '#ff5347';
  if (v < STAMINA.lowThreshold) return '#ffb02e';
  return '#3ddc74';
}

function staminaBar(ctx, x, y, w, label, value, color, subs) {
  text(ctx, label, x, y, 13, PALETTE.text, 'left', 700);
  text(ctx, Math.round(value) + (value < STAMINA.exhaustedThreshold ? ' — EXHAUSTED' : ''), x + w, y, 13, staminaColor(value), 'right', 700);
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath();
  ctx.roundRect(x, y + 10, w, 12, 6);
  ctx.fill();
  ctx.fillStyle = staminaColor(value);
  ctx.beginPath();
  ctx.roundRect(x, y + 10, Math.max(4, (w * value) / 100), 12, 6);
  ctx.fill();
  ctx.restore();
  text(ctx, 'SUBS ' + subs + '/' + MATCH.subs, x, y + 34, 12, PALETTE.muted, 'left', 600);
}

function scoreboard(ctx, w) {
  const x = FIELD.width / 2 - 260;
  const y = 12;
  panel(ctx, x, y, 520, 100, 0.82);
  text(ctx, HOME.name, x + 24, y + 23, 20, '#ff6a5e', 'left', 800);
  text(ctx, w.home + ' - ' + w.away, FIELD.width / 2, y + 23, 26, PALETTE.text, 'center', 800);
  text(ctx, AWAY.name, x + 496, y + 23, 20, '#6f9bff', 'right', 800);
  text(ctx, clockText(w.minute), FIELD.width / 2, y + 62, 18, PALETTE.text, 'center', 700);
  const wave = w.heatNow ? 'HEAT WAVE ' + w.heatWaves + ' — ' + heatIndex(w.minute) + '°C — STAMINA DRAIN ×2' : 'HEAT ' + heatIndex(w.minute) + '°C';
  text(ctx, wave, FIELD.width / 2, y + 84, 13, w.heatNow ? '#ffb02e' : PALETTE.muted, 'center', 700);
}

function threatPanel(ctx, w) {
  if (!w.threat) return;
  const x = 16;
  const y = 118;
  panel(ctx, x, y, 320, 118, 0.8);
  text(ctx, 'THREAT', x + 14, y + 18, 12, '#ffb02e', 'left', 800);
  text(ctx, w.threat.intent, x + 14, y + 42, 16, PALETTE.text, 'left', 700);
  text(ctx, w.threat.distance + '  •  ' + w.threat.status, x + 14, y + 66, 12, PALETTE.muted, 'left', 600);
  text(ctx, 'COUNTER: ' + w.threat.counter, x + 14, y + 94, 12, '#7fd4ff', 'left', 700);
}

function dilemmaBanner(ctx, w) {
  if (!w.dilemma) return;
  const bw = 560;
  const x = (FIELD.width - bw) / 2;
  const y = 250;
  panel(ctx, x, y, bw, 96, 0.85);
  text(ctx, w.dilemma.title, FIELD.width / 2, y + 22, 15, '#ffb02e', 'center', 800);
  text(ctx, w.dilemma.a, FIELD.width / 2, y + 50, 17, PALETTE.text, 'center', 700);
  text(ctx, w.dilemma.b, FIELD.width / 2, y + 76, 17, '#7fd4ff', 'center', 700);
}

function goalBanner(ctx, w) {
  if (w.goalFlash <= 0) return;
  const bw = 460;
  const x = (FIELD.width - bw) / 2;
  const y = 150;
  panel(ctx, x, y, bw, 64, 0.9);
  text(ctx, 'GOAL!  ' + HOME.name + ' ' + w.home + '-' + w.away + ' ' + AWAY.name, FIELD.width / 2, y + 32, 24, '#3ddc74', 'center', 800);
}

// The crowd's reaction to the goal, drawn as UI under the GOAL banner:
// the photo shows the players celebrating, this banner says what the
// stands are doing, so the goal frame reads as a moment, not a still.
function crowdBanner(ctx, w) {
  if (w.goalFlash <= 0) return;
  const bw = 420;
  const x = (FIELD.width - bw) / 2;
  const y = 226;
  panel(ctx, x, y, bw, 52, 0.88);
  text(ctx, 'THE CROWD ROARS!', FIELD.width / 2, y + 27, 23, '#ffb02e', 'center', 800);
}

function eventFeed(ctx, w) {
  const x = 16;
  const y = 252;
  const rows = w.events.slice(-5);
  if (!rows.length) return;
  panel(ctx, x, y, 320, 30 + rows.length * 22, 0.72);
  text(ctx, 'MATCH FEED', x + 14, y + 16, 12, PALETTE.muted, 'left', 800);
  rows.forEach((ev, i) => {
    const color = ev.kind === 'goal' ? '#3ddc74' : ev.kind === 'warn' ? '#ffb02e' : ev.kind === 'heat' ? '#ff8a5c' : ev.kind === 'chance' ? '#7fd4ff' : PALETTE.text;
    text(ctx, clockText(ev.minute) + '  ' + ev.text, x + 14, y + 42 + i * 22, 13, color, 'left', 600);
  });
}

function actionPanel(ctx, w) {
  const bar = ACTION_BAR;
  const n = ACTIONS.length;
  const bw = (bar.width - bar.gap * (n - 1)) / n;
  const canAct = w.phase === 'play' && w.possession === 'home' && !w.over;
  // The orange highlight follows the live hint: at kickoff the opener is
  // PASS; once the match is running the live option is SHOOT; when the
  // other side has the ball (or a goal is being celebrated) nothing is
  // live, so no button is highlighted.
  const highlightId = !canAct || w.goalFlash > 0 ? null : w.minute < 1 ? 'pass' : 'shoot';
  ACTIONS.forEach((a, i) => {
    const x = bar.x + i * (bw + bar.gap);
    const disabled = !canAct || (a.id === 'sub' && w.subsHome >= MATCH.subs);
    ctx.save();
    ctx.globalAlpha = disabled ? 0.45 : 1;
    ctx.fillStyle = 'rgba(8, 12, 20, 0.85)';
    ctx.beginPath();
    ctx.roundRect(x, bar.y, bw, bar.height, 10);
    ctx.fill();
    ctx.strokeStyle = a.id === highlightId ? '#ffb02e' : 'rgba(255,255,255,0.25)';
    ctx.lineWidth = a.id === highlightId ? 2 : 1;
    ctx.stroke();
    ctx.restore();
    text(ctx, String(i + 1), x + 14, bar.y + 18, 13, PALETTE.muted, 'left', 800);
    text(ctx, a.label, x + 14, bar.y + 40, 15, PALETTE.text, 'left', 800);
    const note = a.id === 'sub'
      ? 'left ' + (MATCH.subs - w.subsHome)
      : a.cost ? '−' + a.cost + ' stamina' : a.id === 'hold' ? 'recover +' + STAMINA.recoverOnHold : 'free';
    text(ctx, note, x + 14, bar.y + 56, 12, PALETTE.muted, 'left', 600);
  });
  if (!canAct && w.phase === 'play' && !w.over) {
    text(ctx, w.possession === 'away' ? 'BLUE HAVE THE BALL — WAIT FOR THE COUNTER' : '', FIELD.width / 2, bar.y - 14, 13, '#ffb02e', 'center', 700);
  }
}

function titleScreen(ctx, w) {
  const bw = 760;
  const bh = 420;
  const x = (FIELD.width - bw) / 2;
  const y = 120;
  panel(ctx, x, y, bw, bh, 0.88);
  text(ctx, 'SCORCHING DERBY', FIELD.width / 2, y + 52, 44, PALETTE.text, 'center', 800);
  text(ctx, '11v11  •  3 HEAT WAVES  •  90:00', FIELD.width / 2, y + 96, 18, '#ffb02e', 'center', 700);
  text(ctx, 'Midday sun, 43°C. Stamina drains fast — manage the tempo,', FIELD.width / 2, y + 150, 16, PALETTE.text, 'center', 600);
  text(ctx, 'use your 3 substitutions, and beat Blue before full time.', FIELD.width / 2, y + 176, 16, PALETTE.text, 'center', 600);
  text(ctx, '1 Pass    2 Through ball    3 Shoot', FIELD.width / 2, y + 232, 15, PALETTE.text, 'center', 700);
  text(ctx, '4 Hold tempo    5 Substitute    6 Sprint', FIELD.width / 2, y + 258, 15, PALETTE.text, 'center', 700);
  text(ctx, 'Mouse: click an action.  P: pause.  Enter: kick off.', FIELD.width / 2, y + 300, 13, PALETTE.muted, 'center', 600);
  text(ctx, 'PRESS ENTER OR CLICK TO KICK OFF', FIELD.width / 2, y + 360, 17, '#3ddc74', 'center', 800);
}

function pauseScreen(ctx) {
  const bw = 420;
  const bh = 120;
  const x = (FIELD.width - bw) / 2;
  const y = 280;
  panel(ctx, x, y, bw, bh, 0.9);
  text(ctx, 'PAUSED', FIELD.width / 2, y + 36, 26, PALETTE.text, 'center', 800);
  text(ctx, 'Press P to resume', FIELD.width / 2, y + 78, 15, PALETTE.muted, 'center', 600);
}

function overScreen(ctx, w) {
  const bw = 680;
  const bh = 590;
  const x = (FIELD.width - bw) / 2;
  const y = 118;
  panel(ctx, x, y, bw, bh, 0.92);
  text(ctx, 'FULL TIME', FIELD.width / 2, y + 34, 22, PALETTE.muted, 'center', 800);
  text(ctx, HOME.name + ' ' + w.home + ' - ' + w.away + ' ' + AWAY.name, FIELD.width / 2, y + 74, 30, PALETTE.text, 'center', 800);
  text(ctx, w.result === 'WIN' ? 'SCORCHING WIN!' : w.result === 'DRAW' ? 'DRAW' : 'BLUE WIN', FIELD.width / 2, y + 108, 18, w.result === 'WIN' ? '#3ddc74' : w.result === 'DRAW' ? '#ffb02e' : '#ff6a5e', 'center', 800);
  text(ctx, summaryLine(w), FIELD.width / 2, y + 136, 14, PALETTE.muted, 'center', 600);
  text(ctx, 'MATCH RECEIPT', FIELD.width / 2, y + 168, 13, PALETTE.muted, 'center', 800);
  const rows = ledger(w);
  const colX = [x + 40, FIELD.width / 2 + 60, FIELD.width / 2 + 190];
  text(ctx, '', colX[0], y + 192, 12, PALETTE.text, 'left', 700);
  text(ctx, HOME.name, colX[1], y + 192, 12, '#ff6a5e', 'center', 800);
  text(ctx, AWAY.name, colX[2], y + 192, 12, '#6f9bff', 'center', 800);
  rows.forEach((row, i) => {
    const ry = y + 218 + i * 24;
    const bold = row.label === 'POINTS';
    text(ctx, row.label, colX[0], ry, 13, bold ? '#ffb02e' : PALETTE.text, 'left', bold ? 800 : 600);
    text(ctx, row.home, colX[1], ry, 13, bold ? '#ffb02e' : PALETTE.text, 'center', bold ? 800 : 600);
    text(ctx, row.away, colX[2], ry, 13, bold ? '#ffb02e' : PALETTE.text, 'center', bold ? 800 : 600);
  });
  const best = w.best;
  text(ctx, best ? 'Best result: ' + best : 'First match played.', FIELD.width / 2, y + 500, 13, PALETTE.muted, 'center', 600);
  text(ctx, 'PRESS ENTER OR CLICK TO PLAY AGAIN', FIELD.width / 2, y + 548, 16, '#3ddc74', 'center', 800);
}

export function draw(ctx, w, photos) {
  const key = photoKey(w);
  const img = photos[key];
  if (img) {
    ctx.drawImage(img, 0, 0, FIELD.width, FIELD.height);
  } else {
    ctx.fillStyle = '#1d5c2e';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }
  // A light shade behind the top UI so it reads over the photo.
  const shade = ctx.createLinearGradient(0, 0, 0, 130);
  shade.addColorStop(0, 'rgba(0,0,0,0.45)');
  shade.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, FIELD.width, 130);

  if (w.phase === 'title') {
    titleScreen(ctx, w);
    return;
  }

  scoreboard(ctx, w);
  staminaBar(ctx, 16, 18, 250, HOME.name + ' STAMINA', w.staminaHome, HOME.color, w.subsHome);
  staminaBar(ctx, FIELD.width - 282, 18, 240, AWAY.name + ' STAMINA', w.staminaAway, AWAY.color, w.subsAway);

  if (w.phase === 'paused') {
    pauseScreen(ctx);
    return;
  }
  if (w.phase === 'over') {
    overScreen(ctx, w);
    return;
  }

  goalBanner(ctx, w);
  crowdBanner(ctx, w);
  threatPanel(ctx, w);
  dilemmaBanner(ctx, w);
  eventFeed(ctx, w);
  actionPanel(ctx, w);

  // Small hint line above the action bar. At kickoff the ball is on the
  // center spot, so there is no shot on — the hint points at the opener.
  if (w.possession === 'home') {
    panel(ctx, FIELD.width / 2 - 150, 610, 300, 26, 0.75);
    if (w.minute < 1) {
      text(ctx, 'PASS TO START THE MATCH', FIELD.width / 2, 623, 14, '#7fd4ff', 'center', 700);
    } else {
      const odds = Math.round(shootOdds(w) * 100);
      text(ctx, 'SHOOT NOW: ' + odds + '% TO SCORE', FIELD.width / 2, 623, 14, '#ffb02e', 'center', 700);
    }
  }
}
