import { supabase } from './supabase';
import type { Fulfillment, PaymentMethod } from './submitOrder';

export type OrderStatus = 'received' | 'preparing' | 'ready' | 'delivered' | 'cancelled';

export const ORDER_FLOW: OrderStatus[] = ['received', 'preparing', 'ready', 'delivered'];

export type TrackLine = { label: string; quantity: number; removed: boolean };

export type TrackedOrder = {
  id: string;
  ref: string;
  status: OrderStatus;
  status_history: { status: OrderStatus; at: string }[];
  fulfillment: Fulfillment;
  payment: PaymentMethod;
  total_mad: number;
  subtotal_mad: number;
  delivery_fee_mad: number;
  fee_pending: boolean;
  created_at: string;
  lines: TrackLine[];
};

export async function trackOrder(id: string): Promise<TrackedOrder> {
  if (!supabase) throw new Error('offline');
  const { data, error } = await supabase.rpc('order_track', { payload: { id } });
  if (error) throw new Error(error.message);
  return data as TrackedOrder;
}

/** Realtime + polling 30 s : `onChange` est appelé à chaque statut reçu. */
export function watchOrder(id: string, onChange: (o: TrackedOrder) => void): () => void {
  let alive = true;
  const pull = () => {
    void trackOrder(id)
      .then((o) => {
        if (alive) onChange(o);
      })
      .catch(() => undefined);
  };
  const channel = supabase
    ?.channel(`hedonia-order-${id}`)
    .on('broadcast', { event: 'status' }, pull)
    .subscribe();
  const poll = window.setInterval(pull, 30000);
  const onFocus = () => document.visibilityState === 'visible' && pull();
  document.addEventListener('visibilitychange', onFocus);
  return () => {
    alive = false;
    window.clearInterval(poll);
    document.removeEventListener('visibilitychange', onFocus);
    if (channel) void supabase?.removeChannel(channel);
  };
}
