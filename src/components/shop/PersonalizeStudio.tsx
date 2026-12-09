import { useEffect, useId, useState } from 'react';
import { createPortal } from 'react-dom';
import { ui } from '../../i18n/copy';
import type { Lang } from '../../i18n/locale';
import { ENTREPRISE } from '../../lib/entity';
import { personalizeBaseUrl, type PersonalizeLayout } from '../../lib/personalize';

type Props = {
  layout: PersonalizeLayout;
  productName: string;
  dimensions?: string | null;
  lang: Lang;
};

function IconCube() {
  return (
    <svg className="perso-open__ico" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        d="M12 3.2 4.8 7.2v9.6L12 20.8l7.2-4V7.2L12 3.2Z"
      />
      <path fill="none" stroke="currentColor" strokeWidth="1.4" d="M12 12v8.8M12 12 4.8 7.2M12 12l7.2-4.8" />
    </svg>
  );
}

/** Cube isométrique — allure luxe, dorure douce. */
function IconCube3d() {
  return (
    <svg className="nl-aside__cube" viewBox="0 0 64 64" width="56" height="56" aria-hidden="true">
      <defs>
        <linearGradient id="persoCubeTop" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f7efe4" />
          <stop offset="55%" stopColor="#e8d4b5" />
          <stop offset="100%" stopColor="#c9a46a" />
        </linearGradient>
        <linearGradient id="persoCubeLeft" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#d4b890" />
          <stop offset="100%" stopColor="#a67c3c" />
        </linearGradient>
        <linearGradient id="persoCubeRight" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#b31f24" />
          <stop offset="100%" stopColor="#7a1216" />
        </linearGradient>
      </defs>
      <path fill="url(#persoCubeTop)" d="M32 6 54 18 32 30 10 18Z" />
      <path fill="url(#persoCubeLeft)" d="M10 18v24l22 12V30Z" />
      <path fill="url(#persoCubeRight)" d="M54 18v24L32 54V30Z" />
      <path
        fill="none"
        stroke="rgba(255,248,240,0.55)"
        strokeWidth="1.1"
        d="M32 6 54 18 32 30 10 18Z M10 18v24l22 12V30M54 18v24L32 54V30"
      />
    </svg>
  );
}

export default function PersonalizeStudio({ layout, productName, lang }: Props) {
  const t = ui(lang);
  const en = lang === 'en';
  const titleId = useId();
  const [open, setOpen] = useState(false);
  const callTel = ENTREPRISE.mobile[0]?.tel;
  const callDisplay = ENTREPRISE.mobile[0]?.display;
  const mail = ENTREPRISE.email;
  const productSrc = personalizeBaseUrl(layout);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const aside =
    open && typeof document !== 'undefined'
      ? createPortal(
          <aside className="nl-aside nl-aside--perso" role="dialog" aria-modal="true" aria-labelledby={titleId}>
            <button type="button" className="nl-aside__close" aria-label={t.close} onClick={() => setOpen(false)}>
              ×
            </button>
            <div className="nl-aside__media" aria-hidden="true">
              <span className="nl-aside__cube-wrap">
                <IconCube3d />
              </span>
              <img src={productSrc} alt="" width={900} height={600} />
            </div>
            <div className="nl-aside__body">
              <p className="nl-aside__eyebrow">{t.persoSoon}</p>
              <h2 id={titleId} className="nl-aside__title">
                {t.persoTitle}
              </h2>
              <p className="nl-aside__done">{t.persoSoonLine}</p>
              <p className="nl-aside__format">
                {productName}
                {' · '}
                {en ? 'On quote' : 'Sur devis'}
              </p>
              <p className="nl-aside__hint">{t.persoContact}</p>
              <div className="nl-aside__cta">
                {callTel ? (
                  <a className="nl-aside__submit nl-aside__submit--call" href={`tel:${callTel}`}>
                    {t.persoCall} · {callDisplay}
                  </a>
                ) : null}
                <a className="nl-aside__submit nl-aside__submit--mail" href={`mailto:${mail}`}>
                  {t.persoMail} · {mail}
                </a>
              </div>
            </div>
          </aside>,
          document.body,
        )
      : null;

  return (
    <>
      <button
        type="button"
        className="perso-open"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
      >
        <IconCube />
        <span>{t.persoTitle}</span>
      </button>
      {aside}
    </>
  );
}
