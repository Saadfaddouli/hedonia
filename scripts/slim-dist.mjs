/**
 * Après `astro build` : retire le catalogue lourd de dist/.
 * Les URLs passent par mediaUrl() → Supabase hedonia-media.
 * public/catalogue reste en local pour le dev.
 */
import { existsSync, rmSync, readdirSync, statSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist');
const CATALOGUE = join(DIST, 'catalogue');

function folderStats(dir) {
  if (!existsSync(dir)) return { files: 0, bytes: 0 };
  let files = 0;
  let bytes = 0;
  const walk = (p) => {
    for (const name of readdirSync(p)) {
      const full = join(p, name);
      const st = statSync(full);
      if (st.isDirectory()) walk(full);
      else {
        files++;
        bytes += st.size;
      }
    }
  };
  walk(dir);
  return { files, bytes };
}

if (!existsSync(DIST)) {
  console.error('dist/ introuvable — lance astro build avant');
  process.exit(1);
}

const before = folderStats(DIST);
const cat = folderStats(CATALOGUE);

if (existsSync(CATALOGUE)) {
  rmSync(CATALOGUE, { recursive: true, force: true });
  console.log(
    `slim-dist: removed dist/catalogue (${cat.files} files, ${(cat.bytes / 1e6).toFixed(1)} MB)`,
  );
} else {
  console.log('slim-dist: dist/catalogue already absent');
}

// Mockups GLB de travail : jamais chargés par le studio (pièces = dist/3d/pieces).
const MOCKUPS = join(DIST, '3d', 'chocolate-boxes');
if (existsSync(MOCKUPS)) {
  const mk = folderStats(MOCKUPS);
  rmSync(MOCKUPS, { recursive: true, force: true });
  console.log(`slim-dist: removed dist/3d/chocolate-boxes (${mk.files} files, ${(mk.bytes / 1e6).toFixed(1)} MB)`);
}

const after = folderStats(DIST);
console.log(
  `slim-dist: dist now ${after.files} files / ${(after.bytes / 1e6).toFixed(1)} MB (was ${before.files} / ${(before.bytes / 1e6).toFixed(1)} MB)`,
);
