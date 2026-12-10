/**
 * Audit one-shot : PDF catalogue-text vs catalogue-products + FAMILY_PLATES + essays.
 * node scripts/_audit-pdf-coherence.mjs
 */
import { readFileSync, writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const text = readFileSync(join(ROOT, 'public/catalogue/catalogue-text.txt'), 'utf8');
const catalog = JSON.parse(readFileSync(join(ROOT, 'data/catalogue-products.json'), 'utf8'));
const platesMod = readFileSync(join(ROOT, 'src/lib/catalog.ts'), 'utf8');
const copyTs = readFileSync(join(ROOT, 'src/i18n/copy.ts'), 'utf8');

function norm(s) {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\*\*/g, '')
    .replace(/[''']/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}
function compact(s) {
  return norm(s).replace(/[^a-z0-9]/g, '');
}

const pdfN = norm(text);
const pdfC = compact(text);

const plateBodies = {};
const plateBlock = platesMod.slice(
  platesMod.indexOf('export const FAMILY_PLATES'),
  platesMod.indexOf('export type CollectionGroup'),
);
for (const m of plateBlock.matchAll(/'([a-z0-9-]+)':\s*\{([^}]*(?:\{[^}]*\}[^}]*)*)\}/g)) {
  const id = m[1];
  const bodyM = m[2].match(/body:\s*'((?:\\'|[^'])*)'/);
  if (bodyM) plateBodies[id] = bodyM[1].replace(/\\'/g, "'");
}

const openChunk = copyTs.slice(copyTs.indexOf('const OPENING_FR'), copyTs.indexOf('const OPENING_EN'));
const essays = {};
for (const em of openChunk.matchAll(/id:\s*'([^']+)'[\s\S]*?paragraphs:\s*\[([\s\S]*?)\]/g)) {
  essays[em[1]] = [...em[2].matchAll(/'((?:\\'|[^'])*)'/g)].map((x) => x[1].replace(/\\'/g, "'"));
}

const report = {
  generated_at: new Date().toISOString(),
  source_pdf_text: 'public/catalogue/catalogue-text.txt',
  catalog: 'data/catalogue-products.json',
  summary: {},
  descriptions: { plates: [], essays: [] },
  prices: { weighted: [], etui: [], flat: [], fakia: [], hard_fails: [] },
  page_pass: [],
};

console.log('=== DESCRIPTIONS FAMILY PLATES vs PDF ===');
for (const [id, body] of Object.entries(plateBodies)) {
  const clean = body.replace(/\*\*/g, '');
  const sentences = clean.split(/(?<=[.!?])\s+/).filter((s) => s.length > 40);
  const hits = sentences.map((s) => {
    const n = norm(s);
    const c = compact(s);
    const inPdf = pdfN.includes(n) || pdfC.includes(c);
    const words = n.split(' ').filter((w) => w.length > 4);
    const ratio = words.length ? words.filter((w) => pdfN.includes(w)).length / words.length : 0;
    return { preview: s.slice(0, 100), inPdf, ratio };
  });
  const gaps = hits.filter((h) => !h.inPdf && h.ratio < 0.85);
  const ok = gaps.length === 0;
  const status = ok ? 'VERT' : 'ROUGE';
  console.log(status, id, `${hits.filter((h) => h.inPdf).length}/${hits.length || 1}`);
  if (gaps.length) gaps.forEach((g) => console.log('  GAP', g.preview, `ratio=${g.ratio.toFixed(2)}`));
  report.descriptions.plates.push({
    id,
    status,
    matched: hits.filter((h) => h.inPdf).length,
    total: hits.length,
    gaps: gaps.map((g) => g.preview),
  });
}

console.log('\n=== OPENING ESSAYS vs PDF ===');
for (const [id, paras] of Object.entries(essays)) {
  const hits = paras.map((p) => {
    const n = norm(p);
    const c = compact(p);
    const inPdf = pdfN.includes(n) || pdfC.includes(c);
    const words = n.split(' ').filter((w) => w.length > 4);
    const ratio = words.length ? words.filter((w) => pdfN.includes(w)).length / words.length : 0;
    return { inPdf, ratio, preview: p.slice(0, 90) };
  });
  const gaps = hits.filter((h) => !h.inPdf && h.ratio < 0.9);
  const ok = gaps.length === 0;
  console.log(ok ? 'VERT' : 'ROUGE', id, hits.map((h) => (h.inPdf ? 'Y' : `${(h.ratio * 100) | 0}%`)).join(','));
  gaps.forEach((h) => console.log('  GAP', h.preview));
  report.descriptions.essays.push({
    id,
    status: ok ? 'VERT' : 'ROUGE',
    gaps: gaps.map((g) => g.preview),
  });
}

function priceInPdf(price) {
  const re = new RegExp(String(price).split('').join('\\s*') + '\\s*dhs?', 'i');
  return re.test(text);
}

function weightedPairInPdf(w, pr) {
  const prRe = String(pr).split('').join('\\s*');
  if (w < 1000) {
    return new RegExp(w + '\\s*g\\s*[àa]\\s*' + prRe + '\\s*dh', 'i').test(text);
  }
  const kg = Math.floor(w / 1000);
  const rest = w % 1000;
  if (rest === 0) {
    return new RegExp(kg + '\\s*kg\\s*[àa]\\s*' + prRe + '\\s*dh', 'i').test(text);
  }
  return (
    new RegExp(kg + '\\s*kg\\s*' + rest + '\\s*[àa]\\s*' + prRe + '\\s*dh', 'i').test(text) ||
    new RegExp(kg + '\\s*kg\\s*' + String(rest).padStart(3, '0') + '\\s*[àa]\\s*' + prRe + '\\s*dh', 'i').test(
      text,
    )
  );
}

function garniPairInPdf(w, pr) {
  return new RegExp(w + 'g[\\s\\S]{0,60}' + String(pr).split('').join('\\s*') + '\\s*dhs?', 'i').test(text);
}

console.log('\n=== ETUI GARNI (format PDF •garni de Ng … à PRICE) ===');
const etuiChecks = [
  ['SMALL', 200, 239],
  ['SMALL', 230, 229],
  ['SMALL', 250, 194],
  ['SMALL', 200, 355],
  ['MEDIUM', 400, 459],
  ['MEDIUM', 430, 411],
  ['MEDIUM', 500, 369],
  ['MEDIUM', 430, 742],
];
for (const [size, w, pr] of etuiChecks) {
  const ok = garniPairInPdf(w, pr);
  console.log(ok ? 'VERT' : 'ROUGE', size, `${w}g→${pr}`);
  report.prices.etui.push({ size, w, pr, status: ok ? 'VERT' : 'ROUGE' });
}

console.log('\n=== BOITES SIGNATURE ===');
const boxChecks = [
  [250, 275],
  [350, 385],
  [500, 550],
  [750, 825],
  [1000, 1100],
];
for (const [w, pr] of boxChecks) {
  const ok = weightedPairInPdf(w, pr);
  console.log(ok ? 'VERT' : 'ROUGE', `${w}g→${pr}`);
  report.prices.weighted.push({ id: 'BOITES-SIGNATURE', w, pr, status: ok ? 'VERT' : 'ROUGE' });
}

console.log('\n=== FAKIA (prix OK, poids optionnel) ===');
for (const id of ['PAON', 'PLUME']) {
  const p = catalog.products.find((x) => x.id === id);
  const fak = (p.packages || []).find((k) => k.fill_label === 'FAKIA');
  const priceOk = fak && priceInPdf(fak.price_mad);
  const pdfWeight =
    id === 'PAON'
      ? weightedPairInPdf(1300, 838) || /1kg\s*300\s*[àa]\s*838/i.test(text)
      : weightedPairInPdf(1750, 1070) || /1kg\s*750\s*[àa]\s*1070/i.test(text);
  console.log(
    priceOk ? 'VERT' : 'ROUGE',
    id,
    `price ${fak?.price_mad}`,
    pdfWeight ? '(PDF weight present; CAT stores flat FAKIA)' : '',
  );
  report.prices.fakia.push({
    id,
    price: fak?.price_mad,
    price_status: priceOk ? 'VERT' : 'ROUGE',
    note: 'PDF has weight (PAON 1kg300 / PLUME 1kg750); catalog stores epicerie_fine_fill without weight_g',
  });
}

console.log('\n=== ALL WEIGHTED (hors étui) exact pair in PDF ===');
let wOk = 0;
let wBad = 0;
const bad = [];
for (const p of catalog.products) {
  if (p.fill_type === 'etui_signature') continue;
  for (const pkg of p.packages || []) {
    if (pkg.weight_g == null) continue;
    if (pkg.fill_label === 'FAKIA') continue;
    const ok = weightedPairInPdf(pkg.weight_g, pkg.price_mad);
    if (ok) wOk++;
    else {
      wBad++;
      bad.push({ id: p.id, name: p.name, w: pkg.weight_g, pr: pkg.price_mad, pages: p.catalog_pages });
    }
  }
}
console.log(`Weighted OK ${wOk} BAD ${wBad}`);
bad.forEach((b) => console.log(' ROUGE', b.id, b.name, `${b.w}g`, b.pr, 'p', b.pages));
report.prices.hard_fails = bad;

console.log('\n=== ALL FLAT prices present as Ndhs in PDF ===');
let flatOk = 0;
let flatBad = 0;
const flatFails = [];
for (const p of catalog.products) {
  for (const pkg of p.packages || []) {
    if (pkg.weight_g != null) continue;
    if (priceInPdf(pkg.price_mad)) flatOk++;
    else {
      flatBad++;
      flatFails.push({ id: p.id, name: p.name, price: pkg.price_mad, fill: pkg.fill_label || pkg.kind });
    }
  }
}
console.log(`Flat OK ${flatOk} BAD ${flatBad}`);
flatFails.forEach((f) => console.log(' ROUGE', f.id, f.name, f.price, f.fill));
report.prices.flat = { ok: flatOk, bad: flatBad, fails: flatFails };

// Page-by-page: for each printed product page, list products + verify packages
const byPage = new Map();
for (const p of catalog.products) {
  for (const pg of p.catalog_pages || []) {
    if (!byPage.has(pg)) byPage.set(pg, []);
    byPage.get(pg).push(p);
  }
}

console.log('\n=== PAGE PASS (catalog_pages) ===');
const sortedPages = [...byPage.keys()].sort((a, b) => a - b);
let pagesVert = 0;
let pagesWarn = 0;
let pagesRouge = 0;
for (const pg of sortedPages) {
  const products = byPage.get(pg);
  const issues = [];
  for (const p of products) {
    for (const pkg of p.packages || []) {
      if (p.fill_type === 'etui_signature') {
        if (!garniPairInPdf(pkg.weight_g, pkg.price_mad) && !priceInPdf(pkg.price_mad)) {
          issues.push(`${p.id} étui ${pkg.weight_g}g/${pkg.price_mad}`);
        }
        continue;
      }
      if (pkg.fill_label === 'FAKIA') {
        if (!priceInPdf(pkg.price_mad)) issues.push(`${p.id} FAKIA ${pkg.price_mad}`);
        continue;
      }
      if (pkg.weight_g != null) {
        if (!weightedPairInPdf(pkg.weight_g, pkg.price_mad)) {
          issues.push(`${p.id} ${pkg.weight_g}g≠${pkg.price_mad}`);
        }
      } else if (!priceInPdf(pkg.price_mad)) {
        issues.push(`${p.id} flat ${pkg.price_mad}`);
      }
    }
  }
  const status = issues.length ? 'ROUGE' : 'VERT';
  if (status === 'VERT') pagesVert++;
  else pagesRouge++;
  const line = `${status} p.${pg} — ${products.map((p) => p.name).join(' · ')}${issues.length ? ' | ' + issues.join('; ') : ''}`;
  console.log(line);
  report.page_pass.push({
    page: pg,
    status,
    products: products.map((p) => p.id),
    issues,
  });
}

report.summary = {
  plates_vert: report.descriptions.plates.filter((x) => x.status === 'VERT').length,
  plates_total: report.descriptions.plates.length,
  essays_vert: report.descriptions.essays.filter((x) => x.status === 'VERT').length,
  essays_total: report.descriptions.essays.length,
  weighted_ok: wOk,
  weighted_bad: wBad,
  flat_ok: flatOk,
  flat_bad: flatBad,
  etui_vert: report.prices.etui.filter((x) => x.status === 'VERT').length,
  etui_total: report.prices.etui.length,
  pages_vert: pagesVert,
  pages_rouge: pagesRouge,
  pages_total: sortedPages.length,
  fakia_note: 'prices match; weights only in PDF',
};

console.log('\n======== SUMMARY ========');
console.log(JSON.stringify(report.summary, null, 2));

const out = join(ROOT, 'data/pdf-coherence-audit.json');
writeFileSync(out, JSON.stringify(report, null, 2));
console.log('\nWrote', out);
