// Scorching Derby — the entry point the make.fun harness runs (Node 22,
// standard library only). It gathers this directory's game/ and
// screenshots/ into the output directory and writes dossier.json, the
// summary the judge reads, using the vendored make.fun library.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Run it twice: the dossier.json it writes is byte-identical both times.
// Serve the game locally with `node serve.ts`, then open
// http://localhost:8080.

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

// The scorer's own caps (reference/gate.json): the text cap shapes the
// dossier bytes; the rest refuse an entry the scorer would refuse
// (more than 4 screenshots or one over 256 KiB; more than 993 files in
// game/ or 48 MiB of game files in all, or a path under game/ over
// 1000 bytes: game/ counts beside /output's own 1000-entry cap).
const CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

/** The dossier itself may not pass 1,572,864 bytes. */
const DOSSIER_LIMIT = 1572864;

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/** Copy a directory tree, plain files and directories only. */
function copyTree(src: string, dest: string): void {
  mkdirSync(dest, { recursive: true });
  for (const entry of readdirSync(src, { withFileTypes: true })) {
    const from = join(src, entry.name);
    const to = join(dest, entry.name);
    if (entry.isDirectory()) copyTree(from, to);
    else if (entry.isFile()) cpSync(from, to);
  }
}

// ---- refusal report: what buildDossier refused, in plain words ----

/**
 * A short report for when buildDossier refuses: its own words first,
 * then the two measurements that usually explain it — every
 * screenshot's size, and game/'s entry count and total bytes.
 */
function reportRefusal(dir: string, err: Error): string {
  const lines: string[] = [`main.ts: no dossier.json written: ${err.message}`];
  try {
    const shots = readdirSync(join(dir, 'screenshots'))
      .filter((n) => !n.startsWith('.'))
      .sort();
    lines.push(`screenshots/ (${shots.length} files, max 4):`);
    for (const name of shots) {
      const bytes = statSync(join(dir, 'screenshots', name)).size;
      lines.push(`  ${name}: ${bytes} bytes${bytes > 262144 ? ' — OVER 256 KiB' : ''}`);
    }
  } catch {
    lines.push('screenshots/: cannot be read');
  }
  try {
    let entries = 0;
    let total = 0;
    const walk = (d: string): void => {
      for (const e of readdirSync(d, { withFileTypes: true })) {
        entries++;
        const p = join(d, e.name);
        if (e.isDirectory()) walk(p);
        else if (e.isFile()) total += statSync(p).size;
      }
    };
    walk(join(dir, 'game'));
    lines.push(`game/: ${entries} entries (max 993), ${total} bytes in all (max 48 MiB)`);
  } catch {
    lines.push('game/: cannot be read');
  }
  return lines.join('\n');
}

// ---- the run ----

function main(): number {
  mkdirSync(out, { recursive: true });
  copyTree(join(here, 'game'), join(out, 'game'));
  if (existsSync(join(here, 'screenshots'))) {
    copyTree(join(here, 'screenshots'), join(out, 'screenshots'));
  }
  let dossier: Uint8Array;
  try {
    dossier = buildDossier(out, CAPS);
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(reportRefusal(out, err));
      return 1;
    }
    throw err;
  }
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log(`dossier.json written: ${dossier.length} bytes (limit ${DOSSIER_LIMIT})`);
  return 0;
}

process.exitCode = main();
