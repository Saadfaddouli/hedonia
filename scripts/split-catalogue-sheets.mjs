import { mkdirSync, readdirSync, writeFileSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';

const root = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const srcDir = join(root, 'public/catalogue/pages');
const outDir = join(root, 'public/catalogue/sheets');
const manifestPath = join(root, 'public/catalogue/sheets.json');

mkdirSync(outDir, { recursive: true });
for (const file of readdirSync(outDir)) unlinkSync(join(outDir, file));

const files = readdirSync(srcDir)
  .filter((name) => /^page-\d+\.jpg$/i.test(name))
  .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

const sheets = [];
let n = 0;

for (const file of files) {
  const pdfPage = Number(file.match(/(\d+)/)?.[1] || 0);
  if (pdfPage === 1) continue;

  const input = join(srcDir, file);
  const meta = await sharp(input).metadata();
  const w = meta.width || 0;
  const h = meta.height || 0;

  if (w / h > 1.4) {
    const half = Math.floor(w / 2);
    for (const [side, left, width] of [
      ['L', 0, half],
      ['R', half, w - half],
    ]) {
      n += 1;
      const name = `sheet-${String(n).padStart(3, '0')}.jpg`;
      await sharp(input)
        .extract({ left, top: 0, width, height: h })
        .jpeg({ quality: 88 })
        .toFile(join(outDir, name));
      sheets.push({ n, file: `/catalogue/sheets/${name}`, pdfPage, side });
    }
  } else {
    n += 1;
    const name = `sheet-${String(n).padStart(3, '0')}.jpg`;
    await sharp(input).jpeg({ quality: 88 }).toFile(join(outDir, name));
    sheets.push({ n, file: `/catalogue/sheets/${name}`, pdfPage, side: 'full' });
  }
}

writeFileSync(manifestPath, JSON.stringify({ total: sheets.length, sheets }, null, 2));
console.log(`OK ${sheets.length} sheets (cover PDF p.1 skip)`);
