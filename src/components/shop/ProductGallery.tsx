import { useEffect, useRef, useState } from 'react';
import { imageVariants } from '../../lib/catalog';
import { ui } from '../../i18n/copy';
import type { Lang } from '../../i18n/locale';

type Props = {
  shots: string[];
  alt: string;
  lang?: Lang;
};

/**
 * Stage = AVIF/WebP/JPG (léger, LCP).
 * Lens + modal zoom = master original (PNG/HQ) — scale 2.2 reste net.
 */
export default function ProductGallery({ shots, alt, lang = 'fr' }: Props) {
  const list = shots.filter(Boolean);
  const [active, setActive] = useState(0);
  const [zoom, setZoom] = useState(false);
  const [lensOn, setLensOn] = useState(false);
  const [tracking, setTracking] = useState(false);
  const [fullReady, setFullReady] = useState(false);
  const stageRef = useRef<HTMLButtonElement>(null);
  const imgWrapRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef(0);
  const posRef = useRef({ x: 50, y: 50 });
  const current = list[active] || list[0];
  const t = ui(lang);
  const v = current ? imageVariants(current) : null;
  const zoomLabel = t.close;
  const openLabel = t.zoom;
  const useFull = Boolean(v && (lensOn || zoom) && fullReady);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  /* Précharge le master HQ dès que la vue active change (zoom net). */
  useEffect(() => {
    if (!v?.master) {
      setFullReady(false);
      return;
    }
    setFullReady(false);
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => setFullReady(true);
    img.onerror = () => setFullReady(false);
    img.src = v.master;
  }, [v?.master]);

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
          className={`pdp__stage${lensOn ? ' is-lens' : ''}${tracking ? ' is-tracking' : ''}${useFull ? ' is-full-res' : ''}`}
          aria-label={openLabel}
          onMouseEnter={onEnter}
          onMouseMove={onMove}
          onMouseLeave={onLeave}
          onClick={() => setZoom(true)}
        >
          <div ref={imgWrapRef} className="pdp__stage-zoom">
            {useFull ? (
              <img
                src={v.master}
                alt={alt}
                width={2000}
                height={2000}
                decoding="async"
                draggable={false}
              />
            ) : (
              <picture>
                <source srcSet={v.avif} type="image/avif" />
                <source srcSet={v.webp} type="image/webp" />
                <img
                  src={v.display}
                  alt={alt}
                  width={1600}
                  height={1600}
                  decoding="async"
                  fetchPriority="high"
                  draggable={false}
                  onError={(e) => {
                    const img = e.currentTarget;
                    if (v.master && img.src !== v.master) img.src = v.master;
                  }}
                />
              </picture>
            )}
          </div>
        </button>
        {list.length > 1 ? (
          <div className="pdp__thumbs" role="tablist" aria-label={lang === 'en' ? 'Views' : 'Vues'}>
            {list.map((src, i) => {
              const tv = imageVariants(src);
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
                    <img
                      src={tv.display}
                      alt=""
                      width={160}
                      height={160}
                      loading="lazy"
                      decoding="async"
                      onError={(e) => {
                        const img = e.currentTarget;
                        if (tv.master && img.src !== tv.master) img.src = tv.master;
                      }}
                    />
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
            {/* Modal = toujours master original (qualité 100%). */}
            <img src={v.master} alt={alt} width={2400} height={2400} decoding="async" />
            <button type="button" className="pdp-zoom__close" onClick={() => setZoom(false)}>
              {zoomLabel}
            </button>
          </div>
        </div>
      ) : null}
    </>
  );
}
