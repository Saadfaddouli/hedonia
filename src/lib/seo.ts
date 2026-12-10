import rawCatalog from '../../data/catalogue-products.json';
import {
  FAMILY_PLATES,
  PDF_FAMILY_ORDER,
  formatMad,
  pricePhrase,
  type HedoniaProduct,
} from './catalog';
import { imageAlt, imageSeoName, plateFor } from '../i18n/copy';
import { localePath, type Lang } from '../i18n/locale';
import { BRAND_ASSETS, ENTITY, DELI, ORG_ID, SITE, SITE_ID } from './entity';
import { mediaUrl, mediaUrls } from './media';

type RawCatalog = { products?: HedoniaProduct[] };

type RawProduct = HedoniaProduct & {
  image_variants?: { avif?: string; webp?: string; jpg?: string } | null;
};

export function allProducts(): HedoniaProduct[] {
  const list = ((rawCatalog as RawCatalog).products || []) as RawProduct[];
  return list.map((p) => {
    const image = mediaUrl(p.product_image || p.page_image || null) || null;
    const gallery = mediaUrls(
      p.gallery?.length ? p.gallery : p.product_image || p.page_image ? [p.product_image || p.page_image] : [],
    );
    const rawV = p.image_variants;
    const image_variants =
      rawV?.avif || rawV?.webp || rawV?.jpg
        ? {
            avif: mediaUrl(rawV.avif || '') || '',
            webp: mediaUrl(rawV.webp || '') || '',
            jpg: mediaUrl(rawV.jpg || '') || '',
          }
        : null;
    return {
      id: p.id,
      name: p.name,
      collection: p.collection,
      collection_id: p.collection_id,
      format: p.format,
      fill_type: p.fill_type,
      ref: p.ref,
      has_sku: p.has_sku !== false,
      dimensions: p.dimensions,
      page_image: image,
      product_image: image,
      gallery: gallery.length ? gallery : image ? [image] : [],
      image_variants,
      price_min_mad: p.price_min_mad,
      price_max_mad: p.price_max_mad,
      badges: p.badges || [],
      packages: p.packages || [],
      catalog_pages: p.catalog_pages || [],
    };
  });
}

/**
 * Props island BoutiqueApp : chemins courts (mediaUrl au rendu via productShots),
 * sans doublons page_image / gallery = [image] ni image_variants (dérivées du stem côté client).
 * Le HTML porte ces props échappées (&quot;) — chaque URL en moins compte.
 */
export function clientProducts(): HedoniaProduct[] {
  const list = ((rawCatalog as RawCatalog).products || []) as RawProduct[];
  return list.map((p) => {
    const image = p.product_image || p.page_image || null;
    const gallery = (p.gallery || []).filter(Boolean);
    const soloGallery = !gallery.length || (gallery.length === 1 && gallery[0] === image);
    return {
      id: p.id,
      name: p.name,
      collection: p.collection,
      collection_id: p.collection_id,
      format: p.format,
      fill_type: p.fill_type,
      ref: p.ref,
      has_sku: p.has_sku !== false,
      dimensions: p.dimensions,
      page_image: null,
      product_image: image,
      gallery: soloGallery ? [] : gallery,
      price_min_mad: p.price_min_mad,
      price_max_mad: p.price_max_mad,
      badges: p.badges || [],
      packages: p.packages || [],
      catalog_pages: p.catalog_pages || [],
    };
  });
}

export function catalogStats() {
  const products = allProducts();
  const prices = products.flatMap((p) => (p.packages || []).map((k) => k.price_mad)).filter((n) => Number.isFinite(n));
  return {
    count: products.length,
    families: PDF_FAMILY_ORDER.length,
    min: prices.length ? Math.min(...prices) : 0,
    max: prices.length ? Math.max(...prices) : 0,
  };
}

export function collectionPath(id: string, lang: Lang = 'fr') {
  return localePath(lang, `/collections/${id}`);
}

export function productPath(id: string, lang: Lang = 'fr') {
  return localePath(lang, `/produit/${id}`);
}

export { HOUSE_BRANDS, brandPath } from './brands';

