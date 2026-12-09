/** Ancre catalogue native (`#p-…` / `#fam-…`) — crochet URL, pas de scrollY inventé. */

let pinned = '';

export function catalogueAnchor(): string {
  if (typeof window === 'undefined') return '';
  const h = location.hash;
  if (/^#(p-|fam-)/.test(h)) pinned = h;
  return pinned || (/^#(p-|fam-)/.test(h) ? h : '');
}

/** Pose le crochet sur l’entrée History avant d’ouvrir une PDP (retour = `/#p-id`). */
export function pinProductAnchor(productId: string) {
  if (!productId || typeof window === 'undefined') return;
  pinned = `#p-${productId}`;
  const url = `${location.pathname}${location.search}${pinned}`;
  history.replaceState(history.state, '', url);
  document.documentElement.dataset.anchor = '';
}

export function clearCatalogueAnchor() {
  pinned = '';
  if (typeof window === 'undefined') return;
  delete document.documentElement.dataset.anchor;
  if (/^#(p-|fam-)/.test(location.hash)) {
    history.replaceState(history.state, '', `${location.pathname}${location.search}`);
  }
}
