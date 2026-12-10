/**
 * Sheets catalogue optimisées (scripts/build-sheet-variants.mjs) — same-origin, AVIF/WebP.
 * Accepte un nom (`sheet-009`) ou n'importe quelle URL contenant `sheet-XXX`.
 */

export const SHEET_WIDTHS = [640, 960, 1300] as const;

/** Triptyque centre + stage : même `sizes` → même fichier, pas de 2e download au handoff. */
export const SHEET_SIZES_FULL = '(max-width: 900px) 100vh, 100vw';
export const SHEET_SIZES_SIDE = '(max-width: 900px) 70vh, 40vw';

export const HERO_SHEETS = ['sheet-013', 'sheet-009', 'sheet-023'] as const;

export type SheetImage = { src: string; avif: string; webp: string };

const srcset = (name: string, ext: 'avif' | 'webp') =>
  SHEET_WIDTHS.map((w) => `/sheets/${name}-${w}.${ext} ${w}w`).join(', ');

export function sheetName(input: string): string | null {
  return input.match(/sheet-\d{3}/)?.[0] ?? null;
}

export function sheetImage(input: string): SheetImage | null {
  const name = sheetName(input);
  if (!name) return null;
  return {
    src: `/sheets/${name}-960.webp`,
    avif: srcset(name, 'avif'),
    webp: srcset(name, 'webp'),
  };
}
