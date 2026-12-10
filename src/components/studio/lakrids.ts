/** Marque Lakrids by Bülow (packagings imposés) : logo réel découpé, teinté. */
export const LAKRIDS_SRC = '/images/brands/lakrids-by-bulow.webp';

let img: Promise<HTMLImageElement> | null = null;
function load() {
  img ??= new Promise((ok, ko) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = ko;
    i.src = LAKRIDS_SRC;
  });
  return img;
}

function canvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = Math.ceil(w);
  c.height = Math.ceil(h);
  return c;
}

/** Zones mesurées sur le webp 851×128 (px). */
const CUT = {
  lakrids: [0, 64, 420, 64],
  by: [427, 20, 52, 108],
  bulow: [479, 45, 372, 83],
  L: [0, 64, 44, 64],
  B: [479, 64, 63, 64],
} as const;

export type LakridsMarks = { full: HTMLCanvasElement; stack: HTMLCanvasElement; monogram: HTMLCanvasElement };

const cache = new Map<string, Promise<LakridsMarks>>();

/** `full` = logo complet (avec Danish Confectionery), `stack` = LAKRIDS / BY BÜLOW, `monogram` = LB cerclé. */
export function lakridsMarks(color = '#efeae2') {
  let hit = cache.get(color);
  if (hit) return hit;
  hit = load().then((i) => {
    const full = canvas(i.naturalWidth, i.naturalHeight);
    const g = full.getContext('2d')!;
    g.drawImage(i, 0, 0);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = color;
    g.fillRect(0, 0, full.width, full.height);

    const put = (dst: CanvasRenderingContext2D, k: keyof typeof CUT, x: number, y: number, s = 1) => {
      const [sx, sy, sw, sh] = CUT[k];
      dst.drawImage(full, sx, sy, sw, sh, x, y, sw * s, sh * s);
    };

    const stack = canvas(428, 64 + 16 + 83);
    const s = stack.getContext('2d')!;
    put(s, 'lakrids', 0, 0);
    put(s, 'by', 0, 80 - 25);
    put(s, 'bulow', 56, 80);

    const R = 120;
    const monogram = canvas(R * 2, R * 2);
    const m = monogram.getContext('2d')!;
    m.strokeStyle = color;
    m.lineWidth = 5;
    m.beginPath();
    m.arc(R, R, R - 6, 0, Math.PI * 2);
    m.stroke();
    put(m, 'L', R - 44 * 1.55, R - 32 * 1.55, 1.55);
    put(m, 'B', R - 14, R - 32 * 1.55, 1.55);
    return { full, stack, monogram };
  });
  cache.set(color, hit);
  return hit;
}
