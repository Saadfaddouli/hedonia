/**
 * Remplace fond noir des packshots par texture crème PDF (pas de cadre noir).
 * node scripts/kill-black-bg.mjs
 */
import { readFileSync, writeFileSync, existsSync, readdirSync, statSync, renameSync, unlinkSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { spawnSync } from 'child_process';
import sharp from 'sharp';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const OUT = join(ROOT, 'public/catalogue/products');
const RAW = join(ROOT, 'public/catalogue/extracted-pdfimages');
const PDF24 = join(ROOT, 'public/catalogue/extracted');
const CREAM = join(ROOT, 'public/catalogue/cream-bg.jpg');
const PAGES = join(ROOT, 'public/catalogue/pages');
const LIST = join(ROOT, 'data/pdfimages-list.txt');
const CATALOG = join(ROOT, 'data/catalogue-products.json');

async function ensureCream() {
  if (existsSync(CREAM)) return;
  const page = join(PAGES, 'page-54.jpg');
  const sample = await sharp(page).extract({ left: 1180, top: 20, width: 200, height: 200 }).toBuffer();
  await sharp({
    create: { width: 1600, height: 1600, channels: 3, background: { r: 245, g: 240, b: 232 } },
  })
    .composite([{ input: await sharp(sample).resize(1600, 1600, { fit: 'cover' }).toBuffer() }])
    .jpeg({ quality: 92 })
    .toFile(CREAM);
}

function findRaw(num) {
  const pad = String(num).padStart(3, '0');
  for (const ext of ['.png', '.jpg', '.jpeg', '.jp2']) {
    const fp = join(RAW, `img-${pad}${ext}`);
    if (existsSync(fp)) return fp;
  }
  return null;
}

function materialize(src, dest) {
  if (/\.jp2$/i.test(src)) {
    const r = spawnSync('ffmpeg', ['-y', '-i', src, '-frames:v', '1', '-update', '1', '-q:v', '2', dest], {
      encoding: 'utf8',
    });
    return r.status === 0 && existsSync(dest);
  }
  try {
    spawnSync('node', ['-e', ''], { encoding: 'utf8' });
  } catch {
    /* ignore */
  }
  return false;
}

async function blackRatio(fp) {
  const { data, info } = await sharp(fp)
    .resize(48, 48, { fit: 'inside' })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  let black = 0;
  const n = info.width * info.height;
  for (let i = 0; i < data.length; i += info.channels) {
    const y = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    if (y < 22) black++;
  }
  return black / n;
}

async function killBlackToCream(src, dest, threshold = 52, canvas = 1200) {
  const maxSide = Math.round(canvas * 0.92);
  const resized = await sharp(src)
    .rotate()
    .resize({ width: maxSide, height: maxSide, fit: 'inside' })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { data, info } = resized;
  const w = info.width;
  const h = info.height;

  for (let i = 0; i < data.length; i += 4) {
    const mx = Math.max(data[i], data[i + 1], data[i + 2]);
    if (mx <= threshold) data[i + 3] = 0;
    else if (mx <= threshold + 40) data[i + 3] = Math.round(((mx - threshold) / 40) * 255);
  }

  const copy = Buffer.from(data);
  const idx = (x, y) => (y * w + x) * 4;
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = idx(x, y);
      if (copy[i + 3] === 0) continue;
      let t = 0;
      for (const [dx, dy] of [
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1],
        [-1, -1],
        [1, 1],
        [-1, 1],
        [1, -1],
      ]) {
        if (copy[idx(x + dx, y + dy) + 3] < 20) t++;
      }
      if (t >= 2) {
        const mx = Math.max(copy[i], copy[i + 1], copy[i + 2]);
        if (mx < 95) data[i + 3] = 0;
        else if (mx < 150) data[i + 3] = Math.min(data[i + 3], Math.round(data[i + 3] * 0.3));
      }
    }
  }

  const fg = await sharp(data, { raw: { width: w, height: h, channels: 4 } }).png().toBuffer();
  const left = Math.round((canvas - w) / 2);
  const top = Math.round((canvas - h) / 2);
  await sharp(CREAM)
    .resize(canvas, canvas, { fit: 'cover' })
    .composite([{ input: fg, left, top }])
    .jpeg({ quality: 91 })
    .toFile(dest);
}

function parseList() {
  const rows = [];
  for (const line of readFileSync(LIST, 'utf8').trim().split(/\r?\n/).slice(2)) {
    const p = line.trim().split(/\s+/);
    if (p.length < 12 || p[2] === 'smask') continue;
    const page = +p[0];
    const num = +p[1];
    const w = +p[3];
    const h = +p[4];
    if (w === 908 && h === 888) continue;
    if (w < 300 || h < 240) continue;
    rows.push({ page, num, w, h, area: w * h });
  }
  return rows;
}

async function main() {
  await ensureCream();
  mkdirSync(OUT, { recursive: true });
  const catalog = JSON.parse(readFileSync(CATALOG, 'utf8'));
  const list = parseList();
  const byPage = new Map();
  for (const r of list) {
    if (!byPage.has(r.page)) byPage.set(r.page, []);
    byPage.get(r.page).push(r);
  }
  for (const [, arr] of byPage) arr.sort((a, b) => b.area - a.area);

  let fixed = 0;
  for (const p of catalog.products) {
    const dest = join(OUT, `${String(p.id).replace(/[^a-zA-Z0-9._-]+/g, '_')}.jpg`);
    if (!existsSync(dest)) continue;

    // Skip epicerie crops (already cream, low black)
    const ratio = await blackRatio(dest);
    if (ratio < 0.12) continue;

    const pdfPage = p.source_pdf_page_index != null ? p.source_pdf_page_index + 1 : null;
    const cands = pdfPage ? byPage.get(pdfPage) || [] : [];
    let src = null;
    for (const c of cands) {
      const raw = findRaw(c.num);
      if (!raw) continue;
      const tmp = join(OUT, `_raw-${c.num}.jpg`);
      if (/\.jp2$/i.test(raw)) {
        const ok = spawnSync('ffmpeg', ['-y', '-i', raw, '-frames:v', '1', '-update', '1', '-q:v', '2', tmp], {
          encoding: 'utf8',
        });
        if (ok.status !== 0) continue;
        src = tmp;
      } else {
        await sharp(raw).jpeg({ quality: 92 }).toFile(tmp);
        src = tmp;
      }
      const br = await blackRatio(src);
      if (br > 0.15) break;
      src = null;
    }
    if (!src) src = dest;

    const outTmp = join(OUT, `_kb-${String(p.id).replace(/[^a-zA-Z0-9._-]+/g, '_')}.jpg`);
    await killBlackToCream(src, outTmp);
    try {
      unlinkSync(dest);
    } catch {
      /* ignore */
    }
    renameSync(outTmp, dest);
    fixed++;
  }

  // cleanup
  for (const f of readdirSync(OUT)) {
    if (f.startsWith('_raw-') || f.startsWith('_kb-') || f.startsWith('_src') || f.startsWith('_fix-')) {
      try {
        unlinkSync(join(OUT, f));
      } catch {
        /* ignore */
      }
    }
  }

  console.log(JSON.stringify({ fixed }));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
