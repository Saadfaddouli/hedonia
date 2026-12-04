import { mkdirSync, readdirSync, writeFileSync, statSync } from 'node:fs';
import { join, basename } from 'node:path';
import { spawnSync } from 'node:child_process';

const root = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const pdf = join(root, 'public/catalogue/hedonia-catalogue-2027.pdf');
const outDir = join(root, 'public/catalogue/pages');
const manifestPath = join(root, 'public/catalogue/pages.json');

const candidates = [
  process.env.PDFTOPPM,
  'pdftoppm',
  String.raw`C:\Users\pc\AppData\Local\Microsoft\WinGet\Packages\oschwartz10612.Poppler_Microsoft.Winget.Source_8wekyb3d8bbwe\poppler-25.07.0\Library\bin\pdftoppm.exe`,
].filter(Boolean);

mkdirSync(outDir, { recursive: true });

let bin = null;
for (const candidate of candidates) {
  const probe = spawnSync(candidate, ['-v'], { encoding: 'utf8' });
  if (probe.status === 0 || /pdftoppm/i.test(`${probe.stdout}${probe.stderr}`)) {
    bin = candidate;
    break;
  }
}

if (!bin) {
  console.error('pdftoppm introuvable. Installe Poppler ou set PDFTOPPM.');
  process.exit(1);
}

const result = spawnSync(
  bin,
  ['-jpeg', '-jpegopt', 'quality=88', '-r', '150', pdf, join(outDir, 'page')],
  { stdio: 'inherit' },
);

if (result.status !== 0) process.exit(result.status ?? 1);

const files = readdirSync(outDir)
  .filter((name) => /^page-\d+\.jpg$/i.test(name))
  .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

const pages = files
  .filter((name) => name !== 'page-01.jpg')
  .map((name) => ({
    n: Number(basename(name, '.jpg').replace('page-', '')),
    file: `/catalogue/pages/${name}`,
  }));

writeFileSync(
  manifestPath,
  JSON.stringify({ total: files.length, coverPage: 1, pages }, null, 2),
);

const mb = files.reduce((sum, name) => sum + statSync(join(outDir, name)).size, 0) / 1e6;
console.log(`OK ${files.length} pages · skip cover · ${mb.toFixed(1)} MB · ${pages.length} en vitrine`);
