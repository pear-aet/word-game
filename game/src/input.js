// Letter Link — keyboard and pointer input. One-shot presses (start,
// submit, clear, pause) are queued as bit flags and taken once by the loop,
// so a press between two frames is never lost and never counted twice.
// Pointer positions are reported in canvas CSS pixels; the caller turns
// them into tiles and buttons.

export const ACTION_CONFIRM = 1;
export const ACTION_CLEAR = 2;
export const ACTION_PAUSE = 4;

const CONFIRM = new Set(['Space', 'Enter']);
const CLEAR = new Set(['Backspace', 'Escape']);
const PAUSE = new Set(['KeyP']);

export function createInput(target) {
  // One-shot presses (start, submit, clear, pause) are queued as bit flags
  // and taken once by the loop, so a press between two frames is never lost.
  let actions = 0;
  const pointer = { x: 0, y: 0, down: false, justDown: false, justUp: false };

  window.addEventListener('keydown', (event) => {
    if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
    } else if (CLEAR.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CLEAR;
    } else if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
    } else return;
    event.preventDefault();
  });

  function position(event) {
    const rect = target.getBoundingClientRect();
    pointer.x = event.clientX - rect.left;
    pointer.y = event.clientY - rect.top;
  }

  target.addEventListener('pointerdown', (event) => {
    position(event);
    pointer.down = true;
    pointer.justDown = true;
    event.preventDefault();
  });
  target.addEventListener('pointermove', (event) => {
    position(event);
  });
  target.addEventListener('pointerup', (event) => {
    position(event);
    pointer.down = false;
    pointer.justUp = true;
  });
  target.addEventListener('pointercancel', () => {
    pointer.down = false;
  });
  // A long press on touch would open the context menu over the grid.
  target.addEventListener('contextmenu', (event) => event.preventDefault());
  // A pointer that slides off the canvas mid-drag stops selecting.
  target.addEventListener('pointerleave', () => {
    pointer.down = false;
  });

  return {
    pointer,
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** Clear the pointer's one-shot flags after the loop has read them. */
    takePointer() {
      const taken = { x: pointer.x, y: pointer.y, down: pointer.down, justDown: pointer.justDown, justUp: pointer.justUp };
      pointer.justDown = false;
      pointer.justUp = false;
      return taken;
    },
  };
}
