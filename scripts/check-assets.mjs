import { log } from 'node:console';
import { readdirSync, readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { join } from 'node:path';

const files = readdirSync('dist', { recursive: true });
const scripts = files.filter(file => file.endsWith('.js'));
const gzipBytes = scripts.reduce((sum, file) =>
  sum + gzipSync(readFileSync(join('dist', file))).length, 0);
log(`JavaScript size: ${(gzipBytes / 1024).toFixed(1)} KiB gzip (budget 90 KiB)`);
if (!scripts.length || gzipBytes > 90 * 1024) throw new Error('Check the generated JavaScript bundle');
if (files.some(file => /\.(csv|duckdb|wasm)$/i.test(file))) {
  throw new Error('Unexpected raw data or database runtime in dist');
}
for (const file of ['robots.txt', 'favicon.svg', 'Andrew-Findlay-CV.pdf', 'Andrew-Findlay-CV-Plain.pdf']) {
  if (!files.includes(file)) throw new Error(`Missing ${file} in dist`);
}
