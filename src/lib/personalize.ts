import { mediaUrl } from './media';
import type { Pt } from './warpQuad';
import { supabase } from './supabase';
import type { Lang } from '../i18n/locale';

/** Quad couvercle en coords normalisées (0–1), ordre TL → TR → BR → BL. */
export type PersonalizeLayout = {
  productId: string;
  /** Photo studio réelle (chemin catalogue). */
  baseImage: string;
  /** Zone logo sur le couvercle (perspective photo). */
  lidQuad: [Pt, Pt, Pt, Pt];
  /** Marge intérieure du logo dans le quad (0.2 = plaque centrée). */
  logoInset: number;
  /** multiply = logo absorbe la texture ; soft-light = dorure légère. */
  blend: GlobalCompositeOperation;
  opacity: number;
  /** Petite plaque crème sous le logo (lisibilité sur motif dense). */
  plate?: boolean;
};

/**
 * SKUs personnalisables — ancrés sur photos produit HQ.
 * Quads calibrés sur les JPG studio (PLUME 1316×962, PAON 1327×1060).
 */
export const PERSONALIZE_LAYOUTS: Record<string, PersonalizeLayout> = {
  PLUME: {
    productId: 'PLUME',
    baseImage: '/catalogue/products/PLUME.jpg',
    /** Couvercle — coins calés sur photo ¾ (pas le cadre image). */
    lidQuad: [
      { x: 0.22, y: 0.1 },
      { x: 0.86, y: 0.16 },
      { x: 0.74, y: 0.62 },
      { x: 0.12, y: 0.54 },
    ],
    logoInset: 0.32,
    blend: 'multiply',
    opacity: 0.94,
    plate: false,
  },
  PAON: {
    productId: 'PAON',
    baseImage: '/catalogue/products/PAON.jpg',
    lidQuad: [
      { x: 0.2, y: 0.12 },
      { x: 0.84, y: 0.18 },
      { x: 0.72, y: 0.64 },
      { x: 0.1, y: 0.56 },
    ],
    logoInset: 0.34,
    blend: 'multiply',
    opacity: 0.92,
    plate: false,
  },
  'ETUI-SIGNATURE-MEDIUM': {
    productId: 'ETUI-SIGNATURE-MEDIUM',
    baseImage: '/catalogue/products/ETUI-SIGNATURE-MEDIUM.jpg',
    /** Étiquette centrale tube rouge (approx). */
    lidQuad: [
      { x: 0.38, y: 0.28 },
      { x: 0.48, y: 0.28 },
      { x: 0.48, y: 0.48 },
      { x: 0.38, y: 0.48 },
    ],
    logoInset: 0.12,
    blend: 'source-over',
    opacity: 0.95,
    plate: false,
  },
};

export function personalizeLayout(productId: string): PersonalizeLayout | null {
  return PERSONALIZE_LAYOUTS[productId] || null;
}

export function personalizeBaseUrl(layout: PersonalizeLayout) {
  return mediaUrl(layout.baseImage);
}

export type PersonalizeQuoteResult = {
  id: string;
  replay: boolean;
};

export async function submitPersonalizeQuote(input: {
  productId: string;
  productName: string;
  phone: string;
  contactName: string;
  company?: string;
  lang: Lang;
  /** data URL PNG du rendu (optionnel — stocké si possible). */
  previewDataUrl?: string | null;
}): Promise<PersonalizeQuoteResult> {
  if (!supabase) throw new Error('Connexion absente');
  const phone = input.phone.trim();
  if (phone.length < 8) throw new Error('invalid_phone');
  if (input.contactName.trim().length < 2) throw new Error('invalid_name');

  const { data, error } = await supabase.rpc('submit_personalize_quote', {
    payload: {
      product_id: input.productId,
      product_name: input.productName,
      phone,
      contact_name: input.contactName.trim(),
      company: input.company?.trim() || null,
      locale: input.lang,
      preview_data_url: input.previewDataUrl || null,
    },
  });

  if (error) throw error;
  const row = data as PersonalizeQuoteResult | null;
  if (!row?.id) throw new Error('empty_receipt');
  return row;
}
