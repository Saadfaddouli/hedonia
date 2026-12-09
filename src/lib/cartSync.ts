import type { CartLine } from '../store/cartStore';

/**
 * Sync panier guest → hedonia.cart_lines (pattern RG client_line_id).
 * Writes via REST Prefer:return=minimal — pas d’upsert on_conflict (RLS sans SELECT
 * policy bloque INSERT…ON CONFLICT). INSERT plain + DELETE + INSERT.
 */
export async function syncCartToSupabase(sessionId: string, lines: CartLine[]): Promise<void> {
  const sessErr = await hedoniaWrite('cart_sessions', 'insert', {
    id: sessionId,
    updated_at: new Date().toISOString(),
  });
  // 23505 / conflit = session déjà là → OK ; sinon erreur réelle
  if (sessErr && !isConflict(sessErr)) throw new Error(sessErr);

  // Touch updated_at si la session existait déjà (best-effort)
  if (sessErr && isConflict(sessErr)) {
    await hedoniaWrite('cart_sessions', 'patch', { updated_at: new Date().toISOString() }, { sessionId });
  }

  const delErr = await hedoniaWrite('cart_lines', 'delete', null, { sessionId });
  if (delErr) throw new Error(delErr);

  if (!lines.length) return;

  // Une seule ligne par client_line_id (UNIQUE session_id + client_line_id).
  const byId = new Map<string, CartLine>();
  for (const l of lines) byId.set(l.lineId, l);
  const unique = [...byId.values()];

  const rows = unique.map((l) => ({
    session_id: sessionId,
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
      page_image: l.pageImage,
      price_level: l.priceLevel,
    },
    updated_at: new Date().toISOString(),
  }));

  const insErr = await hedoniaWrite('cart_lines', 'insert', rows);
  if (insErr && isConflict(insErr)) {
    // Course résiduelle rare : re-DELETE puis INSERT une fois.
    const del2 = await hedoniaWrite('cart_lines', 'delete', null, { sessionId });
    if (del2) throw new Error(del2);
    const ins2 = await hedoniaWrite('cart_lines', 'insert', rows);
    if (ins2) throw new Error(ins2);
    return;
  }
  if (insErr) throw new Error(insErr);
}

function isConflict(msg: string): boolean {
  return /duplicate|23505|conflict/i.test(msg);
}

async function hedoniaWrite(
  table: 'cart_sessions' | 'cart_lines',
  op: 'insert' | 'delete' | 'patch',
  payload: Record<string, unknown> | Record<string, unknown>[] | null,
  opts?: { sessionId?: string },
): Promise<string | null> {
  const url = import.meta.env.PUBLIC_SUPABASE_URL || import.meta.env.VITE_SUPABASE_URL;
  const anon = import.meta.env.PUBLIC_SUPABASE_ANON_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY;
  if (!url || !anon) return null;

  const headers: Record<string, string> = {
    apikey: anon,
    Authorization: `Bearer ${anon}`,
    Accept: 'application/json',
    'Content-Type': 'application/json',
    'Accept-Profile': 'hedonia',
    'Content-Profile': 'hedonia',
    Prefer: 'return=minimal',
  };

  let endpoint = `${url}/rest/v1/${table}`;
  let method = 'POST';
  let body: string | undefined;

  if (op === 'insert') {
    body = JSON.stringify(Array.isArray(payload) ? payload : [payload]);
  } else if (op === 'patch') {
    method = 'PATCH';
    endpoint += `?id=eq.${encodeURIComponent(opts?.sessionId || '')}`;
    body = JSON.stringify(payload);
  } else {
    method = 'DELETE';
    endpoint += `?session_id=eq.${encodeURIComponent(opts?.sessionId || '')}`;
  }

  const res = await fetch(endpoint, { method, headers, body });
  if (!res.ok) {
    const text = await res.text();
    try {
      const parsed = JSON.parse(text) as { message?: string; code?: string };
      return parsed.message || parsed.code || text || res.statusText;
    } catch {
      return text || res.statusText;
    }
  }
  return null;
}
