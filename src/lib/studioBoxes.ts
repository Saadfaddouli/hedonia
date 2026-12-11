/** Entrées publiques vers /studio-3d (menu, fiches, services). La page reste accessible par lien direct. */
export const STUDIO_PUBLIC = false;

/** Boîtes du studio 3D ↔ produits catalogue (prix de base + garnitures). */
export const STUDIO_PRODUCTS: Record<string, { productId: string; weights?: number[] }> = {
  CC1: { productId: 'CC1' },
  CC2: { productId: 'CC2' },
  CC2T: { productId: 'CC2' },
  CC3: { productId: 'CC3' },
  CC4: { productId: 'CC4' },
  CC4P: { productId: 'CC4' },
  PAON: { productId: 'PAON' },
  PLUME: { productId: 'PLUME' },
  'SIG-S': { productId: 'NOREF-boites-signature-chocolats' },
  'SIG-M': { productId: 'NOREF-boites-signature-chocolats' },
  'SIG-L': { productId: 'NOREF-boites-signature-chocolats' },
  HONEY: { productId: 'NOREF-honey-tea-box-1462' },
  DISCO: { productId: 'NOREF-discovery-box-1585' },
};

/** Signature : le grammage choisi fixe le format réel de la boîte. */
export function signatureBoxFor(weightG: number | null): string {
  const w = weightG ?? 0;
  return w <= 350 ? 'SIG-S' : w <= 750 ? 'SIG-M' : 'SIG-L';
}

/** Remise dégressive sur la personnalisation (studio + panier). */
export const discountRate = (qty: number) => (qty >= 50 ? 0.1 : qty >= 25 ? 0.05 : 0);

/** Prix unitaire d'un coffret personnalisé selon la quantité. */
export const customUnit = (box: number, perBox: number, qty: number) => box + Math.round(perBox * (1 - discountRate(qty)));

/** Premier modèle studio correspondant à un produit catalogue (CTA fiche produit). */
export function studioBoxFor(productId: string): string | null {
  for (const [box, v] of Object.entries(STUDIO_PRODUCTS)) if (v.productId === productId) return box;
  return null;
}

export const studioPath = (box: string, pkg = 0) =>
  `/studio-3d?box=${encodeURIComponent(box)}${pkg > 0 ? `&pkg=${pkg}` : ''}`;
