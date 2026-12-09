/**
 * Rebuild TOUTES les visuels depuis pdfimages du PDF original 21Mo.
 * INTERDIT : crop de page raster (page-XX.jpg).
 *
 * Sources :
 *  - public/catalogue/pdf-extract/img-*  (pdfimages -all sur hedonia-catalogue-2027-full.pdf)
 *  - data/pdfimages-list-full.txt
 *
 * node scripts/rebuild-from-pdf-extract.mjs
 */
import {
  readFileSync,
  writeFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  unlinkSync,
  copyFileSync,
  renameSync,
  statSync,
} from 'fs';
import { join, dirname, extname } from 'path';
import { fileURLToPath } from 'url';
import { spawnSync } from 'child_process';
import sharp from 'sharp';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const CATALOG = join(ROOT, 'data/catalogue-products.json');
const LIST = join(ROOT, 'data/pdfimages-list-full.txt');
const RAW = join(ROOT, 'public/catalogue/pdf-extract');
const OUT = join(ROOT, 'public/catalogue/products');
const CREAM = join(ROOT, 'public/catalogue/cream-bg.jpg');
const PAGES = join(ROOT, 'public/catalogue/pages');
const REPORT = join(ROOT, 'data/pdf-extract-match-report.json');

/** Épicerie Fine — 4 photos 334² par page, ordre TL TR BL BR */
const EPICERIE_ORDER = {
  54: ["L'INSTANT THÉ", "L'INSTANT CAFÉ", "ÉCRIN D'ORIENT", 'ACCORDS GOURMETS'],
  55: ['DOUCEURS & CHOCOLATS', 'CAFÉ DES GOURMETS', "SAVEURS D'ORIENT", "L'ESSENTIEL FOIE GRAS"],
  56: ["L'ESSENTIEL THÉ", "L'ÉPICURE", "L'ESSENCE DU BASILIC", 'LE PALAIS GOURMAND'],
  57: ['SYMPHONIE THÉ', 'CAFÉ & VANILLE DES ÎLES', "L'ÉVASION ORIENTALE", 'ÉCRIN FOIE GRAS'],
  58: ['LES ICONIQUES HÉDONIA', "L'ORIENT GOURMAND", 'TRÉSOR DE CONFISERIES', 'LES ACCORDS DU THÉ'],
  59: ["L'OR FESTIF", 'CAFÉ & GOURMANDISES', "FOIE GRAS D'EXCEPTION", 'FOIE GRAS DES FÊTES'],
};

const PAGE53 = {
  discovery: ['DISCOVERY BOX'], // imgs 395,397 open/closed — use largest 399 honey? 395+397 discovery, 399 honey
};

function safeId(id) {
  return String(id).replace(/[^a-zA-Z0-9._-]+/g, '_');
}
function norm(s) {
  return String(s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, ' ')
    .trim();
}

function parseList() {
  const rows = [];
  for (const line of readFileSync(LIST, 'utf8').trim().split(/\r?\n/).slice(2)) {
    const p = line.trim().split(/\s+/);
    if (p.length < 12) continue;
    const type = p[2];
    if (type === 'smask') continue;
    const page = +p[0];
    const num = +p[1];
    const w = +p[3];
    const h = +p[4];
    const color = p[5];
    const enc = p[8];
    if (!Number.isFinite(page)) continue;
    if (w === 908 && h === 888) continue; // motif
    if (color === 'gray' && w === 704) continue; // empty frame epicerie
    rows.push({ page, num, w, h, color, enc, area: w * h });
  }
  return rows;
}

function findRaw(num) {
  const pad = String(num).padStart(3, '0');
  for (const ext of ['.jpg', '.jpeg', '.png', '.jp2']) {
    const fp = join(RAW, `img-${pad}${ext}`);
    if (existsSync(fp)) return fp;
  }
  return null;
}

function materialize(num, dest) {
  const src = findRaw(num);
  if (!src) return false;
  if (/\.jp2$/i.test(src)) {
    const r = spawnSync('ffmpeg', ['-y', '-i', src, '-frames:v', '1', '-update', '1', '-q:v', '2', dest], {
      encoding: 'utf8',
    });
    return r.status === 0 && existsSync(dest) && statSync(dest).size > 3000;
  }
  try {
    // normalize to jpg via sharp when possible
    return true; // caller uses sharp on src path
  } catch {
    copyFileSync(src, dest);
    return existsSync(dest);
  }
}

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
  return { variance: sum2 / n - mean * mean, mean, blackRatio: black / n, w: info.width, h: info.height };
}

