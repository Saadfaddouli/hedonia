/**
 * Import catalogue local → schema hedonia (Supabase)
 * node --env-file=.env scripts/import-catalogue-supabase.mjs
 */
import { createClient } from '@supabase/supabase-js';
import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { loadEnv } from './_load-env.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
loadEnv(join(ROOT, '.env'));
const CATALOG = join(ROOT, 'data/catalogue-products.json');

const url = process.env.VITE_SUPABASE_URL || process.env.PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY;
if (!url || !key) {
  console.error('VITE_SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY requis');
  process.exit(1);
}

const sb = createClient(url, key, {
  auth: { persistSession: false },
  db: { schema: 'hedonia' },
});

async function main() {
  const payload = JSON.parse(readFileSync(CATALOG, 'utf8'));
  const products = payload.products || [];
  console.log('import', products.length, 'products');

  // wipe price levels then upsert products — lignes service (PERSO-SETUP…) conservées
  const { error: delPl } = await sb.from('price_levels').delete().neq('id', 0);
  if (delPl) throw delPl;
  const { error: delPr } = await sb.from('products').delete().neq('collection', 'Service');
  if (delPr) throw delPr;

  const cdnBase = `${url.replace(/\/$/, '')}/storage/v1/object/public/hedonia-media`;
  const toCdn = (path) => {
    if (!path) return null;
    if (/^https?:\/\//i.test(path)) return path;
    const storage = String(path).replace(/^\/catalogue\//, '');
    return `${cdnBase}/${storage}`;
  };

  const productRows = products.map((p, i) => {
    const variants = p.image_variants || {};
    const image_jpg = toCdn(variants.jpg || (p.product_image?.endsWith?.('.jpg') ? p.product_image : null));
    const image_png = toCdn(variants.png || (p.product_image?.endsWith?.('.png') ? p.product_image : null));
    const image_webp = toCdn(variants.webp);
    const image_avif = toCdn(variants.avif);
    const primary = image_jpg || image_png || toCdn(p.product_image) || toCdn(p.page_image);
    const gallery = (Array.isArray(p.gallery) ? p.gallery : primary ? [primary] : []).map(toCdn).filter(Boolean);
    const seo_slug = [p.name, p.format, p.id]
      .filter(Boolean)
      .join(' ')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 96);
    return {
      id: p.id,
      name: p.name,
      collection: p.collection,
      collection_id: p.collection_id || null,
      format: p.format || null,
      fill_type: p.fill_type || null,
      ref: p.ref,
      has_sku: p.has_sku !== false,
      dimensions: p.dimensions || null,
      page_image: toCdn(p.page_image) || primary,
      product_image: primary,
      gallery: gallery.length ? gallery : primary ? [primary] : [],
      catalog_pages: p.catalog_pages || [],
      price_min_mad: p.price_min_mad ?? null,
      price_max_mad: p.price_max_mad ?? null,
      sort_order: i,
      active: true,
      seo_slug,
      og_image_url: image_jpg || primary,
      image_jpg,
      image_png,
      image_webp,
      image_avif,
      image_variants: {
        ...(image_jpg ? { jpg: image_jpg } : {}),
        ...(image_png ? { png: image_png } : {}),
        ...(image_webp ? { webp: image_webp } : {}),
        ...(image_avif ? { avif: image_avif } : {}),
      },
      updated_at: new Date().toISOString(),
    };
  });

  for (let i = 0; i < productRows.length; i += 80) {
    const chunk = productRows.slice(i, i + 80);
    const { error } = await sb.from('products').insert(chunk);
    if (error) throw error;
  }

  const levelRows = [];
  for (const p of products) {
    for (const pkg of p.packages || []) {
      levelRows.push({
        product_id: p.id,
        package_kind: pkg.kind || null,
        weight_g: pkg.weight_g ?? null,
        weight_label: pkg.weight_label || null,
        price_level: pkg.price_level || 1,
        price_mad: pkg.price_mad,
        fill_label: pkg.fill_label || null,
      });
    }
  }

  for (let i = 0; i < levelRows.length; i += 100) {
    const chunk = levelRows.slice(i, i + 100);
    const { error } = await sb.from('price_levels').insert(chunk);
    if (error) throw error;
  }

  console.log('ok products', productRows.length, 'price_levels', levelRows.length);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
