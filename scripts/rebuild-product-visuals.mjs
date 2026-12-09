/**
 * Rebuild visuels produit — pass vert exhaustif
 *
 * Corrélations :
 * 1) curated noref name+prix+page
 * 2) crop grid page raster (épicerie 2×2 / discovery)
 * 3) pdfimages dims (packshots non-vides)
 * 4) PDF24 same WxH
 * 5) quality gate (bytes, variance, anti-cadre-vide)
 * 6) fond crème texture PDF (plus de noir tronqué)
 *
 * node scripts/rebuild-product-visuals.mjs
 */
import {
  readFileSync,
  writeFileSync,
  mkdirSync,
  existsSync,
  readdirSync,
  statSync,
  copyFileSync,
} from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { spawnSync } from 'child_process';
import sharp from 'sharp';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const CATALOG = join(ROOT, 'data/catalogue-products.json');
const NOREF = join(ROOT, 'data/catalogue-noref-curated.json');
const PDF_LIST = join(ROOT, 'data/pdfimages-list.txt');
const PAGES = join(ROOT, 'public/catalogue/pages');
const PDF24 = join(ROOT, 'public/catalogue/extracted');
const RAW = join(ROOT, 'public/catalogue/extracted-pdfimages');
const OUT = join(ROOT, 'public/catalogue/products');
const CREAM = join(ROOT, 'public/catalogue/cream-bg.jpg');
const REPORT = join(ROOT, 'data/visual-audit-report.json');

const MIN_BYTES = 25000;
const MIN_VARIANCE = 80;

/** Ordre lecture page épicerie (TL, TR, BL, BR) = crops calibrés */
const EPICERIE_PAGE_ORDER = {
  54: ["L'INSTANT THÉ", "L'INSTANT CAFÉ", "ÉCRIN D'ORIENT", 'ACCORDS GOURMETS'],
  // Ordre TL, TR, BL, BR (= lecture catalogue / curated)
  55: ['DOUCEURS & CHOCOLATS', 'CAFÉ DES GOURMETS', "SAVEURS D'ORIENT", "L'ESSENTIEL FOIE GRAS"],
  56: ["L'ESSENTIEL THÉ", "L'ÉPICURE", "L'ESSENCE DU BASILIC", 'LE PALAIS GOURMAND'],
  57: ['SYMPHONIE THÉ', 'CAFÉ & VANILLE DES ÎLES', "L'ÉVASION ORIENTALE", 'ÉCRIN FOIE GRAS'],
  58: ['LES ICONIQUES HÉDONIA', "L'ORIENT GOURMAND", 'TRÉSOR DE CONFISERIES', 'LES ACCORDS DU THÉ'],
  59: ["L'OR FESTIF", 'CAFÉ & GOURMANDISES', "FOIE GRAS D'EXCEPTION", 'FOIE GRAS DES FÊTES'],
};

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
};

const GARNI_BY_REF = {
  '2026-21': { price_mad: 4429, fill_label: 'Garni confiserie + épicerie fine' },
  '2026-20': { price_mad: 5664, fill_label: 'Garni confiserie + épicerie fine' },
  '2529-09': { price_mad: 8700, fill_label: 'Garni confiserie + épicerie fine' },
};

function safeId(id) {
  return String(id).replace(/[^a-zA-Z0-9._-]+/g, '_');
}

function normName(s) {
  return String(s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, ' ')
    .trim();
}

function parseList(text) {
  const rows = [];
  for (const line of text.trim().split(/\r?\n/).slice(2)) {
    const p = line.trim().split(/\s+/);
    if (p.length < 12 || p[2] === 'smask') continue;
    const page = +p[0];
    const num = +p[1];
    const w = +p[3];
    const h = +p[4];
    if (!Number.isFinite(page)) continue;
    if (w === 908 && h === 888) continue;
    rows.push({ page, num, w, h, area: w * h });
  }
  return rows;
}

function findRaw(num) {
  const pad = String(num).padStart(3, '0');
  for (const ext of ['.png', '.jpg', '.jpeg', '.jp2']) {
    const fp = join(RAW, `img-${pad}${ext}`);
    if (existsSync(fp)) return fp;
  }
  return null;
}

