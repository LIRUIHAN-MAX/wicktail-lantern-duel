// Wicktail | Run with Node 22.18+ in an empty, writable output folder.
import { cpSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, relative, isAbsolute, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const root = fileURLToPath(new URL('.', import.meta.url));
const output = resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output');
const limits = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function inside(parent: string, candidate: string): boolean {
  const offset = relative(parent, candidate);
  return !isAbsolute(offset) && offset !== '..' && !offset.startsWith('..' + sep);
}

function validateChromeCapture(file: string): void {
  const jpg = readFileSync(file);
  if (jpg.length > limits.screenshots.max_bytes || jpg.length < 20) {
    throw new Error('Bad capture size: ' + file);
  }
  if (jpg.readUInt16BE(0) !== 0xffd8 || jpg.readUInt16BE(jpg.length - 2) !== 0xffd9) {
    throw new Error('Expected a complete JPEG: ' + file);
  }
  // Read the baseline or progressive frame before the start of the scan.
  let pos = 2;
  while (pos + 9 <= jpg.length && jpg[pos] === 0xff) {
    const code = jpg[pos + 1];
    const size = jpg.readUInt16BE(pos + 2);
    if (size < 2 || pos + size + 2 > jpg.length || code === 0xda) break;
    if (code === 0xc0 || code === 0xc2) {
      const height = jpg.readUInt16BE(pos + 5);
      const width = jpg.readUInt16BE(pos + 7);
      if (width === 1280 && height === 800) return;
      throw new Error('Wicktail captures must be 1280 by 800: ' + file);
    }
    pos += size + 2;
  }
  throw new Error('No readable JPEG frame: ' + file);
}

function handInWicktail(): void {
  const folders = ['game', 'screenshots'];
  for (const folder of folders) {
    const original = join(root, folder);
    if (inside(original, output) || inside(output, original)) {
      throw new Error('Choose a different output directory such as out/.');
    }
  }
  const expected = ['01-table.jpg', '02-title.jpg', '03-victory.jpg', '04-defeat.jpg'];
  const shots = join(root, 'screenshots');
  if (readdirSync(shots).sort().join('|') !== expected.join('|')) {
    throw new Error('The screenshot set differs from the four recorded scenes.');
  }
  for (const name of expected) validateChromeCapture(join(shots, name));
  mkdirSync(output, { recursive: true });
  for (const folder of folders) {
    cpSync(join(root, folder), join(output, folder), { recursive: true, force: true });
  }
  const report = buildDossier(output, limits);
  if (Buffer.byteLength(report) > 1.5 * 1024 * 1024) {
    throw new Error('The competition dossier exceeds 1.5 MiB.');
  }
  writeFileSync(join(output, 'dossier.json'), report);
}

handInWicktail();
