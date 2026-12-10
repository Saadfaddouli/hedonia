/**
 * Sheets affichées (triptyque, covers stage, pages marques) → AVIF + WebP responsive
 * servis same-origin depuis public/sheets (Netlify, cache immutable).
 * Source : public/catalogue/sheets/*.jpg (1299×1300).
 * Usage : npm run sheets:variants
 */
import { existsSync, mkdirSync, statSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import sharp from 'sharp';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'public', 'catalogue', 'sheets');
const OUT = join(ROOT, 'public', 'sheets');

/** Doit rester aligné avec SHEET_WIDTHS dans src/lib/sheets.ts. */
const WIDTHS = [640, 960, 1300];

const SHEETS = [
  // triptyque + covers familles
  'sheet-009', 'sheet-013', 'sheet-023', 'sheet-031', 'sheet-041', 'sheet-061',
  'sheet-067', 'sheet-075', 'sheet-083', 'sheet-097', 'sheet-101',
  // pages marques
  'sheet-003', 'sheet-005', 'sheet-007',
];

mkdirSync(OUT, { recursive: true });

let total = 0;
for (const name of SHEETS) {
  const input = join(SRC, `${name}.jpg`);
  if (!existsSync(input)) {
    console.warn(`skip ${name} (absent)`);
    continue;
  }
  for (const w of WIDTHS) {
    const base = sharp(input).resize({ width: w, withoutEnlargement: true });
    const avif = join(OUT, `${name}-${w}.avif`);
    const webp = join(OUT, `${name}-${w}.webp`);
    await base.clone().avif({ quality: 52, effort: 6 }).toFile(avif);
    await base.clone().webp({ quality: 78, effort: 6 }).toFile(webp);
    total += statSync(avif).size + statSync(webp).size;
    console.log(
      `${name}-${w}  avif ${(statSync(avif).size / 1024).toFixed(0)}k  webp ${(statSync(webp).size / 1024).toFixed(0)}k`,
    );
  }
}
console.log(`total ${(total / 1024 / 1024).toFixed(2)} Mo → public/sheets`);
