import type { LoyaltyCard } from './loyalty';

/** Même session que le Studio 3D (PartnerAccess). */
const PARTNER_KEY = 'hedonia.partner';

export type StaffLine = {
  label: string;
  quantity: number;
  unit_price_mad: number;
  package_label?: string | null;
  metadata?: { ref?: string; page_image?: string } | null;
};

export type StaffOrder = {
  id: string;
  ref: string;
  name: string | null;
  company: string | null;
  phone: string;
  total_mad: number;
  delivery_fee_mad: number | null;
  fee_pending: boolean;
  payment: string | null;
  fulfillment: string;
  address: string | null;
  place_label: string | null;
  lines: StaffLine[];
  card_message: string | null;
  is_gift: boolean;
  recipient_name: string | null;
  recipient_phone: string | null;
  hide_prices: boolean;
  want_invoice: boolean;
  client_ice: string | null;
  created_at: string;
  paid_at: string | null;
  has_card: boolean;
  stamped: boolean;
};

export type StaffCard = LoyaltyCard & { card_id: string };

export function readStaffToken(): string {
  try {
    const raw = window.localStorage.getItem(PARTNER_KEY);
    if (!raw) return '';
    const s = JSON.parse(raw) as { token?: string; expires_at?: string };
    if (!s.token || (s.expires_at && new Date(s.expires_at).getTime() < Date.now())) return '';
    return s.token;
  } catch {
    return '';
  }
}

async function rpc<T>(fn: string, payload: Record<string, unknown>): Promise<T> {
  const { supabase } = await import('./supabase');
  if (!supabase) throw new Error('Connexion absente');
  const { data, error } = await supabase.rpc(fn, { payload });
  if (error) throw new Error(error.message);
  return data as T;
}

export const staffCheck = (token: string) => rpc<{ ok: boolean }>('staff_check', { token });

export const staffOrders = (token: string) => rpc<StaffOrder[]>('staff_orders', { token });

export const staffMarkPaid = (token: string, orderId: string) =>
  rpc<{ paid: boolean; stamps: number; has_card: boolean }>('staff_mark_paid', { token, order_id: orderId });

export const staffCard = (token: string, card: string) => rpc<StaffCard>('staff_card', { token, card });

export const staffStamp = (token: string, cardId: string, amountMad: number) =>
  rpc<LoyaltyCard & { stamps: number }>('staff_stamp', { token, card_id: cardId, amount_mad: amountMad });

export const staffRedeem = (token: string, rewardId: string) =>
  rpc<LoyaltyCard>('staff_redeem', { token, reward_id: rewardId });
