import { localePath, type Lang } from '../i18n/locale';

/** Hors seo.ts : importé par le header client sans tirer le JSON catalogue. */
export const HOUSE_BRANDS = [
  { id: 'valrhona', name: 'Valrhona', sheet: 'sheet-003', flip: true },
  { id: 'lakrids', name: 'Lakrids by Bülow', sheet: 'sheet-005', flip: false, site: 'https://lakridsbybulow.ma/' },
  { id: 'dream', name: 'Dream of Truffles', sheet: 'sheet-007', flip: true },
] as const;

export function brandPath(id: string, lang: Lang = 'fr') {
  return localePath(lang, `/marques/${id}`);
}

/** UTM stables : GA4 / Meta Pixel côté marque attribuent la visite à hedonia.ma. */
export function brandSiteUrl(site: string, id: string, lang: Lang) {
  const url = new URL(site);
  url.searchParams.set('utm_source', 'hedonia.ma');
  url.searchParams.set('utm_medium', 'referral');
  url.searchParams.set('utm_campaign', 'marques');
  url.searchParams.set('utm_content', `${id}-${lang}`);
  return url.toString();
}
