import { useEffect, useState } from 'react';
import { DELI, ENTITY } from '../../lib/entity';
import type { Lang } from '../../i18n/locale';
import { mediaUrl } from '../../lib/media';

const SHOTS = [
  {
    src: mediaUrl('/images/maison/hedonia-epicerie-fine-devanture-casablanca.jpg'),
    alt: 'Devanture Hédonia Épicerie Fine, Casablanca',
  },
  {
    src: mediaUrl('/images/maison/hedonia-epicerie-fine-comptoir-valrhona-casablanca.jpg'),
    alt: 'Comptoir Valrhona, Hédonia, Casablanca',
  },
  {
    src: mediaUrl('/images/maison/hedonia-epicerie-fine-comptoir-casablanca.jpg'),
    alt: 'Comptoir Hédonia, Casablanca',
  },
  {
    src: mediaUrl('/images/maison/hedonia-epicerie-fine-vitrine-fetes-casablanca.jpg'),
    alt: 'Vitrine Hédonia, Casablanca',
  },
];

export default function Visit({ lang = 'fr' }: { lang?: Lang }) {
  const en = lang === 'en';
  const es = lang === 'es';
  const [shot, setShot] = useState(0);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const boot = window.setTimeout(() => setReady(true), reduce ? 0 : 40);
    if (reduce) return () => window.clearTimeout(boot);

    const id = window.setInterval(() => {
      setShot((i) => (i + 1) % SHOTS.length);
    }, 5600);
    return () => {
      window.clearTimeout(boot);
      window.clearInterval(id);
    };
  }, []);

  return (
    <div className={`visit${ready ? ' is-ready' : ''}`}>
      <div className="visit__stage" aria-hidden="true">
        {SHOTS.map((photo, i) => (
          <img
            key={photo.src}
            src={photo.src}
            alt=""
            className={shot === i ? 'is-on' : ''}
          />
        ))}
      </div>

      <div className="visit__copy">
        <header className="visit__block visit__block--lead">
          <p className="visit__eyebrow">{en || es ? 'Hedonia' : 'Hédonia'}</p>
          <h1 className="visit__title">
            {en ? 'Fine grocery' : es ? 'Ultramarinos finos' : 'Épicerie fine'}
          </h1>
          <p className="visit__line">
            {ENTITY.street}
            <br />
            {ENTITY.locality}
          </p>
        </header>

        <div className="visit__grid">
          <section className="visit__block">
            <p className="visit__eyebrow">The Deli by Hedonia</p>
            <p className="visit__line visit__line--tight">
              {DELI.street}
              <br />
              <a href={`tel:${DELI.phone}`}>{DELI.phoneDisplay}</a>
            </p>
          </section>

          <section className="visit__block">
            <p className="visit__eyebrow">{en ? 'Hours' : es ? 'Horario' : 'Horaires'}</p>
            <p className="visit__line visit__line--tight">
              {en ? 'Monday – Saturday' : es ? 'Lunes – sábado' : 'Lundi – samedi'}
              <br />
              9:30 – 19:30
            </p>
          </section>

          <section className="visit__block">
            <p className="visit__eyebrow">{ENTITY.foundingDate}</p>
            <p className="visit__line visit__line--tight">
              {ENTITY.founder}
              <br />
              <a href={`tel:${ENTITY.phone}`}>{ENTITY.phoneDisplay}</a>
            </p>
          </section>

          <section className="visit__block">
            <p className="visit__eyebrow">{en ? 'The way' : es ? 'Cómo llegar' : 'Itinéraire'}</p>
            <p className="visit__line visit__line--tight">
              <a href={ENTITY.maps} target="_blank" rel="noopener noreferrer">
                {en ? 'Open map' : es ? 'Abrir el mapa' : 'Ouvrir la carte'}
              </a>
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
