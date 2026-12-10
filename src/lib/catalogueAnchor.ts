/** Ancre catalogue native (`#p-…` / `#fam-…` / `#brand-…`) — crochet URL, pas de scrollY inventé. */

let pinned = '';

const ANCHOR_RE = /^#(p-|fam-|brand-)/;

export function catalogueAnchor(): string {
  if (typeof window === 'undefined') return '';
  const h = location.hash;
  if (ANCHOR_RE.test(h)) pinned = h;
  return pinned || (ANCHOR_RE.test(h) ? h : '');
}

export function isBrandAnchor(hash = catalogueAnchor()): boolean {
  return /^#brand-/.test(hash);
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
  if (ANCHOR_RE.test(location.hash)) {
    history.replaceState(history.state, '', `${location.pathname}${location.search}`);
  }
}
