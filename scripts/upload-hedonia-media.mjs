/**
 * Upload images catalogue + maison → Storage bucket hedonia-media
 * + seed collections + maj URLs CDN sur hedonia.products / product_media
 *
 * node --env-file=.env scripts/upload-hedonia-media.mjs
 */
import { createClient } from '@supabase/supabase-js';
import { createHash } from 'crypto';
import { readdirSync, readFileSync, statSync, existsSync } from 'fs';
import { join, dirname, extname, basename } from 'path';
import { fileURLToPath } from 'url';
import { loadEnv } from './_load-env.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
loadEnv(join(ROOT, '.env'));

const BUCKET = 'hedonia-media';
const url = process.env.VITE_SUPABASE_URL || process.env.PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error('VITE_SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY requis');
  process.exit(1);
}

const sb = createClient(url, key, {
  auth: { persistSession: false },
  db: { schema: 'hedonia' },
});

const MIME = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
};

const CONCURRENCY = 8;

function publicUrl(storagePath) {
  return `${url.replace(/\/$/, '')}/storage/v1/object/public/${BUCKET}/${storagePath}`;
}

function walkFiles(dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walkFiles(p, out);
    else if (MIME[extname(name).toLowerCase()]) out.push(p);
  }
  return out;
}

async function mapPool(items, limit, fn) {
  let i = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (i < items.length) {
      const idx = i++;
      await fn(items[idx], idx);
    }
  });
  await Promise.all(workers);
}

function productIdFromFile(file) {
  const stem = basename(file, extname(file));
  // gallery variants keep product id before first -- or full stem for SKU files
  const base = stem.replace(/--.+$/, '');
  return base;
}

function roleFor(file, productId) {
  const stem = basename(file, extname(file));
  const ext = extname(file).toLowerCase().replace('.', '');
  const format = ext === 'jpeg' ? 'jpg' : ext;
  if (stem === productId && (format === 'jpg' || format === 'png')) return { role: 'primary', format };
  if (stem === productId) return { role: 'variant', format };
  return { role: 'gallery', format };
}

async function uploadOne(localPath, storagePath) {
  const body = readFileSync(localPath);
  const ext = extname(localPath).toLowerCase();
  const contentType = MIME[ext] || 'application/octet-stream';
  const { error } = await sb.storage.from(BUCKET).upload(storagePath, body, {
    contentType,
    upsert: true,
    cacheControl: '31536000',
  });
  if (error) throw new Error(`${storagePath}: ${error.message}`);
  return { bytes: body.length, contentType, hash: createHash('sha1').update(body).digest('hex') };
}

