import { useEffect, useRef, useState } from 'react';
import { BRANDS, type Brand } from './personalization';

/** Exemples de logos posés sur leur papier, en surimpression sur la scène. */
export default function BrandShelf({ current, onPick }: { current: string | null; onPick: (b: Brand) => void }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('keydown', close);
    };
  }, [open]);
  return (
    <div className="box-studio__brands" ref={root}>
      {open ? (
        <ul className="box-studio__brands-pop" aria-label="Exemples">
          {BRANDS.map((b) => (
            <li key={b.id}>
              <button
                type="button"
                title={b.label}
                aria-label={b.label}
                aria-pressed={current === b.logo}
                className={current === b.logo ? 'is-on' : ''}
                style={{ background: b.paper }}
                onClick={() => {
                  onPick(b);
                  setOpen(false);
                }}
              >
                <img src={b.logo} alt="" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <button type="button" className={`box-studio__brands-btn${open ? ' is-on' : ''}`} aria-expanded={open} onClick={() => setOpen(!open)}>
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <rect x="2" y="2" width="5" height="5" />
          <rect x="9" y="2" width="5" height="5" />
          <rect x="2" y="9" width="5" height="5" />
          <rect x="9" y="9" width="5" height="5" />
        </svg>
        Exemples
      </button>
    </div>
  );
}
