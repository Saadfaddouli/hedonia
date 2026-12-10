import type { PricePackage } from '../../lib/catalog';
import { discountRate } from '../../lib/studioBoxes';
import { isTelescope, type StudioDesign } from './boxDesigns';
import type { Personalization } from './personalization';

/**
 * Personnalisation sur coffret garni — MAD TTC.
 * Repère marché (Maroc, 2026) : coffret rigide + dorure ≈ 22–48 DH/u par 100 pièces
 * chez les façonniers ; Hédonia facture la petite série main + BAT, positionnement luxe.
 */
export const MIN_QTY = 12;
export const MAX_QTY = 99;

export type StudioProduct = {
  id: string;
  name: string;
  format: string | null;
  collection: string;
  ref: string;
  image: string | null;
  packages: PricePackage[];
};

export type PriceItem = { label: string; mad: number };

export function perBoxItems(p: Personalization, d: StudioDesign): PriceItem[] {
  const items: PriceItem[] = [{ label: 'Habillage papier sur mesure', mad: 150 }];
  if (p.cover.mode === 'logo' && p.cover.logoUrl) items.push({ label: p.cover.foil ? 'Logo en dorure à chaud' : 'Logo imprimé', mad: p.cover.foil ? 220 : 150 });
  if (p.cover.mode === 'image' && p.cover.imageUrl) items.push({ label: 'Photo pleine face', mad: 320 });
  if (p.cover.mode === 'catalogue' && p.cover.motif) items.push({ label: 'Motif Hédonia recoloré', mad: 140 });
  if (p.cover.title.trim()) items.push({ label: 'Titre en dorure', mad: 95 });
  if (!isTelescope(d) && (p.inner.title.trim() || p.inner.body.trim())) items.push({ label: 'Message intérieur', mad: 85 });
  if (p.spine.text.trim() && p.spine.text.trim() !== 'Hédonia') items.push({ label: 'Dos personnalisé', mad: 60 });
  if (p.ribbon.on) items.push({ label: 'Ruban satin imprimé', mad: 180 });
  return items;
}

/** Frais uniques par commande. */
export function setupItems(p: Personalization): PriceItem[] {
  const items: PriceItem[] = [{ label: 'Création & BAT', mad: 1900 }];
  const foil = (p.cover.mode === 'logo' && p.cover.logoUrl && p.cover.foil) || p.cover.title.trim();
  if (foil) items.push({ label: 'Cliché de dorure', mad: 1200 });
  return items;
}

export { discountRate };

/** Prochain palier de remise (null = maximum atteint). */
export const nextTier = (qty: number) => (qty < 25 ? { at: 25, rate: 0.05 } : qty < 50 ? { at: 50, rate: 0.1 } : null);

export type Quote = {
  qty: number;
  box: number;
  perBox: number;
  perBoxNet: number;
  unit: number;
  setup: number;
  rate: number;
  total: number;
  items: PriceItem[];
  setupList: PriceItem[];
};

export function quote(p: Personalization, d: StudioDesign, pkg: PricePackage | null, qty: number): Quote {
  const items = perBoxItems(p, d);
  const setupList = setupItems(p);
  const perBox = items.reduce((s, i) => s + i.mad, 0);
  const rate = discountRate(qty);
  const perBoxNet = Math.round(perBox * (1 - rate));
  const box = pkg?.price_mad ?? 0;
  const setup = setupList.reduce((s, i) => s + i.mad, 0);
  const unit = box + perBoxNet;
  return { qty, box, perBox, perBoxNet, unit, setup, rate, total: unit * qty + setup, items, setupList };
}

export const fmtMad = (n: number) => `${Math.round(n).toLocaleString('fr-FR').replace(/\u202f/g, ' ')} MAD`;
