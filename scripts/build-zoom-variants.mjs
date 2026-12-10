/**
 * Variante zoom desktop `{stem}-zoom.webp` par shot produit → Storage hedonia-media/products/.
 * Source = original pleine qualité (même numérotation PDF24) s'il est plus grand que le shot actuel
 * et ne perd pas l'alpha ; sinon le PNG actuel. Rien n'est écrit dans le repo.
 *
 * node scripts/build-zoom-variants.mjs [--dry]
 */
import sharp from 'sharp';
import { createClient } from '@supabase/supabase-js';
import { existsSync, readFileSync } from 'fs';
import { join, dirname, basename, extname } from 'path';
import { fileURLToPath } from 'url';
import { loadEnv } from './_load-env.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
loadEnv(join(ROOT, '.env'));

const HD_DIR = 'c:\\Users\\pc\\Downloads\\atlantiqueclub\\Hédonia Catalogue 2027_original_quality';
const BUCKET = 'hedonia-media';
const MAX_EDGE = 3200;
const DRY = process.argv.includes('--dry');

const url = process.env.VITE_SUPABASE_URL || process.env.PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!DRY && (!url || !key)) {
  console.error('VITE_SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY requis');
  process.exit(1);
}
const sb = DRY ? null : createClient(url, key, { auth: { persistSession: false } });

const catalog = JSON.parse(readFileSync(join(ROOT, 'data/catalogue-products.json'), 'utf8'));

const jobs = new Map();
for (const p of catalog.products || []) {
  const srcs = p.pdf24_images || [];
  (p.gallery || []).forEach((shot, i) => {
    const stem = basename(shot, extname(shot));
    if (jobs.has(stem)) return;
    jobs.set(stem, { stem, current: join(ROOT, 'public', shot), hd: srcs[i] ? join(HD_DIR, srcs[i]) : null });
  });
}

async function pickSource(job) {
  const cur = await sharp(job.current).metadata();
  if (!job.hd || !existsSync(job.hd)) return { path: job.current, meta: cur, from: 'current' };
  const hd = await sharp(job.hd).metadata();
  const sameRatio = Math.abs(cur.width / cur.height - hd.width / hd.height) < 0.02;
  const bigger = hd.width > cur.width * 1.05;
  const keepsAlpha = hd.hasAlpha || !cur.hasAlpha;
  if (sameRatio && bigger && keepsAlpha) return { path: job.hd, meta: hd, from: 'original' };
  return { path: job.current, meta: cur, from: 'current' };
}

let ok = 0;
let fail = 0;
let fromOriginal = 0;
let bytes = 0;
const list = [...jobs.values()].filter((j) => existsSync(j.current));
const CONCURRENCY = 6;
let cursor = 0;

await Promise.all(
  Array.from({ length: CONCURRENCY }, async () => {
    while (cursor < list.length) {
      const job = list[cursor++];
      try {
        const src = await pickSource(job);
        const buf = await sharp(src.path)
          .resize({ width: MAX_EDGE, height: MAX_EDGE, fit: 'inside', withoutEnlargement: true })
          .webp({ quality: 92, alphaQuality: 100, effort: 5, smartSubsample: true })
          .toBuffer();
        if (!DRY) {
          const { error } = await sb.storage.from(BUCKET).upload(`products/${job.stem}-zoom.webp`, buf, {
            contentType: 'image/webp',
            upsert: true,
            cacheControl: '31536000',
          });
          if (error) throw new Error(error.message);
        }
        if (src.from === 'original') fromOriginal++;
        bytes += buf.length;
        ok++;
      } catch (e) {
        fail++;
        console.error('FAIL', job.stem, e.message || e);
      }
    }
  }),
);

console.log(JSON.stringify({ dry: DRY, ok, fail, fromOriginal, avgKB: Math.round(bytes / Math.max(ok, 1) / 1024) }));
