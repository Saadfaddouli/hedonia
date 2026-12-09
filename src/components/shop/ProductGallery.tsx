import { useEffect, useRef, useState } from 'react';
import { ui } from '../../i18n/copy';
import type { Lang } from '../../i18n/locale';

type Props = {
  shots: string[];
  alt: string;
  lang?: Lang;
};

function variants(src: string) {
  const bare = src.replace(/\.(jpe?g|png|webp|avif)$/i, '');
  return {
    avif: `${bare}.avif`,
    webp: `${bare}.webp`,
    master: src,
  };
}

export default function ProductGallery({ shots, alt, lang = 'fr' }: Props) {
  const list = shots.filter(Boolean);
  const [active, setActive] = useState(0);
  const [zoom, setZoom] = useState(false);
  const [lensOn, setLensOn] = useState(false);
  const [tracking, setTracking] = useState(false);
  const stageRef = useRef<HTMLButtonElement>(null);
  const imgWrapRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef(0);
  const posRef = useRef({ x: 50, y: 50 });
  const current = list[active] || list[0];
  const t = ui(lang);
  const v = current ? variants(current) : null;
  const zoomLabel = t.close;
  const openLabel = t.zoom;

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  useEffect(() => {
    if (!zoom) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setZoom(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [zoom]);

  if (!current || !v) return null;

  const applyPos = () => {
    rafRef.current = 0;
    const el = imgWrapRef.current;
    if (!el) return;
    el.style.setProperty('--zx', `${posRef.current.x}%`);
    el.style.setProperty('--zy', `${posRef.current.y}%`);
  };

  const finePointer = () =>
    typeof window !== 'undefined' && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  const onMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!finePointer()) return;
    const stage = stageRef.current;
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    posRef.current = {
      x: Math.min(100, Math.max(0, x)),
      y: Math.min(100, Math.max(0, y)),
    };
    if (!lensOn) setLensOn(true);
    if (!tracking) setTracking(true);
    if (!rafRef.current) rafRef.current = requestAnimationFrame(applyPos);
  };

  const onEnter = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!finePointer()) return;
    setLensOn(true);
    onMove(e);
  };

  const onLeave = () => {
    setTracking(false);
    setLensOn(false);
    posRef.current = { x: 50, y: 50 };
    applyPos();
  };

  return (
    <>
      <div className="pdp__gallery">
        <button
          ref={stageRef}
          type="button"
          className={`pdp__stage${lensOn ? ' is-lens' : ''}${tracking ? ' is-tracking' : ''}`}
          aria-label={openLabel}
          onMouseEnter={onEnter}
          onMouseMove={onMove}
          onMouseLeave={onLeave}
          onClick={() => setZoom(true)}
        >
          <div ref={imgWrapRef} className="pdp__stage-zoom">
            <picture>
              <source srcSet={v.avif} type="image/avif" />
              <source srcSet={v.webp} type="image/webp" />
              <img
                src={v.master}
                alt={alt}
                width={1600}
                height={1600}
                decoding="async"
                fetchPriority="high"
                draggable={false}
              />
            </picture>
          </div>
        </button>
        {list.length > 1 ? (
          <div className="pdp__thumbs" role="tablist" aria-label={lang === 'en' ? 'Views' : 'Vues'}>
            {list.map((src, i) => {
              const tv = variants(src);
              return (
                <button
                  key={src}
                  type="button"
                  role="tab"
                  aria-selected={i === active}
                  className={`pdp__thumb${i === active ? ' is-on' : ''}`}
                  onClick={() => setActive(i)}
                >
                  <picture>
                    <source srcSet={tv.avif} type="image/avif" />
                    <source srcSet={tv.webp} type="image/webp" />
                    <img src={tv.master} alt="" width={160} height={160} loading="lazy" decoding="async" />
                  </picture>
                </button>
              );
            })}
          </div>
        ) : null}
      </div>

      {zoom ? (
        <div className="pdp-zoom" role="dialog" aria-modal="true" aria-label={openLabel}>
          <button type="button" className="pdp-zoom__scrim" aria-label={zoomLabel} onClick={() => setZoom(false)} />
          <div className="pdp-zoom__frame">
            <picture>
              <source srcSet={v.avif} type="image/avif" />
              <source srcSet={v.webp} type="image/webp" />
              <img src={v.master} alt={alt} width={2000} height={2000} decoding="async" />
            </picture>
            <button type="button" className="pdp-zoom__close" onClick={() => setZoom(false)}>
              {zoomLabel}
            </button>
          </div>
        </div>
      ) : null}
    </>
  );
}
