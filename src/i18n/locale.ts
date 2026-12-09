import { SITE } from '../lib/entity';

export type Lang = 'fr' | 'en' | 'es';

export function barePath(path: string) {
  const p = path.startsWith('/') ? path : `/${path}`;
  const stripped = p.replace(/^\/(en|es)(?=\/|$)/, '') || '/';
  return stripped === '' ? '/' : stripped;
}

export function localePath(lang: Lang, path: string) {
  const bare = barePath(path);
  if (lang === 'fr') return bare;
  const prefix = lang === 'es' ? '/es' : '/en';
  return bare === '/' ? prefix : `${prefix}${bare}`;
}

export function localeHome(lang: Lang) {
  return localePath(lang, '/');
}

export function localePair(path: string) {
  const fr = barePath(path);
  const en = localePath('en', fr);
  const es = localePath('es', fr);
  return {
    fr,
    en,
    es,
    frAbs: new URL(fr, SITE).href,
    enAbs: new URL(en, SITE).href,
    esAbs: new URL(es, SITE).href,
  };
}

export function htmlLang(lang: Lang) {
  if (lang === 'en') return 'en';
  if (lang === 'es') return 'es';
  return 'fr-MA';
}

export function ogLocale(lang: Lang) {
  if (lang === 'en') return 'en_GB';
  if (lang === 'es') return 'es_ES';
  return 'fr_MA';
}

export function ogLocaleAlternates(lang: Lang): string[] {
  const all = ['fr_MA', 'en_GB', 'es_ES'] as const;
  return all.filter((l) => l !== ogLocale(lang));
}
