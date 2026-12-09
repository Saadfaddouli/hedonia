import { useCallback, useState } from 'react';
import { catalogueServices } from '../../i18n/copy';
import type { Lang } from '../../i18n/locale';
import { ENTREPRISE } from '../../lib/entity';
import { mediaUrl } from '../../lib/media';

const PANEL_SHOTS = [
  {
    src: mediaUrl('/images/maison/hedonia-epicerie-fine-vitrine-fetes-casablanca.jpg'),
    alt: 'Vitrine Hédonia, Casablanca',
  },
  {
    src: mediaUrl('/images/maison/hedonia-epicerie-fine-comptoir-valrhona-casablanca.jpg'),
    alt: 'Comptoir Valrhona, Hédonia',
  },
  {
    src: mediaUrl('/images/maison/hedonia-epicerie-fine-devanture-casablanca.jpg'),
    alt: 'Devanture Hédonia Épicerie Fine',
  },
  {
    src: mediaUrl('/images/maison/hedonia-epicerie-fine-comptoir-casablanca.jpg'),
    alt: 'Comptoir Hédonia, Casablanca',
  },
  {
    src: mediaUrl('/images/maison/hedonia-epicerie-fine-devanture-casablanca.jpg'),
    alt: 'Hédonia, Département Entreprise',
  },
] as const;

type IconName = 'gift' | 'thermo' | 'truck' | 'bag' | 'pin';

const ICONS: IconName[] = ['gift', 'thermo', 'truck', 'bag', 'pin'];

function ServiceIcon({ name }: { name: IconName }) {
  const common = {
    viewBox: '0 0 48 48',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.25,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
  };
  switch (name) {
    case 'gift':
      return (
        <svg {...common}>
          <rect x="10" y="20" width="28" height="20" rx="1" />
          <path d="M10 28h28M24 20v20" />
          <path d="M24 20c-4-6-10-6-10-2s4 4 10 4 10 0 10-4-6-4-10 2z" />
        </svg>
      );
    case 'thermo':
      return (
        <svg {...common}>
          <path d="M22 8a4 4 0 0 1 8 0v18.5a7 7 0 1 1-8 0V8z" />
          <path d="M26 28v6" />
        </svg>
      );
    case 'truck':
      return (
        <svg {...common}>
          <path d="M6 30V16h22v14" />
          <path d="M28 20h8l6 8v6H28" />
          <circle cx="14" cy="34" r="3.5" />
          <circle cx="34" cy="34" r="3.5" />
        </svg>
      );
    case 'bag':
      return (
        <svg {...common}>
          <path d="M12 18h24l-2 22H14L12 18z" />
          <path d="M18 18v-4a6 6 0 0 1 12 0v4" />
        </svg>
      );
    case 'pin':
      return (
        <svg {...common}>
          <path d="M24 42s-12-11.5-12-20a12 12 0 1 1 24 0c0 8.5-12 20-12 20z" />
          <circle cx="24" cy="22" r="4" />
        </svg>
      );
  }
}

function ToggleIcon({ expanded }: { expanded: boolean }) {
  return (
    <span className="svc-matrix__toggle" aria-hidden>
      <svg viewBox="0 0 256 256">
        <line x1="40" y1="128" x2="216" y2="128" />
        <line
          className={`svc-matrix__toggle-v${expanded ? ' is-open' : ''}`}
          x1="128"
          y1="40"
          x2="128"
          y2="216"
        />
      </svg>
    </span>
  );
}

export default function CatalogueServicesMatrix({ lang = 'fr' }: { lang?: Lang }) {
  const copy = catalogueServices(lang);
  const [openIndex, setOpenIndex] = useState(0);

  const activate = useCallback((index: number) => {
    setOpenIndex((prev) => (prev === index ? prev : index));
  }, []);

  return (
    <section
      id="catalogue-services"
      className="boutique__section boutique__section--services"
      aria-labelledby="catalogue-services-title"
    >
      <div className="svc-matrix">
        <div className="svc-matrix__heading">
          <p className="svc-matrix__eyebrow">{copy.eyebrow}</p>
          <h2 id="catalogue-services-title" className="svc-matrix__title">
            {copy.title}
            <span className="svc-matrix__accent" aria-hidden>
              {' · '}
            </span>
            <span className="svc-matrix__accent">{copy.accent}</span>
          </h2>
          <p className="svc-matrix__lead">{copy.lead}</p>
        </div>

        <div className="svc-matrix__grid">
          <div className="svc-matrix__media" aria-live="polite">
            <div className="svc-matrix__frame">
              {PANEL_SHOTS.map((shot, i) => (
                <img
                  key={`${shot.src}-${i}`}
                  src={shot.src}
                  alt={shot.alt}
                  className={i === openIndex ? 'is-on' : ''}
                  width={500}
                  height={667}
                  loading={i === 0 ? 'eager' : 'lazy'}
                  decoding="async"
                />
              ))}
            </div>
          </div>

          <div className="svc-matrix__accordion">
            {copy.panels.map((panel, index) => {
              const expanded = index === openIndex;
              const triggerId = `svc-acc-trigger-${panel.id}`;
              const contentId = `svc-acc-content-${panel.id}`;
              const isContact = panel.id === 'contact';

              return (
                <div
                  key={panel.id}
                  className={`svc-matrix__item${expanded ? ' is-open' : ''}`}
                >
                  <div
                    id={triggerId}
                    className="svc-matrix__trigger"
                    role="button"
                    tabIndex={0}
                    aria-expanded={expanded}
                    aria-controls={contentId}
                    onClick={() => activate(index)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        activate(index);
                      }
                    }}
                  >
                    <div className="svc-matrix__heading-row">
                      <span className="svc-matrix__icon">
                        <ServiceIcon name={ICONS[index] ?? 'gift'} />
                      </span>
                      <span className="svc-matrix__item-title">{panel.title}</span>
                    </div>
                    <ToggleIcon expanded={expanded} />
                  </div>

                  <div
                    id={contentId}
                    className="svc-matrix__panel"
                    role="region"
                    aria-labelledby={triggerId}
                    aria-hidden={!expanded}
                  >
                    <div className="svc-matrix__panel-inner">
                      <div className="svc-matrix__body">
                        {isContact ? (
                          <ul className="svc-matrix__list svc-matrix__list--contact">
                            <li>
                              <span>{ENTREPRISE.street}</span>
                            </li>
                            <li>
                              <span>
                                {copy.landLabel} :{' '}
                                <a href={`tel:${ENTREPRISE.land[0].tel}`}>
                                  {ENTREPRISE.land[0].display}
                                </a>
                                {' / '}
                                <a href={`tel:${ENTREPRISE.land[1].tel}`}>
                                  {ENTREPRISE.land[1].display}
                                </a>
                              </span>
                            </li>
                            <li>
                              <span>
                                {copy.mobileLabel} :{' '}
                                <a href={`tel:${ENTREPRISE.mobile[0].tel}`}>
                                  {ENTREPRISE.mobile[0].display}
                                </a>
                                {' / '}
                                <a href={`tel:${ENTREPRISE.mobile[1].tel}`}>
                                  {ENTREPRISE.mobile[1].display}
                                </a>
                              </span>
                            </li>
                            <li>
                              <span>
                                {ENTREPRISE.contact} :{' '}
                                <a href={`mailto:${ENTREPRISE.email}`}>{ENTREPRISE.email}</a>
                              </span>
                            </li>
                          </ul>
                        ) : (
                          <ul className="svc-matrix__list">
                            {panel.items.map((line) => (
                              <li key={line}>
                                <span className="svc-matrix__dot" aria-hidden />
                                <span>{line}</span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
