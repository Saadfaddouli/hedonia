/**
 * Extraction locale Hédonia Catalogue 2027
 * Bande verticale par Réf → name / format / packages / price levels / images page.
 *
 * node scripts/extract-catalogue.mjs
 * npm run catalogue:extract
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const TEXT_SRC = join(ROOT, 'public/catalogue/catalogue-text.txt');
const DATA = join(ROOT, 'data');
const OUT_JSON = join(DATA, 'catalogue-products.json');
const OUT_CSV = join(DATA, 'catalogue-products.csv');
const OUT_FLAT = join(DATA, 'catalogue-price-levels.csv');
const PAGES_MANIFEST = join(ROOT, 'public/catalogue/pages.json');

const COLLECTION_RULES = [
  { id: 'paisley-cachemire', re: /carr[eé]\s+de\s+cachemire/i, label: 'Paisley Carré de Cachemire' },
  { id: 'green-sage', re: /green\s+sage/i, label: 'Green Sage' },
  { id: 'saffron-honey', re: /saffron\s*&\s*honey/i, label: 'Saffron & Honey' },
  { id: 'pierrot', re: /pierrot/i, label: 'Pierrot Collection' },
  { id: 'collection-privee', re: /collection\s+priv/i, label: 'Collection Privée' },
  { id: 'art-paon', re: /art\s+collection|paon|plume|fakia/i, label: 'ART Collection — Le Paon et la Plume' },
  { id: 'paisley-trays', re: /paisley\s+trays/i, label: 'Paisley Trays' },
  { id: 'clair-de-lune', re: /clair\s+de\s+lune|lunar\b/i, label: 'Clair de Lune' },
  { id: 'emerald-amber', re: /emerald\s*&\s*amber/i, label: 'Emerald & Amber' },
  { id: 'dream-truffles', re: /dream\s+of/i, label: 'Dream of Truffles' },
  { id: 'lakrids', re: /lakrids|r[eé]glisse/i, label: 'Lakrids by Bülow' },
  { id: 'valrhona', re: /valrhona/i, label: 'Valrhona' },
  { id: 'paisley', re: /paisley\s+collection/i, label: 'Paisley Collection' },
  { id: 'etuis-signature', re: /etuis?\s+signature|nos\s+bo[iî]tes\s+signature/i, label: 'Coffrets Signature' },
  { id: 'epicerie-fine', re: /épicerie\s+fine|epicerie\s+fine|coffrets\s+gourmands|les\s+attentions|les\s+incontournables|les\s+généreux|les\s+exceptionnels|discovery\s+box|honey\s*&\s*tea/i, label: 'Épicerie Fine — Coffrets' },
];

const PRICE_WEIGHT_RE =
  /(?:(\d+(?:[.,]\d+)?)\s*kg(?:\s+(\d{2,3}))?|(\d+(?:[.,]\d+)?)\s*g)\s*[àa]\s+(\d[\d\s]*)\s*dh/gi;
const PRICE_FLAT_RE = /(?:^|[^\d])(?:à\s+)?(\d{3,5})\s*dhs?\b/gi;
const DIM_RE = /Dim\s*:\s*([0-9.,x×X\s/-]+)/i;
const REF_FIND_RE = /R[ée]f\s*:\s*([A-Z0-9][A-Z0-9/_.:+-]*)/gi;
const SIZE_RE = /\b(SMALL|MEDIUM|LARGE|XS|XL)\b/i;
const NAME_HINT =
  /\b((?:BOITE|BOX|TRAY|PLATTER|BOWL|COFFRET|BASKET|HAMPER|LIVRE|WATCH|JEWELLERY|SADDLE|BUTLER|MIRROR|DRAPED|LIVE EDGE|FOLDED STYLE|COCOON|CLOVER|PEBBLE|PAISLEY|NECTAR|IVORY|AMBER|HONEY GOLDEN|SAFFRON|PIERROT|CARROUSEL|TRIO|WOODEN ETHNIC|CLAIR DE LUNE|FIVE STARS|INTRECCIATO|CROCODILE|STIRRUP|MAJESTIC|LUNAR|ARABESQUE|EDIT AMBER|MALACHITE|TOURMALINE|AGATE|JADE|AVENTURINE|ONYX|ART|BANDANA|GRAND LUNAR|VIDE-POCHE|FAKIA)[A-ZÀÂÄÉÈÊËÎÏÔÙÛÜÇ0-9 «»''’\-]{0,40})/i;

function parseWeightGrams(m) {
  if (m[3]) return Math.round(parseFloat(String(m[3]).replace(',', '.')));
  const kg = parseFloat(String(m[1]).replace(',', '.'));
  const extra = m[2] ? parseInt(m[2], 10) : 0;
  return Math.round(kg * 1000 + extra);
}

function parsePrice(raw) {
  return Number(String(raw).replace(/\s+/g, ''));
}

function collectionFromText(text, fallback) {
  for (const rule of COLLECTION_RULES) {
    if (rule.re.test(text)) return rule;
  }
  return fallback;
}

function extractBand(lines, centerX, halfWidth) {
  const out = [];
  for (const line of lines) {
    if (!line.trim()) {
      out.push('');
      continue;
    }
    const start = Math.max(0, centerX - halfWidth);
    const end = Math.min(line.length, centerX + halfWidth);
    // if line short and entirely left/right of band, still take full trimmed if center is near
    if (line.length < start) {
      out.push('');
      continue;
    }
    out.push(line.slice(start, end).trim());
  }
  return out;
}

function extractPackages(block, { allowFlat = true, garni = false } = {}) {
  const packages = [];
  const seen = new Set();
  let m;
  const wr = new RegExp(PRICE_WEIGHT_RE.source, 'gi');
  while ((m = wr.exec(block))) {
    const price = parsePrice(m[4]);
    const weight_g = parseWeightGrams(m);
    const key = `w:${weight_g}:${price}`;
    if (seen.has(key)) continue;
    seen.add(key);
    packages.push({
      kind: 'chocolate_fill',
      weight_g,
      weight_label: m[0].replace(/\s*[àa]\s+\d[\d\s]*\s*dh.*/i, '').trim(),
      price_mad: price,
      price_level: packages.length + 1,
    });
  }
  if (allowFlat && (garni || packages.length === 0)) {
    const fr = new RegExp(PRICE_FLAT_RE.source, 'gi');
    while ((m = fr.exec(block))) {
      const price = parsePrice(m[1]);
      if (price < 200) continue;
      if (packages.some((p) => p.price_mad === price)) continue;
      const key = `f:${price}`;
      if (seen.has(key)) continue;
      seen.add(key);
      packages.push({
        kind: garni ? 'epicerie_fine_fill' : 'flat',
        weight_g: null,
        weight_label: null,
        price_mad: price,
        price_level: packages.length + 1,
      });
    }
  }
  packages.forEach((p, i) => {
    p.price_level = i + 1;
  });
  return packages;
}

