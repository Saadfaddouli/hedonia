/**
 * Self-host Google Fonts (subset latin) → public/fonts + src/styles/fonts.css.
 * Supprime le CSS tiers render-blocking + 2 connexions (googleapis / gstatic).
 * Usage : npm run fonts:fetch
 */
import { mkdirSync, writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'public', 'fonts');
const CSS_OUT = join(ROOT, 'src', 'styles', 'fonts.css');
const URL =
  'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500&family=Great+Vibes&family=Jost:wght@300;400;500&family=Rye&display=swap';
const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

mkdirSync(OUT, { recursive: true });
const css = await (await fetch(URL, { headers: { 'User-Agent': UA } })).text();

const blocks = [...css.matchAll(/\/\*\s*([\w-]+)\s*\*\/\s*(@font-face\s*\{[^}]+\})/g)]
  .filter((m) => m[1] === 'latin')
  .map((m) => m[2]);

const seen = new Map();
let out = '/* Généré par scripts/fetch-fonts.mjs — ne pas éditer à la main. */\n';
for (const block of blocks) {
  const family = block.match(/font-family:\s*'([^']+)'/)[1];
  const style = block.match(/font-style:\s*(\w+)/)[1];
  const remote = block.match(/url\((https:[^)]+\.woff2)\)/)[1];
  const slug = `${family.toLowerCase().replace(/\s+/g, '-')}-${style}-latin.woff2`;
  if (!seen.has(remote)) {
    const buf = Buffer.from(await (await fetch(remote)).arrayBuffer());
    writeFileSync(join(OUT, slug), buf);
    seen.set(remote, slug);
    console.log(`${slug} ${(buf.length / 1024).toFixed(0)}k`);
  }
  out += block.replace(remote, `/fonts/${seen.get(remote)}`) + '\n';
}
writeFileSync(CSS_OUT, out);
console.log(`${blocks.length} @font-face → src/styles/fonts.css`);
