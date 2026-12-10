import { mediaUrl } from './media';

export type PricePackage = {
  kind: string;
  weight_g: number | null;
  weight_label: string | null;
  price_mad: number;
  price_level: number;
  fill_label?: string | null;
  id?: number;
};

export type ProductBadge = {
  label: string;
  label_en?: string | null;
  tone?: 'light' | 'dark' | 'sand';
};

/** Variantes CDN (AVIF/WebP/JPG) — qualité web ~q80, master = original. */
export type ImageVariantSet = {
  avif: string;
  webp: string;
  jpg: string;
  /** Original (souvent PNG) — zoom / fullscreen. */
  master: string;
  /** WebP pleine résolution, loupe desktop uniquement (Storage seul, pas dans le repo). */
  zoom: string;
  /** Fallback <img> léger (JPG). */
  display: string;
};

export type HedoniaProduct = {
  id: string;
  name: string;
  collection: string;
  collection_id: string | null;
  format: string | null;
  fill_type: string | null;
  ref: string;
  has_sku: boolean;
  dimensions: string | null;
  page_image: string | null;
  product_image?: string | null;
  gallery?: string[] | null;
  image_variants?: Omit<ImageVariantSet, 'master' | 'display' | 'zoom'> | null;
  price_min_mad: number | null;
  price_max_mad: number | null;
  badges?: ProductBadge[] | null;
  packages: PricePackage[];
  catalog_pages?: number[] | null;
};

/** Cover livre + ouverture PDF (avant les familles / 2 colonnes). */
export const CATALOGUE_COVER = '/catalogue/pages/page-01.jpg';
export const OPENING_ID = 'ouverture';

/** Ordre des chapitres dans le PDF Collection 2027 — pas l'alphabet. */
export const PDF_FAMILY_ORDER = [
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
] as const;

/** Planche d'ouverture PDF : photo (L) + logotype de famille (R). */
export const FAMILY_SPREADS: Record<string, { cover: string; mark: string }> = {
  'paisley-cachemire': {
    cover: '/catalogue/sheets/sheet-009.jpg',
    mark: '/catalogue/sheets/sheet-010.jpg',
  },
  'green-sage': {
    cover: '/catalogue/sheets/sheet-013.jpg',
    mark: '/catalogue/sheets/sheet-014.jpg',
  },
  'saffron-honey': {
    cover: '/catalogue/sheets/sheet-023.jpg',
    mark: '/catalogue/sheets/sheet-024.jpg',
  },
  pierrot: {
    cover: '/catalogue/sheets/sheet-031.jpg',
    mark: '/catalogue/sheets/sheet-032.jpg',
  },
  'collection-privee': {
    cover: '/catalogue/sheets/sheet-041.jpg',
    mark: '/catalogue/sheets/sheet-042.jpg',
  },
  'art-paon': {
    cover: '/catalogue/sheets/sheet-061.jpg',
    mark: '/catalogue/sheets/sheet-062.jpg',
  },
  'paisley-trays': {
    cover: '/catalogue/sheets/sheet-067.jpg',
    mark: '/catalogue/sheets/sheet-068.jpg',
  },
  'clair-de-lune': {
    cover: '/catalogue/sheets/sheet-075.jpg',
    mark: '/catalogue/sheets/sheet-076.jpg',
  },
  'emerald-amber': {
    cover: '/catalogue/sheets/sheet-083.jpg',
    mark: '/catalogue/sheets/sheet-084.jpg',
  },
  'etuis-signature': {
    cover: '/catalogue/sheets/sheet-097.jpg',
    mark: '/catalogue/sheets/sheet-098.jpg',
  },
  'epicerie-fine': {
    cover: '/catalogue/sheets/sheet-101.jpg',
    mark: '/catalogue/sheets/sheet-102.jpg',
  },
};

export type FamilyPlate = {
  nav: string;
  lines: string[];
  sub?: string;
  /** rye = même lettre que le titre, plus petite. italic = sous-titre épicière. */
  subFace?: 'rye' | 'italic';
  body: string;
  note?: string;
  tone?: 'paper' | 'red';
  titleFace?: 'rye' | 'sans';
};

