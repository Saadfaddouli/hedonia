import { ui } from '../../i18n/copy';
import type { Lang } from '../../i18n/locale';

type Props = {
  /** Ancre catalogue native, ex. `/#p-527348`. */
  href: string;
  lang?: Lang;
};

/** × → crochet `#p-…` (URL native), pas de history.back() / scrollY patché. */
export default function ProductDismiss({ href, lang = 'fr' }: Props) {
  const t = ui(lang);

  return (
    <a className="pdp__dismiss" href={href} aria-label={t.close}>
      <svg className="pdp__dismiss-mark" viewBox="0 0 32 32" aria-hidden="true">
        <path d="M7 7l18 18M25 7L7 25" />
      </svg>
    </a>
  );
}