/** Slug Instagram / SEO lisible (name + id), sans casser /produit/:id. */
export function productSlug(product: Pick<HedoniaProduct, 'id' | 'name' | 'format'>) {
  const base = [product.name, product.format, product.id]
    .filter(Boolean)
    .join(' ')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 96);
  return base || product.id.toLowerCase();
}

export function absUrl(path: string) {
  if (!path) return SITE;
  if (path.startsWith('http')) return path;
  // déjà CDN Supabase (mediaUrl) → ne pas re-prefix hedonia.ma
  if (path.includes('/storage/v1/object/public/')) return path;
  return new URL(path, SITE).href;
}

export function publicRef(product: HedoniaProduct): string | null {
  const ref = product.ref ? String(product.ref) : '';
  if (!ref || ref.startsWith('NOREF') || ref.startsWith('ETUI-')) return null;
  return ref;
}

export function clip(text: string, max = 158) {
  const t = text.replace(/\s+/g, ' ').trim();
  if (t.length <= max) return t;
  return `${t.slice(0, max - 1).replace(/\s+\S*$/, '')}…`;
}

export function plateText(id: string, lang: Lang = 'fr') {
  return (plateFor(id, lang)?.body || FAMILY_PLATES[id]?.body || '').replace(/\*\*/g, '');
}

function brandHits(product: HedoniaProduct): string[] {
  const blob = [product.name, ...(product.packages || []).map((p) => p.fill_label || '')].join(' ');
  const hits: string[] = [];
  if (/lakrids|bülow|bulow/i.test(blob)) hits.push('Lakrids by Bülow');
  if (/wally/i.test(blob)) hits.push('Wally and Whiz');
  if (/dream of sweden/i.test(blob)) hits.push('Dream of Sweden');
  return hits;
}

/** Phrase éditoriale courte pour la PDP (pas de dump SEO). */
export function productPitch(product: HedoniaProduct, lang: Lang = 'fr'): string {
  const plate = product.collection_id ? plateFor(product.collection_id, lang) : undefined;
  const labels = (product.packages || []).map((p) => p.fill_label).filter(Boolean) as string[];
  const brands = brandHits(product);
  const raw = (plate?.body || '').replace(/\*\*/g, '').trim();
  const first = raw.split(/(?<=[.!?])\s+/)[0]?.trim() || '';
  if (first) return first;
  if (labels.length) {
    if (lang === 'en') return `Filled with ${labels.join(' · ')}.`;
    if (lang === 'es') return `Relleno de ${labels.join(' · ')}.`;
    return `Garnie de ${labels.join(' · ')}.`;
  }
  if (product.fill_type === 'epicerie_fine') {
    if (lang === 'en') return 'A fine-grocery hamper, ready to give.';
    if (lang === 'es') return 'Estuche de ultramarinos finos, listo para regalar.';
    return 'Coffret d’épicerie fine, prêt à offrir.';
  }
  if (product.fill_type === 'etui_signature') {
    if (lang === 'en') return 'Signature case, marked with the house H.';
    if (lang === 'es') return 'Estuche signature con la H de la casa.';
    return 'Étui signature au H de la maison.';
  }
  if (brands.length) {
    if (lang === 'en') return `With ${brands.join(' and ')}.`;
    if (lang === 'es') return `Con ${brands.join(' y ')}.`;
    return `Avec ${brands.join(' et ')}.`;
  }
  if (lang === 'en') return 'Filled with exceptional chocolates.';
  if (lang === 'es') return 'Relleno de chocolates de excepción.';
  return 'Garnie de chocolats d’exception.';
}

/** Meta / JSON-LD : court, utile, sans adresse ni répétition de prix. */
export function productBlurb(product: HedoniaProduct, lang: Lang = 'fr'): string {
  const plate = product.collection_id ? plateFor(product.collection_id, lang) : undefined;
  const family = plate?.nav || product.collection;
  const pitch = productPitch(product, lang);
  const price = pricePhrase(product, lang);
  const ref = publicRef(product);
  const bits = [
    product.format ? `${product.name} · ${product.format}` : product.name,
    family,
    pitch,
    price,
    ref ? (lang === 'en' ? `Ref. ${ref}` : lang === 'es' ? `Ref. ${ref}` : `Réf. ${ref}`) : '',
  ].filter(Boolean);
  return bits.join(' — ').replace(/\s+/g, ' ');
}