/** Texte relu sur les planches d’ouverture, pas sur un export. Centré, comme la page. */
export const FAMILY_PLATES: Record<string, FamilyPlate> = {
  'paisley-cachemire': {
    nav: 'Paisley Carré de Cachemire',
    lines: ['Paisley', 'Carré de Cachemire'],
    body: 'Motif emblématique et intemporel, le Paisley se réinvente cette année dans l’esprit du carré de cachemire, version **bandana**. Graphisme affirmé, couleurs vibrantes et élégance décontractée : arabesques délicates et courbes généreuses habillent nos boîtes comme un foulard précieux. Garnies de nos chocolats d’exception, elles se gardent bien après la dégustation.',
  },
  'green-sage': {
    nav: 'Green Sage',
    lines: ['Green Sage', 'Paisley'],
    body: 'Douce et apaisante, la collection Green Sage décline le métal peint dans un VERT SAUGE délicat. Cocon, trèfle, galet ou drapé : ses plateaux à compartiments empruntent leurs formes à la nature, comme le Paisley, né d’une feuille courbée. Chocolats, dragées et gourmandises s’y rangent avec élégance, pour un cadeau tout en fraîcheur et en légèreté',
  },
  'saffron-honey': {
    nav: 'Saffron & Honey',
    lines: ['Saffron & Honey'],
    body: 'Des tons dorés de safran et des reflets ambrés de miel : cette collection respire la chaleur et la douceur. Coupes, plateaux et présentoirs en résine effet onyx déploient leurs veines sinueuses, dont les courbes rappellent celles du motif Paisley. Leurs formes organiques et généreuses mettent en valeur chocolats et gourmandises. Chaque pièce est unique et se garde bien après la fête.',
  },
  pierrot: {
    nav: 'Pierrot',
    lines: ['Pierrot', 'collection'],
    body: 'Rayures noires et blanches, bois naturel et éclats de rouge : cette collection s’inspire du célèbre Pierrot, poète rêveur à la larme dessinée. Une larme qui fait écho à la goutte du Paisley, fil conducteur de notre collection. Plateaux à compartiments, plateau pivotant et coupes festives mettent en scène chocolats et gourmandises comme un joyeux spectacle.',
  },
  'collection-privee': {
    nav: 'Collection Privée',
    lines: ['Collection', 'Privée'],
    body: 'Le sommet de notre savoir-faire. La Collection Privée réunit le cuir d’exception et le raphia tressé à la main, une alliance raffinée signée par les plus grandes maisons de luxe. Boîtes à montres, écrins à bijoux, plateaux et coffrets : chaque pièce est façonnée comme un objet précieux, pensée pour sublimer nos chocolats les plus fins. Un cadeau rare, réservé à ceux qui méritent le meilleur.',
  },
  'art-paon': {
    nav: 'ART Collection',
    lines: ['ART Collection'],
    sub: 'Le Paon et la Plume',
    subFace: 'rye',
    body: 'Pour le Ramadan, Le Paon et la Plume rend hommage au paon, symbole de beauté et de majesté dans les palais d’Orient. Ses plumes aux reflets émeraude, turquoise et or habillent plateaux, boîtes et coupes comme de véritables œuvres d’art. Deux motifs, le Paon et la Plume, pour des pièces raffinées qui subliment nos chocolats et s’invitent sur vos tables de f’tour bien après le mois sacré.',
  },
  'paisley-trays': {
    nav: 'Paisley Trays',
    lines: ['Paisley Trays'],
    body: 'Le motif Paisley s’invite sur nos plateaux en métal aux couleurs éclatantes. Mandala, bandana ou arabesque : chaque modèle reprend ses courbes et ses ornements dans un esprit graphique et festif. Du plateau simple au présentoir à deux étages, ils mettent en scène chocolats et gourmandises avec élégance. Ce sont de véritables pièces de décoration, qui prolongent le plaisir bien après la fête.',
  },
  'clair-de-lune': {
    nav: 'Clair de Lune',
    lines: ['Clair de Lune'],
    sub: 'Édition spéciale Ramadan',
    subFace: 'rye',
    body: 'Hilal, le croissant de lune qui annonce le Ramadan, inspire cette collection dédiée au partage et à l’art de recevoir. Croissants argentés, coupes, bonbonnières, sinias et plateaux ornés d’arabesques composent un décor élégant, digne des plus belles tables de f’tour. Garnies de nos chocolats d’exception, ces pièces honorent vos proches tout au long du mois sacré, et se gardent bien après',
  },
  'emerald-amber': {
    nav: 'Emerald & Amber',
    lines: ['Emerald &', 'Amber'],
    body: 'Vert émeraude profond et ambre fumé : la collection Emerald & Amber sublime le verre dans des tons précieux, chers aux châles Paisley d’autrefois. Coquillages, corolles et coupes aux bords ondulés reprennent ses volutes généreuses dans une matière brillante et lumineuse.',
  },
  'etuis-signature': {
    nav: 'Coffrets Signature',
    lines: ['Nos Coffrets', 'Signature'],
    body: 'Ornés du H de la maison en dorure cuivrée, nos étuis et nos boîtes Signature sont l’emblème d’Hédonia. Étuis déclinés dans toutes les nuances de rouge, boîtes garnies de nos chocolats d’exception : de la petite attention au grand coffret, chacun trouve son format. Chocolats, Équinoxe, dragées au caramel ou marrons glacés, chaque écrin se compose selon vos envies et s’offre en toute simplicité.',
  },
  'epicerie-fine': {
    nav: 'Épicerie fine',
    lines: ['Épicerie fine'],
    sub: 'Coffrets gourmands',
    subFace: 'italic',
    note: 'Classé par Budget',
    tone: 'red',
    titleFace: 'sans',
    body: 'Parce qu’un cadeau gourmand se partage, nos coffrets d’épicerie fine réunissent ce que nous aimons le plus : thés et cafés d’exception, douceurs d’Orient, foie gras et condiments raffinés. Chaque coffret est composé avec soin, joliment emballé et prêt à offrir.',
  },
};

