import { supabase } from './supabase';
import { flushCartSync, syncCartToSupabase } from './cartSync';
import { useCartStore, type CartLine } from '../store/cartStore';

export type Fulfillment = 'courier' | 'pickup' | 'parcel';
export type Party = 'person' | 'company';
export type PlaceMode = 'address' | 'geo' | 'shop';
export type PaymentMethod = 'onsite' | 'cheque' | 'transfer';

export type OrderDraft = {
  sessionId: string;
  lines: CartLine[];
  fulfillment: Fulfillment;
  party: Party;
  contactName: string;
  companyName: string;
  ice?: string;
  wantInvoice?: boolean;
  phone: string;
  placeMode: PlaceMode;
  addressLine: string;
  city: string;
  lat: number | null;
  lng: number | null;
  placeLabel?: string;
  cardMessage?: string;
  isGift?: boolean;
  recipientName?: string;
  recipientPhone?: string;
  hidePrices?: boolean;
  paymentMethod: PaymentMethod;
  purchaseOrderPath?: string | null;
};

export type OrderReceipt = {
  id: string;
  status: string;
  subtotal_mad: number;
  delivery_fee_mad: number;
  fee_pending: boolean;
  total_mad: number;
  replay: boolean;
};

export async function submitOrder(draft: OrderDraft): Promise<OrderReceipt> {
  if (!supabase) throw new Error('Connexion absente');

  await flushCartSync();
  const skipped = await syncCartToSupabase(draft.sessionId, draft.lines);
  if (skipped.length) {
    useCartStore.getState().dropLines(skipped);
    throw new Error('Un article n’est plus disponible — panier mis à jour.');
  }

  const { data, error } = await supabase.rpc('submit_order', {
    payload: {
      session_id: draft.sessionId,
      fulfillment: draft.fulfillment,
      party: draft.party,
      contact_name: draft.contactName,
      company_name: draft.companyName,
      phone: draft.phone,
      place_mode: draft.fulfillment === 'pickup' ? 'shop' : draft.placeMode,
      address_line: draft.addressLine,
      city: draft.city,
      lat: draft.lat,
      lng: draft.lng,
      place_label: draft.placeLabel || null,
      payment_method: draft.paymentMethod,
      client_ice: draft.ice || null,
      want_invoice: Boolean(draft.wantInvoice),
      card_message: draft.cardMessage || null,
      is_gift: Boolean(draft.isGift),
      recipient_name: draft.recipientName || null,
      recipient_phone: draft.recipientPhone || null,
      hide_prices: Boolean(draft.hidePrices),
      purchase_order_path: draft.purchaseOrderPath || null,
    },
  });

  if (error) throw new Error(error.message);
  if (!data || typeof data !== 'object') throw new Error('Réponse vide');
  return data as OrderReceipt;
}

export type ParcelQuote = { weight_g: number; fee_mad: number; pending: boolean };

/** Même calcul que submit_order (hedonia.quote_parcel) pour afficher les frais avant envoi. */
export async function quoteParcel(lines: CartLine[]): Promise<ParcelQuote | null> {
  if (!supabase || !lines.length) return null;
  const { data, error } = await supabase.rpc('quote_parcel', {
    items: lines.map((l) => ({
      product_id: l.productId,
      price_level_id: l.priceLevelId,
      price_level: l.priceLevel,
      quantity: l.quantity,
    })),
  });
  if (error || !data || typeof data !== 'object') return null;
  return data as ParcelQuote;
}

/** Upload bon de commande → storage hedonia-orders/po/{sessionId}-… */
export async function uploadPurchaseOrder(sessionId: string, file: File): Promise<string> {
  if (!supabase) throw new Error('Connexion absente');
  const safe = file.name.replace(/[^\w.\-]+/g, '_').slice(0, 80);
  const path = `po/${sessionId}-${Date.now()}-${safe}`;
  const { error } = await supabase.storage.from('hedonia-orders').upload(path, file, {
    upsert: false,
    contentType: file.type || 'application/octet-stream',
  });
  if (error) throw new Error(error.message);
  return path;
}
