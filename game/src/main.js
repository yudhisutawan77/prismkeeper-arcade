// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps (several in a slow frame, none in a fast one), and the
// renderer paints what is there. The game moves between four screens: title,
// play, paused and game over.
//
// ?seed=N fixes the dealt pattern. ?shot=start|play|wave|end (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.

import { STEP, LIVES } from './config.js';
import { createRandom } from './rng.js';
import {
  createWorld, resetGame, stepWorld, rotateMirror, mirrorAt,
  EVENT_LIT, EVENT_BURNED, EVENT_HIT, EVENT_CLEARED, EVENT_OVER,
} from './world.js';
import {
  ACTION_START, ACTION_PAUSE, ACTION_ROTATE, ACTION_NEXT, ACTION_PREV,
  ACTION_MUTE, createInput,
} from './input.js';
import { createRenderer, SCREEN_TITLE, SCREEN_PLAY, SCREEN_PAUSED, SCREEN_OVER } from './render.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem('prismkeeper.best') ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem('prismkeeper.best', String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const staged = stageShot(name, world, seed);
  let painted = 0;
  function paint() {
    renderer.draw(world, staged.screen, staged.best, staged.hover, staged.selected, staged.time);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let selected = 0;
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    audio.unlock();
    audio.start();
    resetGame(world);
    selected = 0;
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce(`Playing. ${LIVES} lives. Light every lantern.`);
  }

  function endGame() {
    screen = SCREEN_OVER;
    if (world.score > best) {
      best = world.score;
      saveBest(best);
    }
    announce(`Game over. Final score ${world.score}. Best ${best}.`);
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
    }
    if (actions & ACTION_START) {
      audio.unlock();
      if (screen === SCREEN_TITLE || screen === SCREEN_OVER) startGame();
      else if (screen === SCREEN_PAUSED) screen = SCREEN_PLAY;
    }
    if (actions & ACTION_PAUSE) {
      if (screen === SCREEN_PLAY) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
      } else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
    }
    if (screen === SCREEN_PLAY) {
      if (actions & ACTION_NEXT) selected = (selected + 1) % world.mirrors.length;
      if (actions & ACTION_PREV) selected = (selected + world.mirrors.length - 1) % world.mirrors.length;
      if (actions & ACTION_ROTATE) {
        rotateMirror(world, selected);
        audio.rotate();
      }
    }
  }

  function handleClick() {
    const click = input.takeClick();
    if (!click) return;
    audio.unlock();
    if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
      startGame();
      return;
    }
    if (screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      return;
    }
    const idx = mirrorAt(world, click.x, click.y);
    if (idx >= 0) {
      selected = idx;
      rotateMirror(world, idx);
      audio.rotate();
    }
  }

  function playSounds(events) {
    if (events & EVENT_LIT) audio.light();
    if (events & EVENT_BURNED) audio.burn();
    if (events & EVENT_HIT) audio.hit();
    if (events & EVENT_CLEARED) audio.clear();
  }

  function step() {
    const events = stepWorld(world, STEP);
    playSounds(events);
    if (events & EVENT_OVER) endGame();
    else if (events & EVENT_CLEARED) announce(`Wave ${world.wave}. ${world.lanterns.length} lanterns.`);
    else if (events & EVENT_HIT) announce(world.lives === 1 ? 'Hit. 1 life left.' : `Hit. ${world.lives} lives left.`);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    handleClick();
    if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    const mouse = input.mouse();
    const hover = screen === SCREEN_PLAY ? mirrorAt(world, mouse.x, mouse.y) : -1;
    renderer.draw(world, screen, best, hover, selected, now / 1000);
  }

  // Leaving the tab pauses a running game rather than letting shades drift unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Prismkeeper. Press Enter or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
