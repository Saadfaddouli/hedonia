import type { CartLine } from '../store/cartStore';
import { supabase } from './supabase';

/**
 * Sync panier guest → hedonia.cart_lines via RPC security definer
 * (DELETE+INSERT atomique). Évite 23505 quand PostgREST DELETE
 * ne voyait aucune ligne faute de policy SELECT.
 */
let syncMutex: Promise<void> = Promise.resolve();

/** Retourne les lineId refusés (produit absent de la base). */
export async function syncCartToSupabase(sessionId: string, lines: CartLine[]): Promise<string[]> {
  const run = async (): Promise<string[]> => {
    if (!supabase) return [];

    // Une seule ligne par client_line_id.
    const byId = new Map<string, CartLine>();
    for (const l of lines) byId.set(l.lineId, l);
    const unique = [...byId.values()];

    const payload = unique.map((l) => ({
      client_line_id: l.lineId,
      product_id: l.productId,
      price_level_id: l.priceLevelId,
      quantity: l.quantity,
      unit_price_mad: l.unitPriceMad,
      label: l.label,
      package_label: l.packageLabel,
      metadata: {
        collection: l.collection,
        ref: l.ref,
        page_image: l.pageImage?.startsWith('data:') ? null : l.pageImage,
        price_level: l.priceLevel,
        ...(l.group ? { group: l.group, custom: l.custom ?? null } : {}),
      },
    }));

    const { data, error } = await supabase.rpc('sync_cart_lines', {
      p_session_id: sessionId,
      p_lines: payload,
    });

    if (error) throw new Error(error.message);
    const skipped = (data as { skipped?: unknown } | null)?.skipped;
    return Array.isArray(skipped) ? skipped.map(String) : [];
  };

  const next = syncMutex.then(run, run);
  syncMutex = next.then(
    () => undefined,
    () => undefined,
  );
  return next;
}

/** Attendre la fin des syncs en file (avant submit_order). */
export async function flushCartSync(): Promise<void> {
  await syncMutex;
}
