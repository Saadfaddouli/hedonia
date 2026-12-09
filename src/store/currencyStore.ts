import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import {
  CURRENCIES,
  DEFAULT_FX,
  fetchFxRates,
  formatFxRate,
  formatMadLegal,
  formatMoney,
  type Currency,
  type FxRates,
} from '../lib/currency';
import type { Lang } from '../i18n/locale';

type CurrencyState = {
  currency: Currency;
  rates: FxRates;
  hydrated: boolean;
  setCurrency: (c: Currency) => void;
  loadRates: () => Promise<void>;
};

export const useCurrencyStore = create<CurrencyState>()(
  persist(
    (set, get) => ({
      currency: 'MAD',
      rates: DEFAULT_FX,
      hydrated: false,

      setCurrency: (currency) => {
        if (!CURRENCIES.includes(currency)) return;
        set({ currency });
      },

      loadRates: async () => {
        const remote = await fetchFxRates();
        if (remote) set({ rates: remote, hydrated: true });
        else set({ hydrated: true });
      },
    }),
    {
      name: 'hedonia-currency-v1',
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ currency: s.currency }),
      onRehydrateStorage: () => (state) => {
        state?.loadRates();
      },
    },
  ),
);

/** Prix catalogue (source MAD) → affichage devise courante. */
export function useMoney(lang: Lang = 'fr') {
  const currency = useCurrencyStore((s) => s.currency);
  const rates = useCurrencyStore((s) => s.rates);
  return (mad: number) => formatMoney(mad, currency, rates, lang);
}

/**
 * Panier / checkout / doc TVA : montants légaux en MAD.
 * Si devise ≠ MAD → équivalent devise + taux en dessous.
 */
export function useCheckoutMoney(lang: Lang = 'fr') {
  const currency = useCurrencyStore((s) => s.currency);
  const rates = useCurrencyStore((s) => s.rates);
  const foreign = currency !== 'MAD';
  return {
    currency,
    foreign,
    mad: (n: number) => formatMadLegal(n, lang),
    target: (n: number) => formatMoney(n, currency, rates, lang),
    rateLabel: foreign ? formatFxRate(currency, rates, lang) : '',
  };
}

export function moneyNow(mad: number, lang: Lang = 'fr'): string {
  const { currency, rates } = useCurrencyStore.getState();
  return formatMoney(mad, currency, rates, lang);
}