async function toCreamPackshot(srcPath, destPath, canvas = 1200) {
  const maxSide = Math.round(canvas * 0.9);
  const resized = await sharp(srcPath)
    .rotate()
    .resize({ width: maxSide, height: maxSide, fit: 'inside' })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { data, info } = resized;
  const w = info.width;
  const h = info.height;
  const threshold = 48;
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
      ]) {
        if (copy[idx(x + dx, y + dy) + 3] < 20) t++;
      }
      if (t >= 2 && Math.max(copy[i], copy[i + 1], copy[i + 2]) < 100) data[i + 3] = 0;
    }
  }
  const fg = await sharp(data, { raw: { width: w, height: h, channels: 4 } }).png().toBuffer();
  await sharp(CREAM)
    .resize(canvas, canvas, { fit: 'cover' })
    .composite([
      { input: fg, left: Math.round((canvas - w) / 2), top: Math.round((canvas - h) / 2) },
    ])
    .jpeg({ quality: 92 })
    .toFile(destPath);
}

async function writeProductVisual(num, destPath) {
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
  if (st.variance < 60) {
    try {
      unlinkSync(tmp);
    } catch {
      /* */
    }
    return false; // empty
  }
  if (st.blackRatio > 0.18) {
    await toCreamPackshot(tmp, destPath);
  } else {
    // déjà fond clair (épicerie etc.) — PAS de second pad crème (= cadre)
    const meta = await sharp(tmp).metadata();
    const side = Math.max(meta.width || 800, meta.height || 800, 1000);
    const left = Math.round((side - (meta.width || side)) / 2);
    const top = Math.round((side - (meta.height || side)) / 2);
    const corner = await sharp(tmp)
      .extract({
        left: 2,
        top: 2,
        width: Math.min(24, meta.width || 24),
        height: Math.min(24, meta.height || 24),
      })
      .resize(side, side, { fit: 'cover' })
      .toBuffer();
    await sharp(corner)
      .composite([{ input: await sharp(tmp).toBuffer(), left: Math.max(0, left), top: Math.max(0, top) }])
      .jpeg({ quality: 92 })
      .toFile(destPath);
  }
  try {
    unlinkSync(tmp);
  } catch {
    /* */
  }
  return existsSync(destPath) && statSync(destPath).size > 8000;
}

