import rawCatalog from '../../data/catalogue-products.json';

export type SearchItem = { id: string; name: string; ref: string; price_min_mad: number | null };

type Raw = { products?: Array<{ id: string; name: string; ref?: string | null; price_min_mad?: number | null }> };

/** Chargé à l'ouverture de la recherche header (import dynamique) — hors bundle initial. */
export const SEARCH_INDEX: SearchItem[] = ((rawCatalog as Raw).products || []).map((p) => ({
  id: p.id,
  name: p.name,
  ref: p.ref || '',
  price_min_mad: p.price_min_mad ?? null,
}));
