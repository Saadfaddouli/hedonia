/**
 * Liaison manuelle page PDF → PNG du dossier PDF24
 * (c:\Users\pc\Downloads\atlantiqueclub\Hédonia Catalogue 2027)
 *
 * Règle : ordre des fichiers = ordre de lecture. Cover famille = pas un SKU.
 * Deux PNG d'affilée fermé+ouvert = un seul produit (galerie).
 * « Réf : » = un article. Un garni sans Réf = variante du même article.
 *
 * node scripts/bind-pdf24-pages.mjs
 */
import { readFileSync, writeFileSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import sharp from 'sharp';
import { PAGES_REST } from './pdf24-rest.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = 'c:\\Users\\pc\\Downloads\\atlantiqueclub\\Hédonia Catalogue 2027';
const OUT = join(ROOT, 'public/catalogue/products');
const CREAM = join(ROOT, 'public/catalogue/cream-bg.jpg');
const CATALOG = join(ROOT, 'data/catalogue-products.json');

/** Planches vérifiées à l'œil. covers = hors fiche. */
const PAGES = [
  {
    spread: 'Paisley Carré de Cachemire',
    covers: ['12.jpg'],
    items: [
      {
        id: 'CC1',
        name: 'BOITE CARRÉ DE CACHEMIRE 1',
        ref: 'CC1',
        dimensions: '21x21',
        images: ['13.png', '14.png'],
        packages: [
          { kind: 'chocolate_fill', weight_g: 360, weight_label: '360g', price_mad: 506, price_level: 1 },
          { kind: 'chocolate_fill', weight_g: 550, weight_label: '550g', price_mad: 715, price_level: 2 },
        ],
      },
      {
        id: 'CC2',
        name: 'BOITE CARRÉ DE CACHEMIRE 2',
        ref: 'CC2',
        dimensions: '24x24',
        images: ['15.png', '16.png'],
        packages: [
          { kind: 'chocolate_fill', weight_g: 570, weight_label: '570g', price_mad: 757, price_level: 1 },
          { kind: 'chocolate_fill', weight_g: 860, weight_label: '860g', price_mad: 1076, price_level: 2 },
        ],
      },
      {
        id: 'CC3',
        name: 'BOITE CARRÉ DE CACHEMIRE 3',
        ref: 'CC3',
        dimensions: '28x28',
        images: ['17.png', '18.png'],
        packages: [
          { kind: 'chocolate_fill', weight_g: 750, weight_label: '750g', price_mad: 991, price_level: 1 },
          { kind: 'chocolate_fill', weight_g: 1210, weight_label: '1kg 210', price_mad: 1497, price_level: 2 },
        ],
      },
      {
        id: 'CC4',
        name: 'BOITE CARRÉ DE CACHEMIRE 4',
        ref: 'CC4',
        dimensions: '30x30',
        images: ['19.png', '20.png'],
        packages: [
          { kind: 'chocolate_fill', weight_g: 1010, weight_label: '1kg 010', price_mad: 1361, price_level: 1 },
          { kind: 'chocolate_fill', weight_g: 1300, weight_label: '1kg 300', price_mad: 1680, price_level: 2 },
        ],
      },
    ],
  },
  {
    spread: 'Green Sage',
    covers: ['21.jpg'],
    items: [
      {
        id: '527574-2-LARGE',
        name: 'COCOON TRAY',
        ref: '527574-2',
        format: null,
        dimensions: '39x12x3',
        images: ['22.png'],
        packages: [
          { kind: 'chocolate_fill', weight_g: 500, weight_label: '500g', price_mad: 918, price_level: 1 },
        ],
      },
      {
        id: '527575-2-LARGE',
        name: 'CLOVER PLATTER',
        ref: '527575-2',
        format: null,
        dimensions: '31x22x3',
        images: ['23.png'],
        packages: [
          { kind: 'chocolate_fill', weight_g: 620, weight_label: '620g', price_mad: 1060, price_level: 1 },
        ],
      },
      {
        id: '527577-2-LARGE',
        name: 'PAISLEY TRAY',
        ref: '527577-2',
        format: null,
        dimensions: '37x25x3',
        images: ['24.png'],
        packages: [
          { kind: 'chocolate_fill', weight_g: 550, weight_label: '550g', price_mad: 1064, price_level: 1 },
          { kind: 'chocolate_fill', weight_g: 900, weight_label: '900g', price_mad: 1449, price_level: 2 },
        ],
      },
      {
        id: '527348',
        name: 'PEBBLE PLATTER',
        ref: '527348',
        format: null,
        dimensions: '44x32x6',
        images: ['25.png'],
        packages: [
          { kind: 'chocolate_fill', weight_g: 750, weight_label: '750g', price_mad: 1465, price_level: 1 },
          { kind: 'chocolate_fill', weight_g: 1100, weight_label: '1kg 100', price_mad: 1850, price_level: 2 },
        ],
      },
    ],
  },
  {
    spread: 'Live Edge',
    covers: ['26.jpg'],
    items: [
      {
        id: '527325-1-MEDIUM',
        name: 'LIVE EDGE TRAY',
        ref: '527325-1',
        format: 'MEDIUM',
        dimensions: '57x16x6',
        images: ['27.png', '28.png'],
        packages: [
          { kind: 'chocolate_fill', weight_g: 640, weight_label: '640g', price_mad: 1141, price_level: 1 },
          { kind: 'chocolate_fill', weight_g: 930, weight_label: '930g', price_mad: 1460, price_level: 2 },
        ],
      },
      {
        id: '527325-2-LARGE',
        name: 'LIVE EDGE TRAY',
        ref: '527325-2',
        format: 'LARGE',
        dimensions: '77x16x7',
        images: ['27.png', '28.png'],
        packages: [
          { kind: 'chocolate_fill', weight_g: 860, weight_label: '860g', price_mad: 1592, price_level: 1 },
          { kind: 'chocolate_fill', weight_g: 1320, weight_label: '1kg 320', price_mad: 2100, price_level: 2 },
        ],
      },
    ],
  },
];

const ALL_PAGES = [...PAGES, ...PAGES_REST];

async function toCream(src, dest) {
  const canvas = 1400;
  const maxSide = Math.round(canvas * 0.9);
  const resized = await sharp(src)
    .rotate()
    .resize({ width: maxSide, height: maxSide, fit: 'inside' })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { data, info } = resized;
  const threshold = 28;
  for (let i = 0; i < data.length; i += 4) {
    const mx = Math.max(data[i], data[i + 1], data[i + 2]);
    if (mx <= threshold) data[i + 3] = 0;
    else if (mx <= threshold + 36) data[i + 3] = Math.round(((mx - threshold) / 36) * 255);
  }
  const fg = await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } }).png().toBuffer();
  await sharp(CREAM)
    .resize(canvas, canvas, { fit: 'cover' })
    .composite([
      { input: fg, left: Math.round((canvas - info.width) / 2), top: Math.round((canvas - info.height) / 2) },
    ])
    .jpeg({ quality: 93 })
    .toFile(dest);
}

