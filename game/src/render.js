// Letter Link — drawing only: the world's state and the current screen in,
// pixels out. The 1280x720 playfield is scaled to fit the window and
// centred, the margin filled with the backdrop colour. Flat rectangles,
// canvas text for the HUD and the panels. Text that holds a number is
// rebuilt only when the number changes, so a frame allocates nothing.
import { DROP_SECONDS, FEVER, FIELD, FONT, GRID, MIN_WORD, PALETTE, POPUP_SECONDS, RARE_LETTERS, ROUND_SECONDS } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

// Right-hand panel: score, timer, combo, chain letter, current word, message,
// words found, and the Submit / Clear buttons.
const PANEL = { x: 580, y: 120, width: 620, height: 480 };
const BUTTONS = { submit: { x: 580, y: 612, width: 300, height: 56 }, clear: { x: 900, y: 612, width: 300, height: 56 } };
const TITLE_PANEL = { width: 760, top: 118, line: 32, bottom: 66 };

function cachedLabel(prefix) {
  let value = -1;
  let text = '';
  return function label(next) {
    if (next !== value) {
      value = next;
      text = prefix + next;
    }
    return text;
  };
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const scoreLabel = cachedLabel('Score ');
  const bestLabel = cachedLabel('Best ');
  const timeLabel = cachedLabel('');
  const comboLabel = cachedLabel('Combo x');
  const feverLabel = cachedLabel('FEVER x2 — ');

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  /** Canvas CSS pixels into playfield coordinates. */
  function toField(cssX, cssY) {
    const ratio = window.devicePixelRatio || 1;
    return {
      x: (cssX * ratio - view.x) / view.scale,
      y: (cssY * ratio - view.y) / view.scale,
    };
  }

  function tileRect(cell) {
    const row = Math.floor(cell / GRID.cols);
    const col = cell % GRID.cols;
    return {
      x: GRID.x + col * (GRID.tile + GRID.gap),
      y: GRID.y + row * (GRID.tile + GRID.gap),
      width: GRID.tile,
      height: GRID.tile,
    };
  }

  /** Which tile (0-15) holds this field point, or -1. */
  function tileAt(fx, fy) {
    for (let cell = 0; cell < GRID.cols * GRID.rows; cell += 1) {
      const r = tileRect(cell);
      if (fx >= r.x && fx < r.x + r.width && fy >= r.y && fy < r.y + r.height) return cell;
    }
    return -1;
  }

  /** Which button ('submit' | 'clear') holds this field point, or null. */
  function buttonAt(fx, fy) {
    for (const name of ['submit', 'clear']) {
      const b = BUTTONS[name];
      if (fx >= b.x && fx < b.x + b.width && fy >= b.y && fy < b.y + b.height) return name;
    }
    return null;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align) {
    if (!fonts.has(size)) fonts.set(size, `${size}px ${FONT}`);
    context.font = fonts.get(size);
    context.fillStyle = color;
    context.textAlign = align;
    context.fillText(value, x, y);
  }

  function drawGrid(state) {
    const selected = new Set(state.selection);
    const fever = state.feverLeft > 0;
    // Selection path: a line through the selected tiles, in order.
    if (state.selection.length > 1) {
      context.strokeStyle = fever ? PALETTE.fever : PALETTE.accent;
      context.lineWidth = 6;
      context.lineCap = 'round';
      context.beginPath();
      state.selection.forEach((cell, i) => {
        const r = tileRect(cell);
        const cx = r.x + r.width / 2;
        const cy = r.y + r.height / 2;
        if (i === 0) context.moveTo(cx, cy);
        else context.lineTo(cx, cy);
      });
      context.stroke();
    }
    for (let cell = 0; cell < GRID.cols * GRID.rows; cell += 1) {
      const r = tileRect(cell);
      const isSelected = selected.has(cell);
      // When a chain is active and nothing is selected yet, tint the tiles
      // that can start the next word.
      const isChainStart = state.selection.length === 0 && state.chain !== '' && state.letters[cell] === state.chain;
      const mult = state.bonus[cell];
      const isRare = RARE_LETTERS.includes(state.letters[cell]);
      const isHot = state.letters[cell] === state.hotLetter;
      let fill = PALETTE.tile;
      let letterColor = PALETTE.ink;
      if (isSelected) {
        fill = PALETTE.tileSelected;
        letterColor = PALETTE.tileSelectedText;
      } else if (isChainStart) {
        fill = PALETTE.tileChain;
        letterColor = PALETTE.tileChainText;
      } else if (mult === 3) {
        fill = PALETTE.tileBonus3;
        letterColor = PALETTE.tileBonus3Text;
      } else if (mult === 2) {
        fill = PALETTE.tileBonus2;
        letterColor = PALETTE.tileBonus2Text;
      }
      // A refilled tile drops in from above, easing out over DROP_SECONDS.
      const drop = state.dropAge[cell] < DROP_SECONDS ? 1 - state.dropAge[cell] / DROP_SECONDS : 0;
      const dy = drop * drop * -40;
      const inset = drop * 6;
      context.fillStyle = fill;
      context.fillRect(r.x + inset, r.y + dy + inset, r.width - inset * 2, r.height - inset * 2);
      context.strokeStyle = isHot ? PALETTE.fever : fever ? PALETTE.fever : PALETTE.tileEdge;
      context.lineWidth = isSelected || mult > 1 || isHot ? 3 : 2;
      context.strokeRect(r.x + inset, r.y + dy + inset, r.width - inset * 2, r.height - inset * 2);
      context.textBaseline = 'middle';
      text(
        state.letters[cell],
        r.x + r.width / 2,
        r.y + dy + r.height / 2 + 2,
        52,
        letterColor,
        'center',
      );
      // Bonus multiplier badge in the tile's corner.
      if (mult > 1 && !isSelected) {
        context.textBaseline = 'top';
        text(`x${mult}`, r.x + r.width - 10, r.y + dy + 6, 20, letterColor, 'right');
      }
      // Rare letter dot, and a flame mark on the round's hot letter.
      if (isRare && !isSelected) {
        context.fillStyle = PALETTE.accent;
        context.beginPath();
        context.arc(r.x + 14, r.y + dy + r.height - 14, 5, 0, Math.PI * 2);
        context.fill();
      }
      if (isHot && !isSelected) {
        context.textBaseline = 'top';
        text('HOT', r.x + 10, r.y + dy + 6, 16, PALETTE.fever, 'left');
      }
      if (isSelected) {
        const order = state.selection.indexOf(cell) + 1;
        context.textBaseline = 'top';
        text(String(order), r.x + 8, r.y + dy + 6, 18, PALETTE.tileSelectedText, 'left');
      }
    }
  }

  function drawPopups(state) {
    for (const popup of state.popups) {
      const r = tileRect(popup.cell);
      const progress = popup.age / POPUP_SECONDS;
      const rise = progress * 48;
      const alpha = 1 - progress;
      context.globalAlpha = alpha;
      context.textBaseline = 'middle';
      text(
        popup.text,
        r.x + r.width / 2,
        r.y - 8 - rise,
        popup.big ? 40 : 30,
        popup.big ? PALETTE.fever : PALETTE.good,
        'center',
      );
      context.globalAlpha = 1;
    }
  }

  function drawParticles(state) {
    for (const p of state.particles) {
      const r = tileRect(p.cell);
      const cx = r.x + r.width / 2 + p.x;
      const cy = r.y + r.height / 2 + p.y;
      const alpha = 1 - p.age / p.life;
      context.globalAlpha = alpha;
      context.fillStyle = p.big ? PALETTE.fever : PALETTE.accent;
      context.beginPath();
      context.arc(cx, cy, p.big ? 5 : 3.5, 0, Math.PI * 2);
      context.fill();
      context.globalAlpha = 1;
    }
  }

  function drawHud(state, best) {
    const fever = state.feverLeft > 0;
    // Title and timer bar across the top.
    context.textBaseline = 'top';
    text('Letter Link', 96, 28, 44, PALETTE.paper, 'left');
    text(scoreLabel(state.score), 580, 28, 32, PALETTE.paper, 'left');
    text(bestLabel(best), 1080, 28, 32, PALETTE.accentSoft, 'right');
    // Fever banner under the title when it is running.
    if (fever) {
      text(feverLabel(`${Math.ceil(state.feverLeft)}s`), 96, 78, 30, PALETTE.fever, 'left');
    }
    // Timer bar.
    const barX = 96;
    const barY = 96;
    const barW = 1088;
    const barH = 14;
    context.fillStyle = PALETTE.timerBack;
    context.fillRect(barX, barY, barW, barH);
    context.fillStyle = fever ? PALETTE.fever : state.timeLeft <= 10 ? PALETTE.bad : PALETTE.timer;
    context.fillRect(barX, barY, barW * Math.min(1, state.timeLeft / ROUND_SECONDS), barH);
    text(timeLabel(Math.ceil(state.timeLeft) + 's'), 1200, 88, 28, state.timeLeft <= 10 ? PALETTE.bad : PALETTE.paper, 'right');

    // Right panel.
    context.fillStyle = PALETTE.panel;
    context.fillRect(PANEL.x, PANEL.y, PANEL.width, PANEL.height);
    context.strokeStyle = fever ? PALETTE.fever : PALETTE.tileEdge;
    context.lineWidth = fever ? 4 : 2;
    context.strokeRect(PANEL.x, PANEL.y, PANEL.width, PANEL.height);
    const px = PANEL.x + 28;
    context.textBaseline = 'top';
    text(`Chain: ${state.chain === '' ? 'any letter' : `start with ${state.chain}`}`, px, PANEL.y + 22, 30, PALETTE.accent, 'left');
    text(comboLabel(state.combo), PANEL.x + PANEL.width - 28, PANEL.y + 22, 30, PALETTE.muted, 'right');
    // Hot letter of this round, and the combo progress bar to Fever.
    text(`Hot letter: ${state.hotLetter}  (x1.5)`, px, PANEL.y + 56, 20, PALETTE.fever, 'left');
    const comboW = PANEL.width - 56;
    const comboH = 8;
    context.fillStyle = PALETTE.timerBack;
    context.fillRect(px, PANEL.y + 84, comboW, comboH);
    context.fillStyle = fever ? PALETTE.fever : PALETTE.accent;
    context.fillRect(px, PANEL.y + 84, comboW * Math.min(1, state.combo / FEVER.combo), comboH);
    // Current word, big.
    const word = state.current === '' ? '—' : state.current;
    text(word, px, PANEL.y + 104, 52, PALETTE.ink, 'left');
    text(`${state.current.length} letters`, PANEL.x + PANEL.width - 28, PANEL.y + 122, 22, PALETTE.muted, 'right');
    // Feedback message.
    if (state.message !== '') {
      text(state.message, px, PANEL.y + 178, 20, state.messageGood ? PALETTE.good : PALETTE.bad, 'left');
    }
    // Words found.
    text('Words found', px, PANEL.y + 222, 24, PALETTE.muted, 'left');
    const found = state.found;
    const shown = found.slice(Math.max(0, found.length - 6));
    for (let i = 0; i < shown.length; i += 1) {
      const entry = shown[i];
      text(`${entry.word}  +${entry.points}`, px, PANEL.y + 258 + i * 30, 22, PALETTE.ink, 'left');
    }
    if (found.length > 6) {
      text(`… and ${found.length - 6} more`, px, PANEL.y + 258 + 6 * 30, 22, PALETTE.muted, 'left');
    }
    // Buttons.
    for (const name of ['submit', 'clear']) {
      const b = BUTTONS[name];
      const enabled = name === 'submit' ? state.current.length >= MIN_WORD : state.current.length > 0;
      context.fillStyle = name === 'submit' ? (enabled ? PALETTE.accent : PALETTE.tileEdge) : PALETTE.panel;
      context.fillRect(b.x, b.y, b.width, b.height);
      context.strokeStyle = PALETTE.tileEdge;
      context.lineWidth = 2;
      context.strokeRect(b.x, b.y, b.width, b.height);
      context.textBaseline = 'middle';
      text(
        name === 'submit' ? 'Submit  (Enter)' : 'Clear  (Backspace)',
        b.x + b.width / 2,
        b.y + b.height / 2 + 1,
        24,
        name === 'submit' ? PALETTE.tileSelectedText : PALETTE.ink,
        'center',
      );
    }
  }

  function drawPanel(title, lines, prompt) {
    const height = TITLE_PANEL.top + lines.length * TITLE_PANEL.line + TITLE_PANEL.bottom;
    const x = (FIELD.width - TITLE_PANEL.width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = PALETTE.panel;
    context.fillRect(x, y, TITLE_PANEL.width, height);
    context.strokeStyle = PALETTE.tileEdge;
    context.lineWidth = 2;
    context.strokeRect(x, y, TITLE_PANEL.width, height);
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 78, 48, PALETTE.ink, 'center');
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, y + TITLE_PANEL.top + index * TITLE_PANEL.line, 22, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 40, 24, PALETTE.accent, 'center');
  }

  const TITLE_LINES = [
    'Click neighbouring letters to spell a word, 3 letters or more.',
    'The twist — the chain: every word after the first must start',
    'with the last letter of the word before it. Green tiles start it.',
    'Gold tiles are x2, purple tiles are x3 —',
    'use one and the word pays double or triple.',
    'Chain 3 words in a row and FEVER starts:',
    '12 seconds of double points.',
    'Rare letters (Q, Z, X, J, K) pay x1.5 — spot the red dot.',
    'One letter per round is HOT (x1.5) — watch the panel.',
    'Long words buy time: 5 letters +2s, 7 letters +4s.',
    'A word scores its length squared, times your combo.',
    'Used letters are replaced, so the grid keeps changing.',
    '90 seconds. Click a tile, drag across tiles, Enter to submit,',
    'Backspace to clear, P to pause.',
    '',
  ];

  /** Paint one frame: the field, then the HUD or a panel for the screen. */
  function draw(state, screen, best) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    if (screen === SCREEN_TITLE) {
      const lines = TITLE_LINES.slice();
      lines[lines.length - 1] = bestLabel(best);
      drawPanel('Letter Link', lines, 'Press Space or click to start');
      return;
    }
    if (screen === SCREEN_OVER) {
      // The end of a round gets a clean panel on its own, like the title:
      // the score, the words found and the best word, with nothing behind it.
      const lines = [
        `Score ${state.score}`,
        `Words found: ${state.found.length}`,
        state.bestWord === '' ? 'No word found' : `Best word: ${state.bestWord}`,
        state.feverCount > 0 ? `Fever reached ${state.feverCount} time${state.feverCount > 1 ? 's' : ''}` : '',
      ].filter((line) => line !== '');
      // The three highest-scoring words, so the end screen shows what paid.
      for (const entry of state.topWords) lines.push(`${entry.word}  +${entry.points}`);
      lines.push(bestLabel(best));
      drawPanel('Time up!', lines, 'Press Space or click to play again');
      return;
    }
    // Fever glow over the whole field while it runs.
    if (state.feverLeft > 0) {
      context.fillStyle = PALETTE.feverGlow;
      context.fillRect(0, 0, FIELD.width, FIELD.height);
    }
    drawGrid(state);
    drawHud(state, best);
    drawParticles(state);
    drawPopups(state);
    if (screen === SCREEN_PAUSED) {
      drawPanel('Paused', ['The letters will wait for you.'], 'Press P to resume');
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, toField, tileAt, buttonAt };
}
