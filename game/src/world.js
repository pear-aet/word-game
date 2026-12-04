// Letter Link — the game's rules and state, with no drawing and no browser
// in it: the 4x4 letter grid, the selection, the chain rule, scoring, the
// combo, the timer and the words found. step() advances one fixed step and
// returns what happened as bit flags, so the caller can react without the
// world knowing about screens or sound. Nothing here allocates after
// createWorld returns, except the short words-found list and the popups.
import { BONUS, FEVER, GRID, MIN_WORD, POPUP_SECONDS, ROUND_SECONDS, TIME_BONUS, TOP_WORDS } from './config.js';
import { PREFIXES, WORDS, isWord, randomLetter } from './words.js';

export const EVENT_GOOD = 1;
export const EVENT_BAD = 2;
export const EVENT_OVER = 4;
export const EVENT_FEVER = 8;

const CELLS = GRID.cols * GRID.rows;
const MAX_LEN = 8;

function index(row, col) {
  return row * GRID.cols + col;
}

function adjacent(a, b) {
  const ar = Math.floor(a / GRID.cols);
  const ac = a % GRID.cols;
  const br = Math.floor(b / GRID.cols);
  const bc = b % GRID.cols;
  return Math.abs(ar - br) <= 1 && Math.abs(ac - bc) <= 1 && a !== b;
}