export function jsonLd(data: unknown) {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

const dayNames = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const;

export function organizationJsonLd() {
  const stats = catalogStats();
  return {
    '@context': 'https://schema.org',
    '@type': ['GroceryStore', 'Store'],
    '@id': ORG_ID,
    name: ENTITY.name,
    alternateName: [...ENTITY.alternateName],
    url: SITE,
    logo: absUrl(BRAND_ASSETS.logoPng),
    image: [
      absUrl(BRAND_ASSETS.ogDefault),
      absUrl(BRAND_ASSETS.ogSquare),
      absUrl(BRAND_ASSETS.logoPng),
    ],
    description: `Épicerie fine à ${ENTITY.locality}, fondée en ${ENTITY.foundingDate} par ${ENTITY.founder}. Nouvelle collection 2026-2027 : ${stats.count} pièces, de ${formatMad(stats.min)} à ${formatMad(stats.max)}.`,
    telephone: ENTITY.phone,
    email: ENTITY.email,
    priceRange: `${stats.min}–${stats.max} MAD`,
    currenciesAccepted: 'MAD',
    foundingDate: ENTITY.foundingDate,
    founder: { '@type': 'Person', name: ENTITY.founder },
    address: {
      '@type': 'PostalAddress',
      streetAddress: ENTITY.street,
      addressLocality: ENTITY.locality,
      addressRegion: ENTITY.region,
      postalCode: ENTITY.postalCode,
      addressCountry: ENTITY.country,
    },
    department: {
      '@type': 'FoodEstablishment',
      name: DELI.name,
      telephone: DELI.phone,
      address: {
        '@type': 'PostalAddress',
        streetAddress: DELI.street,
        addressLocality: ENTITY.locality,
        addressRegion: ENTITY.region,
        postalCode: ENTITY.postalCode,
        addressCountry: ENTITY.country,
      },
    },
    geo: {
      '@type': 'GeoCoordinates',
      latitude: ENTITY.lat,
      longitude: ENTITY.lng,
    },
    hasMap: ENTITY.maps,
    areaServed: { '@type': 'City', name: ENTITY.locality },
    openingHoursSpecification: [
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: [...dayNames],
        opens: ENTITY.opens,
        closes: ENTITY.closes,
      },
    ],
    contactPoint: [
      {
        '@type': 'ContactPoint',
        telephone: ENTITY.phone,
        contactType: 'customer service',
        areaServed: 'MA',
      },
      {
        '@type': 'ContactPoint',
        telephone: ENTITY.phoneLand,
        contactType: 'sales',
        areaServed: 'MA',
      },
    ],
    sameAs: [...ENTITY.sameAs],
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: 'Nouvelle collection 2026-2027',
      url: `${SITE}/`,
    },
  };
}

export function websiteJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': SITE_ID,
    url: SITE,
    name: ENTITY.name,
    inLanguage: ['fr-MA', 'en'],
    publisher: { '@id': ORG_ID },
  };
}

export function breadcrumbJsonLd(items: Array<{ name: string; path: string }>) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      item: absUrl(item.path),
    })),
  };
}

function productImages(product: HedoniaProduct, lang: Lang) {
  const family = (product.collection_id && plateFor(product.collection_id, lang)?.nav) || product.collection;
  const list = (product.gallery?.length ? product.gallery : [product.product_image]).filter(Boolean) as string[];
  const alt = imageAlt(product.name, family, lang);
  const name = imageSeoName(product.name, family);
  return list.slice(0, 3).map((src) => ({
    '@type': 'ImageObject',
    url: absUrl(src),
    contentUrl: absUrl(src),
    name,
    caption: alt,
    creditText: 'Hédonia Épicerie Fine',
    copyrightNotice: 'Hédonia',
    creator: { '@id': ORG_ID },
    acquireLicensePage: absUrl(localePath(lang, '/maison')),
  }));
}

