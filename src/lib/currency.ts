import type { Lang } from '../i18n/locale';

export type Currency = 'MAD' | 'EUR' | 'USD';

export type FxRates = Record<Currency, number>;

/** Fallback si Supabase indisponible — 1 unité = X MAD. */
export const DEFAULT_FX: FxRates = {
  MAD: 1,
  EUR: 10.85,
  USD: 10,
};

export const CURRENCIES: Currency[] = ['MAD', 'EUR', 'USD'];

export function madToCurrency(mad: number, currency: Currency, rates: FxRates): number {
  const per = rates[currency] || DEFAULT_FX[currency];
  if (!Number.isFinite(mad) || !per) return mad;
  if (currency === 'MAD') return mad;
  return mad / per;
}

export function formatMoney(
  mad: number,
  currency: Currency,
  rates: FxRates,
  lang: Lang = 'fr',
): string {
  const amount = madToCurrency(mad, currency, rates);
  const locale = lang === 'en' ? 'en-GB' : lang === 'es' ? 'es-ES' : 'fr-MA';
  const digits = currency === 'MAD' ? 0 : 2;

  if (currency === 'MAD') {
    if (lang === 'en' || lang === 'es') {
      return `MAD ${new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(amount)}`;
    }
    return new Intl.NumberFormat('fr-MA', {
      style: 'currency',
      currency: 'MAD',
      maximumFractionDigits: 0,
    }).format(amount);
  }

  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(amount);
}

/** Document / panier / TVA : toujours MAD (source légale). */
export function formatMadLegal(mad: number, lang: Lang = 'fr'): string {
  return formatMoney(mad, 'MAD', DEFAULT_FX, lang);
}

/** Rappel taux : 1 EUR = 10,85 MAD */
export function formatFxRate(currency: Currency, rates: FxRates, lang: Lang = 'fr'): string {
  if (currency === 'MAD') return '';
  const per = rates[currency] || DEFAULT_FX[currency];
  const locale = lang === 'en' ? 'en-GB' : lang === 'es' ? 'es-ES' : 'fr-MA';
  const rate = new Intl.NumberFormat(locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 4,
  }).format(per);
  return `1 ${currency} = ${rate} MAD`;
}

/** Fetch public hedonia.fx_rates (anon SELECT). */
export async function fetchFxRates(): Promise<FxRates | null> {
  const url = import.meta.env.PUBLIC_SUPABASE_URL || import.meta.env.VITE_SUPABASE_URL;
  const anon = import.meta.env.PUBLIC_SUPABASE_ANON_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY;
  if (!url || !anon) return null;

  const res = await fetch(`${url}/rest/v1/fx_rates?select=code,mad_per_unit`, {
    headers: {
      apikey: anon,
      Authorization: `Bearer ${anon}`,
      Accept: 'application/json',
      'Accept-Profile': 'hedonia',
    },
  });
  if (!res.ok) return null;

  const rows = (await res.json()) as { code: string; mad_per_unit: number }[];
  const next: FxRates = { ...DEFAULT_FX };
  for (const row of rows) {
    if (row.code === 'MAD' || row.code === 'EUR' || row.code === 'USD') {
      const n = Number(row.mad_per_unit);
      if (Number.isFinite(n) && n > 0) next[row.code] = n;
    }
  }
  return next;
}
