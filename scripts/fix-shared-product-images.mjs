/**
 * Corrige les packs shots partagés à tort (même hash, produits différents).
 * node scripts/fix-shared-product-images.mjs
 */
import { existsSync, readFileSync, writeFileSync, unlinkSync, statSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { spawnSync } from 'child_process';
import sharp from 'sharp';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CATALOG = join(ROOT, 'data/catalogue-products.json');
const RAW = join(ROOT, 'public/catalogue/pdf-extract');
const OUT = join(ROOT, 'public/catalogue/products');
const CREAM = join(ROOT, 'public/catalogue/cream-bg.jpg');
const LIST = join(ROOT, 'data/pdfimages-list-full.txt');

/** Assignations manuelles vérifiées (pdfimages num → product id) */
const FORCE = {
  'SFT25-OCT-1740': { nums: [87, 85], packages: [
    { kind: 'chocolate_fill', weight_g: 360, weight_label: '360g', price_mad: 670, price_level: 1 },
    { kind: 'chocolate_fill', weight_g: 520, weight_label: '520g', price_mad: 846, price_level: 2 },
  ]},
  'SFT25-OCT-1260': { nums: [82, 89], packages: [
    { kind: 'chocolate_fill', weight_g: 600, weight_label: '600g', price_mad: 1140, price_level: 1 },
  ]},
  '2529-09': { nums: [184, 185, 186] },
  'HANDLE-GARNI': { nums: [202, 198] },
  '1405S-MEDIUM': { nums: [198, 200] },
  '1405L-LARGE': { nums: [200, 198] },
};

function findRaw(num) {
  const pad = String(num).padStart(3, '0');
  for (const ext of ['.jpg', '.jpeg', '.png', '.jp2']) {
    const fp = join(RAW, `img-${pad}${ext}`);
    if (existsSync(fp)) return fp;
  }
  return null;
}

async function varianceOf(fp) {
  const { data, info } = await sharp(fp)
    .resize(48, 48, { fit: 'inside' })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  let sum = 0;
  let sum2 = 0;
  let black = 0;
  const n = info.width * info.height;
  for (let i = 0; i < data.length; i += info.channels) {
    const y = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    sum += y;
    sum2 += y * y;
    if (y < 22) black++;
  }
  const mean = sum / n;
  return { variance: sum2 / n - mean * mean, blackRatio: black / n };
}

async function toCreamPackshot(srcPath, destPath, canvas = 1400) {
  const maxSide = Math.round(canvas * 0.92);
  const resized = await sharp(srcPath)
    .rotate()
    .resize({ width: maxSide, height: maxSide, fit: 'inside' })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { data, info } = resized;
  const threshold = 48;
  for (let i = 0; i < data.length; i += 4) {
    const mx = Math.max(data[i], data[i + 1], data[i + 2]);
    if (mx <= threshold) data[i + 3] = 0;
    else if (mx <= threshold + 40) data[i + 3] = Math.round(((mx - threshold) / 40) * 255);
  }
  const fg = await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } })
    .png()
    .toBuffer();
  await sharp(CREAM)
    .resize(canvas, canvas, { fit: 'cover' })
    .composite([
      {
        input: fg,
        left: Math.round((canvas - info.width) / 2),
        top: Math.round((canvas - info.height) / 2),
      },
    ])
    .jpeg({ quality: 93 })
    .toFile(destPath);
}

async function writeVisual(num, destPath) {
  const src = findRaw(num);
  if (!src) return false;
  const tmp = destPath + '.tmp.jpg';
  if (/\.jp2$/i.test(src)) {
    const ok = spawnSync('ffmpeg', ['-y', '-i', src, '-frames:v', '1', '-update', '1', '-q:v', '2', tmp], {
      encoding: 'utf8',
    });
    if (ok.status !== 0) return false;
  } else {
    await sharp(src).rotate().jpeg({ quality: 95 }).toFile(tmp);
  }
  const st = await varianceOf(tmp);
  if (st.variance < 50) {
    try {
      unlinkSync(tmp);
    } catch {
      /* */
    }
    return false;
  }
  if (st.blackRatio > 0.15) await toCreamPackshot(tmp, destPath);
  else {
    const meta = await sharp(tmp).metadata();
    const side = Math.max(meta.width || 1000, meta.height || 1000, 1200);
    const left = Math.round((side - (meta.width || side)) / 2);
    const top = Math.round((side - (meta.height || side)) / 2);
    const corner = await sharp(tmp)
      .extract({ left: 2, top: 2, width: Math.min(24, meta.width || 24), height: Math.min(24, meta.height || 24) })
      .resize(side, side, { fit: 'cover' })
      .toBuffer();
    await sharp(corner)
      .composite([{ input: await sharp(tmp).toBuffer(), left: Math.max(0, left), top: Math.max(0, top) }])
      .jpeg({ quality: 93 })
      .toFile(destPath);
  }
  try {
    unlinkSync(tmp);
  } catch {
    /* */
  }
  return existsSync(destPath) && statSync(destPath).size > 5000;
}

const catalog = JSON.parse(readFileSync(CATALOG, 'utf8'));
const byId = new Map(catalog.products.map((p) => [p.id, p]));
const log = [];

for (const [id, spec] of Object.entries(FORCE)) {
  const p = byId.get(id);
  if (!p) {
    log.push({ id, ok: false, reason: 'missing-product' });
    continue;
  }
  if (spec.packages) {
    p.packages = spec.packages;
    p.price_min_mad = Math.min(...spec.packages.map((x) => x.price_mad));
    p.price_max_mad = Math.max(...spec.packages.map((x) => x.price_mad));
  }

  const gallery = [];
  let gi = 0;
  for (const num of spec.nums) {
    const dest =
      gi === 0
        ? join(OUT, `${id}.jpg`)
        : join(OUT, `${id}-g${gi - 1}.jpg`);
    const wrote = await writeVisual(num, dest);
    if (!wrote) {
      log.push({ id, num, ok: false, reason: 'write-fail' });
      continue;
    }
    const url =
      gi === 0
        ? `/catalogue/products/${id}.jpg`
        : `/catalogue/products/${id}-g${gi - 1}.jpg`;
    gallery.push(url);
    gi++;
  }
  if (!gallery.length) continue;
  p.product_image = gallery[0];
  p.page_image = gallery[0];
  p.gallery = gallery;
  log.push({ id, ok: true, gallery, nums: spec.nums });
}

catalog.image_fixed_at = new Date().toISOString();
writeFileSync(CATALOG, JSON.stringify(catalog, null, 2));
console.log(JSON.stringify(log, null, 2));
void LIST;
