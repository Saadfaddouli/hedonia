/**
 * Packshot « Le Trio Cachemire » (CC2 + CC3 + CC4) sur fond crème catalogue.
 * public/catalogue/products/TRIO-CC-OPEN.{jpg,webp,avif} → bucket hedonia-media/products/
 *
 * node scripts/build-trio-packshot.mjs [--no-upload]
 */
import sharp from 'sharp';
import { createClient } from '@supabase/supabase-js';
import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { loadEnv } from './_load-env.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIR = join(ROOT, 'public/catalogue/products');
const W = 1600;
const H = 2000;

/** Largeur rendue ∝ côté réel (cm). Ordre = profondeur (fond → devant). */
const LAYERS = [
  { file: 'CC4-g0', cm: 30, x: 0.07, y: 0.09 },
  { file: 'CC3', cm: 28, x: 0.42, y: 0.25 },
  { file: 'CC2', cm: 24, x: 0.08, y: 0.53 },
];
const PX_PER_CM = 30;

async function bgColor() {
  const { data } = await sharp(join(DIR, 'CC3.jpg')).extract({ left: 8, top: 8, width: 24, height: 24 }).raw().toBuffer({ resolveWithObject: true });
  const px = (i) => Math.round((data[i] + data[i + 3] + data[i + 6]) / 3);
  return { r: px(0), g: px(1), b: px(2) };
}

/** Toujours le visuel boîte ouverte (cf. openShots dans src/lib/bundles.ts). */
async function layer({ file, cm, x, y }) {
  const width = Math.round(cm * PX_PER_CM);
  const box = await sharp(join(DIR, `${file}.png`)).trim().resize({ width }).png().toBuffer();
  const meta = await sharp(box).metadata();
  const alpha = await sharp(box).extractChannel('alpha').toBuffer();
  const shadow = await sharp({
    create: { width: meta.width, height: meta.height, channels: 3, background: { r: 60, g: 44, b: 30 } },
  })
    .joinChannel(alpha)
    .linear([1, 1, 1, 0.22], [0, 0, 0, 0])
    .blur(26)
    .png()
    .toBuffer();
  const left = Math.round(x * W);
  const top = Math.round(y * H);
  return [
    { input: shadow, left: left + 10, top: top + 34 },
    { input: box, left, top },
  ];
}

const bg = await bgColor();
const parts = (await Promise.all(LAYERS.map(layer))).flat();
const base = sharp({ create: { width: W, height: H, channels: 3, background: bg } }).composite(parts);
const flat = await base.png().toBuffer();

await sharp(flat).jpeg({ quality: 86, mozjpeg: true }).toFile(join(DIR, 'TRIO-CC-OPEN.jpg'));
await sharp(flat).webp({ quality: 82 }).toFile(join(DIR, 'TRIO-CC-OPEN.webp'));
await sharp(flat).avif({ quality: 58 }).toFile(join(DIR, 'TRIO-CC-OPEN.avif'));
console.log('packshot', W, H, bg);

if (!process.argv.includes('--no-upload')) {
  loadEnv(join(ROOT, '.env'));
  const sb = createClient(process.env.VITE_SUPABASE_URL || process.env.PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false },
  });
  for (const [ext, type] of [
    ['jpg', 'image/jpeg'],
    ['webp', 'image/webp'],
    ['avif', 'image/avif'],
  ]) {
    const { error } = await sb.storage
      .from('hedonia-media')
      .upload(`products/TRIO-CC-OPEN.${ext}`, readFileSync(join(DIR, `TRIO-CC-OPEN.${ext}`)), { contentType: type, upsert: true, cacheControl: '31536000' });
    if (error) throw error;
  }
  console.log('uploaded hedonia-media/products/TRIO-CC-OPEN.*');
}