export type CollectionGroup = {
  id: string;
  label: string;
  products: HedoniaProduct[];
  cover: string | null;
  mark: string | null;
};

export function productShots(product: HedoniaProduct, max = 2): string[] {
  const g = (product.gallery || []).filter(Boolean) as string[];
  const primary = product.product_image || product.page_image;
  const list =
    primary && !g.includes(primary) ? [primary, ...g] : g.length ? g : primary ? [primary] : [];
  return list.slice(0, max).map((src) => mediaUrl(src));
}

/**
 * Chemins AVIF / WebP / JPG dérivés du master (même stem).
 * Affichage listing/PDP = AVIF→WebP→JPG. Zoom = master (PNG/original).
 */
export function imageVariants(
  src: string,
  known?: HedoniaProduct['image_variants'] | null,
): ImageVariantSet {
  const bare = src.replace(/\.(jpe?g|png|webp|avif)$/i, '');
  const jpg = known?.jpg || (/\.jpe?g$/i.test(src) ? src : `${bare}.jpg`);
  return {
    avif: known?.avif || `${bare}.avif`,
    webp: known?.webp || `${bare}.webp`,
    jpg,
    master: src,
    zoom: `${bare}-zoom.webp`,
    display: jpg,
  };
}

/** Diptyque = toute la ligne. Sinon deux pièces côte à côte. Une seule isolée reprend la ligne. */
export function productRowSpans(products: HedoniaProduct[]): Array<'full' | 'half'> {
  const duo = products.map((p) => productShots(p).length > 1);
  const span: Array<'full' | 'half'> = new Array(products.length);
  let i = 0;
  while (i < products.length) {
    if (duo[i]) {
      span[i] = 'full';
      i += 1;
      continue;
    }
    if (i + 1 < products.length && !duo[i + 1]) {
      span[i] = 'half';
      span[i + 1] = 'half';
      i += 2;
      continue;
    }
    span[i] = 'full';
    i += 1;
  }
  return span;
}

export function packageLabel(pkg: PricePackage, lang: 'fr' | 'en' | 'es' = 'fr'): string {
  if (pkg.fill_label && pkg.weight_label) return `${pkg.fill_label} · ${pkg.weight_label}`;
  if (pkg.fill_label) return pkg.fill_label;
  if (pkg.weight_label) return pkg.weight_label;
  if (pkg.kind === 'epicerie_fine_fill') {
    if (lang === 'en') return 'Fine grocery assortment';
    if (lang === 'es') return 'Surtido de ultramarinos finos';
    return 'Assortiment épicerie fine';
  }
  if (pkg.kind === 'etui_fill') {
    if (lang === 'en') return 'Signature fill';
    if (lang === 'es') return 'Relleno signature';
    return 'Garniture';
  }
  if (lang === 'en') return `Level ${pkg.price_level}`;
  if (lang === 'es') return `Nivel ${pkg.price_level}`;
  return `Niveau ${pkg.price_level}`;
}

