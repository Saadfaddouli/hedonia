import { useEffect, useRef, useState } from 'react';
import { DELI, ENTITY, MAP_EMBED } from '../../lib/entity';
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
  const scroller = useRef<HTMLDivElement>(null);
  const [shot, setShot] = useState(0);
  const en = lang === 'en';

  useEffect(() => {
    const root = scroller.current;
    if (!root) return;
    const beats = [...root.querySelectorAll<HTMLElement>('[data-shot]')];
    const io = new IntersectionObserver(
      (entries) => {
        const hit = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        const id = hit?.target.getAttribute('data-shot');
        if (id != null) setShot(Number(id));
      },
      { root, threshold: [0.55, 0.75] },
    );
    beats.forEach((beat) => io.observe(beat));
    return () => io.disconnect();
  }, []);

  return (
    <div className="visit">
      <div className="visit__stage" aria-hidden={shot === 4}>
        {SHOTS.map((photo, i) => (
          <img key={photo.src} src={photo.src} alt={photo.alt} className={shot === i ? 'is-on' : ''} />
        ))}
        <iframe
          className={shot === 4 ? 'is-on' : ''}
          src={MAP_EMBED}
          title="Hédonia, Casablanca"
          loading="lazy"
          referrerPolicy="strict-origin-when-cross-origin"
        />
      </div>
      <div className="visit__scroll" ref={scroller}>
        <section data-shot="0">
          <p>{en ? 'Hedonia' : 'Hédonia'}</p>
          <h1>{en ? 'Fine grocery' : 'Épicerie fine'}</h1>
          <p>
            {ENTITY.street}
            <br />
            {ENTITY.locality}
          </p>
        </section>
        <section data-shot="1">
          <p>The Deli by Hedonia</p>
          <h2>{DELI.street}</h2>
          <p>
            {ENTITY.locality}
            <br />
            <a href={`tel:${DELI.phone}`}>{DELI.phoneDisplay}</a>
          </p>
        </section>
        <section data-shot="2">
          <p>{en ? 'Hours' : 'Horaires'}</p>
          <h2>{en ? 'Monday – Saturday' : 'Lundi – samedi'}</h2>
          <p>
            9:30 – 19:30
            <br />
            <a href={`tel:${ENTITY.phone}`}>{ENTITY.phoneDisplay}</a>
          </p>
        </section>
        <section data-shot="3">
          <p>{ENTITY.foundingDate}</p>
          <h2>{ENTITY.founder}</h2>
          <p>{en ? 'Casablanca' : 'Casablanca'}</p>
        </section>
        <section data-shot="4">
          <p>{en ? 'The way' : 'Itinéraire'}</p>
          <h2>{ENTITY.locality}</h2>
          <p>
            {ENTITY.street}
            <br />
            {DELI.street}
          </p>
        </section>
      </div>
    </div>
  );
}
