import type { Lang } from '../i18n/locale';

/** Id historique (clé localStorage + offer_id en base) — aucune promo attachée. */
export const CLUB_OFFER = {
  id: 'double-points-2026-12',
} as const;

const JOINED_KEY = `hedonia-club-joined:${CLUB_OFFER.id}`;
const PHONE_KEY = 'hedonia-club-phone';

export function readClubJoined(): boolean {
  try {
    return window.localStorage.getItem(JOINED_KEY) === '1';
  } catch {
    return false;
  }
}

export function markClubJoined(phone?: string) {
  try {
    window.localStorage.setItem(JOINED_KEY, '1');
    if (phone) window.localStorage.setItem(PHONE_KEY, phone);
  } catch {
    /* ignore */
  }
}

export function readClubPhone(): string {
  try {
    return window.localStorage.getItem(PHONE_KEY) || '';
  } catch {
    return '';
  }
}

export function rememberClubPhone(phone: string) {
  try {
    if (phone) window.localStorage.setItem(PHONE_KEY, phone);
  } catch {
    /* ignore */
  }
}

/** Carte fidélité : 10 tampons = 1 coffret signature offert. */
export const CARD_EVERY = 10;
export const CARD_MIN_MAD = 500;

const CARD_TOKEN_KEY = 'hedonia-card-token';

export type LoyaltyCard = {
  token?: string;
  existed?: boolean;
  card_token: string;
  name: string | null;
  phone: string;
  total: number;
  /** Dates JJ/MM des tampons du cycle en cours. */
  slots: string[];
  rewards: { id: string; cycle: number; value_mad: number }[];
  /** Commandes >= 500 MAD en attente de paiement. */
  pending: number;
  since: string;
};

export function readCardToken(): string {
  try {
    return window.localStorage.getItem(CARD_TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function forgetCard() {
  try {
    window.localStorage.removeItem(CARD_TOKEN_KEY);
  } catch {
    /* ignore */
  }
}

async function rpc<T>(fn: string, payload: Record<string, unknown>): Promise<T> {
  const { supabase } = await import('./supabase');
  if (!supabase) throw new Error('Connexion absente');
  const { data, error } = await supabase.rpc(fn, { payload });
  if (error) throw new Error(error.message);
  if (!data || typeof data !== 'object') throw new Error('Réponse vide');
  return data as T;
}

export async function activateCard(input: { phone: string; name?: string; lang: Lang }): Promise<LoyaltyCard> {
  const card = await rpc<LoyaltyCard>('loyalty_activate', {
    phone: input.phone.trim(),
    name: input.name?.trim() || null,
    locale: input.lang,
  });
  try {
    if (card.token) window.localStorage.setItem(CARD_TOKEN_KEY, card.token);
  } catch {
    /* ignore */
  }
  return card;
}

export async function fetchCard(token: string): Promise<LoyaltyCard> {
  return rpc<LoyaltyCard>('loyalty_card', { token });
}

export async function joinLoyaltyClub(input: {
  phone: string;
  contactName?: string;
  lang: Lang;
  source?: string;
  orderId?: string | null;
}): Promise<LoyaltyCard> {
  const phone = input.phone.trim();
  if (phone.length < 8) throw new Error('invalid_phone');
  const card = await activateCard({ phone, name: input.contactName, lang: input.lang });
  markClubJoined(phone);
  return card;
}
