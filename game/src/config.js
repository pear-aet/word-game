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

// Letter weights for fresh tiles, roughly English frequency.
export const LETTER_BAG =
  'EEEEEEEEEEEEAAAAAAAAAIIIIIIIIIOOOOOOOONNNNNNRRRRRRTTTTTTLLLLSSSSUUUUDDDDGGGBBCCMMPPFFHHVVWWYYKJXQZ';

export const PALETTE = {
  backdrop: '#f4ead8',
  paper: '#fffaf0',
  ink: '#2b2620',
  muted: '#7a6f5d',
  accent: '#c2571b',
  accentSoft: '#e8a06a',
  tile: '#fdf6e3',
  tileEdge: '#d8c9a8',
  tileSelected: '#c2571b',
  tileSelectedText: '#fffaf0',
  tileChain: '#2e7d5b',
  tileChainText: '#fffaf0',
  good: '#2e7d5b',
  bad: '#b3352b',
  panel: '#fffaf0',
  timer: '#c2571b',
  timerBack: '#e3d5b8',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'letter-link.best';
