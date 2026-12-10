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

export type ClubReceipt = {
  id: string;
  phone: string;
  offer_id: string;
  replay: boolean;
};

export async function joinLoyaltyClub(input: {
  phone: string;
  contactName?: string;
  lang: Lang;
  source?: string;
  orderId?: string | null;
}): Promise<ClubReceipt> {
  const { supabase } = await import('./supabase');
  if (!supabase) throw new Error('Connexion absente');
  const phone = input.phone.trim();
  if (phone.length < 8) throw new Error('invalid_phone');

  const { data, error } = await supabase.rpc('join_loyalty_club', {
    payload: {
      phone,
      contact_name: input.contactName || null,
      locale: input.lang,
      source: input.source || 'checkout',
      offer_id: CLUB_OFFER.id,
      order_id: input.orderId || null,
      consent: true,
    },
  });

  if (error) throw new Error(error.message);
  if (!data || typeof data !== 'object') throw new Error('Réponse vide');
  const receipt = data as ClubReceipt;
  markClubJoined(receipt.phone || phone);
  return receipt;
}