function ffmpegConvert(src, dest) {
  const r = spawnSync(
    'ffmpeg',
    ['-y', '-i', src, '-frames:v', '1', '-update', '1', '-q:v', '2', dest],
    { encoding: 'utf8' },
  );
  return r.status === 0 && existsSync(dest) && statSync(dest).size > 2000;
}

async function imageStats(fp) {
  const meta = await sharp(fp).metadata();
  const { data, info } = await sharp(fp)
    .resize(64, 64, { fit: 'inside' })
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
    if (y < 18) black++;
  }
  const mean = sum / n;
  const variance = sum2 / n - mean * mean;
  return {
    w: meta.width,
    h: meta.height,
    bytes: statSync(fp).size,
    mean,
    variance,
    blackRatio: black / n,
  };
}

async function isGoodVisual(fp) {
  if (!existsSync(fp) || statSync(fp).size < MIN_BYTES) return false;
  try {
    const s = await imageStats(fp);
    if (s.w < 280 || s.h < 220) return false;
    if (s.variance < MIN_VARIANCE) return false; // cadre vide / uni
    if (s.mean > 245 && s.variance < 200) return false;
    return true;
  } catch {
    return false;
  }
}

async function buildCreamBg() {
  // Échantillon texture papier PDF depuis marge page-54
  const page = join(PAGES, 'page-54.jpg');
  if (!existsSync(page)) throw new Error('page-54 missing');
  const sample = await sharp(page)
    .extract({ left: 1180, top: 20, width: 200, height: 200 })
    .toBuffer();
  await sharp({
    create: {
      width: 1600,
      height: 1600,
      channels: 3,
      background: { r: 245, g: 240, b: 232 },
    },
  })
    .composite([{ input: await sharp(sample).resize(1600, 1600, { fit: 'cover' }).toBuffer(), blend: 'over' }])
    .modulate({ brightness: 1.02, saturation: 0.92 })
    .jpeg({ quality: 92 })
    .toFile(CREAM);
}

async function compositeOnCream(srcBufOrPath, dest, { canvas = 1200 } = {}) {
  const maxSide = Math.round(canvas * 0.88);
  const fitted = await sharp(srcBufOrPath)
    .rotate()
    .resize({
      width: maxSide,
      height: maxSide,
      fit: 'inside',
      withoutEnlargement: false,
    })
    .ensureAlpha()
    .toBuffer({ resolveWithObject: true });

  const left = Math.round((canvas - fitted.info.width) / 2);
  const top = Math.round((canvas - fitted.info.height) / 2);
  await sharp(CREAM)
    .resize(canvas, canvas, { fit: 'cover' })
    .composite([{ input: fitted.data, left, top }])
    .jpeg({ quality: 90, mozjpeg: true })
    .toFile(dest);
}

async function cropEpicerieGrid(pageNum) {
  const src = join(PAGES, `page-${String(pageNum).padStart(2, '0')}.jpg`);
  if (!existsSync(src)) return [];
  const meta = await sharp(src).metadata();
  const W = meta.width;
  const H = meta.height;
  const midY = Math.floor(H / 2);
  const size = Math.min(560, Math.floor(H * 0.42));
  const leftL = 36;
  const leftR = W - size - 36;
  const topT = 70;
  const topB = midY + 28;
  const regions = [
    { key: 'TL', left: leftL, top: topT },
    { key: 'TR', left: leftR, top: topT },
    { key: 'BL', left: leftL, top: topB },
    { key: 'BR', left: leftR, top: topB },
  ];
  const out = [];
  for (const r of regions) {
    const buf = await sharp(src)
      .extract({
        left: r.left,
        top: r.top,
        width: size,
        height: Math.min(size, H - r.top - 10),
      })
      .jpeg({ quality: 92 })
      .toBuffer();
    out.push({ key: r.key, buf });
  }
  return out;
}

