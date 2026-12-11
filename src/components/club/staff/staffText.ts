import { formatMadLegal } from '../../../lib/currency';
import { CARD_MIN_MAD } from '../../../lib/loyalty';
import type { OrderStatus } from '../../../lib/orderTrack';

export const ERRORS: Record<string, string> = {
  staff_session_invalid: 'Accès réservé à l’équipe Hédonia.',
  card_not_found: 'Aucune carte sur ce numéro.',
  below_minimum: `Minimum ${CARD_MIN_MAD} MAD pour un tampon.`,
  reward_not_found: 'Coffret déjà remis.',
  order_locked: 'Commande clôturée.',
};

export const FULFILLMENT: Record<string, string> = {
  courier: 'Coursier',
  pickup: 'Boutique',
  parcel: 'Colis',
};

export const PAYMENT: Record<string, string> = {
  onsite: 'Sur place',
  cheque: 'Chèque',
  transfer: 'Virement',
};

export const COLUMNS: { status: OrderStatus; label: string }[] = [
  { status: 'received', label: 'Nouvelles' },
  { status: 'preparing', label: 'En préparation' },
  { status: 'ready', label: 'Prêtes' },
  { status: 'delivered', label: 'Livrées' },
];

export function nextStatus(s: OrderStatus): OrderStatus | null {
  if (s === 'received') return 'preparing';
  if (s === 'preparing') return 'ready';
  if (s === 'ready') return 'delivered';
  return null;
}

export function errText(err: unknown) {
  const msg = err instanceof Error ? err.message : '';
  const key = Object.keys(ERRORS).find((k) => msg.includes(k));
  return key ? ERRORS[key] : 'Erreur de connexion.';
}

export function when(iso: string) {
  return new Intl.DateTimeFormat('fr-MA', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).format(
    new Date(iso),
  );
}

export const mad = (v: number | null | undefined) => formatMadLegal(Number(v || 0));
