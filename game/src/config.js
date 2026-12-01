// PRISMKEEPER — tuning, palette and layout in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to
// the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720, hudHeight: 76, floorY: 700 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const HEART = { x: 78, y: 386, radius: 30 };

export const MIRROR = { halfLen: 34, slots: [
  { x: 380, y: 210 },
  { x: 640, y: 180 },
  { x: 920, y: 250 },
  { x: 560, y: 520 },
  { x: 880, y: 560 },
  { x: 1100, y: 430 },
] };

export const LANTERN = { radius: 22, basePoints: 100 };

export const SHADE = {
  radius: 20,
  baseSpeed: 26,
  speedPerWave: 5,
  spawnInterval: 3.4,
  spawnScale: 0.9,
  minSpawnInterval: 1.1,
  maxAlive: 9,
};

export const LIVES = 3;
export const COMBO_WINDOW = 4; // seconds between lantern lights that keeps the chain alive
export const COMBO_MAX = 5;
export const WAVE_CLEAR_BONUS = 250;

/** Seconds a wave banner stays on screen, and the pause between waves. */
export const WAVE = { bannerSeconds: 2.2, lanternsBase: 3, lanternsMax: 7 };

export const PALETTE = {
  backdropTop: '#0a0e22',
  backdropBottom: '#141a38',
  grid: 'rgba(120, 150, 255, 0.07)',
  star: '#cdd8ff',
  hudBar: 'rgba(8, 12, 30, 0.82)',
  hudLine: 'rgba(140, 170, 255, 0.35)',
  text: '#f2f4ff',
  muted: '#9aa7d6',
  gold: '#ffd166',
  goldDim: '#8a6d2f',
  beamCore: '#fff7d6',
  beamGlow: '#ffcf4d',
  mirror: '#e8b64c',
  mirrorEdge: '#8a6d2f',
  lanternLit: '#ffd166',
  lanternUnlit: '#5a6486',
  shadeBody: '#3a2b5e',
  shadeEye: '#ff5d8f',
  heart: '#7fe7ff',
  danger: '#ff5d5d',
  banner: '#ffd166',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'prismkeeper.best';
