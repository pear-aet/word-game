// Letter Link — the screenshot scenes behind ?shot=start|play|end. Each one
// plays the real rules forward from a fresh world, steered by a simple
// autopilot (find a valid word on the grid, spell it, submit it), so the
// frame is what a short game really looks like and the same seed always
// gives the same frame.
import { GRID, MIN_WORD, ROUND_SECONDS, STEP } from './config.js';
import { PREFIXES, WORDS } from './words.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const MAX_LEN = 8;

/** The longest valid word on the grid right now, as a list of cells. */
function findWord(state) {
  const letters = state.letters.map((c) => c.toLowerCase());
  let best = null;
  const path = [];
  const used = new Set();

  function dfs(cell, word) {
    if (word.length >= MIN_WORD && WORDS.has(word)) {
      if (best === null || word.length > best.word.length) best = { word, path: [...path] };
    }
    if (word.length >= MAX_LEN) return;
    if (!PREFIXES.has(word)) return;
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
        path.push(next);
        dfs(next, word + letters[next]);
        path.pop();
        used.delete(next);
      }
    }
  }

  for (let cell = 0; cell < letters.length; cell += 1) {
    // The chain rule: after the first word, a word must start with the
    // last letter of the previous word.
    if (state.chain !== '' && letters[cell] !== state.chain.toLowerCase()) continue;
    used.add(cell);
    path.push(cell);
    dfs(cell, letters[cell]);
    path.pop();
    used.delete(cell);
  }
  return best;
}

/**
 * Spell and submit one word found on the grid; false when none exists.
 * The autopilot always takes the longest word it can see, which is why
 * the play shot shows a real combo building, not a staged one.
 */
function playOneWord(world) {
  const found = findWord(world.state);
  if (found === null) return false;
  for (const cell of found.path) world.select(cell);
  world.submit();
  return true;
}

/**
 * Set `world` to the named scene (start, play or end; any other name is
 * start) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'play') {
    // Three words banked, then a fourth word left half-spelled on screen.
    for (let i = 0; i < 3; i += 1) {
      if (!playOneWord(world)) break;
      for (let s = 0; s < 8 / STEP; s += 1) world.step(STEP, true);
    }
    const found = findWord(world.state);
    if (found !== null) {
      // Spell all but the last letter, so the current word is visible.
      for (let i = 0; i < found.path.length - 1; i += 1) world.select(found.path[i]);
    }
    for (let s = 0; s < 20 / STEP; s += 1) world.step(STEP, true);
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  // End: play until the clock runs out.
  let guard = 0;
  while (world.state.timeLeft > 0 && guard < 400) {
    if (!playOneWord(world)) {
      // No word on this grid: let time pass; the refill after a word
      // changes the letters, so a word usually appears soon.
      for (let s = 0; s < 2 / STEP; s += 1) {
        if (world.step(STEP, true) & EVENT_OVER) break;
      }
    }
    for (let s = 0; s < 3 / STEP; s += 1) {
      if (world.step(STEP, true) & EVENT_OVER) break;
    }
    guard += 1;
  }
  while (world.state.timeLeft > 0) {
    if (world.step(STEP, true) & EVENT_OVER) break;
  }
  return { screen: SCREEN_OVER, best: world.state.score };
}