export function productJsonLd(product: HedoniaProduct, lang: Lang = 'fr') {
  const url = absUrl(productPath(product.id, lang));
  const prices = (product.packages || []).map((p) => p.price_mad).filter((n) => Number.isFinite(n));
  const low = prices.length ? Math.min(...prices) : undefined;
  const high = prices.length ? Math.max(...prices) : undefined;
  const offers = (product.packages || []).map((pkg) => ({
    '@type': 'Offer',
    price: pkg.price_mad,
    priceCurrency: 'MAD',
    availability: 'https://schema.org/InStock',
    itemCondition: 'https://schema.org/NewCondition',
    url,
    ...(pkg.fill_label || pkg.weight_label ? { name: pkg.fill_label || pkg.weight_label } : {}),
    seller: { '@id': ORG_ID },
    availableAtOrFrom: { '@id': ORG_ID },
  }));
  const offer =
    !offers.length || low == null || high == null
      ? undefined
      : offers.length === 1
        ? offers[0]
        : {
            '@type': 'AggregateOffer',
            lowPrice: low,
            highPrice: high,
            priceCurrency: 'MAD',
            offerCount: offers.length,
            availability: 'https://schema.org/InStock',
            url,
            offers,
          };
  const ref = publicRef(product);
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    '@id': `${url}#product`,
    name: product.format ? `${product.name} · ${product.format}` : product.name,
    description: productBlurb(product, lang),
    image: productImages(product, lang),
    inLanguage: lang === 'en' ? 'en' : lang === 'es' ? 'es' : 'fr-MA',
    sku: ref || undefined,
    mpn: ref || undefined,
    category: product.collection,
    brand: { '@type': 'Brand', name: 'Hédonia' },
    url,
    isFamilyFriendly: true,
    countryOfOrigin: { '@type': 'Country', name: 'MA' },
    offers: offer,
  };
}

export function collectionItemListJsonLd(id: string, products: HedoniaProduct[], lang: Lang = 'fr') {
  const plate = plateFor(id, lang);
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    '@id': `${absUrl(collectionPath(id, lang))}#list`,
    name: plate?.nav || id,
    numberOfItems: products.length,
    itemListElement: products.map((product, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      url: absUrl(productPath(product.id, lang)),
      name: product.name,
    })),
  };
}

export function homeItemListJsonLd(lang: Lang = 'fr') {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    '@id': `${absUrl(localePath(lang, '/'))}#collection-2027`,
    name:
      lang === 'en'
        ? 'New collection 2026-2027'
        : lang === 'es'
          ? 'Nueva colección 2026-2027'
          : 'Nouvelle collection 2026-2027',
    inLanguage: lang === 'en' ? 'en' : lang === 'es' ? 'es' : 'fr-MA',
    numberOfItems: PDF_FAMILY_ORDER.length,
    itemListElement: PDF_FAMILY_ORDER.map((id, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: plateFor(id, lang)?.nav || id,
      url: absUrl(collectionPath(id, lang)),
    })),
  };
}

export function faqJsonLd(faqs: Array<{ q: string; a: string }>) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.q,
      acceptedAnswer: { '@type': 'Answer', text: faq.a },
    })),
  };
}

/** About = /maison (alias /about → 301). */
export function aboutPageJsonLd(lang: Lang = 'fr') {
  const path = localePath(lang, '/maison');
  const url = absUrl(path);
  return {
    '@context': 'https://schema.org',
    '@type': 'AboutPage',
    '@id': `${url}#about`,
    url,
    name:
      lang === 'en'
        ? 'The house — Hedonia Fine Grocery'
        : lang === 'es'
          ? 'La casa — Hedonia Ultramarinos Finos'
          : 'La maison — Hédonia Épicerie Fine',
    description:
      lang === 'en'
        ? `Hedonia Fine Grocery at ${ENTITY.street}, ${ENTITY.locality}. The Deli by Hedonia at ${DELI.street}. Founded in ${ENTITY.foundingDate} by ${ENTITY.founder}.`
        : lang === 'es'
          ? `Hedonia Ultramarinos Finos, ${ENTITY.street}, ${ENTITY.locality}. The Deli by Hedonia, ${DELI.street}. Fundada en ${ENTITY.foundingDate} por ${ENTITY.founder}.`
          : `Hédonia Épicerie Fine, ${ENTITY.street}, ${ENTITY.locality}. The Deli by Hedonia, ${DELI.street}. Fondée en ${ENTITY.foundingDate} par ${ENTITY.founder}.`,
    inLanguage: lang === 'en' ? 'en' : lang === 'es' ? 'es' : 'fr-MA',
    isPartOf: { '@id': SITE_ID },
    about: { '@id': ORG_ID },
    mainEntity: { '@id': ORG_ID },
    primaryImageOfPage: absUrl(mediaUrl('/images/maison/hedonia-epicerie-fine-devanture-casablanca.jpg')),
  };
}

