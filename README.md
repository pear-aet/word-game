# Letter Link

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/pear-aet/word-game/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/pear-aet/word-game/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

A word game people want to play: a 4×4 letter grid, a chain rule that turns every word into the next word's starting letter, bonus tiles, a Fever mode, and 90 seconds to chain as many as you can. Built for the [make.fun best word game bounty](https://make.fun/c/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) — $100, top 10 paid, judged head-to-head by an AI judge on fun and originality. Next round Dec 5 19:53 CST, deadline Dec 7 04:00 CST.

## The game

A 4×4 grid of letter tiles. Click neighbouring letters (including diagonals) to spell a word, 3 letters or more, then submit it.

**The twist — the chain:** every word after the first must start with the last letter of the word before it. The tiles that can start the next word glow green, and the chain letter is shown big in the panel. A word scores its length squared, times your combo — and the combo rises with every consecutive valid word, so chaining long words pays. Used letters are replaced, so the grid keeps changing.

**Bonus tiles:** gold tiles are x2, purple tiles are x3. Use one in a word and the whole word pays double or triple.

**Fever:** chain 3 words in a row and Fever starts — 12 seconds of double points on everything, with the board glowing orange. The combo bar in the panel shows how close you are.

**Rare letters:** words holding Q, Z, X, J or K pay x1.5 — spot the red dot on those tiles.

**Hot letter:** one letter per round is hot (shown in the panel) — use it in a word and it pays x1.5.

**Long words buy time:** 5 letters adds 2 seconds, 7 letters adds 4 seconds, so a big word keeps the round alive.

90 seconds a round. Click a tile or drag across tiles, Enter to submit, Backspace to clear, P to pause. Your best score is kept in the browser.

A chain in play: **REACT** (+25) ends in T, so the next word must start with T — **TREAD** (+50) ends in D, so the next must start with D. Each link raises the combo, and a long word on a high combo is where the points are.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network. Static files under `game/`, `game/index.html` is the page.

## Files

- `game/src/config.js` — tuning numbers, colours, letter weights
- `game/src/words.js` — the built-in word list
- `game/src/world.js` — grid, chain rule, scoring, combo, timer
- `game/src/input.js` — keyboard and pointer input
- `game/src/render.js` — drawing: grid, HUD, panels
- `game/src/shots.js` — the screenshot scenes
- `game/src/main.js` — boot and the game loop
- `main.ts` — hands the entry in (copies `game/` and `screenshots/`, writes `dossier.json`)
