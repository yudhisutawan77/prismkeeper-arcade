// The world: lanterns to light, shades to burn, mirrors to turn, and the
// score that ties them together. One rule: light every lantern to clear the
// wave. Shades drift in from the right; the beam burns the first one it
// touches, but a shade that reaches the heart costs a life.

import {
  FIELD, HEART, MIRROR, LANTERN, SHADE, LIVES,
  COMBO_WINDOW, COMBO_MAX, WAVE_CLEAR_BONUS, WAVE, STEP,
} from './config.js';
import { traceBeam } from './beam.js';

export const EVENT_NONE = 0;
export const EVENT_LIT = 1; // a lantern just lit (chime)
export const EVENT_BURNED = 2; // a shade just burned (zap)
export const EVENT_HIT = 4; // a shade reached the heart (life lost)
export const EVENT_CLEARED = 8; // every lantern lit (wave cleared)
export const EVENT_OVER = 16; // no lives left

const BOUNDS = {
  left: 150, right: FIELD.width - 8,
  top: FIELD.hudHeight + 8, bottom: FIELD.floorY,
};

export function createWorld(random) {
  const world = {
    random,
    score: 0,
    lives: LIVES,
    wave: 1,
    combo: 1,
    comboTimer: 0,
    best: 0,
    time: 0,
    spawnTimer: 2.0,
    banner: '',
    bannerTimer: 0,
    shake: 0,
    flash: 0,
    heart: { ...HEART },
    bounds: BOUNDS,
    mirrors: [],
    lanterns: [],
    shades: [],
    particles: [],
    floats: [],
    beam: { points: [], litIds: [], burnedId: null },
    over: false,
  };
  resetWave(world, 1);
  world.banner = 'WAVE 1 — LIGHT EVERY LANTERN';
  world.bannerTimer = WAVE.bannerSeconds;
  return world;
}

/** Lay out a fresh wave: pick mirror slots and scatter lanterns. */
export function resetWave(world, wave) {
  const rnd = world.random;
  const slots = [...MIRROR.slots];
  // Fisher-Yates shuffle, seeded.
  for (let i = slots.length - 1; i > 0; i--) {
    const j = Math.floor(rnd.next() * (i + 1));
    [slots[i], slots[j]] = [slots[j], slots[i]];
  }
  world.mirrors = slots.slice(0, 4).map((s) => ({
    x: s.x, y: s.y,
    angle: rnd.pick([Math.PI / 4, -Math.PI / 4]),
    halfLen: MIRROR.halfLen,
  }));

  const count = Math.min(WAVE.lanternsBase + wave - 1, WAVE.lanternsMax);
  world.lanterns = [];
  let guard = 0;
  while (world.lanterns.length < count && guard < 400) {
    guard++;
    const x = rnd.range(300, FIELD.width - 90);
    const y = rnd.range(FIELD.hudHeight + 60, FIELD.floorY - 60);
    if (Math.hypot(x - world.heart.x, y - world.heart.y) < 190) continue;
    if (world.mirrors.some((m) => Math.hypot(x - m.x, y - m.y) < 120)) continue;
    if (world.lanterns.some((l) => Math.hypot(x - l.x, y - l.y) < 130)) continue;
    world.lanterns.push({ id: world.lanterns.length, x, y, radius: LANTERN.radius, lit: false, glow: 0 });
  }
  world.shades = [];
  world.spawnTimer = 2.2;
}

export function resetGame(world) {
  world.score = 0;
  world.lives = LIVES;
  world.wave = 1;
  world.combo = 1;
  world.comboTimer = 0;
  world.time = 0;
  world.over = false;
  world.particles = [];
  world.floats = [];
  resetWave(world, 1);
  world.banner = 'WAVE 1 — LIGHT EVERY LANTERN';
  world.bannerTimer = WAVE.bannerSeconds;
}

/** Turn a mirror 90 degrees (click or key). */
export function rotateMirror(world, index) {
  const m = world.mirrors[index];
  if (!m) return;
  m.angle = m.angle === Math.PI / 4 ? -Math.PI / 4 : Math.PI / 4;
  burst(world, m.x, m.y, '#e8b64c', 8);
}

/** The nearest mirror to a point, within 56 px, or -1. */
export function mirrorAt(world, x, y) {
  let best = -1;
  let bestDist = 56;
  world.mirrors.forEach((m, i) => {
    const d = Math.hypot(x - m.x, y - m.y);
    if (d < bestDist) {
      bestDist = d;
      best = i;
    }
  });
  return best;
}

function burst(world, x, y, color, n) {
  for (let i = 0; i < n; i++) {
    const a = world.random.range(0, Math.PI * 2);
    const sp = world.random.range(40, 190);
    world.particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
      life: world.random.range(0.3, 0.8), max: 0.8, color, size: world.random.range(2, 5),
    });
  }
}

