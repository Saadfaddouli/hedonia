/**
 * Matching packshot produit ↔ PDF24 / pdfimages (plus de raster page entière).
 *
 * node scripts/match-product-images.mjs
 */
import {
  readFileSync,
  writeFileSync,
  mkdirSync,
  existsSync,
  readdirSync,
  copyFileSync,
  statSync,
  unlinkSync,
} from 'fs';
import { join, dirname, extname } from 'path';
import { fileURLToPath } from 'url';
import { spawnSync } from 'child_process';
import sharp from 'sharp';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const CATALOG = join(ROOT, 'data/catalogue-products.json');
const PDF_LIST = join(ROOT, 'data/pdfimages-list.txt');
const PDF24_DIR = join(ROOT, 'public/catalogue/extracted');
const RAW_DIR = join(ROOT, 'public/catalogue/extracted-pdfimages');
const OUT_DIR = join(ROOT, 'public/catalogue/products');
const MAP_OUT = join(ROOT, 'data/product-image-map.json');

const NAME_BY_REF = {
  '2026-21': 'TRAY COLLECTION PRIVÉE',
  '2026-20': 'TRAY COLLECTION PRIVÉE',
  '2026-19': 'WATCH BOX',
  '2529-09': 'BUTLER TRAY COLLECTION PRIVEE',
  'ALM2529-01': 'BOX COLLECTION PRIVÉE',
  'ALM2529-02': 'BOX COLLECTION PRIVÉE',
  'ALM2529-14': 'JEWELLERY BOX',
  '1405S': 'INTRECCIATO TRAY',
  '1482S': 'SADDLE',
  '17079L': 'COFFRET GOURMANDISES',
  '17080XL': 'LIVRE « HAMLET »',
  FAKIA: 'FAKIA',
  PLUME: 'PLUME',
  PAON: 'PAON',
  A39424: 'EDIT AMBER',
  A03725: 'EDIT AMBER',
  D16: 'EDIT AMBER',
  A01717: 'MALACHITE',
  D25: 'MIRROR BOWL',
  '527325-1': 'LIVE EDGE',
  'SFT25-OCT-1501': 'IVORY',
  'SFT25-OCT-1823': 'PLATTER',
};

const GARNI_BY_REF = {
  '2026-21': { price_mad: 4429, fill_label: 'Garni confiserie + épicerie fine' },
  '2026-20': { price_mad: 5664, fill_label: 'Garni confiserie + épicerie fine' },
  '2529-09': { price_mad: 8700, fill_label: 'Garni confiserie + épicerie fine' },
};

function isMotif(bytes, w, h) {
  if (w === 908 && h === 888) return true;
  if (bytes >= 900000 && bytes <= 970000 && w >= 800) return true;
  return false;
}

function parsePdfImagesList(text) {
  const rows = [];
  for (const line of text.trim().split(/\r?\n/).slice(2)) {
    const parts = line.trim().split(/\s+/);
    if (parts.length < 12) continue;
    const page = +parts[0];
    const num = +parts[1];
    const type = parts[2];
    const w = +parts[3];
    const h = +parts[4];
    if (!Number.isFinite(page) || type === 'smask') continue;
    rows.push({ page, num, type, w, h, area: w * h, bytesHint: parts[14] || '' });
  }
  return rows;
}

function findRawFile(num) {
  const pad = String(num).padStart(3, '0');
  for (const ext of ['.png', '.jpg', '.jpeg', '.jp2', '.tif', '.tiff']) {
    const p = join(RAW_DIR, `img-${pad}${ext}`);
    if (existsSync(p)) return p;
  }
  // non-padded fallback
  for (const f of readdirSync(RAW_DIR)) {
    if (f.startsWith(`img-${pad}.`) || f === `img-${num}.png`) return join(RAW_DIR, f);
  }
  return null;
}

function pdfPageForProduct(p) {
  if (p.source_pdf_page_index != null && Number.isFinite(p.source_pdf_page_index)) {
    return p.source_pdf_page_index + 1;
  }
  if (p.page_image) {
    const m = String(p.page_image).match(/\/catalogue\/pages\/page-(\d+)/i);
    if (m) return Number(m[1]);
    // already a products path — keep previous pdf page from catalog_pages heuristic
  }
  if (Array.isArray(p.catalog_pages) && p.catalog_pages.length) {
    // printed page ≈ PDF page for late sections; for early spreads printed≈2*pdf.
    // Prefer explicit page_image; fallback printed if ≤ 61
    const printed = p.catalog_pages[0];
    if (printed <= 61) return printed;
  }
  return null;
}

function safeFileId(id) {
  return String(id).replace(/[^a-zA-Z0-9._-]+/g, '_');
}

function convertToJpeg(src, dest) {
  try {
    const r = spawnSync(
      'ffmpeg',
      ['-y', '-i', src, '-frames:v', '1', '-update', '1', '-q:v', '3', dest],
      { encoding: 'utf8' },
    );
    if (r.status === 0 && existsSync(dest) && statSync(dest).size > 1000) return true;
  } catch {
    /* fallthrough */
  }
  return false;
}

async function buildPdf24ByDims() {
  const map = new Map();
  if (!existsSync(PDF24_DIR)) return map;
  for (const f of readdirSync(PDF24_DIR)) {
    if (!/\.(png|jpe?g)$/i.test(f)) continue;
    const fp = join(PDF24_DIR, f);
    const bytes = statSync(fp).size;
    let w = 0;
    let h = 0;
    try {
      const m = await sharp(fp).metadata();
      w = m.width;
      h = m.height;
    } catch {
      continue;
    }
    if (isMotif(bytes, w, h) || w < 200 || h < 200) continue;
    const key = `${w}x${h}`;
    if (!map.has(key)) map.set(key, []);
    map.get(key).push({ n: parseInt(f, 10), f, bytes, w, h, path: fp });
  }
  return map;
}