export type Occasion = {
  id: string;
  title: string;
  line: string;
  families: string[];
};

export const OCCASIONS: Occasion[] = [
  {
    id: 'ramadan',
    title: 'Ramadan et f’tour',
    line: 'Clair de Lune et Le Paon et la Plume sont les deux familles du mois. L’objet reste sur la table après le f’tour.',
    families: ['clair-de-lune', 'art-paon'],
  },
  {
    id: 'objet',
    title: 'L’objet qui reste',
    line: 'Boîte, plateau ou coupe : la garniture se mange, le Paisley se garde. C’est le geste de la Collection 2027.',
    families: ['paisley-cachemire', 'green-sage', 'saffron-honey', 'pierrot', 'paisley-trays', 'emerald-amber'],
  },
  {
    id: 'signature',
    title: 'La signature rouge',
    line: 'Étuis et boîtes au H cuivré. Le plus petit prix du catalogue est ici.',
    families: ['etuis-signature'],
  },
  {
    id: 'entreprise',
    title: 'Cadeau d’entreprise',
    line: 'Les coffrets d’épicerie fine sont classés par budget : thés, cafés, foie gras, douceurs d’Orient, prêts à offrir.',
    families: ['epicerie-fine'],
  },
  {
    id: 'privee',
    title: 'Le grand cadeau',
    line: 'Cuir et raphia. Le sommet du catalogue, jusqu’aux pièces qui associent chocolats, Lakrids by Bülow et Wally and Whiz.',
    families: ['collection-privee'],
  },
];

export const BUDGETS: Array<{ id: string; label: string; test: (mad: number) => boolean }> = [
  { id: 'attention', label: 'Jusqu’à 500 MAD', test: (n) => n <= 500 },
  { id: 'table', label: 'De 500 à 1 500 MAD', test: (n) => n > 500 && n <= 1500 },
  { id: 'reception', label: 'De 1 500 à 4 000 MAD', test: (n) => n > 1500 && n <= 4000 },
  { id: 'prestige', label: 'Au-delà de 4 000 MAD', test: (n) => n > 4000 },
];

export function productsInFamilies(ids: string[]) {
  const set = new Set(ids);
  return allProducts().filter((p) => p.collection_id && set.has(p.collection_id));
}

export function pickSpread(list: HedoniaProduct[], n = 3): HedoniaProduct[] {
  const sorted = [...list]
    .filter((p) => p.price_min_mad != null)
    .sort((a, b) => (a.price_min_mad || 0) - (b.price_min_mad || 0) || a.name.localeCompare(b.name, 'fr'));
  if (sorted.length <= n) return sorted;
  const idxs = [0, Math.floor((sorted.length - 1) / 2), sorted.length - 1];
  const seen = new Set<number>();
  return idxs.filter((i) => (seen.has(i) ? false : (seen.add(i), true))).map((i) => sorted[i]);
}

export function siblings(product: HedoniaProduct, n = 4): HedoniaProduct[] {
  return allProducts()
    .filter((p) => p.collection_id === product.collection_id && p.id !== product.id && p.price_min_mad != null)
    .sort(
      (a, b) =>
        Math.abs((a.price_min_mad || 0) - (product.price_min_mad || 0)) -
        Math.abs((b.price_min_mad || 0) - (product.price_min_mad || 0)),
    )
    .slice(0, n);
}
