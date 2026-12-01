// Input: mouse and keyboard, both driving the same actions.
// Mouse: move to hover a mirror, click to turn it 90 degrees.
// Keyboard: Left/Right (or A/D) cycle the selected mirror, R or Space turns
// it, P or Escape pauses, M mutes, Enter starts or restarts.

export const ACTION_START = 1;
export const ACTION_PAUSE = 2;
export const ACTION_ROTATE = 4;
export const ACTION_NEXT = 8;
export const ACTION_PREV = 16;
export const ACTION_MUTE = 32;

const KEY_ACTIONS = {
  Enter: ACTION_START,
  ' ': ACTION_START,
  p: ACTION_PAUSE,
  P: ACTION_PAUSE,
  Escape: ACTION_PAUSE,
  r: ACTION_ROTATE,
  R: ACTION_ROTATE,
  ArrowRight: ACTION_NEXT,
  ArrowLeft: ACTION_PREV,
  d: ACTION_NEXT,
  D: ACTION_NEXT,
  a: ACTION_PREV,
  A: ACTION_PREV,
  m: ACTION_MUTE,
  M: ACTION_MUTE,
};

export function createInput(canvas) {
  const state = {
    queued: 0,
    mouse: { x: -1, y: -1, clicked: false, clickX: 0, clickY: 0 },
    keysDown: new Set(),
  };

  function toGame(e) {
    const rect = canvas.getBoundingClientRect();
    const sx = 1280 / rect.width;
    const sy = 720 / rect.height;
    return { x: (e.clientX - rect.left) * sx, y: (e.clientY - rect.top) * sy };
  }

  canvas.addEventListener('pointermove', (e) => {
    const p = toGame(e);
    state.mouse.x = p.x;
    state.mouse.y = p.y;
  });
  canvas.addEventListener('pointerdown', (e) => {
    const p = toGame(e);
    state.mouse.x = p.x;
    state.mouse.y = p.y;
    state.mouse.clicked = true;
    state.mouse.clickX = p.x;
    state.mouse.clickY = p.y;
    if (e.button === 0) state.queued |= ACTION_START;
    e.preventDefault();
  });
  window.addEventListener('keydown', (e) => {
    const action = KEY_ACTIONS[e.key];
    if (action !== undefined) {
      state.queued |= action;
      state.keysDown.add(e.key);
      if (e.key === ' ' || e.key.startsWith('Arrow')) e.preventDefault();
    }
  });
  window.addEventListener('keyup', (e) => {
    state.keysDown.delete(e.key);
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  return {
    /** Drain the queued actions since the last call (a bit mask). */
    takeActions() {
      const a = state.queued;
      state.queued = 0;
      return a;
    },
    /** Drain the last mouse click, or null when there was none. */
    takeClick() {
      if (!state.mouse.clicked) return null;
      state.mouse.clicked = false;
      return { x: state.mouse.clickX, y: state.mouse.clickY };
    },
    /** Current mouse position in game coordinates. */
    mouse() {
      return { x: state.mouse.x, y: state.mouse.y };
    },
  };
}
