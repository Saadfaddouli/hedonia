/**
 * 1) Consolide Étui Signature SMALL/MEDIUM (4 garnitures = price levels)
 * 2) Crops page-51 uniques + gallery boîtes
 * 3) Kill noir restant + trim cadres
 * 4) Gallery multi-vues (ex. 18024B)
 *
 * node scripts/fix-signature-gallery-black.mjs
 */
import {
  readFileSync,
  writeFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  unlinkSync,
  renameSync,
  copyFileSync,
  statSync,
} from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { spawnSync } from 'child_process';
import sharp from 'sharp';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const CATALOG = join(ROOT, 'data/catalogue-products.json');
const PAGES = join(ROOT, 'public/catalogue/pages');
const OUT = join(ROOT, 'public/catalogue/products');
const RAW = join(ROOT, 'public/catalogue/extracted-pdfimages');
const CREAM = join(ROOT, 'public/catalogue/cream-bg.jpg');
const LIST = join(ROOT, 'data/pdfimages-list.txt');

const ETUI_FILLS = [
  { key: 'chocolats', label: 'Garni chocolats', small: 239, medium: 459, wS: '200g', wM: '400g' },
  { key: 'equinoxe', label: 'Garni Equinoxe', small: 229, medium: 411, wS: '230g', wM: '430g' },
  {
    key: 'dragees-caramel',
    label: 'Garni dragées au caramel',
    small: 194,
    medium: 369,
    wS: '250g',
    wM: '500g',
  },
  {
    key: 'marrons-glaces',
    label: 'Garni marrons glacés',
    small: 355,
    medium: 742,
    wS: '200g',
    wM: '430g',
  },
];

const BOITES_WEIGHTS = [
  { weight_g: 250, weight_label: '250g', price_mad: 275 },
  { weight_g: 350, weight_label: '350g', price_mad: 385 },
  { weight_g: 500, weight_label: '500g', price_mad: 550 },
  { weight_g: 750, weight_label: '750g', price_mad: 825 },
  { weight_g: 1000, weight_label: '1kg', price_mad: 1100 },
];

function safeId(id) {
  return String(id).replace(/[^a-zA-Z0-9._-]+/g, '_');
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

async function padOnCream(buf, dest, canvas = 1200) {
  const fitted = await sharp(buf)
    .resize({ width: Math.round(canvas * 0.92), height: Math.round(canvas * 0.92), fit: 'inside' })
    .toBuffer({ resolveWithObject: true });
  const left = Math.round((canvas - fitted.info.width) / 2);
  const top = Math.round((canvas - fitted.info.height) / 2);
  await sharp(CREAM)
    .resize(canvas, canvas, { fit: 'cover' })
    .composite([{ input: fitted.data, left, top }])
    .jpeg({ quality: 91 })
    .toFile(dest);
}

async function killBlack(src, dest, threshold = 50, canvas = 1200) {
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
    else if (mx <= threshold + 45) data[i + 3] = Math.round(((mx - threshold) / 45) * 255);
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
      ]) {
        if (copy[idx(x + dx, y + dy) + 3] < 25) t++;
      }
      if (t >= 2 && Math.max(copy[i], copy[i + 1], copy[i + 2]) < 100) data[i + 3] = 0;
    }
  }
  const fg = await sharp(data, { raw: { width: w, height: h, channels: 4 } }).png().toBuffer();
  await sharp(CREAM)
    .resize(canvas, canvas, { fit: 'cover' })
    .composite([
      {
        input: fg,
        left: Math.round((canvas - w) / 2),
        top: Math.round((canvas - h) / 2),
      },
    ])
    .jpeg({ quality: 91 })
    .toFile(dest);
}