async function cropDiscoveryPage() {
  const src = join(PAGES, 'page-53.jpg');
  const meta = await sharp(src).metadata();
  const W = meta.width;
  const H = meta.height;
  const half = Math.floor(W / 2);
  // Discovery open box = lower-left photo area
  const discovery = await sharp(src)
    .extract({
      left: 40,
      top: Math.floor(H * 0.42),
      width: Math.floor(half * 0.72),
      height: Math.floor(H * 0.48),
    })
    .jpeg({ quality: 92 })
    .toBuffer();
  // Honey & Tea = right large
  const honey = await sharp(src)
    .extract({
      left: half + 80,
      top: 90,
      width: Math.floor(half * 0.78),
      height: Math.floor(H * 0.72),
    })
    .jpeg({ quality: 92 })
    .toBuffer();
  return { discovery, honey };
}

async function materializeRaw(num, dest) {
  const src = findRaw(num);
  if (!src) return false;
  const ext = src.toLowerCase();
  if (ext.endsWith('.jp2')) return ffmpegConvert(src, dest);
  try {
    await sharp(src).rotate().jpeg({ quality: 90 }).toFile(dest);
    return true;
  } catch {
    return ffmpegConvert(src, dest);
  }
}

async function pickPdf24(w, h) {
  if (!existsSync(PDF24)) return null;
  const hits = [];
  for (const f of readdirSync(PDF24)) {
    if (!/\.(png|jpe?g)$/i.test(f)) continue;
    const fp = join(PDF24, f);
    try {
      const m = await sharp(fp).metadata();
      if (m.width === w && m.height === h && statSync(fp).size > MIN_BYTES) {
        hits.push({ fp, bytes: statSync(fp).size });
      }
    } catch {
      /* skip */
    }
  }
  hits.sort((a, b) => b.bytes - a.bytes);
  return hits[0]?.fp || null;
}

