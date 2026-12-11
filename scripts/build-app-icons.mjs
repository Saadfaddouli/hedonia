import sharp from 'sharp';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = join(root, 'public/images/hedonia-Logo.png');
const out = (f) => join(root, 'public/images', f);
const BG = '#ffffff';

const logo = await sharp(src)
  .flatten({ background: BG })
  .trim({ background: BG, threshold: 20 })
  .toBuffer();

/** ratio = largeur max du logo / côté. Maskable : rester dans le cercle sûr (80 %). */
async function icon(size, ratio, file) {
  const inner = Math.round(size * ratio);
  const mark = await sharp(logo)
    .resize(inner, inner, { fit: 'inside' })
    .toBuffer();
  await sharp({ create: { width: size, height: size, channels: 3, background: BG } })
    .composite([{ input: mark, gravity: 'center' }])
    .png()
    .toFile(out(file));
}

await icon(512, 0.72, 'icon-512.png');
await icon(192, 0.72, 'icon-192.png');
await icon(512, 0.56, 'icon-maskable-512.png');
await icon(192, 0.56, 'icon-maskable-192.png');
await icon(180, 0.72, 'apple-touch-icon.png');
console.log('icons ok');