/** Trim cadre beige/gris uniforme sur les bords */
async function trimFrame(src, dest) {
  const meta = await sharp(src).metadata();
  const { data, info } = await sharp(src).raw().toBuffer({ resolveWithObject: true });
  const w = info.width;
  const h = info.height;
  const ch = info.channels;
  const at = (x, y) => {
    const i = (y * w + x) * ch;
    return [data[i], data[i + 1], data[i + 2]];
  };
  const isEdgeTone = (x, y) => {
    const [r, g, b] = at(x, y);
    // beige/cream paper OR near-white frame line
    const mean = (r + g + b) / 3;
    const warm = r > g - 5 && g > b - 10;
    return mean > 210 && warm;
  };
  let top = 0;
  let bottom = h - 1;
  let left = 0;
  let right = w - 1;
  const rowMostly = (y) => {
    let c = 0;
    for (let x = 0; x < w; x += 4) if (isEdgeTone(x, y)) c++;
    return c > w / 4 / 1.2;
  };
  const colMostly = (x) => {
    let c = 0;
    for (let y = 0; y < h; y += 4) if (isEdgeTone(x, y)) c++;
    return c > h / 4 / 1.2;
  };
  while (top < h * 0.2 && rowMostly(top)) top++;
  while (bottom > h * 0.8 && rowMostly(bottom)) bottom--;
  while (left < w * 0.2 && colMostly(left)) left++;
  while (right > w * 0.8 && colMostly(right)) right--;
  // also detect thin inner frame: sample 8px inset contrast
  const inset = 12;
  if (top < inset) top = 0;
  if (left < inset) left = 0;
  const tw = Math.max(40, right - left + 1);
  const th = Math.max(40, bottom - top + 1);
  if (top > 2 || left > 2 || right < w - 3 || bottom < h - 3) {
    await sharp(src)
      .extract({ left, top, width: tw, height: th })
      .jpeg({ quality: 91 })
      .toFile(dest);
    return true;
  }
  if (src !== dest) copyFileSync(src, dest);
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

function findRaw(num) {
  const pad = String(num).padStart(3, '0');
  for (const ext of ['.jp2', '.png', '.jpg', '.jpeg']) {
    const fp = join(RAW, `img-${pad}${ext}`);
    if (existsSync(fp)) return fp;
  }
  return null;
}

function materializeRaw(num, dest) {
  const src = findRaw(num);
  if (!src) return false;
  if (/\.jp2$/i.test(src)) {
    const r = spawnSync('ffmpeg', ['-y', '-i', src, '-frames:v', '1', '-update', '1', '-q:v', '2', dest], {
      encoding: 'utf8',
    });
    return r.status === 0 && existsSync(dest);
  }
  try {
    copyFileSync(src, dest);
    return true;
  } catch {
    return false;
  }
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
    if (w === 908 && h === 888 || w < 300 || h < 240) continue;
    rows.push({ page, num, w, h, area: w * h });
  }
  return rows;
}

async function cropSignatureAssets() {
  const src = join(PAGES, 'page-51.jpg');
  const m = await sharp(src).metadata();
  const W = m.width;
  const H = m.height;
  const half = Math.floor(W / 2);

  // SMALL open tubes — zone produit gauche haut (sans titre)
  const smallBuf = await sharp(src)
    .extract({ left: 40, top: 100, width: Math.floor(half * 0.52), height: Math.floor(H * 0.34) })
    .jpeg({ quality: 93 })
    .toBuffer();
  // MEDIUM closed 2x2 — gauche bas, sans texte prix
  const mediumBuf = await sharp(src)
    .extract({ left: 40, top: Math.floor(H * 0.5), width: Math.floor(half * 0.48), height: Math.floor(H * 0.4) })
    .jpeg({ quality: 93 })
    .toBuffer();
  // Boîtes open long
  const boiteOpen = await sharp(src)
    .extract({
      left: half + 70,
      top: 55,
      width: Math.floor(half * 0.72),
      height: Math.floor(H * 0.26),
    })
    .jpeg({ quality: 93 })
    .toBuffer();
  // Boîte closed ribbon
  const boiteClosed = await sharp(src)
    .extract({
      left: half + 70,
      top: Math.floor(H * 0.33),
      width: Math.floor(half * 0.34),
      height: Math.floor(H * 0.26),
    })
    .jpeg({ quality: 93 })
    .toBuffer();

  const smallPath = join(OUT, 'sig-etui-small.jpg');
  const mediumPath = join(OUT, 'sig-etui-medium.jpg');
  const boiteA = join(OUT, 'sig-boite-open.jpg');
  const boiteB = join(OUT, 'sig-boite-closed.jpg');
  await padOnCream(smallBuf, smallPath);
  await padOnCream(mediumBuf, mediumPath);
  await padOnCream(boiteOpen, boiteA);
  await padOnCream(boiteClosed, boiteB);
  return {
    small: '/catalogue/products/sig-etui-small.jpg',
    medium: '/catalogue/products/sig-etui-medium.jpg',
    boiteOpen: '/catalogue/products/sig-boite-open.jpg',
    boiteClosed: '/catalogue/products/sig-boite-closed.jpg',
  };
}

