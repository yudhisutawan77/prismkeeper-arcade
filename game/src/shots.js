// Screenshot staging: build a fixed, readable scene for each shot name and
// hand it back for one paint. These scenes are real states of the game's own
// world — the same mirrors, lanterns, shades and beam the live game uses —
// arranged so each screenshot shows the HUD complete: score at the top,
// lives in the corner, the wave number, and (for `end`) the final score.
//
//   start — the title screen over a live-looking board
//   play  — wave 2 in full flow: beam bent through two lit lanterns, shades mid-field
//   wave  — wave 5, harder: more shades, fewer lives, a combo running
//   end   — game over with the final score

import { createRandom } from './rng.js';
import { resetWave, traceBeamForShot } from './world.js';
import { SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER } from './render.js';

function layMirrors(world, specs) {
  world.mirrors = specs.map((s) => ({ x: s[0], y: s[1], angle: s[2], halfLen: 34 }));
}

function layLanterns(world, spots, litCount) {
  world.lanterns = spots.map((s, i) => ({
    id: i, x: s[0], y: s[1], radius: 22, lit: i < litCount, glow: i < litCount ? 0.8 : 0,
  }));
}

function layShades(world, spots, wave) {
  world.shades = spots.map((s, i) => ({
    id: 1000 + i, x: s[0], y: s[1], baseY: s[1], radius: 20,
    speed: 26 + 5 * (wave - 1), phase: i * 1.7, wobble: 1.2,
  }));
}

function retrace(world) {
  world.beam = traceBeamForShot(world);
}

export function stageShot(name, world, seed) {
  const rnd = createRandom(seed === undefined ? 7 : seed);
  world.random = rnd;
  world.banner = '';
  world.bannerTimer = 0;
  world.flash = 0;
  world.shake = 0;
  world.particles = [];
  world.floats = [];
  world.combo = 1;
  world.comboTimer = 0;

  if (name === 'start') {
    resetWave(world, 1);
    // The beam bends twice: east, up the x=500 line, then east again.
    layMirrors(world, [[500, 386, -Math.PI / 4], [500, 150, -Math.PI / 4], [920, 250, Math.PI / 4], [560, 520, Math.PI / 4]]);
    layLanterns(world, [[500, 200], [900, 150], [1010, 560], [420, 430]], 1);
    layShades(world, [[1180, 300], [1080, 470]], 1);
    world.score = 0;
    world.lives = 3;
    world.wave = 1;
    world.best = 1250;
    retrace(world);
    return { screen: SCREEN_TITLE, best: 1250, hover: -1, selected: -1, time: 1.2 };
  }

  if (name === 'wave') {
    resetWave(world, 5);
    // The beam bends twice: east, down the x=640 line, then east again.
    layMirrors(world, [[640, 386, Math.PI / 4], [640, 620, Math.PI / 4], [380, 210, -Math.PI / 4], [920, 250, -Math.PI / 4]]);
    layLanterns(world, [[640, 560], [1050, 620], [880, 300], [470, 300], [760, 520], [480, 600]], 3);
    layShades(world, [[1150, 240], [990, 430], [1220, 560], [860, 180], [1080, 330]], 5);
    world.score = 4800;
    world.lives = 2;
    world.wave = 5;
    world.best = 4800;
    world.combo = 3;
    world.comboTimer = 3.1;
    world.banner = 'WAVE 5 — 6 LANTERNS';
    world.bannerTimer = 2.0;
    retrace(world);
    return { screen: SCREEN_PLAY, best: 4800, hover: 1, selected: 1, time: 4.6 };
  }

  if (name === 'end') {
    resetWave(world, 4);
    layMirrors(world, [[380, 210, Math.PI / 4], [640, 180, Math.PI / 4], [920, 250, -Math.PI / 4], [560, 520, Math.PI / 4]]);
    layLanterns(world, [[1050, 180], [700, 330], [1010, 560], [420, 430], [860, 300]], 2);
    layShades(world, [[1180, 300]], 4);
    world.score = 6340;
    world.lives = 0;
    world.wave = 4;
    world.best = 6340;
    world.over = true;
    retrace(world);
    return { screen: SCREEN_OVER, best: 6340, hover: -1, selected: -1, time: 8.0 };
  }

  // Default: `play` — wave 2 in full flow, beam bent twice through two lanterns.
  resetWave(world, 2);
  layMirrors(world, [[500, 386, -Math.PI / 4], [500, 150, -Math.PI / 4], [920, 250, Math.PI / 4], [560, 520, Math.PI / 4]]);
  layLanterns(world, [[500, 200], [900, 150], [1010, 560], [420, 430]], 2);
  layShades(world, [[1150, 300], [990, 470], [1220, 580]], 2);
  world.score = 1250;
  world.lives = 3;
  world.wave = 2;
  world.best = 1250;
  world.combo = 2;
  world.comboTimer = 2.4;
  retrace(world);
  return { screen: SCREEN_PLAY, best: 1250, hover: 0, selected: 0, time: 2.8 };
}
