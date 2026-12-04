// Letter Link — a small seeded random generator (mulberry32).
// The same seed gives the same grid, which is what makes the screenshot
// scenes repeatable. A seed is any 32-bit integer; main.js falls back to a
// random one when the URL carries none.

/** Shuffle `array` in place with the seeded generator, Fisher-Yates. */
export function shuffle(random, array) {
  for (let i = array.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    const t = array[i];
    array[i] = array[j];
    array[j] = t;
  }
  return array;
}

export function createRandom(seed) {
  let a = seed | 0;
  return function random() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
