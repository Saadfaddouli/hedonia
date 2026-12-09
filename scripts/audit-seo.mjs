import { readFileSync, readdirSync, statSync } from 'fs';
import { join } from 'path';

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (name.endsWith('.html')) out.push(p);
  }
  return out;
}

const files = walk('dist');
const fail = [];
let products = 0;
let collections = 0;
let withProduct = 0;
let withAddr = 0;

for (const f of files) {
  const html = readFileSync(f, 'utf8');
  const rel = f.replaceAll('\\', '/');
  if (html.includes('noindex')) continue;
  if (!/<title>[^<]+<\/title>/.test(html)) fail.push(`${rel} title`);
  if (!/name="description" content="[^"]+"/.test(html)) fail.push(`${rel} desc`);
  if (!/rel="canonical" href="https:\/\/hedonia\.ma/.test(html)) fail.push(`${rel} canon`);
  if (!/<h1[\s>]/.test(html)) fail.push(`${rel} h1`);
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  if (blocks.length < 2) fail.push(`${rel} ld`);
  for (const b of blocks) {
    try {
      JSON.parse(b);
    } catch (e) {
      fail.push(`${rel} json ${e.message}`);
    }
  }
  if (html.includes('15 rue des Rossignols')) fail.push(`${rel} old address`);
  if (
    !html.includes('hreflang="fr-MA"') ||
    !html.includes('hreflang="en"') ||
    !html.includes('hreflang="es"') ||
    !html.includes('hreflang="x-default"')
  ) {
    fail.push(`${rel} hreflang`);
  }
  const isEn = rel.includes('/en/') || rel.endsWith('/en/index.html') || rel.endsWith('/dist/en/index.html');
  const isEs = rel.includes('/es/') || rel.endsWith('/es/index.html') || rel.endsWith('/dist/es/index.html');
  if (isEn && !html.includes('lang="en"')) fail.push(`${rel} html lang`);
  if (isEs && !html.includes('lang="es"')) fail.push(`${rel} html lang`);
  if (!isEn && !isEs && !html.includes('lang="fr-MA"')) fail.push(`${rel} html lang`);
  if ((isEn || isEs) && rel.includes('/produit/') && !html.includes('MAD ')) fail.push(`${rel} locale price`);
  if (rel.includes('/produit/')) {
    products++;
    if (html.includes('"@type":"Product"') && html.includes('"priceCurrency":"MAD"')) withProduct++;
    else fail.push(`${rel} product schema`);
  }
  if (rel.includes('/collections/')) collections++;
  if (html.includes('Imam El Aloussi')) withAddr++;
}

const home = readFileSync('dist/index.html', 'utf8');
const homeChecks = {
  productLinks: (home.match(/href="\/produit\//g) || []).length,
  collectionLinks: (home.match(/href="\/collections\//g) || []).length,
  address: home.includes('29, rue de l’Imam El Aloussi'),
  idees: home.includes('/idees-cadeaux'),
  maison: home.includes('/maison'),
  prices: home.includes('MAD') || home.includes('DH'),
};
const sm = readFileSync('dist/sitemap-0.xml', 'utf8');
const urls = (sm.match(/<loc>/g) || []).length;
const sample = sm.match(/<loc>[^<]+<\/loc>/g)?.slice(0, 4);

console.log(
  JSON.stringify(
    {
      pages: files.length,
      products,
      collections,
      withProduct,
      withAddr,
      homeChecks,
      sitemapUrls: urls,
      sample,
      fail: fail.slice(0, 25),
      failCount: fail.length,
    },
    null,
    2,
  ),
);
