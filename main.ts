// Entry point: hands the game in. Copies game/ and screenshots/ from this
// repository into the output directory and writes dossier.json with the
// kit's buildDossier, exactly as the bounty requires. Runs on Node 22
// with the standard library only; deterministic: the same repository
// always produces the same output bytes.
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

function clearOutput(dir) {
  mkdirSync(dir, { recursive: true });
  for (const entry of readdirSync(dir)) {
    rmSync(join(dir, entry), { recursive: true, force: true });
  }
}

function main() {
  clearOutput(outDir);
  cpSync(join(repoRoot, 'game'), join(outDir, 'game'), { recursive: true });
  cpSync(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
  const dossier = buildDossier(repoRoot, DOSSIER_CAPS);
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  const shots = readdirSync(join(outDir, 'screenshots')).sort();
  const indexBytes = readFileSync(join(outDir, 'game', 'index.html')).length;
  console.log(`Ember & Rime handed in: game/index.html (${indexBytes} bytes), ${shots.length} screenshots, dossier.json (${dossier.length} bytes)`);
}

main();
