import type { Lang } from '../../i18n/locale';
import { localePath } from '../../i18n/locale';
import { brandPath } from '../../lib/brands';
import { bundleImage, TRIO_CACHEMIRE } from '../../lib/bundles';
import { mediaUrl } from '../../lib/media';

export type StoryCta = { href: (lang: Lang) => string; image?: string; label: Record<Lang, string> };

const trio: StoryCta = {
  href: (lang) => localePath(lang, TRIO_CACHEMIRE.slug),
  image: bundleImage(TRIO_CACHEMIRE).replace(/\.jpg$/, '.webp'),
  label: {
    fr: TRIO_CACHEMIRE.copy.fr.name,
    en: TRIO_CACHEMIRE.copy.en.name,
    es: TRIO_CACHEMIRE.copy.es.name,
  },
};

const cachemire = (n: 2 | 3): StoryCta => ({
  href: (lang) => localePath(lang, `/produit/CC${n}`),
  image: mediaUrl(`/catalogue/products/CC${n}.webp`),
  label: { fr: `Carré de Cachemire ${n}`, en: `Cashmere Square ${n}`, es: `Cuadrado de Cachemira ${n}` },
});

/** Clé = id de story (stories.json) ; produit identifié à l’image. */
export const STORY_CTAS: Record<string, StoryCta> = {
  s06: {
    href: (lang) => brandPath('lakrids', lang),
    label: { fr: 'Lakrids by Bülow', en: 'Lakrids by Bülow', es: 'Lakrids by Bülow' },
  },
  s07: cachemire(3),
  s09: cachemire(2),
  s10: trio,
};
