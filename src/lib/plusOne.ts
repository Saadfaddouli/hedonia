const EASE = 'cubic-bezier(0.16, 1, 0.3, 1)';

/** « +1 » qui monte du bouton vers le panier header, grossit puis se dissout en flou. */
export function plusOne(from: Element | null | undefined, count = 1) {
  if (!from) return;
  if (typeof document === 'undefined') return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const a = from.getBoundingClientRect();
  const x0 = a.left + a.width / 2;
  const y0 = a.top + a.height / 2;
  const cart = document.querySelector('.site-header__cart')?.getBoundingClientRect();
  const dx = cart ? cart.left + cart.width / 2 - x0 : 0;
  const dy = cart ? cart.top + cart.height / 2 - y0 : -Math.min(y0 - 36, 260);

  const el = document.createElement('span');
  el.className = 'plus-one';
  el.textContent = `+${count}`;
  el.setAttribute('aria-hidden', 'true');
  el.style.left = `${x0}px`;
  el.style.top = `${y0}px`;
  document.body.appendChild(el);

  const at = (k: number, s: number) =>
    `translate(-50%, -50%) translate(${dx * k}px, ${dy * k}px) scale(${s})`;

  el.animate(
    [
      { transform: at(0, 0.7), opacity: 0, filter: 'blur(6px)', offset: 0 },
      { transform: at(0.03, 1.1), opacity: 1, filter: 'blur(0)', offset: 0.1 },
      { transform: at(0.3, 1.8), opacity: 1, filter: 'blur(0)', offset: 0.4 },
      { transform: at(0.62, 2.6), opacity: 1, filter: 'blur(0.5px)', offset: 0.68 },
      { transform: at(0.88, 3.4), opacity: 0.8, filter: 'blur(2px)', offset: 0.88 },
      { transform: at(1, 4), opacity: 0, filter: 'blur(12px)', offset: 1 },
    ],
    { duration: 2400, easing: 'cubic-bezier(0.4, 0, 0.6, 1)', fill: 'forwards' },
  ).finished.then(
    () => el.remove(),
    () => el.remove(),
  );

  const icon = document.querySelector<HTMLElement>('.site-header__cart');
  icon?.animate(
    [{ transform: 'scale(1)' }, { transform: 'scale(1.18)' }, { transform: 'scale(1)' }],
    { duration: 600, delay: 2000, easing: EASE },
  );
}