async function buildGalleryForProduct(p, listByPage) {
  const gallery = [];
  const pdfPage = p.source_pdf_page_index != null ? p.source_pdf_page_index + 1 : null;
  if (!pdfPage) return gallery;
  const cands = (listByPage.get(pdfPage) || []).slice(0, 6);
  let i = 0;
  for (const c of cands) {
    const tmp = join(OUT, `_gal-${safeId(p.id)}-${i}.jpg`);
    const out = join(OUT, `${safeId(p.id)}-g${i}.jpg`);
    if (!materializeRaw(c.num, tmp)) continue;
    const br = await blackRatio(tmp);
    if (br > 0.15) await killBlack(tmp, out);
    else await padOnCream(tmp, out);
    try {
      unlinkSync(tmp);
    } catch {
      /* ignore */
    }
    if (existsSync(out) && statSync(out).size > 20000) {
      gallery.push(`/catalogue/products/${safeId(p.id)}-g${i}.jpg`);
      i++;
    }
    if (gallery.length >= 3) break;
  }
  return gallery;
}

async function main() {
  await ensureCream();
  mkdirSync(OUT, { recursive: true });
  const catalog = JSON.parse(readFileSync(CATALOG, 'utf8'));
  const sig = await cropSignatureAssets();

  // Remove old 8 etui NOREF + rebuild 2 consolidated
  const dropRe = /^NOREF-etui-signature-/i;
  catalog.products = catalog.products.filter((p) => !dropRe.test(p.id));

  const etuiSmall = {
    id: 'ETUI-SIGNATURE-SMALL',
    name: 'Étui Signature',
    collection_id: 'etuis-signature',
    collection: 'Coffrets Signature',
    format: 'SMALL',
    fill_type: 'etui_signature',
    dimensions: null,
    ref: 'ETUI-SIGNATURE-SMALL',
    has_sku: false,
    packages: ETUI_FILLS.map((f, i) => ({
      kind: 'etui_fill',
      weight_g: parseInt(f.wS, 10) || null,
      weight_label: f.wS,
      price_mad: f.small,
      price_level: i + 1,
      fill_label: f.label,
    })),
    price_min_mad: Math.min(...ETUI_FILLS.map((f) => f.small)),
    price_max_mad: Math.max(...ETUI_FILLS.map((f) => f.small)),
    catalog_pages: [51],
    source_pdf_page_index: 50,
    page_image: sig.small,
    product_image: sig.small,
    gallery: [sig.small, sig.medium],
  };

  const etuiMedium = {
    id: 'ETUI-SIGNATURE-MEDIUM',
    name: 'Étui Signature',
    collection_id: 'etuis-signature',
    collection: 'Coffrets Signature',
    format: 'MEDIUM',
    fill_type: 'etui_signature',
    dimensions: null,
    ref: 'ETUI-SIGNATURE-MEDIUM',
    has_sku: false,
    packages: ETUI_FILLS.map((f, i) => ({
      kind: 'etui_fill',
      weight_g: parseInt(f.wM, 10) || null,
      weight_label: f.wM,
      price_mad: f.medium,
      price_level: i + 1,
      fill_label: f.label,
    })),
    price_min_mad: Math.min(...ETUI_FILLS.map((f) => f.medium)),
    price_max_mad: Math.max(...ETUI_FILLS.map((f) => f.medium)),
    catalog_pages: [51],
    source_pdf_page_index: 50,
    page_image: sig.medium,
    product_image: sig.medium,
    gallery: [sig.medium, sig.small],
  };

  // Update boîtes signature
  let boites = catalog.products.find((p) => p.id === 'NOREF-boites-signature-chocolats');
  if (!boites) {
    boites = {
      id: 'NOREF-boites-signature-chocolats',
      name: 'Boîtes Signature garnies de chocolats',
      collection_id: 'etuis-signature',
      collection: 'Coffrets Signature',
      format: null,
      fill_type: 'chocolat',
      dimensions: null,
      ref: 'NOREF-boites-signature-chocolats',
      has_sku: false,
      catalog_pages: [51],
      source_pdf_page_index: 50,
    };
    catalog.products.push(boites);
  }
  boites.packages = BOITES_WEIGHTS.map((w, i) => ({
    kind: 'chocolate_fill',
    weight_g: w.weight_g,
    weight_label: w.weight_label,
    price_mad: w.price_mad,
    price_level: i + 1,
  }));
  boites.price_min_mad = 275;
  boites.price_max_mad = 1100;
  boites.product_image = sig.boiteOpen;
  boites.page_image = sig.boiteOpen;
  boites.gallery = [sig.boiteOpen, sig.boiteClosed];

  catalog.products.push(etuiSmall, etuiMedium);

  // Kill black on remaining high-black products from originals
  const list = parseList();
  const byPage = new Map();
  for (const r of list) {
    if (!byPage.has(r.page)) byPage.set(r.page, []);
    byPage.get(r.page).push(r);
  }
  for (const [, arr] of byPage) arr.sort((a, b) => b.area - a.area);

  let killed = 0;
  let trimmed = 0;
  for (const p of catalog.products) {
    const dest = join(OUT, `${safeId(p.id)}.jpg`);
    // skip consolidated assets that point to shared files
    if (
      p.product_image &&
      (p.product_image.includes('sig-etui') || p.product_image.includes('sig-boite'))
    ) {
      continue;
    }

    if (existsSync(dest)) {
      const br = await blackRatio(dest);
      if (br > 0.12) {
        const pdfPage = p.source_pdf_page_index != null ? p.source_pdf_page_index + 1 : null;
        const cands = pdfPage ? byPage.get(pdfPage) || [] : [];
        let src = null;
        for (const c of cands) {
          const tmp = join(OUT, `_kbraw-${c.num}.jpg`);
          if (!materializeRaw(c.num, tmp)) continue;
          if ((await blackRatio(tmp)) > 0.12) {
            src = tmp;
            break;
          }
        }
        if (!src) src = dest;
        const tmpOut = join(OUT, `_kbout-${safeId(p.id)}.jpg`);
        await killBlack(src, tmpOut);
        try {
          unlinkSync(dest);
        } catch {
          /* */
        }
        renameSync(tmpOut, dest);
        p.product_image = `/catalogue/products/${safeId(p.id)}.jpg`;
        p.page_image = p.product_image;
        killed++;
      } else {
        // trim beige frame if present
        const tmp = join(OUT, `_trim-${safeId(p.id)}.jpg`);
        const did = await trimFrame(dest, tmp);
        if (did && existsSync(tmp)) {
          try {
            unlinkSync(dest);
          } catch {
            /* */
          }
          renameSync(tmp, dest);
          trimmed++;
        }
      }
    }

    // Gallery for products with multiple embedded views (skip if already set)
    if (!p.gallery || p.gallery.length < 2) {
      if (['18024B', '34846A', '17080XL', '2026-20-LARGE', '2026-21-MEDIUM', '2529-09'].includes(p.id)) {
        const gal = await buildGalleryForProduct(p, byPage);
        if (gal.length >= 2) {
          p.gallery = gal;
          p.product_image = gal[0];
          p.page_image = gal[0];
        } else if (p.product_image) {
          p.gallery = [p.product_image];
        }
      } else if (p.product_image) {
        p.gallery = [p.product_image];
      }
    }
  }

  // Ensure 2026-20/21 share tray gallery but kill black
  for (const id of ['2026-20-LARGE', '2026-21-MEDIUM']) {
    const p = catalog.products.find((x) => x.id === id);
    if (!p) continue;
    const dest = join(OUT, `${safeId(id)}.jpg`);
    const pdfPage = (p.source_pdf_page_index ?? 24) + 1;
    const cands = byPage.get(pdfPage) || [];
    for (const c of cands) {
      const tmp = join(OUT, `_tray-${c.num}.jpg`);
      if (!materializeRaw(c.num, tmp)) continue;
      if ((await blackRatio(tmp)) < 0.2) continue;
      await killBlack(tmp, dest);
      p.product_image = `/catalogue/products/${safeId(id)}.jpg`;
      p.page_image = p.product_image;
      break;
    }
  }

  // cleanup temps
  for (const f of readdirSync(OUT)) {
    if (/^_(kb|gal|trim|tray|sig)/.test(f) || f.startsWith('_kbraw') || f.startsWith('_kbout')) {
      try {
        unlinkSync(join(OUT, f));
      } catch {
        /* */
      }
    }
  }

  catalog.products.sort((a, b) => {
    const c = a.collection.localeCompare(b.collection);
    return c || a.name.localeCompare(b.name) || String(a.format || '').localeCompare(String(b.format || ''));
  });
  catalog.product_count = catalog.products.length;
  catalog.price_level_count = catalog.products.reduce((n, p) => n + (p.packages?.length || 0), 0);
  catalog.fixed_at = new Date().toISOString();

  writeFileSync(CATALOG, JSON.stringify(catalog, null, 2));
  console.log(
    JSON.stringify(
      {
        products: catalog.products.length,
        killed,
        trimmed,
        etuiSmall: etuiSmall.packages.length,
        etuiMedium: etuiMedium.packages.length,
        boitesGallery: boites.gallery?.length,
      },
      null,
      2,
    ),
  );
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
