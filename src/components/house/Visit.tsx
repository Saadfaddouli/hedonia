import { useEffect, useState } from 'react';
import { BRAND_ASSETS, DELI, ENTITY } from '../../lib/entity';
import Socials from '../shop/Socials';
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
          <p className="visit__eyebrow">
            {en ? 'Fine grocery' : es ? 'Ultramarinos finos' : 'Épicerie fine'}
          </p>
          <h1 className="visit__title">
            {en ? 'The gourmets’ paradise' : es ? 'El paraíso de los gourmets' : 'Le paradis des gourmets'}
          </h1>
          <p className="visit__line visit__line--tight">
            {en
              ? 'A fine grocery pioneer in Morocco since 2011, the largest specialist and importer of gourmet products'
              : es
                ? 'Pionero de los ultramarinos finos en Marruecos desde 2011, el mayor especialista e importador de productos gourmet'
                : 'Pionnier de l’épicerie fine au Maroc depuis 2011, plus grand spécialiste et importateur de produits gourmets'}{' '}
            <a href="https://www.instagram.com/thedelibyhedonia" target="_blank" rel="noopener noreferrer">
              @thedelibyhedonia
            </a>
            .
          </p>
        </header>

        <div className="visit__houses">
          <section className="visit__house">
            <img src={BRAND_ASSETS.logoPng} alt="Hédonia Épicerie Fine" width={120} height={74} />
            <p className="visit__line visit__line--tight">
              Hédonia Épicerie fine
              <br />
              {ENTITY.street}
              <br />
              {ENTITY.locality}
            </p>
          </section>
          <section className="visit__house">
            <img src={DELI.logo} alt="The Deli by Hedonia" width={120} height={74} />
            <p className="visit__line visit__line--tight">
              The Deli by Hedonia
              <br />
              {DELI.street}
              <br />
              {ENTITY.locality}
            </p>
          </section>
          <p className="visit__line visit__line--tight visit__tel">
            {en ? 'Tel' : es ? 'Tel.' : 'Tél'} : <a href={`tel:${DELI.phone}`}>{DELI.phoneDisplay}</a>
          </p>
        </div>

        <div className="visit__grid">
          <section className="visit__block">
            <p className="visit__eyebrow">{en ? 'Hours' : es ? 'Horario' : 'Horaires'}</p>
            <p className="visit__line visit__line--tight">
              {en ? 'Monday – Saturday' : es ? 'Lunes – sábado' : 'Lundi – samedi'}
              <br />
              9:30 – 19:30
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

        <Socials />
      </div>
    </div>
  );
}
