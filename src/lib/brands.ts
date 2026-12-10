import { localePath, type Lang } from '../i18n/locale';

/** Hors seo.ts : importé par le header client sans tirer le JSON catalogue. */
export const HOUSE_BRANDS = [
  { id: 'valrhona', name: 'Valrhona', sheet: 'sheet-003', flip: true },
  { id: 'lakrids', name: 'Lakrids by Bülow', sheet: 'sheet-005', flip: false },
  { id: 'dream', name: 'Dream of Truffles', sheet: 'sheet-007', flip: true },
] as const;

export function brandPath(id: string, lang: Lang = 'fr') {
  return localePath(lang, `/marques/${id}`);
}
