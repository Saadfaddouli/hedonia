/** CDN public Supabase (bucket hedonia-media) — images hors git. */

export const HEDONIA_MEDIA_BUCKET = 'hedonia-media';

function siteBase() {
  try {
    return (import.meta.env.PUBLIC_SUPABASE_URL || import.meta.env.VITE_SUPABASE_URL || '').replace(
      /\/$/,
      '',
    );
  } catch {
    return '';
  }
}

/** Chemin storage pour un asset catalogue local. */
export function storagePathFromLocal(src: string): string | null {
  const clean = src.replace(/^\//, '');
  if (clean.startsWith('catalogue/products/')) return clean.replace(/^catalogue\//, '');
  if (clean.startsWith('catalogue/pages/')) return clean.replace(/^catalogue\//, '');
  if (clean.startsWith('catalogue/sheets/')) return clean.replace(/^catalogue\//, '');
  if (clean.startsWith('images/maison/')) return clean;
  return null;
}

/**
 * URL affichage / SEO.
 * `/catalogue/products/X.jpg` → `https://…/storage/v1/object/public/hedonia-media/products/X.jpg`
 * Fallback local si pas d’URL Supabase (dev sans .env).
 */
export function mediaUrl(src: string | null | undefined): string {
  if (!src) return '';
  if (/^https?:\/\//i.test(src)) return src;
  const base = siteBase();
  const path = storagePathFromLocal(src);
  if (base && path) {
    return `${base}/storage/v1/object/public/${HEDONIA_MEDIA_BUCKET}/${path}`;
  }
  return src.startsWith('/') ? src : `/${src}`;
}

export function mediaUrls(list: Array<string | null | undefined>): string[] {
  return list.map((s) => mediaUrl(s)).filter(Boolean);
}
