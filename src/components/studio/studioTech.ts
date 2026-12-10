import { useEffect, useState } from 'react';
import { HEDONIA_LOGO_URL, loadImage, type Personalization } from './personalization';

/** Rempli (cm) ajouté au couvercle — identique aux faces 3D et au gabarit. */
export const COVER_TURN = 0.7;
/** Carton gris (cm). */
export const BOARD = 0.2;

export const fmtCm = (cm: number) => cm.toFixed(1).replace('.', ',');

/** Ratio largeur / hauteur du logo de couverture (logo client ou Hédonia). */
export function useLogoAspect(p: Personalization) {
  const url = p.cover.logoUrl ?? HEDONIA_LOGO_URL;
  const [aspect, setAspect] = useState<number | null>(null);
  useEffect(() => {
    let dead = false;
    loadImage(url)
      .then((img) => !dead && setAspect(img.width / img.height))
      .catch(() => !dead && setAspect(null));
    return () => {
      dead = true;
    };
  }, [url]);
  return aspect;
}

/** Rempli du couvercle télescope (cf. TelescopeBox). */
export const TELESCOPE_TURN = 0.6;

/** Taille réelle (cm) du logo posé sur le couvercle W×D — même calcul que `drawCover`. */
export function logoSizeCm(p: Personalization, W: number, D: number, aspect: number, turn = COVER_TURN) {
  const bw = (W + turn) * p.cover.logoScale;
  const bh = (D + turn) * p.cover.logoScale;
  const w = Math.min(bw, bh * aspect);
  return { w, h: w / aspect };
}

/* ------------------------------------------------------------------ */
/* Export                                                              */
/* ------------------------------------------------------------------ */

export function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function svgString(svg: SVGSVGElement) {
  return `<?xml version="1.0" encoding="UTF-8"?>\n${new XMLSerializer().serializeToString(svg)}`;
}

export async function svgToCanvas(svg: SVGSVGElement, pxW: number) {
  const vb = svg.viewBox.baseVal;
  const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgString(svg))}`;
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const i = new Image();
    i.onload = () => resolve(i);
    i.onerror = () => reject(new Error('svg raster'));
    i.src = url;
  });
  const c = document.createElement('canvas');
  c.width = pxW;
  c.height = Math.round((pxW * vb.height) / vb.width);
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(img, 0, 0, c.width, c.height);
  return c;
}

const toBlob = (c: HTMLCanvasElement, type: string, q?: number) =>
  new Promise<Blob>((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error('blob'))), type, q));

export const canvasPng = (c: HTMLCanvasElement) => toBlob(c, 'image/png');

/** PDF 1 page (A3 paysage par défaut) contenant le JPEG plein cadre. */
export async function canvasPdf(c: HTMLCanvasElement, pageW = 1190.55, pageH = 841.89) {
  const jpeg = new Uint8Array(await (await toBlob(c, 'image/jpeg', 0.93)).arrayBuffer());
  const enc = new TextEncoder();
  const parts: Uint8Array[] = [];
  const offsets: number[] = [];
  let len = 0;
  const push = (d: string | Uint8Array) => {
    const b = typeof d === 'string' ? enc.encode(d) : d;
    parts.push(b);
    len += b.length;
  };
  const obj = (n: number, body: string) => {
    offsets[n] = len;
    push(`${n} 0 obj\n${body}\nendobj\n`);
  };
  push('%PDF-1.4\n');
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  obj(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
  obj(3, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`);
  offsets[4] = len;
  push(
    `4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${c.width} /Height ${c.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`,
  );
  push(jpeg);
  push('\nendstream\nendobj\n');
  const content = `q ${pageW} 0 0 ${pageH} 0 0 cm /Im0 Do Q`;
  obj(5, `<< /Length ${content.length} >>\nstream\n${content}\nendstream`);
  const xref = len;
  const rows = [1, 2, 3, 4, 5].map((i) => `${String(offsets[i]).padStart(10, '0')} 00000 n \n`).join('');
  push(`xref\n0 6\n0000000000 65535 f \n${rows}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return new Blob(parts as BlobPart[], { type: 'application/pdf' });
}
