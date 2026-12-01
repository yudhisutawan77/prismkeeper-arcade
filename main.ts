// PRISMKEEPER — the hand-in program (Node 22, standard library only).
//
// It copies this repository's game/ and screenshots/ beside this file into
// the output directory and writes /output/dossier.json, the summary the judge
// reads, with the vendored make.fun library. The grader runs it in a fresh
// container with a read-only repository and a writable /output; outside the
// grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps: only text_max_bytes shapes the dossier's bytes; the
// others refuse an entry the scorer would refuse (more than 4 screenshots or
// one over 256 KiB; more than 993 files in game/ or 48 MiB of game files in
// all, or a path under game/ over 1000 bytes).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function fail(message: string): never {
  console.error(`main.ts: ${message}`);
  process.exit(1);
}

mkdirSync(outDir, { recursive: true });
if (!existsSync(join(repoRoot, 'game', 'index.html'))) {
  fail('game/index.html is missing (the page a browser opens, at game/\'s root)');
}
cpSync(join(repoRoot, 'game'), join(outDir, 'game'), { recursive: true });
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
if (existsSync(join(repoRoot, 'screenshots'))) {
  cpSync(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
}

// Pre-flight: count the screenshots and check each one's size before the
// dossier builder sees them, so a bad image fails here with a plain message
// instead of deep inside buildDossier.
const shotDir = join(outDir, 'screenshots');
const shots = existsSync(shotDir)
  ? readdirSync(shotDir).filter((n) => !n.startsWith('.')).sort()
  : [];
if (shots.length < 3 || shots.length > 4) {
  fail(`screenshots/ holds ${shots.length} images (the entry needs 3 or 4)`);
}
for (const name of shots) {
  const bytes = statSync(join(shotDir, name)).size;
  if (bytes > 262144) fail(`screenshots/${name} is ${bytes} bytes (max 262144)`);
}

try {
  writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, caps));
  console.log(`main.ts: wrote ${join(outDir, 'dossier.json')} (${shots.length} screenshots, game/ copied)`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error('main.ts: no dossier.json written: buildDossier refuses this entry:');
  console.error(`  ${err.message}`);
  console.error('  (check game/ and screenshots/ against the caps above, then run again)');
  process.exitCode = 1;
}