const catalog = JSON.parse(readFileSync(CATALOG, 'utf8'));
const byId = new Map(catalog.products.map((p) => [p.id, p]));
const log = [];

for (const page of ALL_PAGES) {
  for (const item of page.items) {
    const p = byId.get(item.id);
    if (!p) {
      log.push({ id: item.id, ok: false, reason: 'absent du json' });
      continue;
    }
    const gallery = [];
    for (let i = 0; i < item.images.length; i++) {
      const src = join(SRC, item.images[i]);
      if (!existsSync(src)) {
        log.push({ id: item.id, ok: false, reason: 'png manquant', file: item.images[i] });
        continue;
      }
      const file = i === 0 ? `${item.id}.jpg` : `${item.id}-g${i - 1}.jpg`;
      await toCream(src, join(OUT, file));
      gallery.push(`/catalogue/products/${file}`);
    }
    if (!gallery.length) continue;
    p.name = item.name;
    p.ref = item.ref;
    p.dimensions = item.dimensions;
    if ('format' in item) p.format = item.format;
    p.packages = item.packages;
    p.price_min_mad = Math.min(...item.packages.map((x) => x.price_mad));
    p.price_max_mad = Math.max(...item.packages.map((x) => x.price_mad));
    p.product_image = gallery[0];
    p.page_image = gallery[0];
    p.gallery = gallery;
    p.pdf24_images = item.images;
    p.pdf24_covers = page.covers;
    log.push({ id: item.id, ok: true, name: item.name, images: item.images, gallery });
  }
}

catalog.pdf24_bound_at = new Date().toISOString();
writeFileSync(CATALOG, JSON.stringify(catalog, null, 2));
const missed = log.filter((x) => !x.ok);
writeFileSync(
  join(ROOT, 'data/pdf24-page-bind.json'),
  JSON.stringify({ pages: ALL_PAGES, log, missed }, null, 2),
);
console.log(JSON.stringify({ ok: log.filter((x) => x.ok).length, missed }, null, 2));
