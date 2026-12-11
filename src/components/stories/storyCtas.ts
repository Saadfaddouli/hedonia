import type { Lang } from '../../i18n/locale';
import { localePath } from '../../i18n/locale';
import { brandPath } from '../../lib/brands';
import { bundleImage, TRIO_CACHEMIRE } from '../../lib/bundles';

export type StoryCta = { href: (lang: Lang) => string; image?: string; label: Record<Lang, string> };

const trio: StoryCta = {
  href: (lang) => localePath(lang, TRIO_CACHEMIRE.slug),
  image: bundleImage(TRIO_CACHEMIRE).replace(/\.jpg$/, '.webp'),
  label: {
    fr: `${TRIO_CACHEMIRE.copy.fr.name} · −5 %`,
    en: `${TRIO_CACHEMIRE.copy.en.name} · −5%`,
    es: `${TRIO_CACHEMIRE.copy.es.name} · −5 %`,
  },
};

/** Clé = id de story (stories.json) ; produit identifié à l’image. */
export const STORY_CTAS: Record<string, StoryCta> = {
  s06: {
    href: (lang) => brandPath('lakrids', lang),
    label: { fr: 'Lakrids by Bülow', en: 'Lakrids by Bülow', es: 'Lakrids by Bülow' },
  },
  s09: trio,
  s10: trio,
};
