# PRISMKEEPER

![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)
![rank](https://make.fun/badge/best-arcade-game-20261201-2000/yudhisutawan77/prismkeeper-arcade/rank.svg)
![reward](https://make.fun/badge/best-arcade-game-20261201-2000/yudhisutawan77/prismkeeper-arcade/reward.svg)

An entry for [Make the best arcade game](https://make.fun/bounty/best-arcade-game-20261201-2000) on make.fun.

## The game in one sentence

Rotate mirrors to bend a single beam of light through every lantern — the same beam burns the shades that block it.

## How it plays

A Prism Heart on the left fires one beam of light across a dark field. Four
mirrors stand in its way; click one (or pick it with the arrow keys and press
R) to turn it 90 degrees and bend the beam around corners. Every lantern the
beam passes through lights up for points, and lighting lanterns quickly in a
row builds a combo multiplier up to x5. Shades drift in from the right and
swallow the beam — route the beam into them to burn them for +25 — but any
shade that reaches the Prism Heart costs a life. Light every lantern to clear
the wave; each wave adds lanterns and faster shades. Three lives, then game
over with the final score.

## Controls

| Input | Action |
|---|---|
| Click a mirror | Turn it 90° |
| ← / → (or A / D) | Pick a mirror |
| R or Space | Turn the picked mirror |
| Enter / click | Start, restart |
| P or Esc | Pause |
| M | Mute |

## Files

- `game/` — the playable game as static files: `index.html` plus `src/` (config, seeded RNG, beam tracing, world, renderer, input, synthesized WebAudio sound, screenshot staging). No libraries, no network requests.
- `screenshots/` — 4 real renders of the game's own code: title, wave 2 in full flow, wave 5, and game over with the final score.
- `main.ts` — the hand-in program (Node 22, standard library only): copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json` with the vendored make.fun library.
- `vendor/makefun-game.ts` — the kit's copy, unchanged.

## Run it

Serve `game/` with any static server and open it in desktop Chrome, e.g.
`node serve.ts` in the kit, or `python3 -m http.server` inside `game/`.
Screenshot scenes are staged deterministically with
`?shot=start|play|wave|end&seed=7`.

## License

MIT. Original game: its own idea, art, sounds and names.
