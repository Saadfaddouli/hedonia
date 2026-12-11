import { useEffect } from 'react';
import { ui } from '../../i18n/copy';
import { localePath, type Lang } from '../../i18n/locale';
import { readCardToken } from '../../lib/loyalty';
import { CardFront, useCardTilt } from '../club/CardFront';
import { clubCopy } from '../club/clubCopy';
import '../../styles/club.css';

type Props = {
  lang: Lang;
  open: boolean;
  onClose: () => void;
};

export default function ClubAside({ lang, open, onClose }: Props) {
  const t = ui(lang);
  const c = clubCopy(lang);
  const tilt = useCardTilt<HTMLAnchorElement>();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  const href = localePath(lang, '/club');
  const hasCard = Boolean(readCardToken());

  return (
    <aside className="nl-aside nl-aside--club" aria-label={t.clubTeaser} role="dialog">
      <button type="button" className="nl-aside__close" aria-label={t.close} onClick={onClose}>
        ×
      </button>
      <div className="nl-aside__media">
        <a
          ref={tilt.ref}
          href={href}
          className="club__stage nl-aside__card"
          aria-label={t.clubTeaser}
          onPointerMove={tilt.onPointerMove}
          onPointerLeave={tilt.onPointerLeave}
        >
          <span className="club-card">
            <CardFront eyebrow={c.eyebrow} sub={c.ruleMin} />
          </span>
        </a>
      </div>
      <div className="nl-aside__body nl-aside__body--club">
        <h2 className="nl-aside__title">{t.clubAsideTitle}</h2>
        <p className="nl-aside__line">{t.clubAsideLine}</p>
        <a className="nl-aside__cta" href={href}>
          {hasCard ? c.seeCard : t.clubAsk}
        </a>
      </div>
    </aside>
  );
}
