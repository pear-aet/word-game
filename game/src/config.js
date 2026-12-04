// Letter Link — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to
// the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

// 4x4 letter grid, left of the screen; the right side is the HUD panel.
export const GRID = { cols: 4, rows: 4, tile: 96, gap: 12, x: 96, y: 150 };
export const MIN_WORD = 3;
/** The chain rule: after the first word, a word must start with the
 * last letter of the word before it. The renderer tints those tiles green. */
export const ROUND_SECONDS = 90;

// Scoring: a word of length L scores L*L, times the combo multiplier.
// Combo rises by 1 per consecutive valid word and resets on a miss.
/** How many of the highest-scoring words the end screen lists. */
export const TOP_WORDS = 3;

// Scoring: a word of length L scores L*L, times the combo multiplier.
export const SCORE = { base: 1, comboStep: 1 };

/** Bonus tiles: a fresh tile has this chance of carrying a points
 * multiplier (2x or 3x). Using one in a word multiplies the word's points
 * by the best multiplier among the tiles used. */
export const BONUS = { chance2x: 0.18, chance3x: 0.06 };

/** Fever: reaching this combo starts Fever for FEVER_SECONDS — all points
 * double while it lasts. */
export const FEVER = { combo: 3, seconds: 12 };

/** Long words buy time: 5+ letters add TIME_BONUS_5S, 7+ add TIME_BONUS_7S. */
export const TIME_BONUS = { len5: 2, len7: 4 };

/** Floating score popups rise and fade over this many seconds. */
export const POPUP_SECONDS = 1.1;

/** Rare letters: a word holding one of these earns the RARE_MULT bonus. */
export const RARE_LETTERS = 'QZXJK';
export const RARE_MULT = 1.5;

/** Hot letter: one letter per round is hot — using it earns HOT_MULT.
 * The hot letter is picked when the round starts and shown in the HUD. */
export const HOT_MULT = 1.5;

/** Particles: a submitted word bursts this many sparks from its tiles,
 * each living PARTICLE_SECONDS. */
export const PARTICLES = { count: 14, seconds: 0.7 };

/** A tile that was just refilled drops in over this many seconds. */
export const DROP_SECONDS = 0.25;

// Letter weights for fresh tiles, roughly English frequency.
export const LETTER_BAG =
  'EEEEEEEEEEEEAAAAAAAAAIIIIIIIIIOOOOOOOONNNNNNRRRRRRTTTTTTLLLLSSSSUUUUDDDDGGGBBCCMMPPFFHHVVWWYYKJXQZ';

export const PALETTE = {
  backdrop: '#1d2b53',
  paper: '#fffaf0',
  ink: '#2b2620',
  muted: '#7a6f5d',
  accent: '#ff6b35',
  accentSoft: '#ffa07a',
  tile: '#fdf6e3',
  tileEdge: '#d8c9a8',
  tileSelected: '#ff6b35',
  tileSelectedText: '#fffaf0',
  tileChain: '#2e7d5b',
  tileChainText: '#fffaf0',
  tileBonus2: '#ffd23f',
  tileBonus2Text: '#5b3a00',
  tileBonus3: '#c77dff',
  tileBonus3Text: '#fffaf0',
  good: '#2e7d5b',
  bad: '#b3352b',
  panel: '#fffaf0',
  timer: '#ff6b35',
  timerBack: '#e3d5b8',
  fever: '#ff9f1c',
  feverGlow: 'rgba(255, 159, 28, 0.25)',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'letter-link.best';
