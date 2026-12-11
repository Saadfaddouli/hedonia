import type { Lang } from '../i18n/locale';
import type { HedoniaProduct, PricePackage } from './catalog';
import { mediaUrl } from './media';

export type BundleDef = {
  id: string;
  slug: string;
  items: string[];
  discount: number;
  collectionId: string;
  image: string;
  /** Visuel « boîte ouverte » par produit : le suffixe -g0 n'est pas fiable (fermé sur CC2/CC3, ouvert sur CC4). */
  openShots: Record<string, string>;
  copy: Record<Lang, { name: string; collection: string; blurb: string; offer: string; tiers: [string, string]; cta: string; composed: string; save: string }>;
};

export const TRIO_CACHEMIRE: BundleDef = {
  id: 'trio-cachemire',
  slug: '/trio-cachemire',
  items: ['CC2', 'CC3', 'CC4'],
  /** 0.05 en attente de validation propriétaire : à 0, ni bandeau ni prix barré. */
  discount: 0,
  collectionId: 'paisley-cachemire',
  image: '/catalogue/products/TRIO-CC-OPEN.jpg',
  openShots: {
    CC2: '/catalogue/products/CC2.jpg',
    CC3: '/catalogue/products/CC3.jpg',
    CC4: '/catalogue/products/CC4-g0.jpg',
  },
  copy: {
    fr: {
      name: 'Le Trio Cachemire',
      collection: 'Paisley Carré de Cachemire',
      blurb:
        'Les trois Carrés de Cachemire réunis. Une même signature paisley, trois tailles — du 24 au 30 cm — garnies de chocolats Hédonia.',
      offer: 'Profitez de 5 % sur la collection en réunissant les trois carrés.',
      tiers: ['Garniture classique', 'Garniture généreuse'],
      cta: 'Ajouter le trio',
      composed: 'Composition',
      save: 'Collection −5 %',
    },
    en: {
      name: 'The Cashmere Trio',
      collection: 'Paisley Cashmere Square',
      blurb:
        'The three Cashmere Squares together. One paisley signature, three sizes — from 24 to 30 cm — filled with Hedonia chocolates.',
      offer: 'Enjoy 5% off the collection when you bring the three squares together.',
      tiers: ['Classic filling', 'Generous filling'],
      cta: 'Add the trio',
      composed: 'Inside',
      save: 'Collection −5%',
    },
    es: {
      name: 'El Trío Cachemira',
      collection: 'Paisley Cuadrado de Cachemira',
      blurb:
        'Los tres Cuadrados de Cachemira reunidos. Una misma firma paisley, tres tamaños — de 24 a 30 cm — con chocolates Hedonia.',
      offer: 'Disfrute de un 5 % en la colección al reunir los tres cuadrados.',
      tiers: ['Relleno clásico', 'Relleno generoso'],
      cta: 'Añadir el trío',
      composed: 'Composición',
      save: 'Colección −5 %',
    },
  },
};

export type BundleTier = {
  level: number;
  weightG: number;
  listMad: number;
  priceMad: number;
  parts: { product: HedoniaProduct; pkg: PricePackage; unitMad: number }[];
};

export function weightLabel(g: number): string {
  if (g < 1000) return `${g}g`;
  const kg = Math.floor(g / 1000);
  const rest = g % 1000;
  return rest ? `${kg}kg\u00a0${String(rest).padStart(3, '0')}` : `${kg}kg`;
}

/** Un palier par niveau de garniture commun aux trois boîtes ; remise appliquée ligne par ligne. */
export function bundleTiers(def: BundleDef, products: HedoniaProduct[]): BundleTier[] {
  const items = def.items.map((id) => products.find((p) => p.id === id)).filter((p): p is HedoniaProduct => Boolean(p));
  if (items.length !== def.items.length) return [];
  const levels = [...new Set(items.flatMap((p) => (p.packages || []).map((k) => k.price_level)))].sort((a, b) => a - b);
  return levels.flatMap((level) => {
    const parts = items.map((product) => {
      const pkg = (product.packages || []).find((k) => k.price_level === level);
      return pkg ? { product, pkg, unitMad: Math.round(pkg.price_mad * (1 - def.discount)) } : null;
    });
    if (parts.some((p) => !p)) return [];
    const ok = parts as BundleTier['parts'];
    return [
      {
        level,
        weightG: ok.reduce((s, p) => s + (p.pkg.weight_g || 0), 0),
        listMad: ok.reduce((s, p) => s + p.pkg.price_mad, 0),
        priceMad: ok.reduce((s, p) => s + p.unitMad, 0),
        parts: ok,
      },
    ];
  });
}

export function bundleImage(def: BundleDef): string {
  return mediaUrl(def.image);
}

export function bundleOpenShot(def: BundleDef, id: string): string | undefined {
  const src = def.openShots[id];
  return src ? mediaUrl(src) : undefined;
}
