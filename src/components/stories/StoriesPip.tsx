import { useCallback, useEffect, useRef, useState } from 'react';
import type { Lang } from '../../i18n/locale';
import data from './stories.json';
import './stories.css';

export type Story = {
  id: string;
  type: 'video' | 'image';
  src: string;
  poster: string;
  duration: number;
};

export const STORIES = data.items as Story[];

export const STORY_COPY = {
  fr: { brand: 'Hédonia Épicerie Fine', open: 'Voir les stories Hédonia', hide: 'Masquer les stories', close: 'Fermer', sound: 'Son', prev: 'Story précédente', next: 'Story suivante' },
  en: { brand: 'Hedonia Fine Grocery', open: 'Watch Hedonia stories', hide: 'Hide stories', close: 'Close', sound: 'Sound', prev: 'Previous story', next: 'Next story' },
  es: { brand: 'Hedonia Ultramarinos Finos', open: 'Ver las stories de Hedonia', hide: 'Ocultar stories', close: 'Cerrar', sound: 'Sonido', prev: 'Story anterior', next: 'Story siguiente' },
} as const;

type ViewerComponent = (typeof import('./StoryViewer'))['default'];
let viewer: ViewerComponent | null = null;
/** Pas de React.lazy : sa suspension retarde l'ouverture d'environ 300 ms même module chargé. */
const loadViewer = () => import('./StoryViewer').then((m) => (viewer = m.default));

const OFF_KEY = 'hd-stories-off';
const SEEN_KEY = 'hd-stories-seen';
const PAGES = /^\/(?:|maison|boutique|idees-cadeaux|collections\/[^/]+)\/?$/;

function readSeen(): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(SEEN_KEY) || '[]'));
  } catch {
    return new Set();
  }
}

export default function StoriesPip({ lang }: { lang: Lang }) {
  const t = STORY_COPY[lang];
  const [ready, setReady] = useState(false);
  const [shown, setShown] = useState(false);
  const [live, setLive] = useState(false);
  const [seen, setSeen] = useState<Set<string>>(() => new Set());
  const [open, setOpen] = useState<{ start: number } | null>(null);
  const faceRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const path = location.pathname.replace(/^\/(?:en|es)(?=\/|$)/, '') || '/';
    if (!STORIES.length || !PAGES.test(path) || sessionStorage.getItem(OFF_KEY)) return;
    setSeen(readSeen());
    setReady(true);
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    const idle = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 1200));
    idle(() => {
      void loadViewer();
      window.setTimeout(() => {
        setShown(true);
        if (!conn?.saveData && !matchMedia('(prefers-reduced-motion: reduce)').matches) setLive(true);
      }, 900);
    });
  }, []);

  const firstUnseen = STORIES.findIndex((s) => !seen.has(s.id));
  const allSeen = firstUnseen === -1;
  const preview = STORIES[allSeen ? 0 : firstUnseen];

  const onClose = useCallback((last: number) => {
    setOpen(null);
    setSeen((prev) => {
      const next = new Set(prev);
      STORIES.slice(0, last + 1).forEach((s) => next.add(s.id));
      try {
        localStorage.setItem(SEEN_KEY, JSON.stringify([...next]));
      } catch {}
      return next;
    });
    faceRef.current?.focus({ preventScroll: true });
  }, []);

  if (!ready) return null;
  const StoryViewer = viewer;

  return (
    <>
      <div className={`hd-pip${shown ? ' is-in' : ''}${allSeen ? ' is-seen' : ''}${open ? ' is-open' : ''}`}>
        <button
          ref={faceRef}
          type="button"
          className="hd-pip__face"
          aria-label={t.open}
          aria-haspopup="dialog"
          onPointerEnter={() => void loadViewer()}
          onFocus={() => void loadViewer()}
          onClick={() => {
            const start = allSeen ? 0 : firstUnseen;
            if (viewer) setOpen({ start });
            else void loadViewer().then(() => setOpen({ start }));
          }}
        >
          {live && preview.type === 'video' ? (
            <video
              key={preview.id}
              src={`${preview.src}#t=0.1`}
              poster={preview.poster}
              muted
              loop
              playsInline
              autoPlay
              preload="metadata"
              aria-hidden="true"
            />
          ) : (
            <img src={preview.poster} alt="" aria-hidden="true" decoding="async" />
          )}
        </button>
        <button
          type="button"
          className="hd-pip__x"
          aria-label={t.hide}
          onClick={() => {
            sessionStorage.setItem(OFF_KEY, '1');
            setReady(false);
          }}
        >
          <svg viewBox="0 0 12 12" aria-hidden="true">
            <path d="M2.5 2.5l7 7M9.5 2.5l-7 7" />
          </svg>
        </button>
      </div>
      {open && StoryViewer ? (
        <StoryViewer
          stories={STORIES}
          start={open.start}
          lang={lang}
          getOrigin={() => faceRef.current?.getBoundingClientRect() ?? null}
          onClose={onClose}
        />
      ) : null}
    </>
  );
}