async function main() {
  mkdirSync(OUT, { recursive: true });
  await buildCreamBg();

  const catalog = JSON.parse(readFileSync(CATALOG, 'utf8'));
  const noref = JSON.parse(readFileSync(NOREF, 'utf8'));
  const list = parseList(readFileSync(PDF_LIST, 'utf8'));
  const byPage = new Map();
  for (const r of list) {
    if (r.w < 300 || r.h < 240) continue;
    if (!byPage.has(r.page)) byPage.set(r.page, []);
    byPage.get(r.page).push(r);
  }
  for (const [, arr] of byPage) arr.sort((a, b) => b.area - a.area);

  const report = { passes: [], fails: [], correlations: [], epicerie: [], stats: {} };
  let ok = 0;
  let creamComposites = 0;
  let pageCrops = 0;
  let pdf24 = 0;

  // --- 1) Épicerie Fine : crops page (seule source fiable) ---
  const page53 = await cropDiscoveryPage();
  const epicerieCrops = new Map(); // normName → buffer
  epicerieCrops.set(normName('DISCOVERY BOX'), page53.discovery);
  epicerieCrops.set(normName('HONEY & TEA BOX'), page53.honey);

  for (const [page, names] of Object.entries(EPICERIE_PAGE_ORDER)) {
    const crops = await cropEpicerieGrid(Number(page));
    names.forEach((name, i) => {
      if (crops[i]) epicerieCrops.set(normName(name), crops[i].buf);
    });
    report.correlations.push({
      type: 'epicerie-grid',
      page: Number(page),
      names,
      cropKeys: crops.map((c) => c.key),
    });
  }

  // Verify curated prices still match catalog products
  for (const item of noref) {
    const p = catalog.products.find((x) => normName(x.name) === normName(item.name));
    if (!p) {
      report.fails.push({ kind: 'noref-missing-product', name: item.name });
      continue;
    }
    const hasPrice = (p.packages || []).some((pkg) => pkg.price_mad === item.price_mad);
    if (!hasPrice) {
      p.packages = [
        {
          kind: 'epicerie_fine_fill',
          weight_g: null,
          weight_label: null,
          price_mad: item.price_mad,
          price_level: 1,
          fill_label: item.note || 'Assortiment épicerie fine',
        },
      ];
      p.price_min_mad = item.price_mad;
      p.price_max_mad = item.price_mad;
      report.passes.push({ kind: 'price-restored', id: p.id, price: item.price_mad });
    }
  }

  for (const p of catalog.products) {
    const refBase = String(p.ref || p.id).replace(/-(SMALL|MEDIUM|LARGE|XS|XL)$/i, '');
    if (NAME_BY_REF[refBase]) p.name = NAME_BY_REF[refBase];

    const garni = GARNI_BY_REF[refBase];
    if (garni) {
      p.packages = p.packages || [];
      if (!p.packages.some((x) => x.kind === 'epicerie_fine_fill' && x.price_mad === garni.price_mad)) {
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

    const dest = join(OUT, `${safeId(p.id)}.jpg`);
    let source = null;
    let buf = null;

    // A) Epicerie curated crop
    const epiBuf = epicerieCrops.get(normName(p.name));
    if (epiBuf) {
      buf = epiBuf;
      source = 'page-crop-epicerie';
      pageCrops++;
    }

    // B) Packshot from pdfimages / PDF24
    if (!buf) {
      let pdfPage = p.source_pdf_page_index != null ? p.source_pdf_page_index + 1 : null;
      if (!pdfPage && p.catalog_pages?.[0] && p.catalog_pages[0] <= 61) pdfPage = p.catalog_pages[0];
      const cands = (pdfPage ? byPage.get(pdfPage) || [] : []).filter((c) => c.area >= 280 * 280);
      for (const c of cands) {
        // skip empty 704 frames (variance gate later)
        const tmp = join(OUT, `_tmp-${c.num}.jpg`);
        const p24 = await pickPdf24(c.w, c.h);
        let got = false;
        if (p24) {
          try {
            await sharp(p24).jpeg({ quality: 90 }).toFile(tmp);
            got = true;
            if (await isGoodVisual(tmp)) {
              copyFileSync(tmp, dest);
              source = `pdf24:${c.w}x${c.h}`;
              pdf24++;
              buf = 'file';
              break;
            }
          } catch {
            /* continue */
          }
        }
        if (!got) got = await materializeRaw(c.num, tmp);
        if (got && (await isGoodVisual(tmp))) {
          copyFileSync(tmp, dest);
          source = `pdfimages:${c.num}`;
          buf = 'file';
          break;
        }
      }
    }

    // Write buffer crops
    if (buf && buf !== 'file') {
      // Pose sur crème pour cohérence luxury (padding, anti-troncature)
      await sharp(buf)
        .resize(1100, 1100, { fit: 'inside', withoutEnlargement: false })
        .toBuffer()
        .then(async (resized) => {
          const meta = await sharp(resized).metadata();
          const canvas = 1200;
          const left = Math.round((canvas - meta.width) / 2);
          const top = Math.round((canvas - meta.height) / 2);
          await sharp(CREAM)
            .resize(canvas, canvas, { fit: 'cover' })
            .composite([{ input: resized, left, top }])
            .jpeg({ quality: 90 })
            .toFile(dest);
        });
      creamComposites++;
    } else if (buf === 'file' && existsSync(dest)) {
      // Si fond noir dominant → re-composite crème
      const st = await imageStats(dest);
      if (st.blackRatio > 0.32 && st.mean < 95) {
        const srcSnap = join(OUT, `_src-${safeId(p.id)}.jpg`);
        const tmp = join(OUT, `_cream-${safeId(p.id)}.jpg`);
        copyFileSync(dest, srcSnap);
        await compositeOnCream(srcSnap, tmp);
        const { unlinkSync: unlink, renameSync } = await import('fs');
        try {
          unlink(dest);
        } catch {
          /* ignore */
        }
        renameSync(tmp, dest);
        try {
          unlink(srcSnap);
        } catch {
          /* ignore */
        }
        creamComposites++;
        source = (source || 'packshot') + '+cream';
      }
    }

    const good = await isGoodVisual(dest);
    if (good) {
      p.product_image = `/catalogue/products/${safeId(p.id)}.jpg`;
      p.page_image = p.product_image;
      ok++;
      report.passes.push({ id: p.id, name: p.name, source, bytes: statSync(dest).size });
      if (/epicerie/i.test(p.collection || '')) {
        report.epicerie.push({ id: p.id, name: p.name, ok: true, source });
      }
    } else {
      // Dernier recours : crop page entière centrée (mieux que vide)
      let pdfPage = p.source_pdf_page_index != null ? p.source_pdf_page_index + 1 : null;
      const pageFile =
        pdfPage && existsSync(join(PAGES, `page-${String(pdfPage).padStart(2, '0')}.jpg`))
          ? join(PAGES, `page-${String(pdfPage).padStart(2, '0')}.jpg`)
          : null;
      if (pageFile) {
        const m = await sharp(pageFile).metadata();
        const side = Math.min(m.width, m.height) - 80;
        await sharp(pageFile)
          .extract({
            left: Math.floor((m.width - side) / 2),
            top: Math.floor((m.height - side) / 2),
            width: side,
            height: side,
          })
          .resize(1200, 1200, { fit: 'cover' })
          .jpeg({ quality: 88 })
          .toFile(dest);
        if (await isGoodVisual(dest)) {
          p.product_image = `/catalogue/products/${safeId(p.id)}.jpg`;
          p.page_image = p.product_image;
          ok++;
          source = 'page-center-fallback';
          report.passes.push({ id: p.id, name: p.name, source });
        } else {
          report.fails.push({ id: p.id, name: p.name, reason: 'no-good-visual' });
        }
      } else {
        report.fails.push({ id: p.id, name: p.name, reason: 'no-source' });
      }
    }
  }

  // Cleanup temps
  for (const f of readdirSync(OUT)) {
    if (f.startsWith('_tmp-') || f.startsWith('_cream-') || f.startsWith('_probe-')) {
      try {
        const { unlinkSync } = await import('fs');
        unlinkSync(join(OUT, f));
      } catch {
        /* ignore */
      }
    }
  }

  // Price/ref correlation checks (multi-pass)
  const priceChecks = [];
  for (const item of noref) {
    const p = catalog.products.find((x) => normName(x.name) === normName(item.name));
    const imgOk = p && p.product_image && (await isGoodVisual(join(ROOT, 'public', p.product_image)));
    const priceOk = p && (p.packages || []).some((x) => x.price_mad === item.price_mad);
    priceChecks.push({
      name: item.name,
      price: item.price_mad,
      page: item.page_image,
      product: p?.id || null,
      priceOk: !!priceOk,
      imageOk: !!imgOk,
    });
  }
  report.correlations.push({ type: 'noref-price-image', checks: priceChecks });
  report.correlations.push({
    type: 'garni-privee',
    checks: Object.entries(GARNI_BY_REF).map(([ref, g]) => {
      const ps = catalog.products.filter((p) => String(p.ref) === ref || String(p.id).startsWith(ref));
      return {
        ref,
        price: g.price_mad,
        products: ps.map((p) => p.id),
        ok: ps.every((p) => (p.packages || []).some((x) => x.price_mad === g.price_mad)),
      };
    }),
  });

  const allEpicerieOk = report.epicerie.length && report.epicerie.every((e) => e.ok);
  const norefPass = priceChecks.every((c) => c.priceOk && c.imageOk);
  const green = report.fails.length === 0 && ok === catalog.products.length && norefPass;

  report.stats = {
    products: catalog.products.length,
    ok,
    fails: report.fails.length,
    pageCrops,
    pdf24,
    creamComposites,
    allEpicerieOk,
    norefPass,
    green,
    pct: Math.round((ok / catalog.products.length) * 100),
  };

  catalog.matched_product_images = ok;
  catalog.visual_green = green;
  catalog.image_matched_at = new Date().toISOString();
  writeFileSync(CATALOG, JSON.stringify(catalog, null, 2));
  writeFileSync(REPORT, JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report.stats, null, 2));
  if (!green) {
    console.log('FAILS', report.fails.slice(0, 20));
    const badNoref = priceChecks.filter((c) => !c.priceOk || !c.imageOk);
    console.log('NOREF bad', badNoref);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
