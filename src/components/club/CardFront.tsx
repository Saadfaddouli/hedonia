import { useRef, type PointerEvent } from 'react';

export function CardFront({ eyebrow, name, sub }: { eyebrow: string; name?: string | null; sub?: string | null }) {
  return (
    <span className="club-card__face club-card__face--front">
      <span className="club-card__zellige" aria-hidden="true" />
      <span className="club-card__sheen" aria-hidden="true" />
      <span className="club-card__top">
        <img className="club-card__logo" src="/images/hedonia-lockup.svg" alt="Hédonia" width={168} height={51} />
        <span className="club-card__hello">{eyebrow}</span>
      </span>
      <span className="club-card__bottom">
        <span className="club-card__holder">
          <span className="club-card__name">{name || '\u00a0'}</span>
          {sub ? <span className="club-card__since">{sub}</span> : null}
        </span>
      </span>
    </span>
  );
}

export function useCardTilt<T extends HTMLElement>() {
  const ref = useRef<T>(null);

  function onPointerMove(e: PointerEvent<T>) {
    const el = ref.current;
    if (!el || e.pointerType === 'touch') return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    el.style.setProperty('--rx', `${(0.5 - y) * 12}deg`);
    el.style.setProperty('--ry', `${(x - 0.5) * 16}deg`);
    el.style.setProperty('--gx', `${x * 100}%`);
    el.style.setProperty('--gy', `${y * 100}%`);
    el.dataset.tilt = 'on';
  }

  function onPointerLeave() {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty('--rx', '0deg');
    el.style.setProperty('--ry', '0deg');
    delete el.dataset.tilt;
  }

  return { ref, onPointerMove, onPointerLeave };
}