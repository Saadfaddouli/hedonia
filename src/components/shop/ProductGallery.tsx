import { useEffect, useRef, useState } from 'react';
import { imageVariants } from '../../lib/catalog';
import { ui } from '../../i18n/copy';
import type { Lang } from '../../i18n/locale';

type Props = {
  shots: string[];
  alt: string;
  lang?: Lang;
};

function lensAllowed() {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(hover: hover) and (pointer: fine)').matches &&
    window.matchMedia('(min-width: 901px)').matches
  );
}

/**
 * Stage = AVIF/WebP/JPG (léger, LCP).
 * Desktop = lens hover + clic modal. Mobile = image neutre + loupe opt-in.
 */
export default function ProductGallery({ shots, alt, lang = 'fr' }: Props) {
  const list = shots.filter(Boolean);
  const [active, setActive] = useState(0);
  const [zoom, setZoom] = useState(false);
  const [lensOn, setLensOn] = useState(false);
  const [tracking, setTracking] = useState(false);
  const [fullReady, setFullReady] = useState(false);
  const [fullSrc, setFullSrc] = useState<string | null>(null);
  const [desktopLens, setDesktopLens] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const imgWrapRef = useRef<HTMLDivElement>(null);
  const slidesRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef(0);
  const posRef = useRef({ x: 50, y: 50 });
  const current = list[active] || list[0];
  const t = ui(lang);
  const v = current ? imageVariants(current) : null;
  const zoomLabel = t.close;
  const openLabel = t.zoom;
  const useFull = Boolean(v && (lensOn || zoom) && fullReady && fullSrc && desktopLens);

  useEffect(() => {
    const sync = () => {
      const ok = lensAllowed();
      setDesktopLens(ok);
      if (!ok) {
        setTracking(false);
        setLensOn(false);
        posRef.current = { x: 50, y: 50 };
        const el = imgWrapRef.current;
        if (el) {
          el.style.setProperty('--zx', '50%');
          el.style.setProperty('--zy', '50%');
        }
      }
    };
    sync();
    const mqHover = window.matchMedia('(hover: hover) and (pointer: fine)');
    const mqWide = window.matchMedia('(min-width: 901px)');
    mqHover.addEventListener('change', sync);
    mqWide.addEventListener('change', sync);
    return () => {
      mqHover.removeEventListener('change', sync);
      mqWide.removeEventListener('change', sync);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  /* Précharge la variante zoom (fallback master) dès que la vue active change. */
  useEffect(() => {
    setFullReady(false);
    setFullSrc(null);
    if (!desktopLens || !v?.master) return;
    let alive = true;
    const load = (src: string, next?: string) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        if (!alive) return;
        setFullSrc(src);
        setFullReady(true);
      };
      img.onerror = () => {
        if (alive && next) load(next);
      };
      img.src = src;
    };
    load(v.zoom, v.master);
    return () => {
      alive = false;
    };
  }, [v?.zoom, v?.master, desktopLens]);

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

  const onMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!desktopLens) return;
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

  const onEnter = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!desktopLens) return;
    setLensOn(true);
    onMove(e);
  };

  const onLeave = () => {
    if (!desktopLens) return;
    setTracking(false);
    setLensOn(false);
    posRef.current = { x: 50, y: 50 };
    applyPos();
  };

  const openZoom = () => setZoom(true);

  const onSlides = (e: React.UIEvent<HTMLDivElement>) => {
    const el = e.currentTarget;
    if (!el.clientWidth) return;
    const i = Math.round(el.scrollLeft / el.clientWidth);
    if (i !== active && i >= 0 && i < list.length) setActive(i);
  };

  return (
    <>
      <div className="pdp__gallery">
        <div className="pdp__stage-wrap">
          {desktopLens ? (
            <div
              ref={stageRef}
              className={`pdp__stage${lensOn ? ' is-lens' : ''}${tracking ? ' is-tracking' : ''}${useFull ? ' is-full-res' : ''}`}
              role="img"
              aria-label={alt}
              onMouseEnter={onEnter}
              onMouseMove={onMove}
              onMouseLeave={onLeave}
            >
              <div ref={imgWrapRef} className="pdp__stage-zoom">
                {useFull ? (
                  <img
                    src={fullSrc ?? v.master}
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
            </div>
          ) : (
            <div ref={slidesRef} className="pdp__slides" role="group" aria-label={alt} onScroll={onSlides}>
              {list.map((src, i) => {
                const sv = imageVariants(src);
                return (
                  <div className="pdp__slide" key={src}>
                    <picture>
                      <source srcSet={sv.avif} type="image/avif" />
                      <source srcSet={sv.webp} type="image/webp" />
                      <img
                        src={sv.display}
                        alt={i === 0 ? alt : ''}
                        width={1600}
                        height={1600}
                        decoding="async"
                        loading={i === 0 ? 'eager' : 'lazy'}
                        fetchPriority={i === 0 ? 'high' : 'auto'}
                        draggable={false}
                        onError={(e) => {
                          const img = e.currentTarget;
                          if (sv.master && img.src !== sv.master) img.src = sv.master;
                        }}
                      />
                    </picture>
                  </div>
                );
              })}
            </div>
          )}
          {!desktopLens ? (
            <button type="button" className="pdp__zoom-chip" aria-label={openLabel} title={openLabel} onClick={openZoom}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="10.5" cy="10.5" r="6.25" />
                <path d="M15.2 15.2 20.5 20.5M10.5 7.75v5.5M7.75 10.5h5.5" />
              </svg>
            </button>
          ) : null}
        </div>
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
                  onClick={() => {
                    setActive(i);
                    const track = slidesRef.current;
                    if (track) track.scrollTo({ left: i * track.clientWidth, behavior: 'smooth' });
                  }}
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
