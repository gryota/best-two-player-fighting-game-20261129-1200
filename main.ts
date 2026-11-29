// Ember Clash — entrypoint make.fun (Node 22+, stdlib only).
//
// Menyalin game/ + screenshots/ dari samping file ini ke direktori
// output (MAKEFUN_OUTPUT_DIR, default ./out), lalu menulis
// dossier.json di sana lewat buildDossier dari vendor/makefun-game.ts.
// Dossier itu ringkasan yang dibaca juri; buildDossier mengembalikan
// byte JSON kanonis, jadi ditulis apa adanya — bukan JSON.stringify
// dari objek. Bila buildDossier menolak entri ini, program mencetak
// semua alasan penolakannya (bukan cuma yang pertama) lalu exit 1,
// supaya penyebabnya bisa dibaca di run lokal sebelum submit.
//
// Jalankan:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { closeSync, lstatSync, openSync, readdirSync, readSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  INDEX_HTML_MAX_BYTES,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)));
const outDir = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? join(repoRoot, 'out'));

// Cap scorer untuk bounty ini (gate.json): hanya text_max_bytes yang
// membentuk byte dossier; cap lain menolak entri yang scorer juga
// akan tolak, jadi program gagal di sini, bukan di tangan scorer.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function mustCopy(src: string, dest: string): void {
  if (!existsSync(src)) throw new Error(`missing required directory: ${src}`);
  mkdirSync(dest, { recursive: true });
  cpSync(src, dest, { recursive: true });
}

function main(): void {
  mkdirSync(outDir, { recursive: true });
  mustCopy(join(repoRoot, 'game'), join(outDir, 'game'));
  mustCopy(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'));

  // README wajib menyebut make.fun (badge bounty).
  const readme = readFileSync(join(repoRoot, 'README.md'), 'utf8');
  if (!readme.includes('make.fun')) throw new Error('README missing make.fun badge');

  try {
    writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, caps));
  } catch (err) {
    if (!(err instanceof DossierError)) throw err;
    console.error(formatRefusalReport(outDir, caps, err));
    process.exitCode = 1;
  }
}

// ---- Laporan penolakan dossier -------------------------------------------
// buildDossier berhenti di penolakan pertama yang ditemuinya; fungsi di
// bawah ini memeriksa ulang seluruh entri (game/ + screenshots/) dan
// mengembalikan semua alasan sekaligus, supaya satu run lokal cukup
// untuk memperbaiki semuanya.

interface WalkStats {
  entries: number;
  bytes: number;
  largest: { path: string; bytes: number }[];
  indexBytes: number | null;
  indexIsDir: boolean;
}

function walkGame(gameDir: string): WalkStats {
  const stats: WalkStats = { entries: 0, bytes: 0, largest: [], indexBytes: null, indexIsDir: false };
  const queue = [''];
  while (queue.length > 0) {
    const rel = queue.pop()!;
    const dir = rel === '' ? gameDir : join(gameDir, rel);
    let listing;
    try {
      listing = readdirSync(dir, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const entry of listing) {
      const relPath = rel === '' ? entry.name : `${rel}/${entry.name}`;
      const full = join(gameDir, relPath);
      stats.entries++;
      let st;
      try {
        st = lstatSync(full);
      } catch {
        continue;
      }
      if (st.isDirectory()) {
        if (relPath === 'index.html') stats.indexIsDir = true;
        queue.push(relPath);
      } else if (st.isFile()) {
        stats.bytes += st.size;
        if (relPath === 'index.html') stats.indexBytes = st.size;
        stats.largest.push({ path: relPath, bytes: st.size });
      }
    }
  }
  stats.largest.sort((a, b) => b.bytes - a.bytes);
  return stats;
}

function listRefusals(dir: string, caps: DossierCaps): string[] {
  const problems: string[] = [];
  const fmt = (n: number): string => n.toLocaleString('en-US');

  // game/
  const gameDir = join(dir, 'game');
  let gameExists = false;
  try {
    gameExists = lstatSync(gameDir).isDirectory();
  } catch {
    gameExists = false;
  }
  if (!gameExists) {
    problems.push('dossier: game/ is missing or not a directory (it is a directory of static files, its index.html at its root)');
  } else {
    const stats = walkGame(gameDir);
    if (stats.entries > (caps.game_max_files ?? Infinity)) {
      problems.push(`dossier cap: game/ has ${fmt(stats.entries)} files and directories (max ${fmt(caps.game_max_files!)})`);
    }
    if (stats.bytes > (caps.game_max_bytes ?? Infinity)) {
      const top = stats.largest
        .slice(0, 3)
        .map((f) => `game/${f.path} (${fmt(f.bytes)} bytes)`)
        .join(', ');
      problems.push(`dossier cap: game/'s files come to ${fmt(stats.bytes)} bytes (max ${fmt(caps.game_max_bytes!)}); the largest: ${top}`);
    }
    if (stats.indexIsDir) {
      problems.push('dossier: game/index.html is a directory, not the page');
    } else if (stats.indexBytes === null) {
      problems.push("dossier: game/index.html is missing (the page a browser opens, at game/'s root)");
    } else if (stats.indexBytes > INDEX_HTML_MAX_BYTES) {
      problems.push(`dossier cap: game/index.html is ${fmt(stats.indexBytes)} bytes (max ${fmt(INDEX_HTML_MAX_BYTES)})`);
    }
  }

  // screenshots/
  const shotsDir = join(dir, 'screenshots');
  let shotsExists = false;
  try {
    shotsExists = lstatSync(shotsDir).isDirectory();
  } catch {
    shotsExists = false;
  }
  const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxShotBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  if (!shotsExists) {
    problems.push('dossier: screenshots/ is missing or not a directory (it holds your PNG or JPEG screenshots, the first by name the cover)');
  } else {
    const names = readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (names.length === 0) problems.push('dossier: screenshots/ holds no image (the first by name is the cover)');
    if (names.length > maxShots) {
      problems.push(`dossier cap: screenshots/ has ${fmt(names.length)} files (max ${fmt(maxShots)}): ${names.join(', ')}`);
    }
    const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of names) {
      const full = join(shotsDir, name);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        problems.push(`dossier: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
      }
      const size = lstatSync(full).size;
      if (size > maxShotBytes) {
        problems.push(`dossier cap: screenshots/${name} is ${fmt(size)} bytes (max ${fmt(maxShotBytes)})`);
      }
      const head = Buffer.alloc(8);
      const fd = openSync(full, 'r');
      try {
        readSync(fd, head, 0, 8, 0);
      } finally {
        closeSync(fd);
      }
      const isPng = head.equals(pngMagic);
      const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      if (!isPng && !isJpeg) {
        problems.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG (screenshots/ holds only the images)`);
      }
    }
  }
  return problems;
}

function formatRefusalReport(dir: string, caps: DossierCaps, err: Error): string {
  let problems: string[] = [];
  try {
    problems = listRefusals(dir, caps);
  } catch {
    // File hilang di tengah pemeriksaan: kata-kata buildDossier di bawah
    // tetap menyebut apa yang ditolaknya.
  }
  if (problems.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  const count = problems.length === 1 ? '1 reason' : `${problems.length} reasons`;
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${count}):`,
    ...problems.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join('\n');
}

main();
