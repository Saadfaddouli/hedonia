import { useEffect, useState } from 'react';
import { openingSpreads, ui } from '../../i18n/copy';
import type { Lang } from '../../i18n/locale';
import { SHEET_SIZES_FULL, SHEET_SIZES_SIDE, sheetImage } from '../../lib/sheets';

type Props = {
  lang: Lang;
  onOpenIndex: () => void;
  onSelectFamily: (id: string) => void;
};

export default function OpeningFront({ lang, onOpenIndex, onSelectFamily }: Props) {
  const spreads = openingSpreads(lang);
  const t = ui(lang);
  const [page, setPage] = useState(1);

  useEffect(() => {
    const root = document.querySelector('.boutique__scroll');
    if (!root) return;
    const nodes = [...root.querySelectorAll<HTMLElement>('[data-page]')].filter((el) =>
      el.closest('#fam-ouverture'),
    );
    const io = new IntersectionObserver(
      (entries) => {
        const hit = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        const n = hit?.target.getAttribute('data-page');
        if (n) setPage(Number(n));
      },
      { root, rootMargin: '-20% 0px -45% 0px', threshold: [0.15, 0.35, 0.55] },
    );
    nodes.forEach((n) => io.observe(n));
    return () => io.disconnect();
  }, [lang]);

  return (
    <div className="front">
      {spreads.map((spread) => (
          <div
            key="triptych"
            className="front-triptych"
            data-page={spread.page}
            data-opening-caption
          >
            <div className="front-triptych__runway">
              <div className="front-triptych__sticky">
                <img
                  className="front-triptych__brand"
                  src="/images/hedonia-lockup.svg?v=4"
                  alt={t.brandFine}
                  width="649"
                  height="196"
                />
                <p className="front-triptych__discover">{t.discoverLine}</p>
                <div className="front-triptych__track">
                  {spread.cells.map((cell, i) => (
                    <article
                      key={cell.familyId}
                      className={`front-triptych__cell${i === 1 ? ' front-triptych__cell--center' : ''}`}
                      data-triptych-cell={i}
                    >
                      <button
                        type="button"
                        className="front-triptych__hit"
                        onClick={() => onSelectFamily(cell.familyId)}
                        aria-label={cell.title}
                      >
                        <span className="front-triptych__media">
                          <picture>
                            <source
                              type="image/avif"
                              srcSet={sheetImage(cell.src)?.avif}
                              sizes={i === 1 ? SHEET_SIZES_FULL : SHEET_SIZES_SIDE}
                            />
                            <source
                              type="image/webp"
                              srcSet={sheetImage(cell.src)?.webp}
                              sizes={i === 1 ? SHEET_SIZES_FULL : SHEET_SIZES_SIDE}
                            />
                            <img
                              className="front-triptych__img"
                              src={sheetImage(cell.src)?.src ?? cell.src}
                              alt={cell.alt}
                              width="1299"
                              height="1300"
                              fetchPriority="high"
                            />
                          </picture>
                          {i === 1 ? (
                            <span className="front-triptych__scroll" aria-hidden="true">
                              <svg
                                className="front-triptych__scroll-arrows"
                                viewBox="0 0 24 28"
                                width="18"
                                height="22"
                                fill="none"
                              >
                                <path
                                  className="front-triptych__scroll-chevron front-triptych__scroll-chevron--a"
                                  d="M6.5 9.5 12 15l5.5-5.5"
                                  stroke="currentColor"
                                  strokeWidth="1"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                />
                                <path
                                  className="front-triptych__scroll-chevron front-triptych__scroll-chevron--b"
                                  d="M6.5 15 12 20.5 17.5 15"
                                  stroke="currentColor"
                                  strokeWidth="1"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                />
                              </svg>
                            </span>
                          ) : null}
                        </span>
                        <span className="front-triptych__copy">
                          <span className="front-triptych__title">{cell.title}</span>
                        </span>
                      </button>
                    </article>
                  ))}
                </div>
              </div>
            </div>
          </div>
      ))}

      <button type="button" className="front-folio" onClick={onOpenIndex} aria-label={t.families}>
        <span className="front-folio__dot">{String(page)}</span>
      </button>
    </div>
  );
}