export function createWorld(random) {
  const letters = new Array(CELLS).fill('A');
  // Per-cell points multiplier: 1 normally, 2 or 3 on a bonus tile.
  const bonus = new Array(CELLS).fill(1);
  const state = {
    letters,
    bonus,
    selection: [],
    current: '',
    score: 0,
    combo: 0,
    chain: '',
    found: [],
    bestWord: '',
    topWords: [],
    timeLeft: ROUND_SECONDS,
    bonusTime: 0,
    message: '',
    messageGood: true,
    elapsed: 0,
    feverLeft: 0,
    feverCount: 0,
    popups: [],
  };

  function rollBonus() {
    const r = random();
    if (r < BONUS.chance3x) return 3;
    if (r < BONUS.chance3x + BONUS.chance2x) return 2;
    return 1;
  }

  function fillGrid() {
    for (let i = 0; i < CELLS; i += 1) {
      letters[i] = randomLetter(random);
      bonus[i] = rollBonus();
    }
  }

  function reset() {
    fillGrid();
    state.selection = [];
    state.current = '';
    state.score = 0;
    state.combo = 0;
    state.chain = '';
    state.found = [];
    state.bestWord = '';
    state.topWords = [];
    state.timeLeft = ROUND_SECONDS;
    state.bonusTime = 0;
    state.message = '';
    state.messageGood = true;
    state.elapsed = 0;
    state.feverLeft = 0;
    state.feverCount = 0;
    state.popups = [];
  }

  /** Can tile `cell` be added to the selection right now? */
  function canSelect(cell) {
    if (state.selection.includes(cell)) return false;
    if (state.selection.length === 0) {
      // The chain rule: after the first word, a word must start with the
      // last letter of the previous word.
      if (state.chain === '') return true;
      return letters[cell] === state.chain;
    }
    return adjacent(state.selection[state.selection.length - 1], cell);
  }

  function select(cell) {
    if (!canSelect(cell)) return false;
    state.selection.push(cell);
    state.current += letters[cell];
    return true;
  }

  function clearSelection() {
    state.selection = [];
    state.current = '';
  }

  /** Replace the selected tiles with fresh letters (and fresh bonuses). */
  function refill() {
    for (const cell of state.selection) {
      letters[cell] = randomLetter(random);
      bonus[cell] = rollBonus();
    }
  }

  /**
   * Is there any valid word on the grid starting with `letter` (lowercase)?
   * A depth-first search over adjacent tiles, pruned by the prefix set.
   * The chain rule must never dead-end the game, so the caller reshuffles
   * or drops the chain when this says no.
   */
  function hasWordStartingWith(letter) {
    const lower = letters.map((c) => c.toLowerCase());
    const used = new Set();
    function dfs(cell, word) {
      if (word.length >= MIN_WORD && WORDS.has(word)) return true;
      if (word.length >= MAX_LEN || !PREFIXES.has(word)) return false;
      const row = Math.floor(cell / GRID.cols);
      const col = cell % GRID.cols;
      for (let dr = -1; dr <= 1; dr += 1) {
        for (let dc = -1; dc <= 1; dc += 1) {
          if (dr === 0 && dc === 0) continue;
          const r = row + dr;
          const c = col + dc;
          if (r < 0 || r >= GRID.rows || c < 0 || c >= GRID.cols) continue;
          const next = r * GRID.cols + c;
          if (used.has(next)) continue;
          used.add(next);
          if (dfs(next, word + lower[next])) return true;
          used.delete(next);
        }
      }
      return false;
    }
    for (let cell = 0; cell < CELLS; cell += 1) {
      if (lower[cell] !== letter) continue;
      used.add(cell);
      if (dfs(cell, lower[cell])) return true;
      used.delete(cell);
    }
    return false;
  }

  /**
   * After a word is banked, make sure the next word is possible: reshuffle
   * the grid a few times for a word starting with the chain letter, and if
   * there still is none, drop the chain so any letter can start.
   */
  function ensurePlayable() {
    if (state.chain === '') return;
    for (let attempt = 0; attempt < 3; attempt += 1) {
      if (hasWordStartingWith(state.chain.toLowerCase())) return;
      fillGrid();
    }
    state.chain = '';
    state.message += ' No word starts with that letter — chain reset, any letter goes.';
  }

  /**
   * Submit the current word. Returns EVENT_GOOD or EVENT_BAD (0 when there
   * is nothing to submit). Sets the feedback message the renderer shows.
   */
  function submit() {
    const word = state.current;
    if (word.length === 0) return 0;
    if (word.length < MIN_WORD) {
      state.message = `"${word}" is too short — ${MIN_WORD} letters or more.`;
      state.messageGood = false;
      state.combo = 0;
      clearSelection();
      return EVENT_BAD;
    }
    if (!isWord(word.toLowerCase())) {
      state.message = `"${word}" is not in the word list.`;
      state.messageGood = false;
      state.combo = 0;
      clearSelection();
      return EVENT_BAD;
    }
    // Best bonus multiplier among the tiles used, then Fever doubles it.
    let mult = 1;
    for (const cell of state.selection) {
      if (bonus[cell] > mult) mult = bonus[cell];
    }
    const fever = state.feverLeft > 0;
    const points = word.length * word.length * (state.combo + 1) * mult * (fever ? 2 : 1);
    state.score += points;
    state.combo += 1;
    state.found.push({ word, points });
    if (word.length > state.bestWord.length) state.bestWord = word;
    // Keep the three highest-scoring words, best first, for the end screen.
    state.topWords = [...state.found].sort((a, b) => b.points - a.points).slice(0, TOP_WORDS);
    state.chain = word[word.length - 1];
    // Long words buy time.
    let timeAdded = 0;
    if (word.length >= 7) timeAdded = TIME_BONUS.len7;
    else if (word.length >= 5) timeAdded = TIME_BONUS.len5;
    if (timeAdded > 0) {
      state.bonusTime += timeAdded;
      state.timeLeft += timeAdded;
    }
    // Floating score popup over the last tile of the word.
    const lastCell = state.selection[state.selection.length - 1];
    state.popups.push({ cell: lastCell, text: `+${points}`, age: 0, big: mult > 1 || fever });
    // Fever starts at the combo threshold and re-triggers while it lasts.
    let event = EVENT_GOOD;
    if (state.combo >= FEVER.combo && state.feverLeft <= 0) {
      state.feverLeft = FEVER.seconds;
      state.feverCount += 1;
      event |= EVENT_FEVER;
    }
    let msg = `+${points} "${word}"! Combo x${state.combo}.`;
    if (mult > 1) msg += ` Bonus x${mult}!`;
    if (fever) msg += ' Fever x2!';
    if (timeAdded > 0) msg += ` +${timeAdded}s!`;
    if (event & EVENT_FEVER) msg += ' FEVER!';
    state.message = msg;
    state.messageGood = true;
    refill();
    clearSelection();
    ensurePlayable();
    return event;
  }

  /** One fixed step: the timer and the fever clock only run while playing. */
  function step(dt, playing) {
    // Popups age even on the title screen so a staged shot stays clean.
    for (let i = state.popups.length - 1; i >= 0; i -= 1) {
      state.popups[i].age += dt;
      if (state.popups[i].age >= POPUP_SECONDS) state.popups.splice(i, 1);
    }
    if (!playing) return 0;
    state.elapsed += dt;
    state.timeLeft = Math.max(0, ROUND_SECONDS + state.bonusTime - state.elapsed);
    // Time bonus extends beyond the round clock: track it as extra seconds.
    if (state.feverLeft > 0) state.feverLeft = Math.max(0, state.feverLeft - dt);
    if (state.timeLeft <= 0) return EVENT_OVER;
    return 0;
  }

  reset();
  return { state, reset, select, clearSelection, submit, step, canSelect };
}
