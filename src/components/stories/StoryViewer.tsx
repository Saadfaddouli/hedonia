import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { Lang } from '../../i18n/locale';
import { STORY_COPY, type Story } from './StoriesPip';
import { STORY_CTAS } from './storyCtas';

type Props = {
  stories: Story[];
  start: number;
  lang: Lang;
  getOrigin: () => DOMRect | null;
  onClose: (last: number) => void;
};

const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
const HOLD_MS = 200;

/** Scène et vignette sont toutes deux en 9:16 : une échelle uniforme suffit, pas de déformation. */
function pipFrame(stage: DOMRect, o: DOMRect): Keyframe {
  const s = o.width / stage.width;
  return {
    transformOrigin: '0 0',
    transform: `translate(${o.left - stage.left}px, ${o.top - stage.top}px) scale(${s})`,
    borderRadius: `${12 / s}px`,
  };
}

export default function StoryViewer({ stories, start, lang, getOrigin, onClose }: Props) {
  const t = STORY_COPY[lang];
  const [i, setI] = useState(start);
  const [paused, setPaused] = useState(false);
  const [holding, setHolding] = useState(false);
  const [muted, setMuted] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const bars = useRef<(HTMLElement | null)[]>([]);
  const videos = useRef(new Map<string, HTMLVideoElement>());
  const elapsed = useRef(0);
  const closing = useRef(false);
  const iRef = useRef(i);
  iRef.current = i;
  const reduced = typeof window !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

  const story = stories[i];
  const cta = STORY_CTAS[story.id];

  const close = useCallback(
    (mode: 'pip' | 'down' = 'pip', fromHistory = false) => {
      if (closing.current) return;
      closing.current = true;
      videos.current.forEach((v) => v.pause());
      const stage = stageRef.current;
      const root = rootRef.current;
      const done = () => {
        if (!fromHistory && history.state?.hdStories) history.back();
        onClose(iRef.current);
      };
      if (!stage || !root || reduced) return done();
      const origin = getOrigin();
      root
        .querySelectorAll('.hd-sv__bg, .hd-sv__peek, .hd-sv__top, .hd-sv__cta')
        .forEach((el) => el.animate([{ opacity: getComputedStyle(el).opacity }, { opacity: 0 }], { duration: 300, easing: EASE, fill: 'forwards' }));
      if (mode === 'pip' && origin) {
        stage.style.transform = '';
        const r = stage.getBoundingClientRect();
        const radius = getComputedStyle(stage).borderRadius;
        stage
          .animate([{ transformOrigin: '0 0', transform: 'none', borderRadius: radius }, pipFrame(r, origin)], {
            duration: 420,
            easing: EASE,
            fill: 'forwards',
          })
          .finished.then(done, done);
      } else {
        stage
          .animate([{ transform: stage.style.transform || 'none', opacity: 1 }, { transform: 'translateY(60%) scale(0.86)', opacity: 0 }], {
            duration: 300,
            easing: EASE,
            fill: 'forwards',
          })
          .finished.then(done, done);
      }
    },
    [getOrigin, onClose, reduced],
  );

  const go = useCallback(
    (dir: 1 | -1) => {
      const n = iRef.current + dir;
      if (n >= stories.length) return close();
      if (n < 0) {
        const v = videos.current.get(stories[0].id);
        if (v) v.currentTime = 0;
        elapsed.current = 0;
        return;
      }
      iRef.current = n;
      setI(n);
    },
    [close, stories],
  );

  useLayoutEffect(() => {
    const stage = stageRef.current;
    const origin = getOrigin();
    if (!stage || reduced) return;
    rootRef.current?.querySelector('.hd-sv__bg')?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 420, easing: EASE });
    rootRef.current
      ?.querySelectorAll('.hd-sv__peek, .hd-sv__top, .hd-sv__cta')
      .forEach((el) => el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 360, delay: 280, easing: EASE, fill: 'backwards' }));
    if (origin) {
      const radius = getComputedStyle(stage).borderRadius;
      stage.animate([pipFrame(stage.getBoundingClientRect(), origin), { transformOrigin: '0 0', transform: 'none', borderRadius: radius }], {
        duration: 560,
        easing: EASE,
      });
    }
  }, []);

  useEffect(() => {
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = 'hidden';
    history.pushState({ hdStories: true }, '');
    const onPop = () => close('pip', true);
    window.addEventListener('popstate', onPop);
    stories.forEach((s) => {
      const img = new Image();
      img.decoding = 'async';
      img.src = s.poster;
    });
    return () => {
      html.style.overflow = prev;
      window.removeEventListener('popstate', onPop);
    };
  }, []);

  useEffect(() => {
    elapsed.current = 0;
    bars.current.forEach((b, k) => {
      if (b) b.style.transform = `scaleX(${k < i ? 1 : 0})`;
    });
    videos.current.forEach((v, id) => {
      if (id !== story.id) {
        v.pause();
        v.currentTime = 0;
      }
    });
    const v = videos.current.get(story.id);
    if (!v) return;
    v.currentTime = 0;
    v.muted = muted;
    v.play().catch(() => {
      v.muted = true;
      setMuted(true);
      v.play().catch(() => {});
    });
  }, [i]);

  useEffect(() => {
    const v = videos.current.get(story.id);
    if (!v || closing.current) return;
    if (paused || holding) v.pause();
    else v.play().catch(() => {});
  }, [paused, holding]);

  useEffect(() => {
    videos.current.forEach((v) => (v.muted = muted));
  }, [muted]);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = now - last;
      last = now;
      let p = 0;
      if (story.type === 'video') {
        const v = videos.current.get(story.id);
        if (v && v.duration) p = v.currentTime / v.duration;
      } else {
        if (!paused && !holding && !closing.current) elapsed.current += dt;
        p = elapsed.current / (story.duration * 1000);
      }
      const bar = bars.current[i];
      if (bar) bar.style.transform = `scaleX(${Math.min(p, 1)})`;
      if (story.type === 'image' && p >= 1) return go(1);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [i, paused, holding, go, story]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowRight') go(1);
      else if (e.key === 'ArrowLeft') go(-1);
      else if (e.key === ' ') {
        e.preventDefault();
        setPaused((p) => !p);
      } else if (e.key === 'm' || e.key === 'M') setMuted((m) => !m);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [close, go]);

  const g = useRef({ x: 0, y: 0, dx: 0, dy: 0, axis: '' as '' | 'x' | 'y', timer: 0, held: false, on: false });

  const onPointerDown = (e: React.PointerEvent) => {
    if ((e.target as Element).closest('button, a')) return;
    const s = g.current;
    Object.assign(s, { x: e.clientX, y: e.clientY, dx: 0, dy: 0, axis: '', held: false, on: true });
    try {
      (e.currentTarget as Element).setPointerCapture(e.pointerId);
    } catch {}
    s.timer = window.setTimeout(() => {
      s.held = true;
      setHolding(true);
    }, HOLD_MS);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const s = g.current;
    if (!s.on) return;
    s.dx = e.clientX - s.x;
    s.dy = e.clientY - s.y;
    if (!s.axis && Math.hypot(s.dx, s.dy) > 10) {
      s.axis = Math.abs(s.dy) > Math.abs(s.dx) ? 'y' : 'x';
      window.clearTimeout(s.timer);
    }
    if (s.axis === 'y' && s.dy > 0 && stageRef.current && rootRef.current) {
      stageRef.current.style.transform = `translateY(${s.dy}px) scale(${Math.max(0.82, 1 - s.dy / 1400)})`;
      rootRef.current.style.setProperty('--fade', String(Math.max(0, 1 - s.dy / 420)));
    }
  };

  const onPointerUp = (e: React.PointerEvent) => {
    const s = g.current;
    if (!s.on) return;
    s.on = false;
    window.clearTimeout(s.timer);
    if (s.held) setHolding(false);
    const stage = stageRef.current;
    if (s.axis === 'y') {
      if (s.dy > 110) return close('down');
      if (stage) {
        stage.animate([{ transform: stage.style.transform }, { transform: 'none' }], { duration: 260, easing: EASE });
        stage.style.transform = '';
      }
      rootRef.current?.style.setProperty('--fade', '1');
      return;
    }
    if (s.axis === 'x') {
      if (Math.abs(s.dx) > 50) go(s.dx < 0 ? 1 : -1);
      return;
    }
    if (s.held || e.type === 'pointercancel') return;
    const r = (e.currentTarget as Element).getBoundingClientRect();
    go(e.clientX - r.left < r.width * 0.3 ? -1 : 1);
  };

  const windowed = [i - 1, i, i + 1, i + 2].filter((k) => k >= 0 && k < stories.length);
  const peekPrev = stories[i - 1];
  const peekNext = stories[i + 1];

  return createPortal(
    <div
      ref={rootRef}
      className={`hd-sv${holding ? ' is-hold' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label={t.open}
    >
      <div className="hd-sv__bg" onClick={() => close()} />
      {peekPrev ? (
        <button type="button" className="hd-sv__peek hd-sv__peek--prev" aria-label={t.prev} onClick={() => go(-1)}>
          <img src={peekPrev.poster} alt="" />
        </button>
      ) : null}
      {peekNext ? (
        <button type="button" className="hd-sv__peek hd-sv__peek--next" aria-label={t.next} onClick={() => go(1)}>
          <img src={peekNext.poster} alt="" />
        </button>
      ) : null}
      <div
        ref={stageRef}
        className="hd-sv__stage"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onContextMenu={(e) => e.preventDefault()}
      >
        {windowed.map((k) => {
          const s = stories[k];
          const on = k === i;
          return s.type === 'video' ? (
            <video
              key={s.id}
              ref={(el) => {
                if (el) videos.current.set(s.id, el);
                else videos.current.delete(s.id);
              }}
              className={`hd-sv__media${on ? ' is-on' : ''}`}
              src={s.src}
              poster={s.poster}
              playsInline
              preload={k === i || k === i + 1 ? 'auto' : 'metadata'}
              onEnded={on ? () => go(1) : undefined}
            />
          ) : (
            <img key={s.id} className={`hd-sv__media${on ? ' is-on' : ''}`} src={s.src} alt="" decoding="async" />
          );
        })}

        {cta ? (
          <a key={story.id} className="hd-sv__cta" href={cta.href(lang)}>
            {cta.image ? <img src={cta.image} alt="" width="34" height="42" /> : null}
            <span>{cta.label[lang]}</span>
            <svg viewBox="0 0 12 12" aria-hidden="true">
              <path d="M3.5 8.5l5-5M4.5 3.5h4v4" />
            </svg>
          </a>
        ) : null}

        <div className="hd-sv__top">
          <div className="hd-sv__bars">
            {stories.map((s, k) => (
              <span key={s.id} className="hd-sv__bar">
                <i
                  ref={(el) => {
                    bars.current[k] = el;
                  }}
                />
              </span>
            ))}
          </div>
          <div className="hd-sv__head">
            <img className="hd-sv__avatar" src="/images/apple-touch-icon.png" alt="" width="28" height="28" />
            <span className="hd-sv__name">{t.brand}</span>
            {story.type === 'video' ? (
              <button
                type="button"
                className="hd-sv__btn"
                aria-label={t.sound}
                aria-pressed={!muted}
                onClick={() => setMuted((m) => !m)}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />
                  {muted ? <path d="M16 9.5l5 5M21 9.5l-5 5" /> : <path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" />}
                </svg>
              </button>
            ) : null}
            <button type="button" className="hd-sv__btn" aria-label={t.close} onClick={() => close()}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
