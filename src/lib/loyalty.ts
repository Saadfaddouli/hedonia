import type { Lang } from '../i18n/locale';

/** Offre active — une seule source de vérité. */
export const CLUB_OFFER = {
  id: 'double-points-2026-12',
  /** Fin de journée Maroc (UTC+1 hiver). */
  endsAt: '2026-12-13T23:59:59+01:00',
  multiplier: 2,
} as const;

const JOINED_KEY = `hedonia-club-joined:${CLUB_OFFER.id}`;
const PHONE_KEY = 'hedonia-club-phone';

export function clubOfferLive(now = new Date()) {
  return now.getTime() <= new Date(CLUB_OFFER.endsAt).getTime();
}

export function clubEndsLabel(lang: Lang) {
  return new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : 'fr-MA', {
    day: '2-digit',
    month: '2-digit',
  }).format(new Date(CLUB_OFFER.endsAt));
}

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