export function formatMad(value: number): string {
  return new Intl.NumberFormat('fr-MA', {
    style: 'currency',
    currency: 'MAD',
    maximumFractionDigits: 0,
  }).format(value);
}

/** Affichage SSR / SEO — toujours MAD (source de vérité). Devise client via useMoney. */
export function formatPrice(value: number, lang: 'fr' | 'en' | 'es' = 'fr'): string {
  if (lang === 'en' || lang === 'es') {
    const loc = lang === 'es' ? 'es-ES' : 'en-GB';
    return `MAD ${new Intl.NumberFormat(loc, { maximumFractionDigits: 0 }).format(value)}`;
  }
  return formatMad(value);
}

export function pricePhrase(product: HedoniaProduct, lang: 'fr' | 'en' | 'es' = 'fr'): string {
  const prices = (product.packages || []).map((p) => p.price_mad).filter((n) => Number.isFinite(n));
  const money = (n: number) => formatPrice(n, lang);
  if (!prices.length) {
    if (product.price_min_mad == null) return '';
    if (product.price_max_mad == null || product.price_max_mad === product.price_min_mad) {
      return money(product.price_min_mad);
    }
    return `${money(product.price_min_mad)} – ${money(product.price_max_mad)}`;
  }
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  return min === max ? money(min) : `${money(min)} – ${money(max)}`;
}

/** Ligne de planche : nombre de pièces + fourchette, lue sur la page. */
export function familyPriceLine(products: HedoniaProduct[], lang: 'fr' | 'en' = 'fr'): string {
  const mins = products.map((p) => p.price_min_mad).filter((n): n is number => n != null);
  const maxs = products.map((p) => p.price_max_mad).filter((n): n is number => n != null);
  const count =
    lang === 'en'
      ? `${products.length} ${products.length > 1 ? 'pieces' : 'piece'}`
      : `${products.length} pièce${products.length > 1 ? 's' : ''}`;
  if (!mins.length || !maxs.length) return count;
  const min = Math.min(...mins);
  const max = Math.max(...maxs);
  const price = min === max ? formatPrice(min, lang) : `${formatPrice(min, lang)} – ${formatPrice(max, lang)}`;
  return `${count} · ${price}`;
}

function firstPage(product: HedoniaProduct): number {
  const pages = product.catalog_pages?.filter((n) => Number.isFinite(n)) ?? [];
  if (!pages.length) return 9999;
  return Math.min(...pages);
}

function sortProducts(id: string, products: HedoniaProduct[]): HedoniaProduct[] {
  const copy = [...products];
  if (id === 'epicerie-fine') {
    copy.sort(
      (a, b) =>
        (a.price_min_mad ?? 0) - (b.price_min_mad ?? 0) ||
        a.name.localeCompare(b.name, 'fr'),
    );
    return copy;
  }
  copy.sort((a, b) => {
    const page = firstPage(a) - firstPage(b);
    if (page) return page;
    const ref = String(a.ref || '').localeCompare(String(b.ref || ''), 'fr');
    if (ref) return ref;
    return a.name.localeCompare(b.name, 'fr');
  });
  return copy;
}

export function groupByCollection(products: HedoniaProduct[]): CollectionGroup[] {
  const map = new Map<string, CollectionGroup>();
  for (const p of products) {
    const id = p.collection_id || p.collection;
    if (!map.has(id)) {
      const spread = FAMILY_SPREADS[id];
      map.set(id, {
        id,
        label: p.collection,
        products: [],
        cover: spread?.cover ? mediaUrl(spread.cover) : null,
        mark: spread?.mark ? mediaUrl(spread.mark) : null,
      });
    }
    map.get(id)!.products.push(p);
  }
  const groups = [...map.values()].map((g) => ({
    ...g,
    products: sortProducts(g.id, g.products),
  }));
  groups.sort((a, b) => {
    const ia = PDF_FAMILY_ORDER.indexOf(a.id as (typeof PDF_FAMILY_ORDER)[number]);
    const ib = PDF_FAMILY_ORDER.indexOf(b.id as (typeof PDF_FAMILY_ORDER)[number]);
    return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
  });
  return groups;
}
