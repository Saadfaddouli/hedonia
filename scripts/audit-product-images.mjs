/**
 * Audit exactitude images catalogue (fichiers, doublons, ref ↔ filename).
 * node scripts/audit-product-images.mjs
 */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, dirname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const catalog = JSON.parse(readFileSync(join(root, 'data/catalogue-products.json'), 'utf8'));
const outPath = join(root, 'data/product-image-audit.json');

function norm(s) {
  return String(s || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
}

function fileHash(abs) {
  return createHash('sha1').update(readFileSync(abs)).digest('hex').slice(0, 12);
}

const rows = [];
/** @type {Map<string, string[]>} */
const byHash = new Map();
/** @type {Map<string, string[]>} */
const byPath = new Map();

for (const p of catalog.products || []) {
  const primary = p.product_image || p.page_image || null;
  const gallery = Array.isArray(p.gallery) ? p.gallery.filter(Boolean) : [];
  const abs = primary ? join(root, 'public', primary.replace(/^\//, '')) : null;
  const exists = abs ? existsSync(abs) : false;
  const hash = exists ? fileHash(abs) : null;
  const fileBase = primary ? basename(primary).replace(/\.[^.]+$/, '') : '';
  const refN = norm(p.ref);
  const idN = norm(p.id);
  const fileN = norm(fileBase);
  const refInFile =
    !primary || !refN || refN.startsWith('NOREF') || refN.startsWith('ETUI')
      ? 'n/a'
      : fileN.includes(refN) || refN.includes(fileN) || fileN.includes(idN)
        ? 'ok'
        : 'mismatch';

  const flags = [];
  if (!primary) flags.push('no_primary');
  if (primary && !exists) flags.push('missing_file');
  if (refInFile === 'mismatch') flags.push('ref_filename_mismatch');
  for (const g of gallery) {
    if (!existsSync(join(root, 'public', g.replace(/^\//, '')))) flags.push('gallery_missing');
  }

  if (hash) {
    if (!byHash.has(hash)) byHash.set(hash, []);
    byHash.get(hash).push(p.id);
  }
  if (primary) {
    if (!byPath.has(primary)) byPath.set(primary, []);
    byPath.get(primary).push(p.id);
  }

  rows.push({
    id: p.id,
    ref: p.ref,
    name: p.name,
    collection: p.collection,
    primary,
    galleryCount: gallery.length,
    exists,
    hash,
    refInFile,
    flags,
  });
}

const sharedHash = [...byHash.entries()]
  .filter(([, ids]) => ids.length > 1)
  .map(([hash, ids]) => ({ hash, ids }));
const sharedPath = [...byPath.entries()]
  .filter(([, ids]) => ids.length > 1)
  .map(([path, ids]) => ({ path, ids }));

const flagged = rows.filter((r) => r.flags.length);
const report = {
  generatedAt: new Date().toISOString(),
  totals: {
    products: rows.length,
    withPrimary: rows.filter((r) => r.primary).length,
    missing: rows.filter((r) => r.flags.includes('missing_file') || r.flags.includes('no_primary'))
      .length,
    refMismatch: rows.filter((r) => r.flags.includes('ref_filename_mismatch')).length,
    sharedImageHashGroups: sharedHash.length,
    sharedPathGroups: sharedPath.length,
    flagged: flagged.length,
  },
  sharedHash,
  sharedPath,
  flagged,
  rows,
};

writeFileSync(outPath, JSON.stringify(report, null, 2));
console.log(
  JSON.stringify(
    {
      out: outPath,
      ...report.totals,
      sharedHashSample: sharedHash.slice(0, 8),
      flaggedSample: flagged.slice(0, 12).map((f) => ({ id: f.id, ref: f.ref, flags: f.flags })),
    },
    null,
    2,
  ),
);