function addFloat(world, x, y, text, color) {
  world.floats.push({ x, y, text, color, life: 1.1, max: 1.1 });
}

/** Advance the world one fixed step. `paused` freezes play but not the banner. Returns an event mask. */
export function stepWorld(world, dt) {
  let events = EVENT_NONE;
  world.time += dt;
  if (world.bannerTimer > 0) world.bannerTimer -= dt;
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 3);
  if (world.flash > 0) world.flash = Math.max(0, world.flash - dt * 2.5);
  if (world.comboTimer > 0) {
    world.comboTimer -= dt;
    if (world.comboTimer <= 0) world.combo = 1;
  }

  // The beam, traced fresh every step: it lights lanterns and burns shades.
  world.beam = traceBeam(world);
  for (const id of world.beam.litIds) {
    const lan = world.lanterns[id];
    if (lan && !lan.lit) {
      lan.lit = true;
      lan.glow = 1;
      const pts = LANTERN.basePoints * world.combo;
      world.score += pts;
      addFloat(world, lan.x, lan.y - 30, `+${pts}`, '#ffd166');
      burst(world, lan.x, lan.y, '#ffd166', 14);
      world.combo = Math.min(world.combo + 1, COMBO_MAX);
      world.comboTimer = COMBO_WINDOW;
      events |= EVENT_LIT;
    }
  }
  if (world.beam.burnedId !== null) {
    const shade = world.shades.find((s) => s.id === world.beam.burnedId);
    if (shade) {
      world.score += 25;
      addFloat(world, shade.x, shade.y - 26, '+25', '#ff8fb0');
      burst(world, shade.x, shade.y, '#c77dff', 16);
      world.shades = world.shades.filter((s) => s.id !== shade.id);
      events |= EVENT_BURNED;
    }
  }

  // Shades drift left with a slow wobble; one that reaches the heart bites.
  for (const s of world.shades) {
    s.x -= s.speed * dt;
    s.phase += dt * s.wobble;
    s.y = s.baseY + Math.sin(s.phase) * 26;
    if (s.x < world.heart.x + 46) {
      world.lives -= 1;
      world.shake = 1;
      world.flash = 1;
      world.combo = 1;
      world.comboTimer = 0;
      world.shades = world.shades.filter((o) => o.id !== s.id);
      events |= EVENT_HIT;
      if (world.lives <= 0) {
        world.over = true;
        events |= EVENT_OVER;
      }
      break;
    }
  }

  // Spawn shades from the right edge, faster as waves climb.
  if (!world.over && world.shades.length < SHADE.maxAlive) {
    world.spawnTimer -= dt;
    if (world.spawnTimer <= 0) {
      const interval = Math.max(
        SHADE.spawnInterval * Math.pow(SHADE.spawnScale, world.wave - 1),
        SHADE.minSpawnInterval,
      );
      world.spawnTimer = interval * world.random.range(0.8, 1.3);
      const y = world.random.range(FIELD.hudHeight + 50, FIELD.floorY - 50);
      world.shades.push({
        id: Math.floor(world.random.next() * 1e9),
        x: FIELD.width - 20, y, baseY: y,
        radius: SHADE.radius,
        speed: SHADE.baseSpeed + SHADE.speedPerWave * (world.wave - 1) + world.random.range(-4, 10),
        phase: world.random.range(0, Math.PI * 2),
        wobble: world.random.range(0.8, 1.6),
      });
    }
  }

  // Wave cleared: every lantern lit. Bonus, then the next wave.
  if (!world.over && world.lanterns.length > 0 && world.lanterns.every((l) => l.lit)) {
    const bonus = WAVE_CLEAR_BONUS + 100 * world.wave;
    world.score += bonus;
    world.wave += 1;
    world.combo = 1;
    world.comboTimer = 0;
    resetWave(world, world.wave);
    world.banner = `WAVE ${world.wave} — ${world.lanterns.length} LANTERNS`;
    world.bannerTimer = WAVE.bannerSeconds;
    events |= EVENT_CLEARED;
  }

  // Particles and floating texts age out.
  for (const p of world.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.96;
    p.vy *= 0.96;
    p.life -= dt;
  }
  world.particles = world.particles.filter((p) => p.life > 0);
  for (const f of world.floats) {
    f.y -= 34 * dt;
    f.life -= dt;
  }
  world.floats = world.floats.filter((f) => f.life > 0);
  for (const l of world.lanterns) {
    if (l.glow > 0) l.glow = Math.max(0, l.glow - dt * 1.5);
  }

  return events;
}

/** Re-trace the beam on demand (screenshot staging, after laying a scene out by hand). */
export function traceBeamForShot(world) {
  world.beam = traceBeam(world);
  return world.beam;
}

export { STEP };
