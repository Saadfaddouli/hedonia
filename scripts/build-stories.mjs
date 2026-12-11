/**
 * Stories Hédonia : tmp/stories-src/raw → encode faststart + posters → bucket hedonia-media/stories/
 * → src/components/stories/stories.json
 *
 * node scripts/build-stories.mjs
 * Ordre = nom de fichier (timestamp). Les .jpg sont insérés selon leur mtime.
 */
import { createClient } from '@supabase/supabase-js';
import { execFileSync } from 'child_process';
import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'fs';
import { join, dirname, extname } from 'path';
import { fileURLToPath } from 'url';
import { loadEnv } from './_load-env.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
loadEnv(join(ROOT, '.env'));

const RAW = join(ROOT, 'tmp/stories-src/raw');
const OUT = join(ROOT, 'tmp/stories-src/out');
const MANIFEST = join(ROOT, 'src/components/stories/stories.json');
const BUCKET = 'hedonia-stories';
const IMAGE_SECONDS = 5;

const url = process.env.VITE_SUPABASE_URL || process.env.PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error('VITE_SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY requis');
  process.exit(1);
}
const sb = createClient(url, key, { auth: { persistSession: false } });
const cdn = (path) => `${url.replace(/\/$/, '')}/storage/v1/object/public/${BUCKET}/${path}`;

async function ensureBucket() {
  const { data } = await sb.storage.getBucket(BUCKET);
  if (data) return;
  const { error } = await sb.storage.createBucket(BUCKET, {
    public: true,
    allowedMimeTypes: ['video/mp4', 'image/webp'],
    fileSizeLimit: 20 * 1024 * 1024,
  });
  if (error) throw error;
}

const ff = (args) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...args], { stdio: 'inherit' });
const probe = (file) =>
  Number(
    execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file])
      .toString()
      .trim(),
  );

async function upload(local, storagePath, contentType) {
  const { error } = await sb.storage.from(BUCKET).upload(storagePath, readFileSync(local), {
    contentType,
    upsert: true,
    cacheControl: '31536000',
  });
  if (error) throw new Error(`${storagePath}: ${error.message}`);
}

const files = readdirSync(RAW)
  .filter((f) => /\.(mp4|mov|jpe?g|png|webp)$/i.test(f))
  .map((f) => ({ f, t: statSync(join(RAW, f)).mtimeMs }))
  .sort((a, b) => a.t - b.t || a.f.localeCompare(b.f))
  .map((x) => x.f);

await ensureBucket();
mkdirSync(OUT, { recursive: true });
mkdirSync(dirname(MANIFEST), { recursive: true });

const items = [];
let n = 0;
for (const f of files) {
  n++;
  const id = `s${String(n).padStart(2, '0')}`;
  const src = join(RAW, f);
  const isVideo = /\.(mp4|mov)$/i.test(extname(f));
  const poster = join(OUT, `${id}.webp`);

  if (isVideo) {
    const mp4 = join(OUT, `${id}.mp4`);
    ff([
      '-i', src,
      '-vf', 'scale=720:1280:force_original_aspect_ratio=decrease,pad=720:1280:(ow-iw)/2:(oh-ih)/2,fps=30',
      '-c:v', 'libx264', '-preset', 'slow', '-crf', '24', '-maxrate', '2200k', '-bufsize', '4400k',
      '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-g', '60',
      '-c:a', 'aac', '-b:a', '96k', '-ac', '2',
      '-movflags', '+faststart',
      mp4,
    ]);
    ff(['-ss', '0.4', '-i', mp4, '-frames:v', '1', '-vf', 'scale=720:-2', '-quality', '72', poster]);
    const duration = Math.round(probe(mp4) * 100) / 100;
    await upload(mp4, `stories/${id}.mp4`, 'video/mp4');
    await upload(poster, `stories/${id}.webp`, 'image/webp');
    items.push({ id, type: 'video', src: cdn(`stories/${id}.mp4`), poster: cdn(`stories/${id}.webp`), duration });
  } else {
    ff(['-i', src, '-vf', 'scale=720:1280:force_original_aspect_ratio=increase,crop=720:1280', '-quality', '82', poster]);
    await upload(poster, `stories/${id}.webp`, 'image/webp');
    items.push({ id, type: 'image', src: cdn(`stories/${id}.webp`), poster: cdn(`stories/${id}.webp`), duration: IMAGE_SECONDS });
  }
  console.log(id, f, items.at(-1).duration + 's');
}

writeFileSync(MANIFEST, `${JSON.stringify({ handle: 'hedoniaepiceriefine', items }, null, 2)}\n`);
console.log('manifest', MANIFEST, items.length);
