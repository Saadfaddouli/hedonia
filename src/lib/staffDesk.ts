import type { LoyaltyCard } from './loyalty';
import type { OrderStatus } from './orderTrack';

/** Même session que le Studio 3D (PartnerAccess). */
const PARTNER_KEY = 'hedonia.partner';

export type StaffLine = {
  label: string;
  quantity: number;
  unit_price_mad: number;
  package_label?: string | null;
  metadata?: { ref?: string; page_image?: string } | null;
  removed?: boolean;
};

export type StaffOrder = {
  id: string;
  ref: string;
  status: OrderStatus;
  status_history: { status: OrderStatus; at: string; by?: string }[];
  subtotal_mad: number;
  purchase_order_path: string | null;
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

export const staffCheck = (token: string) => rpc<{ ok: boolean; id: string; who: string }>('staff_check', { token });

type RawOrder = Omit<StaffOrder, 'lines'> & { staff_lines: StaffLine[] };

const withLines = ({ staff_lines, ...o }: RawOrder): StaffOrder => ({ ...o, lines: staff_lines || [] });

export const staffOrders = (token: string) =>
  rpc<RawOrder[]>('staff_orders', { token }).then((list) => (list || []).map(withLines));

export const staffSetStatus = (token: string, orderId: string, status: OrderStatus) =>
  rpc<{ status: OrderStatus }>('staff_set_status', { token, order_id: orderId, status });

export const staffEditLine = (
  token: string,
  orderId: string,
  index: number,
  patch: { quantity?: number; removed?: boolean },
) => rpc<{ total_mad: number }>('staff_edit_line', { token, order_id: orderId, index, ...patch });

/** Broadcast `hedonia-staff` (sans PII) + présence équipe. */
export function watchStaff(
  who: string,
  onOrder: (kind: 'insert' | 'update') => void,
  onPresence: (names: string[]) => void,
): () => void {
  let dead = false;
  let stop = () => {
    dead = true;
  };
  void import('./supabase').then(({ supabase }) => {
    if (!supabase || dead) return;
    const ch = supabase.channel('hedonia-staff', { config: { presence: { key: who } } });
    ch.on('broadcast', { event: 'order' }, ({ payload }) => onOrder(payload?.kind === 'insert' ? 'insert' : 'update'))
      .on('presence', { event: 'sync' }, () => onPresence(Object.keys(ch.presenceState())))
      .subscribe((s) => {
        if (s === 'SUBSCRIBED') void ch.track({ at: Date.now() });
      });
    stop = () => void supabase.removeChannel(ch);
  });
  return () => stop();
}

export const staffMarkPaid = (token: string, orderId: string) =>
  rpc<{ paid: boolean; stamps: number; has_card: boolean }>('staff_mark_paid', { token, order_id: orderId });

export const staffCard = (token: string, card: string) => rpc<StaffCard>('staff_card', { token, card });

export const staffStamp = (token: string, cardId: string, amountMad: number) =>
  rpc<LoyaltyCard & { stamps: number }>('staff_stamp', { token, card_id: cardId, amount_mad: amountMad });

export const staffRedeem = (token: string, rewardId: string) =>
  rpc<LoyaltyCard>('staff_redeem', { token, reward_id: rewardId });