async function main() {
  await ensureCream();
  mkdirSync(OUT, { recursive: true });
  // remove cancerous page-crop signature assets
  for (const f of ['sig-etui-small.jpg', 'sig-etui-medium.jpg', 'sig-boite-open.jpg', 'sig-boite-closed.jpg']) {
    const fp = join(OUT, f);
    if (existsSync(fp)) unlinkSync(fp);
  }

  const catalog = JSON.parse(readFileSync(CATALOG, 'utf8'));
  const list = parseList();
  const byPage = new Map();
  for (const r of list) {
    if (r.w < 150 || r.h < 150) continue;
    if (!byPage.has(r.page)) byPage.set(r.page, []);
    byPage.get(r.page).push(r);
  }
  for (const [, arr] of byPage) arr.sort((a, b) => b.area - a.area);

  const report = { assigned: [], fails: [], signature: {}, epicerie: [] };

  // --- Signature page 50-51: REAL extracts ---
  // 374 = medium pink etuis, 378 = small group, 388 = boites
  const sigSmall = join(OUT, 'sig-etui-small.jpg');
  const sigMedium = join(OUT, 'sig-etui-medium.jpg');
  const sigBoite = join(OUT, 'sig-boite-open.jpg');
  const sigBoite2 = join(OUT, 'sig-boite-closed.jpg');
  await writeProductVisual(378, sigSmall);
  await writeProductVisual(374, sigMedium);
  await writeProductVisual(388, sigBoite);
  // gallery closed tube
  await writeProductVisual(380, sigBoite2);
  report.signature = { small: 378, medium: 374, boite: 388, tube: 380 };

  for (const p of catalog.products) {
    if (p.id === 'ETUI-SIGNATURE-SMALL') {
      p.product_image = '/catalogue/products/sig-etui-small.jpg';
      p.page_image = p.product_image;
      p.gallery = ['/catalogue/products/sig-etui-small.jpg', '/catalogue/products/sig-etui-medium.jpg'];
    }
    if (p.id === 'ETUI-SIGNATURE-MEDIUM') {
      p.product_image = '/catalogue/products/sig-etui-medium.jpg';
      p.page_image = p.product_image;
      p.gallery = ['/catalogue/products/sig-etui-medium.jpg', '/catalogue/products/sig-etui-small.jpg'];
    }
    if (p.id === 'NOREF-boites-signature-chocolats') {
      p.product_image = '/catalogue/products/sig-boite-open.jpg';
      p.page_image = p.product_image;
      p.gallery = ['/catalogue/products/sig-boite-open.jpg', '/catalogue/products/sig-boite-closed.jpg'];
    }
  }

  // --- Epicerie: 334² only, in document order ---
  const epiMap = new Map(); // norm name → num
  for (const [pageStr, names] of Object.entries(EPICERIE_ORDER)) {
    const page = Number(pageStr);
    const imgs = (byPage.get(page) || []).filter((r) => r.w === 334 && r.h === 334);
    imgs.sort((a, b) => a.num - b.num);
    names.forEach((name, i) => {
      if (imgs[i]) epiMap.set(norm(name), imgs[i].num);
    });
    report.epicerie.push({ page, names, nums: imgs.map((x) => x.num) });
  }
  // page 53 discovery / honey
  const p53 = (byPage.get(53) || []).filter((r) => r.area >= 515 * 297).sort((a, b) => a.num - b.num);
  // 395 discovery closed-ish, 397, 399 honey — assign largest meaningful
  if (p53[0]) epiMap.set(norm('DISCOVERY BOX'), p53[0].num);
  if (p53[1]) epiMap.set(norm('DISCOVERY BOX') + '_g1', p53[1].num);
  if (p53[2]) epiMap.set(norm('HONEY & TEA BOX'), p53[2].num);
  else if (p53[1]) epiMap.set(norm('HONEY & TEA BOX'), p53[1].num);

  /** Index produit par page PDF → répartir les extracts (évite le même hash pour tous). */
  const pageSlot = new Map();

  let ok = 0;
  for (const p of catalog.products) {
    // skip already set signature shared assets
    if (
      p.id === 'ETUI-SIGNATURE-SMALL' ||
      p.id === 'ETUI-SIGNATURE-MEDIUM' ||
      p.id === 'NOREF-boites-signature-chocolats'
    ) {
      ok++;
      report.assigned.push({ id: p.id, source: 'signature-extract' });
      continue;
    }

    let num = epiMap.get(norm(p.name));
    const galExtra = epiMap.get(norm(p.name) + '_g1');

    if (!num) {
      const pdfPage = p.source_pdf_page_index != null ? p.source_pdf_page_index + 1 : null;
      const cands = (pdfPage ? byPage.get(pdfPage) || [] : []).filter((r) => {
        if (r.w < 280 || r.h < 220) return false;
        if (r.color === 'gray') return false;
        if (r.w === 908 && r.h === 888) return false; // motif
        return true;
      });
      const slot = pageSlot.get(pdfPage) || 0;
      pageSlot.set(pdfPage, slot + 1);
      const primary = cands[slot % Math.max(1, cands.length)] || cands[0];
      num = primary?.num || null;
      // gallery: autres cands de la page
      if (cands.length > 1) {
        p._galNums = cands.filter((c) => c.num !== num).slice(0, 2).map((c) => c.num);
      }
    }

    if (!num) {
      report.fails.push({ id: p.id, reason: 'no-extract' });
      continue;
    }

    const dest = join(OUT, `${safeId(p.id)}.jpg`);
    const wrote = await writeProductVisual(num, dest);
    if (!wrote) {
      report.fails.push({ id: p.id, num, reason: 'write-fail' });
      continue;
    }
    p.product_image = `/catalogue/products/${safeId(p.id)}.jpg`;
    p.page_image = p.product_image;

    const gallery = [p.product_image];
    const galNums = p._galNums || (galExtra ? [galExtra] : []);
    delete p._galNums;
    let gi = 0;
    for (const gn of galNums) {
      if (gn === num) continue;
      const gpath = join(OUT, `${safeId(p.id)}-g${gi}.jpg`);
      if (await writeProductVisual(gn, gpath)) {
        gallery.push(`/catalogue/products/${safeId(p.id)}-g${gi}.jpg`);
        gi++;
      }
      if (gallery.length >= 3) break;
    }
    p.gallery = gallery;
    ok++;
    report.assigned.push({ id: p.id, num, gallery: gallery.length });
  }

  catalog.matched_product_images = ok;
  catalog.extract_source = 'pdfimages-full-21mb';
  catalog.image_matched_at = new Date().toISOString();
  writeFileSync(CATALOG, JSON.stringify(catalog, null, 2));
  writeFileSync(REPORT, JSON.stringify(report, null, 2));
  console.log(
    JSON.stringify(
      {
        products: catalog.products.length,
        ok,
        fails: report.fails.length,
        signature: report.signature,
        epiceriePages: report.epicerie.length,
      },
      null,
      2,
    ),
  );
  if (report.fails.length) console.log('FAILS', report.fails.slice(0, 15));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