async function materialize(src, destJpg) {
  const ext = extname(src).toLowerCase();
  if (ext === '.jp2' || ext === '.jpx' || ext === '.j2k') {
    return convertToJpeg(src, destJpg);
  }
  try {
    await sharp(src).rotate().jpeg({ quality: 88, mozjpeg: true }).toFile(destJpg);
    return true;
  } catch {
    return convertToJpeg(src, destJpg);
  }
}

async function main() {
  mkdirSync(OUT_DIR, { recursive: true });
  const catalog = JSON.parse(readFileSync(CATALOG, 'utf8'));
  const listRows = parsePdfImagesList(readFileSync(PDF_LIST, 'utf8'));
  const byPage = new Map();
  for (const r of listRows) {
    if (isMotif(0, r.w, r.h)) continue;
    if (r.w < 280 || r.h < 220) continue;
    if (!byPage.has(r.page)) byPage.set(r.page, []);
    byPage.get(r.page).push(r);
  }
  for (const [, list] of byPage) list.sort((a, b) => b.area - a.area);

  const pdf24ByDims = await buildPdf24ByDims();
  const mapReport = [];
  let matched = 0;
  let fromPdf24 = 0;

  for (const p of catalog.products) {
    const refBase = String(p.ref || p.id).replace(/-(SMALL|MEDIUM|LARGE|XS|XL)$/i, '');
    if (NAME_BY_REF[refBase]) p.name = NAME_BY_REF[refBase];
    else if (NAME_BY_REF[p.ref]) p.name = NAME_BY_REF[p.ref];

    const garni = GARNI_BY_REF[refBase] || GARNI_BY_REF[p.ref];
    if (garni) {
      p.packages = p.packages || [];
      const exists = p.packages.some(
        (x) => x.kind === 'epicerie_fine_fill' && x.price_mad === garni.price_mad,
      );
      if (!exists) {
        p.packages.push({
          kind: 'epicerie_fine_fill',
          weight_g: null,
          weight_label: null,
          price_mad: garni.price_mad,
          price_level: p.packages.length + 1,
          fill_label: garni.fill_label,
        });
      }
    }

    const prices = (p.packages || []).map((x) => x.price_mad).filter(Number.isFinite);
    if (prices.length) {
      p.price_min_mad = Math.min(...prices);
      p.price_max_mad = Math.max(...prices);
    }

    // Si page_image pointe déjà vers /catalogue/products, recalculer via source index
    let pdfPage = null;
    if (p.source_pdf_page_index != null) pdfPage = p.source_pdf_page_index + 1;
    else if (p.catalog_pages?.[0] && p.catalog_pages[0] <= 61) pdfPage = p.catalog_pages[0];
    // curated noref stockait page-XX du dossier pages (= PDF page)
    const curatedPage = String(p.page_image || '').match(/\/catalogue\/pages\/page-(\d+)/i);
    if (!pdfPage && curatedPage) pdfPage = Number(curatedPage[1]);
    // fallback: previous match left products path — use catalog_pages
    if (!pdfPage && p.catalog_pages?.[0]) {
      const printed = p.catalog_pages[0];
      // heuristic spreads: printed 48 → pdf ~25 already handled via source_pdf_page_index
      pdfPage = printed <= 61 ? printed : null;
    }

    const usable = (pdfPage ? byPage.get(pdfPage) || [] : []).slice();
    let pick = usable[0] || null;
    if (p.fill_type === 'epicerie_fine' && usable.length > 1) {
      pick = usable[Math.min(1, usable.length - 1)];
    }

    let publicPath = null;
    let source = null;

    if (pick) {
      const dimKey = `${pick.w}x${pick.h}`;
      const pdf24Hits = pdf24ByDims.get(dimKey) || [];
      let srcFile = null;
      if (pdf24Hits.length) {
        pdf24Hits.sort((a, b) => b.bytes - a.bytes);
        srcFile = pdf24Hits[0].path;
        source = `pdf24:${pdf24Hits[0].f}`;
        fromPdf24++;
      } else {
        srcFile = findRawFile(pick.num);
        source = srcFile ? `pdfimages:${pick.num}` : null;
      }

      if (srcFile) {
        const outName = `${safeFileId(p.id)}.jpg`;
        const outPath = join(OUT_DIR, outName);
        const ok = await materialize(srcFile, outPath);
        if (ok) {
          publicPath = `/catalogue/products/${outName}`;
          matched++;
        } else {
          console.warn('convert fail', p.id, srcFile);
        }
      }
    }

    p.product_image = publicPath;
    if (publicPath) p.page_image = publicPath;

    mapReport.push({
      id: p.id,
      name: p.name,
      pdfPage,
      source,
      product_image: publicPath,
      packages: (p.packages || []).map((x) => ({
        kind: x.kind,
        price_mad: x.price_mad,
        weight_label: x.weight_label,
        fill_label: x.fill_label || null,
      })),
    });
  }

  // cleanup test file
  const test = join(OUT_DIR, '_test178.jpg');
  if (existsSync(test)) unlinkSync(test);

  catalog.matched_product_images = matched;
  catalog.matched_from_pdf24 = fromPdf24;
  catalog.image_matched_at = new Date().toISOString();
  writeFileSync(CATALOG, JSON.stringify(catalog, null, 2));
  writeFileSync(MAP_OUT, JSON.stringify(mapReport, null, 2));
  console.log(JSON.stringify({ products: catalog.products.length, matched, fromPdf24 }, null, 2));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
