// Scorching Derby — every tuning number in one place. The match is a photo-state
// game: the scene is one whole photograph per state, and the code draws only
// the UI. The playfield is a fixed 1280x720 logical area; the renderer scales
// it to the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

export const HOME = {
  name: 'SCORCHING',
  full: 'Scorching FC',
  color: '#e23b2e',
  dark: '#8f1d14',
  kit: 'red',
};

export const AWAY = {
  name: 'BLUE',
  full: 'Blue FC',
  color: '#2456d6',
  dark: '#122a6b',
  kit: 'blue',
};

/** A full match: 11 players a side, 90 game-minutes, 3 substitutions. */
export const MATCH = {
  minutes: 90,
  playersPerSide: 11,
  subs: 3,
  /** Game-minutes a single play (one decision) advances the clock. */
  minutesPerPlay: 3,
  /** Extra game-minutes, 0..2, added per play from the seeded stream. */
  minutesJitter: 2,
};

/**
 * The heat hook: three midday heat waves. Inside a wave the sun is at its
 * worst and every stamina drain doubles. The waves are the match's clockwork:
 * survive them, or spend a substitution to refresh a tired player.
 */
export const HEAT_WAVES = [
  { start: 25, end: 35, label: 'HEAT WAVE 1/3' },
  { start: 55, end: 65, label: 'HEAT WAVE 2/3' },
  { start: 78, end: 88, label: 'HEAT WAVE 3/3' },
];

export const STAMINA = {
  start: 100,
  /** Base drain on the players involved in one play. */
  drainPerPlay: 4,
  /** Extra drain when the play is a sprint. */
  sprintExtra: 6,
  /** Drain multiplier inside a heat wave. */
  waveMultiplier: 2,
  /** Stamina a HOLD TEMPO play gives back to the tiredest players. */
  recoverOnHold: 6,
  /** Below this, a player is tired: passes and shots lose their edge. */
  lowThreshold: 30,
  /** Below this, a player is exhausted: barely able to run. */
  exhaustedThreshold: 10,
};

/** The six actions on the panel, in order, with their stamina cost. */
export const ACTIONS = [
  { id: 'pass', label: 'PASS', cost: 2, key: '1' },
  { id: 'through', label: 'THROUGH', cost: 4, key: '2' },
  { id: 'shoot', label: 'SHOOT', cost: 5, key: '3' },
  { id: 'hold', label: 'HOLD TEMPO', cost: 0, key: '4' },
  { id: 'sub', label: 'SUB', cost: 0, key: '5' },
  { id: 'sprint', label: 'SPRINT', cost: 6, key: '6' },
];

/** Geometry of the action bar at the bottom, shared by input and render. */
export const ACTION_BAR = { x: 40, y: 636, width: 1200, height: 64, gap: 8 };

/** The photographic scene per match phase (assets under game/assets/). */
export const PHOTOS = {
  kickoff: 'assets/kickoff.jpg',
  buildup: 'assets/kickoff.jpg',
  shot: 'assets/cover.jpg',
  goal: 'assets/goal.jpg',
  final: 'assets/final.jpg',
};

export const PALETTE = {
  panel: 'rgba(12, 16, 8, 0.82)',
  panelEdge: 'rgba(255, 255, 255, 0.25)',
  text: '#f4f1e6',
  muted: '#c9c4ae',
  home: '#ff5a45',
  away: '#6ea8ff',
  heat: '#ffb02e',
  good: '#7ddc6a',
  bad: '#ff6b5e',
  button: '#1d2416',
  buttonEdge: '#5a6b45',
  selected: '#ffb02e',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best result is kept between visits (this browser only). */
export const BEST_KEY = 'scorching-derby.best';