function extractDims(block) {
  const m = block.match(DIM_RE);
  return m ? m[1].replace(/\s+/g, '').replace(/[×X]/g, 'x') : null;
}

function cleanName(raw) {
  return String(raw || '')
    .replace(/\s+/g, ' ')
    .replace(/\b(SMALL|MEDIUM|LARGE|XS|XL)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .replace(/^[\s\-–—:«»]+|[\s\-–—:«»]+$/g, '')
    .trim();
}

function isBadName(s) {
  if (!s || s.length < 3 || s.length > 70) return true;
  if (/dhs?/i.test(s)) return true;
  if (/^Dim\s*:/i.test(s)) return true;
  if (/^R[ée]f\s*:/i.test(s)) return true;
  if (/Hédonia|Collection 20/i.test(s)) return true;
  if (/garni|épicerie|confiserie|assortiment/i.test(s)) return true;
  if (/^\d/.test(s)) return true;
  if (/^x\d/i.test(s)) return true;
  if (/cloches en verre/i.test(s)) return true;
  return false;
}

function guessName(bandLines, refLineIdx, fullLines, centerX) {
  // 1) band-local title
  for (let i = refLineIdx - 1; i >= Math.max(0, refLineIdx - 14); i--) {
    const t = bandLines[i];
    if (!t) continue;
    const hint = t.match(NAME_HINT);
    if (hint) {
      const n = cleanName(hint[1]);
      if (!isBadName(n) && n.length >= 5) return n;
    }
    const n = cleanName(t);
    if (!isBadName(n) && n.length >= 5 && /[A-Za-zÀ-ÿ]{3,}/.test(n) && n === n.toUpperCase())
      return n;
  }
  // 2) full-line titles: pick the title token closest to centerX
  for (let i = refLineIdx - 1; i >= Math.max(0, refLineIdx - 16); i--) {
    const line = fullLines[i] || '';
    if (!line.trim()) continue;
    const re = new RegExp(NAME_HINT.source, 'gi');
    let m;
    let best = null;
    while ((m = re.exec(line))) {
      const n = cleanName(m[1]);
      if (isBadName(n) || n.length < 5) continue;
      const x = m.index + m[0].length / 2;
      const dist = Math.abs(x - centerX);
      if (!best || dist < best.dist) best = { n, dist };
    }
    if (best && best.dist < 45) return best.n;
  }
  return null;
}

function guessFormat(bandLines, refLineIdx, ref) {
  if (/SB\d+S$/i.test(ref) || /-[Ss]$/.test(ref)) return 'SMALL';
  if (/SB\d+M$/i.test(ref) || /-[Mm]$/.test(ref)) return 'MEDIUM';
  if (/SB\d+L$/i.test(ref) || /-[Ll]$/.test(ref)) return 'LARGE';
  // nearest size token above ref in band (not from footer noise)
  for (let i = refLineIdx; i >= Math.max(0, refLineIdx - 8); i--) {
    const line = bandLines[i] || '';
    if (/dhs?/i.test(line)) continue;
    const m = line.match(SIZE_RE);
    if (m) return m[1].toUpperCase();
  }
  // numeric suffixes common for MEDIUM/LARGE pairs
  if (/-(1|01)$/i.test(ref)) return 'MEDIUM';
  if (/-(2|02)$/i.test(ref)) return 'LARGE';
  return null;
}

function pageImage(pdfPage1based, manifest) {
  const pages = Array.isArray(manifest) ? manifest : manifest?.pages;
  if (!pages?.length) return null;
  const exact = pages.find((p) => p.n === pdfPage1based);
  return exact?.file ?? pages[Math.min(pages.length - 1, Math.max(0, pdfPage1based - 2))]?.file ?? null;
}

function slugify(s) {
  return String(s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

const KNOWN_COFFRET_NAMES = [
  "L'INSTANT THÉ",
  "L'INSTANT CAFÉ",
  "ÉCRIN D'ORIENT",
  'ACCORDS GOURMETS',
  'DOUCEURS & CHOCOLATS',
  "L'ESSENTIEL FOIE GRAS",
  "SAVEURS D'ORIENT",
  'CAFÉ DES GOURMETS',
  "L'ESSENTIEL THÉ",
  "L'ESSENCE DU BASILIC",
  "L'ÉPICURE",
  'LE PALAIS GOURMAND',
  'SYMPHONIE THÉ',
  'ÉCRIN FOIE GRAS',
  "L'ÉVASION ORIENTALE",
  'CAFÉ & VANILLE DES ÎLES',
  'LES ICONIQUES HÉDONIA',
  "L'ORIENT GOURMAND",
  'TRÉSOR DE CONFISERIES',
  'LES ACCORDS DU THÉ',
  "L'OR FESTIF",
  "FOIE GRAS D'EXCEPTION",
  'CAFÉ & GOURMANDISES',
  'FOIE GRAS DES FÊTES',
  'DISCOVERY BOX',
  'HONEY & TEA BOX',
];

function normalizeKey(s) {
  return String(s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/['’]/g, '')
    .replace(/[^A-Z0-9&]+/g, '');
}

/** Collapse spaced titles + map to known coffret names when possible */
function unspaceTitle(s) {
  let t = String(s || '').replace(/\s+/g, ' ').trim();
  if ((t.match(/ /g) || []).length >= 2 && t.length <= 70) {
    const compact = t.replace(/\s+/g, '');
    if (/^[A-ZÀÂÄÉÈÊËÎÏÔÙÛÜÇa-zàâäéèêëîïôùûüç'’&-]+$/i.test(compact)) {
      const key = normalizeKey(compact);
      const known = KNOWN_COFFRET_NAMES.find((n) => normalizeKey(n) === key);
      if (known) return known;
      t = compact.replace(/L’/g, "L'").replace(/l’/g, "l'");
    }
  }
  const key2 = normalizeKey(t);
  const known2 = KNOWN_COFFRET_NAMES.find((n) => normalizeKey(n) === key2);
  if (known2) return known2;
  return cleanName(t);
}

function makeSyntheticRef(name, format, price) {
  const base = slugify(name) || 'item';
  const fmt = format ? `-${format.toLowerCase()}` : '';
  return `NOREF-${base}${fmt}-${price}`;
}

/**
 * Pages sans Réf mais avec prix : Étuis Signature, Boîtes, coffrets épicerie fine.
 */
function parsePricedNoRefPage(pageText, pageMeta, collectionSeed) {
  const items = [];
  let collection = collectionFromText(pageText, collectionSeed);
  if (/R[ée]f\s*:/i.test(pageText) && !/etuis?\s+signature|attentions|incontournables|généreux|exceptionnels|discovery\s+box|honey\s*&\s*tea|bo[iî]tes\s+signature/i.test(pageText)) {
    return { items, collection };
  }
  if (!/\d+\s*dhs?/i.test(pageText)) return { items, collection };

  collection = collectionFromText(pageText, collection);
  const lines = pageText.split(/\r?\n/).map((l) => l.trimEnd());

  // --- Étuis Signature : bullet garnis under SMALL / MEDIUM ---
  if (/etuis?\s+signature|garni de \d+g/i.test(pageText)) {
    let currentSize = null;
    for (let i = 0; i < lines.length; i++) {
      const t = lines[i].trim();
      const sizeHit = t.match(/^(SMALL|MEDIUM|LARGE|X\s*LARGE|XL)$/i);
      if (sizeHit) {
        currentSize = sizeHit[1].replace(/\s+/g, '').toUpperCase();
        if (currentSize === 'XLARGE') currentSize = 'XL';
        continue;
      }
      const garni = t.match(
        /garni de\s+(\d+)\s*g\s+d[e’']?\s*(.+?)\s*[àa]\s+(\d[\d\s]*)\s*dhs?/i,
      );
      if (garni && currentSize) {
        const fillName = cleanName(garni[2]);
        const weight_g = parseInt(garni[1], 10);
        const price = parsePrice(garni[3]);
        const name = `Étui Signature ${currentSize} — ${fillName}`;
        const ref = makeSyntheticRef(`etui-signature-${fillName}`, currentSize, price);
        items.push({
          id: ref,
          name,
          collection_id: 'etuis-signature',
          collection: 'Coffrets Signature',
          format: currentSize,
          fill_type: 'etui_signature',
          dimensions: null,
          ref,
          has_sku: false,
          packages: [
            {
              kind: 'etui_fill',
              weight_g,
              weight_label: `${weight_g}g`,
              price_mad: price,
              price_level: 1,
              fill_label: fillName,
            },
          ],
          price_min_mad: price,
          price_max_mad: price,
          catalog_pages: pageMeta.catalog_pages,
          page_image: pageMeta.page_image,
          source_pdf_page_index: pageMeta.pdf_page_index,
        });
      }
    }
  }

  // --- Boîtes Signature chocolats : 250g à 275 dhs ---
  if (/bo[iî]tes?\s+signature|NOS BOÎTES SIGNATURE/i.test(pageText)) {
    const packs = extractPackages(pageText, { allowFlat: false, garni: false });
    if (packs.length) {
      const ref = 'NOREF-boites-signature-chocolats';
      items.push({
        id: ref,
        name: 'Boîtes Signature garnies de chocolats',
        collection_id: 'etuis-signature',
        collection: 'Coffrets Signature',
        format: null,
        fill_type: 'chocolat',
        dimensions: null,
        ref,
        has_sku: false,
        packages: packs.map((p, i) => ({ ...p, price_level: i + 1 })),
        price_min_mad: Math.min(...packs.map((p) => p.price_mad)),
        price_max_mad: Math.max(...packs.map((p) => p.price_mad)),
        catalog_pages: pageMeta.catalog_pages,
        page_image: pageMeta.page_image,
        source_pdf_page_index: pageMeta.pdf_page_index,
      });
    }
  }

  // Épicerie fine coffrets → merged from data/catalogue-noref-curated.json in main()
  return { items, collection };
}

function loadCuratedNoRef() {
  const path = join(DATA, 'catalogue-noref-curated.json');
  if (!existsSync(path)) return [];
  const rows = JSON.parse(readFileSync(path, 'utf8'));
  return rows.map((r) => {
    const ref = makeSyntheticRef(r.name, null, r.price_mad);
    return {
      id: ref,
      name: r.name,
      collection_id: r.collection_id || 'epicerie-fine',
      collection: r.collection || 'Épicerie Fine — Coffrets',
      format: r.format || null,
      fill_type: r.fill_type || 'epicerie_fine',
      dimensions: null,
      ref,
      has_sku: false,
      budget: r.budget || null,
      note: r.note || null,
      packages: [
        {
          kind: 'epicerie_fine_fill',
          weight_g: null,
          weight_label: null,
          price_mad: r.price_mad,
          price_level: 1,
        },
      ],
      price_min_mad: r.price_mad,
      price_max_mad: r.price_mad,
      catalog_pages: [],
      page_image: r.page_image || null,
      source_pdf_page_index: null,
      embedded_images: [],
    };
  });
}

function parsePage(pageText, pageMeta, collectionSeed) {
  const lines = pageText.split(/\r?\n/);
  const maxW = Math.max(40, ...lines.map((l) => l.length));
  const items = [];
  let collection = collectionFromText(pageText.slice(0, 500), collectionSeed);

  // collect all refs with positions
  const refs = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const re = new RegExp(REF_FIND_RE.source, 'gi');
    let m;
    while ((m = re.exec(line))) {
      const ref = m[1].replace(/\s+/g, '').trim();
      if (!ref || /^PLX:/i.test(ref) || ref.length < 2) continue;
      // skip truncated junk
      if (/[-:]$/.test(ref) && ref.length < 8) continue;
      refs.push({
        ref,
        lineIdx: i,
        x: m.index + m[0].length / 2,
        full: m[0],
      });
    }
  }

  // half-width: distance to nearest other ref on nearby lines, else maxW/3
  for (let r = 0; r < refs.length; r++) {
    const cur = refs[r];
    let half = Math.floor(maxW / 2.5);
    for (const other of refs) {
      if (other === cur) continue;
      if (Math.abs(other.lineIdx - cur.lineIdx) > 3) continue;
      const dist = Math.abs(other.x - cur.x);
      if (dist > 8) half = Math.min(half, Math.floor(dist / 2) - 1);
    }
    half = Math.max(14, half);

    const band = extractBand(lines, Math.round(cur.x), half);
    // find ref line inside band
    let refLineIdx = cur.lineIdx;
    const localStart = Math.max(0, cur.lineIdx - 12);
    const localEnd = Math.min(lines.length - 1, cur.lineIdx + 1);
    const localBand = band.slice(localStart, localEnd + 1);
    const localBlock = localBand.join('\n');
    const garni = /garni|épicerie\s+fine|epicerie\s+fine/i.test(localBlock);

    let packages = extractPackages(localBlock, { allowFlat: true, garni });
    // if empty, widen a bit
    if (!packages.length) {
      const wider = extractBand(lines, Math.round(cur.x), half + 10)
        .slice(localStart, localEnd + 1)
        .join('\n');
      packages = extractPackages(wider, { allowFlat: true, garni });
    }
    if (!packages.length) continue;

    // drop packages that clearly belong to neighbor: if >2 weight packs and another ref on same line, keep only those closer... already band-limited

    const name =
      guessName(band, refLineIdx, lines, cur.x) || `Produit ${cur.ref}`;

    const format = guessFormat(band, refLineIdx, cur.ref);
    const dims = extractDims(localBlock);
    const fill_type =
      packages.every((p) => p.kind !== 'chocolate_fill') && garni
        ? 'epicerie_fine'
        : packages.some((p) => p.kind === 'chocolate_fill')
          ? 'chocolat'
          : garni
            ? 'epicerie_fine'
            : 'chocolat';

    collection = collectionFromText(localBlock + '\n' + name, collection);

    items.push({
      id: `${cur.ref}${format ? '-' + format : ''}${fill_type === 'epicerie_fine' ? '-GARNI' : ''}`,
      name: cleanName(name),
      collection_id: collection.id,
      collection: collection.label,
      format,
      fill_type,
      dimensions: dims,
      ref: cur.ref,
      has_sku: true,
      packages: packages.map((p, idx) => ({
        ...p,
        kind:
          fill_type === 'epicerie_fine' && p.kind === 'flat' ? 'epicerie_fine_fill' : p.kind,
        price_level: idx + 1,
      })),
      price_min_mad: Math.min(...packages.map((p) => p.price_mad)),
      price_max_mad: Math.max(...packages.map((p) => p.price_mad)),
      catalog_pages: pageMeta.catalog_pages,
      page_image: pageMeta.page_image,
      source_pdf_page_index: pageMeta.pdf_page_index,
    });
  }

  return { items, collection };
}

function parseCatalogue(text, pagesManifest) {
  const rawPages = text.split('\f');
  const all = [];
  let collection = { id: 'unknown', label: 'Unknown' };

  rawPages.forEach((pageText, pdf_page_index) => {
    const footer = [...pageText.matchAll(/Hédonia Collection 20\d{2}\s+(\d+)/gi)].map((m) =>
      Number(m[1]),
    );
    const catalog_pages = footer.length
      ? footer
      : [pdf_page_index * 2, pdf_page_index * 2 + 1].filter((n) => n > 0);
    const page_image = pageImage(pdf_page_index + 1, pagesManifest);
    const pageMeta = { catalog_pages, page_image, pdf_page_index };
    const result = parsePage(pageText, pageMeta, collection);
    collection = result.collection;
    all.push(...result.items);

    const noRef = parsePricedNoRefPage(pageText, pageMeta, collection);
    collection = noRef.collection;
    all.push(...noRef.items);
  });

  const map = new Map();
  for (const it of all) {
    const k = `${it.ref}|${it.format || ''}|${it.fill_type}|${it.price_min_mad || ''}`;
    const prev = map.get(k);
    if (!prev) {
      map.set(k, it);
      continue;
    }
    const score = (x) =>
      x.packages.length * 2 +
      (x.name.startsWith('Produit ') ? 0 : 5) +
      (x.dimensions ? 1 : 0) +
      (x.has_sku === false ? 1 : 0);
    if (score(it) > score(prev)) map.set(k, it);
  }

  return [...map.values()].sort((a, b) => {
    const c = a.collection.localeCompare(b.collection);
    return c || a.name.localeCompare(b.name) || (a.format || '').localeCompare(b.format || '');
  });
}

function toCsv(rows, columns) {
  const esc = (v) => {
    const s = v == null ? '' : String(v);
    return /["\n,]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [columns.join(','), ...rows.map((r) => columns.map((c) => esc(r[c])).join(','))].join(
    '\n',
  );
}

function main() {
  mkdirSync(DATA, { recursive: true });
  const text = readFileSync(TEXT_SRC, 'utf8');
  writeFileSync(join(DATA, 'catalogue-layout.txt'), text, 'utf8');
  const pagesManifestRaw = existsSync(PAGES_MANIFEST)
    ? JSON.parse(readFileSync(PAGES_MANIFEST, 'utf8'))
    : [];
  const pagesManifest = Array.isArray(pagesManifestRaw)
    ? pagesManifestRaw
    : pagesManifestRaw.pages || [];

  let products = parseCatalogue(text, pagesManifest);
  // merge curated no-ref priced coffrets (épicerie fine)
  const curated = loadCuratedNoRef();
  const existingNames = new Set(products.map((p) => p.name.toLowerCase()));
  for (const c of curated) {
    if (existingNames.has(c.name.toLowerCase())) continue;
    products.push(c);
  }
  products = products.sort((a, b) => {
    const cmp = a.collection.localeCompare(b.collection);
    return cmp || a.name.localeCompare(b.name);
  });

  const imgDir = join(DATA, 'product-images');
  const embedded = existsSync(imgDir)
    ? readdirSync(imgDir)
        .filter((f) => /\.(png|jpg|jpeg)$/i.test(f))
        .map((f) => {
          const m = f.match(/img-(\d+)/i);
          return { file: `data/product-images/${f}`, pdf_page: m ? Number(m[1]) : null };
        })
    : [];

  for (const p of products) {
    let pdfPage = p.source_pdf_page_index != null ? p.source_pdf_page_index + 1 : null;
    if (!pdfPage && p.page_image) {
      const m = String(p.page_image).match(/page-(\d+)/i);
      if (m) pdfPage = Number(m[1]);
    }
    const imgs = pdfPage
      ? embedded.filter((e) => e.pdf_page === pdfPage).map((e) => e.file)
      : [];
    p.embedded_images = imgs.slice(0, 12);
  }

  const flat = [];
  for (const p of products) {
    for (const pkg of p.packages) {
      flat.push({
        product_id: p.id,
        name: p.name,
        collection: p.collection,
        format: p.format || '',
        fill_type: p.fill_type,
        ref: p.ref,
        package_kind: pkg.kind,
        weight_g: pkg.weight_g ?? '',
        weight_label: pkg.weight_label ?? '',
        price_level: pkg.price_level,
        price_mad: pkg.price_mad,
        dimensions: p.dimensions || '',
        page_image: p.page_image || '',
      });
    }
  }

  const withSku = products.filter((p) => p.has_sku !== false);
  const noSku = products.filter((p) => p.has_sku === false);

  const payload = {
    source: 'Hédonia Catalogue 2027 Edition.pdf',
    extracted_at: new Date().toISOString(),
    product_count: products.length,
    with_sku_count: withSku.length,
    no_sku_priced_count: noSku.length,
    price_level_count: flat.length,
    collections: [...new Set(products.map((p) => p.collection))],
    products,
  };

  writeFileSync(OUT_JSON, JSON.stringify(payload, null, 2), 'utf8');
  writeFileSync(
    OUT_CSV,
    toCsv(
      products.map((p) => ({
        id: p.id,
        name: p.name,
        collection: p.collection,
        format: p.format || '',
        fill_type: p.fill_type,
        ref: p.ref,
        has_sku: p.has_sku === false ? 'false' : 'true',
        dimensions: p.dimensions || '',
        price_min_mad: p.price_min_mad,
        price_max_mad: p.price_max_mad,
        packages_json: JSON.stringify(p.packages),
        page_image: p.page_image || '',
        catalog_pages: (p.catalog_pages || []).join('|'),
      })),
      [
        'id',
        'name',
        'collection',
        'format',
        'fill_type',
        'ref',
        'has_sku',
        'dimensions',
        'price_min_mad',
        'price_max_mad',
        'packages_json',
        'page_image',
        'catalog_pages',
      ],
    ),
    'utf8',
  );
  writeFileSync(
    OUT_FLAT,
    toCsv(flat, [
      'product_id',
      'name',
      'collection',
      'format',
      'fill_type',
      'ref',
      'package_kind',
      'weight_g',
      'weight_label',
      'price_level',
      'price_mad',
      'dimensions',
      'page_image',
    ]),
    'utf8',
  );

  writeFileSync(
    join(DATA, 'supabase-schema-hedonia.sql'),
    `-- Hédonia — prêt pour MCP apply_migration plus tard
create schema if not exists hedonia;

create table if not exists hedonia.products (
  id text primary key,
  name text not null,
  collection text,
  collection_id text,
  format text,
  fill_type text,
  ref text not null,
  dimensions text,
  page_image text,
  catalog_pages int[],
  source_pdf text default 'hedonia-catalogue-2027.pdf',
  created_at timestamptz default now()
);

create table if not exists hedonia.price_levels (
  id bigserial primary key,
  product_id text references hedonia.products(id) on delete cascade,
  package_kind text,
  weight_g int,
  weight_label text,
  price_level int not null,
  price_mad numeric not null,
  unique (product_id, package_kind, price_level, price_mad)
);

create table if not exists hedonia.product_images (
  id bigserial primary key,
  product_id text references hedonia.products(id) on delete cascade,
  path text not null,
  kind text
);
`,
    'utf8',
  );

  const want = ['CC1', 'CC3', '527320-1', '527320-2', 'SFT25-OCT-095', 'SB17909S', 'D16', 'D19'];
  const check = Object.fromEntries(
    want.map((ref) => {
      const hits = products.filter((p) => p.ref === ref);
      return [
        ref,
        hits.map((p) => ({
          name: p.name,
          format: p.format,
          packages: p.packages.map((x) => `${x.weight_label || 'flat'}:${x.price_mad}`),
          page_image: p.page_image,
        })),
      ];
    }),
  );

  console.log(
    JSON.stringify(
      {
        products: products.length,
        with_sku: withSku.length,
        no_sku_priced: noSku.length,
        price_levels: flat.length,
        collections: payload.collections,
        no_sku_sample: noSku.slice(0, 12).map((p) => ({
          name: p.name,
          price: p.price_min_mad,
          page_image: p.page_image,
          packages: p.packages.length,
        })),
        check,
        out: [OUT_JSON, OUT_CSV, OUT_FLAT],
      },
      null,
      2,
    ),
  );
}

main();
