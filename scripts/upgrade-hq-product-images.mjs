/**
 * Copie les packshots HQ (extracted) → products.
 * Les sources ont DÉJÀ l’alpha. Interdit : fond crème / flatten / composite.
 *
 * node scripts/upgrade-hq-product-images.mjs
 */
import { copyFileSync, existsSync, readFileSync, writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CATALOG = join(ROOT, 'data/catalogue-products.json');
const EXTRACTED = join(ROOT, 'public/catalogue/extracted');
const OUT = join(ROOT, 'public/catalogue/products');

function safeId(id) {
  return String(id).replace(/[^a-zA-Z0-9._-]+/g, '_');
}

const catalog = JSON.parse(readFileSync(CATALOG, 'utf8'));
let ok = 0;
let fail = 0;

for (const p of catalog.products || []) {
  const sources = (p.pdf24_images || []).filter(Boolean);
  if (!sources.length) {
    fail++;
    continue;
  }
  const stem = safeId(p.id);
  const gallery = [];
  let bad = false;
  for (let i = 0; i < sources.length; i++) {
    const src = join(EXTRACTED, sources[i]);
    if (!existsSync(src)) {
      console.log('MISS', p.id, sources[i]);
      bad = true;
      break;
    }
    const shot = i === 0 ? `${stem}.png` : `${stem}-g${i - 1}.png`;
    copyFileSync(src, join(OUT, shot));
    gallery.push(`/catalogue/products/${shot}`);
  }
  if (bad) {
    fail++;
    continue;
  }
  p.product_image = gallery[0];
  p.page_image = gallery[0];
  p.gallery = gallery;
  delete p.image_variants;
  p.image_hq_at = new Date().toISOString();
  ok++;
}

catalog.image_hq_upgraded_at = new Date().toISOString();
catalog.matched_product_images = ok;
writeFileSync(CATALOG, JSON.stringify(catalog, null, 2));
console.log(JSON.stringify({ ok, fail }));
