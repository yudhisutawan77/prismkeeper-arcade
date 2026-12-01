# PRISMKEEPER — Dossier

**Competition:** Make the best arcade game (`best-arcade-game-20261201-2000`), $100 pot, top 50 paid.
**Entry:** an original arcade game in static files (`game/`), handed in by `main.ts`.

## The game in one sentence

Rotate mirrors to bend a single beam of light through every lantern — the same
beam burns the shades that block it.

## Why this wins

- **One mechanic, learned in ten seconds, mastered over a hundred waves.**
  There is exactly one beam and one verb: turn a mirror. Every decision is
  about routing — light the lanterns, burn the shades, protect the heart —
  and every wave re-deals the board, so the same verb keeps producing new
  puzzles.
- **Risk pays.** Lanterns lit in quick succession chain a combo multiplier up
  to x5, so the greedy route (thread the beam through three lanterns at once)
  scores far more than the safe one. Shades swallow the beam, so the route
  that scores most is also the route most likely to be blocked.
- **Escalation you can read.** Each wave adds a lantern and faster, more
  numerous shades; the board visibly fills up, the combo timer visibly ticks,
  and the wave banner names the new target.
- **Complete arcade game, shown in the screenshots:** score at the top
  centre, lives (hearts) in the top-left corner, best score underneath, wave
  number at the top right, combo under the score — and a game-over screen
  with the final score, wave reached and best score.

## How to play

1. The Prism Heart (left) fires one beam to the right.
2. Click a mirror to turn it 90° (or pick it with ←/→ and press R). A turned
   mirror bends the beam around a corner.
3. The beam lights every lantern it passes through (+100, multiplied by the
   combo). Light them all to clear the wave (+250 + 100/wave bonus).
4. A shade that touches the beam burns (+25) and the beam ends there. A shade
   that reaches the Prism Heart costs one of three lives.
5. Game over at zero lives. Enter or click to play again. Best score is kept
   in the browser.

## Controls

Mouse: hover a mirror to highlight it, click to turn it. Keyboard: ←/→ pick a
mirror, R/Space turn it, P/Esc pause, M mute, Enter start/restart.

## Screenshots (in order)

1. `1-start.png` — title screen over the live board (score 000000, 3 lives, wave 1).
2. `2-play.png` — wave 2 in full flow: the beam bent twice through two lit
   lanterns, score 001250, combo x2, 3 lives, 3 shades closing in.
3. `3-wave.png` — wave 5: 6 lanterns, 5 shades, 2 lives left, combo x3,
   score 004800, wave banner visible.
4. `4-end.png` — game over: FINAL SCORE 6340, wave 4, best 6340, NEW BEST SCORE.

## Tech

- Plain HTML5 canvas + ES modules, no library, no network request, no
  cookies, no service worker. All art is drawn in code; all sound is
  synthesized live with WebAudio.
- Fixed 1/60 s simulation steps; the playfield is a 1280×720 logical area
  scaled to the window.
- Seeded RNG (`?seed=N`): the same seed always deals the same board.
  Screenshot scenes are staged deterministically with
  `?shot=start|play|wave|end&seed=7` and are real states of the game's own
  world (same mirrors, lanterns, shades and beam trace as live play).

## Source outline

- `game/index.html` — page, canvas, status line.
- `game/src/config.js` — tuning numbers, palette, layout.
- `game/src/rng.js` — seeded random (mulberry32).
- `game/src/beam.js` — beam tracing: mirror reflection, lantern pass-through,
  shade burn, wall exit.
- `game/src/world.js` — lanterns, shades, waves, scoring, combo, lives.
- `game/src/render.js` — canvas drawing: field, beam, mirrors, lanterns,
  shades, HUD, title/pause/game-over screens.
- `game/src/input.js` — mouse + keyboard.
- `game/src/audio.js` — synthesized sound effects.
- `game/src/main.js` — boot, fixed-step loop, screen flow, shot staging.
- `game/src/shots.js` — deterministic screenshot scenes.
- `main.ts` — hand-in: copies `game/` + `screenshots/` to `/output`, writes
  `/output/dossier.json` via `vendor/makefun-game.ts` (kit copy, unchanged).