async function seedCollections() {
  const catalog = JSON.parse(readFileSync(join(ROOT, 'data/catalogue-products.json'), 'utf8'));
  const order = [
    'paisley-cachemire',
    'green-sage',
    'saffron-honey',
    'pierrot',
    'collection-privee',
    'art-paon',
    'paisley-trays',
    'clair-de-lune',
    'emerald-amber',
    'etuis-signature',
    'epicerie-fine',
  ];

  const byId = new Map();
  for (const p of catalog.products || []) {
    if (!p.collection_id) continue;
    if (!byId.has(p.collection_id)) {
      byId.set(p.collection_id, {
        id: p.collection_id,
        name: p.collection,
        sort_order: order.indexOf(p.collection_id),
        og_image_url: p.product_image
          ? publicUrl(p.product_image.replace(/^\/catalogue\//, ''))
          : null,
      });
    }
  }

  const rows = [...byId.values()].map((c) => ({
    ...c,
    sort_order: c.sort_order < 0 ? 99 : c.sort_order,
    active: true,
    updated_at: new Date().toISOString(),
  }));

  if (!rows.length) return 0;
  const { error } = await sb.from('collections').upsert(rows, { onConflict: 'id' });
  if (error) throw error;
  return rows.length;
}

async function patchProductsFromCatalog() {
  const catalog = JSON.parse(readFileSync(join(ROOT, 'data/catalogue-products.json'), 'utf8'));
  const mediaRows = [];
  let patched = 0;

  for (const p of catalog.products || []) {
    const variants = p.image_variants || {};
    const toCdn = (path) => {
      if (!path) return null;
      if (/^https?:\/\//i.test(path)) return path;
      const storage = path.replace(/^\/catalogue\//, '');
      return publicUrl(storage);
    };

    const image_jpg = toCdn(variants.jpg || (p.product_image?.endsWith('.jpg') ? p.product_image : null));
    const image_png = toCdn(variants.png || (p.product_image?.endsWith('.png') ? p.product_image : null));
    const image_webp = toCdn(variants.webp);
    const image_avif = toCdn(variants.avif);
    const primary = image_jpg || image_png || toCdn(p.product_image) || toCdn(p.page_image);
    const gallery = (p.gallery || []).map(toCdn).filter(Boolean);
    const og = image_jpg || primary;
    const seo_slug = [p.name, p.format, p.id]
      .filter(Boolean)
      .join(' ')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 96);

    const image_variants = {
      ...(image_jpg ? { jpg: image_jpg } : {}),
      ...(image_png ? { png: image_png } : {}),
      ...(image_webp ? { webp: image_webp } : {}),
      ...(image_avif ? { avif: image_avif } : {}),
    };

    const { error } = await sb
      .from('products')
      .update({
        product_image: primary,
        page_image: toCdn(p.page_image) || primary,
        gallery: gallery.length ? gallery : primary ? [primary] : [],
        og_image_url: og,
        image_jpg,
        image_png,
        image_webp,
        image_avif,
        image_variants,
        seo_slug,
        updated_at: new Date().toISOString(),
      })
      .eq('id', p.id);
    if (error) throw error;
    patched++;

    const pushMedia = (role, format, path) => {
      if (!path) return;
      const storage_path = path.replace(/^\/catalogue\//, '').replace(/^https?:\/\/[^/]+\/storage\/v1\/object\/public\/hedonia-media\//, '');
      const pub = publicUrl(storage_path);
      mediaRows.push({
        product_id: p.id,
        role,
        format: format === 'jpeg' ? 'jpg' : format,
        storage_path,
        public_url: pub,
        alt: `${p.name}${p.format ? ` · ${p.format}` : ''} — Hédonia`,
        alt_en: `${p.name}${p.format ? ` · ${p.format}` : ''} — Hedonia`,
        content_type: MIME[`.${format}`] || null,
      });
    };

    if (image_jpg) pushMedia('og', 'jpg', variants.jpg || p.product_image);
    if (image_png) pushMedia('primary', 'png', variants.png || p.product_image);
    if (image_jpg) pushMedia('variant', 'jpg', variants.jpg);
    if (image_webp) pushMedia('variant', 'webp', variants.webp);
    if (image_avif) pushMedia('variant', 'avif', variants.avif);
    for (const g of p.gallery || []) {
      const ext = extname(g).slice(1).toLowerCase() || 'png';
      pushMedia('gallery', ext, g);
    }
  }

  // replace media index
  await sb.from('product_media').delete().neq('id', 0);
  for (let i = 0; i < mediaRows.length; i += 100) {
    const chunk = mediaRows.slice(i, i + 100);
    // dedupe by storage_path inside chunk
    const seen = new Set();
    const unique = chunk.filter((r) => (seen.has(r.storage_path) ? false : (seen.add(r.storage_path), true)));
    const { error } = await sb.from('product_media').upsert(unique, { onConflict: 'storage_path' });
    if (error) throw error;
  }

  return { patched, media: mediaRows.length };
}

async function main() {
  const productDir = join(ROOT, 'public/catalogue/products');
  const pagesDir = join(ROOT, 'public/catalogue/pages');
  const sheetsDir = join(ROOT, 'public/catalogue/sheets');
  const maisonDir = join(ROOT, 'public/images/maison');
  const productFiles = walkFiles(productDir);
  const pageFiles = walkFiles(pagesDir);
  const sheetFiles = walkFiles(sheetsDir);
  const maisonFiles = walkFiles(maisonDir);

  console.log(
    'upload products',
    productFiles.length,
    'pages',
    pageFiles.length,
    'sheets',
    sheetFiles.length,
    'maison',
    maisonFiles.length,
  );

  let ok = 0;
  let fail = 0;

  const jobs = [
    ...productFiles.map((f) => ({
      local: f,
      storage: `products/${basename(f)}`,
    })),
    ...pageFiles.map((f) => ({
      local: f,
      storage: `pages/${basename(f)}`,
    })),
    ...sheetFiles.map((f) => ({
      local: f,
      storage: `sheets/${basename(f)}`,
    })),
    ...maisonFiles.map((f) => ({
      local: f,
      storage: `images/maison/${basename(f)}`,
    })),
  ];

  await mapPool(jobs, CONCURRENCY, async (job) => {
    try {
      await uploadOne(job.local, job.storage);
      ok++;
      if (ok % 50 === 0) console.log('…', ok, '/', jobs.length);
    } catch (e) {
      fail++;
      console.error('FAIL', job.storage, e.message || e);
    }
  });

  console.log('uploaded', ok, 'fail', fail);

  const cols = await seedCollections();
  console.log('collections', cols);

  const patch = await patchProductsFromCatalog();
  console.log('products patched', patch.patched, 'media rows', patch.media);

  // smoke
  const sample = publicUrl('products/CC1.jpg');
  console.log('sample CDN', sample);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
