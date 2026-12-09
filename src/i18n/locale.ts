import { SITE } from '../lib/entity';

export type Lang = 'fr' | 'en';

export function barePath(path: string) {
  const p = path.startsWith('/') ? path : `/${path}`;
  const stripped = p.replace(/^\/en(?=\/|$)/, '') || '/';
  return stripped === '' ? '/' : stripped;
}

export function localePath(lang: Lang, path: string) {
  const bare = barePath(path);
  if (lang === 'fr') return bare;
  return bare === '/' ? '/en' : `/en${bare}`;
}

export function localePair(path: string) {
  const fr = barePath(path);
  const en = localePath('en', fr);
  return {
    fr,
    en,
    frAbs: new URL(fr, SITE).href,
    enAbs: new URL(en, SITE).href,
  };
}

export function htmlLang(lang: Lang) {
  return lang === 'en' ? 'en' : 'fr-MA';
}

export function ogLocale(lang: Lang) {
  return lang === 'en' ? 'en_GB' : 'fr_MA';
}
