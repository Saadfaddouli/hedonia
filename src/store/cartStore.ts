import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { HedoniaProduct, PricePackage } from '../lib/catalog';
import { packageLabel } from '../lib/catalog';
import { mediaUrl } from '../lib/media';
import { customUnit } from '../lib/studioBoxes';

export type CartLine = {
  lineId: string;
  productId: string;
  priceLevelId: number | null;
  priceLevel: number;
  quantity: number;
  label: string;
  packageLabel: string;
  unitPriceMad: number;
  collection: string;
  pageImage: string | null;
  ref: string;
  /** Lignes studio : bornes de quantité + groupe (coffret ↔ frais uniques). */
  minQty?: number;
  maxQty?: number;
  group?: string;
  custom?: Record<string, unknown>;
};

const clampQty = (l: Pick<CartLine, 'minQty' | 'maxQty'>, q: number) => Math.max(l.minQty ?? 1, Math.min(l.maxQty ?? 99, Math.floor(q)));

/** Coffret studio : remise dégressive recalculée à chaque changement de quantité. */
function withQty(l: CartLine, q: number): CartLine {
  const quantity = clampQty(l, q);
  const pr = l.custom?.pricing as { box: number; perBox: number } | undefined;
  return pr ? { ...l, quantity, unitPriceMad: customUnit(pr.box, pr.perBox, quantity) } : { ...l, quantity };
}

type CartState = {
  sessionId: string | null;
  lines: CartLine[];
  isOpen: boolean;
  syncBusy: boolean;
  lastSyncError: string | null;
  setOpen: (open: boolean) => void;
  toggleOpen: () => void;
  clear: () => void;
  ensureSession: () => string;
  removeLine: (lineId: string) => void;
  /** Retire des lignes refusées par la base (et leur groupe studio). */
  dropLines: (lineIds: string[]) => void;
  setLineQuantity: (lineId: string, quantity: number) => void;
  addProduct: (
    product: HedoniaProduct,
    pkg: PricePackage,
    quantity?: number,
    options?: { openCart?: boolean },
  ) => void;
  /** Ajoute des lignes non fusionnables (coffret personnalisé + frais). */
  addCustom: (lines: Omit<CartLine, 'lineId'>[]) => void;
  scheduleSync: () => void;
};

function newId(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

let syncTimer: ReturnType<typeof setTimeout> | null = null;
/** File d’attente : un seul DELETE+INSERT à la fois (évite 23505 en parallèle). */
let syncChain: Promise<void> = Promise.resolve();

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      sessionId: null,
      lines: [],
      isOpen: false,
      syncBusy: false,
      lastSyncError: null,

      setOpen: (isOpen) => set({ isOpen }),
      toggleOpen: () => set({ isOpen: !get().isOpen }),
      clear: () => {
        set({ lines: [] });
        get().scheduleSync();
      },

      ensureSession: () => {
        let id = get().sessionId;
        if (!id) {
          id = newId();
          set({ sessionId: id });
        }
        return id;
      },

      removeLine: (lineId) => {
        const group = get().lines.find((l) => l.lineId === lineId)?.group;
        set({ lines: get().lines.filter((l) => l.lineId !== lineId && !(group && l.group === group)) });
        get().scheduleSync();
      },

      dropLines: (ids) => {
        const out = new Set(ids);
        const groups = new Set(get().lines.filter((l) => out.has(l.lineId) && l.group).map((l) => l.group));
        set({ lines: get().lines.filter((l) => !out.has(l.lineId) && !(l.group && groups.has(l.group))) });
        get().scheduleSync();
      },

      setLineQuantity: (lineId, quantity) => {
        set({
          lines: get().lines.map((l) => (l.lineId === lineId ? withQty(l, quantity) : l)),
        });
        get().scheduleSync();
      },

      addCustom: (added) => {
        get().ensureSession();
        set({ lines: [...get().lines, ...added.map((l) => withQty({ ...l, lineId: newId() }, l.quantity))] });
        get().scheduleSync();
      },

      addProduct: (product, pkg, quantity = 1, options) => {
        get().ensureSession();
        const q = Math.max(1, Math.min(99, quantity));
        const lines = [...get().lines];
        const idx = lines.findIndex(
          (l) =>
            !l.group &&
            l.productId === product.id &&
            l.priceLevel === pkg.price_level &&
            l.unitPriceMad === pkg.price_mad,
        );
        const pkgTxt = packageLabel(pkg);
        const label = [product.name, product.format, pkgTxt].filter(Boolean).join(' · ');

        if (idx >= 0) {
          lines[idx] = { ...lines[idx], quantity: Math.min(99, lines[idx].quantity + q) };
        } else {
          lines.push({
            lineId: newId(),
            productId: product.id,
            priceLevelId: pkg.id ?? null,
            priceLevel: pkg.price_level,
            quantity: q,
            label,
            packageLabel: pkgTxt,
            unitPriceMad: pkg.price_mad,
            collection: product.collection,
            pageImage: mediaUrl(product.page_image || product.product_image) || null,
            ref: product.ref,
          });
        }
        // Ne pas ouvrir le tiroir par défaut — feedback CTA à la place (expérience continue).
        set({ lines, isOpen: options?.openCart === true ? true : get().isOpen });
        get().scheduleSync();
      },

      scheduleSync: () => {
        if (syncTimer) clearTimeout(syncTimer);
        syncTimer = setTimeout(() => {
          syncChain = syncChain
            .catch(() => undefined)
            .then(async () => {
              const { sessionId, lines } = get();
              if (!sessionId) return;
              set({ syncBusy: true, lastSyncError: null });
              try {
                const { syncCartToSupabase } = await import('../lib/cartSync');
                const skipped = await syncCartToSupabase(sessionId, lines);
                set({ syncBusy: false, lastSyncError: null });
                if (skipped.length) get().dropLines(skipped);
              } catch (e) {
                const msg = e instanceof Error ? e.message : 'Sync panier échouée';
                set({ syncBusy: false, lastSyncError: msg });
              }
            });
        }, 400);
      },
    }),
    {
      name: 'hedonia-cart-v1',
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ sessionId: s.sessionId, lines: s.lines }),
    },
  ),
);

export function cartTotalMad(lines: CartLine[]): number {
  return lines.reduce((sum, l) => sum + l.unitPriceMad * l.quantity, 0);
}

export function cartCount(lines: CartLine[]): number {
  return lines.reduce((sum, l) => sum + l.quantity, 0);
}
