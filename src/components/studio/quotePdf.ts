import { ENTITY } from '../../lib/entity';
import { MIN_QTY, fmtMad, type Quote } from './pricing';
import { loadImage } from './personalization';
import { canvasPdf } from './studioTech';

export type QuoteDoc = {
  number: string;
  model: string;
  item: string;
  dims: string;
  renders: string[];
  q: Quote;
};

export const quoteNumber = () => {
  const d = new Date();
  const ymd = `${d.getFullYear() % 100}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  return `HED-P-${ymd}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
};

const W = 2480;
const H = 3508;
const M = 190;
const INK = '#1a1817';
const MUTED = '#8a8178';
const RULE = '#e4ddd3';
const SERIF = '"Cormorant Garamond", Georgia, serif';
const SANS = 'Jost, "Helvetica Neue", Arial, sans-serif';

/** Devis A4 portrait (PDF 1 page) : rendus 2×3, détail prix, conditions. */
export async function quotePdf(doc: QuoteDoc): Promise<Blob> {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, W, H);
  ctx.textBaseline = 'alphabetic';

  const text = (s: string, x: number, y: number, font: string, color = INK, align: CanvasTextAlign = 'left') => {
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.fillText(s, x, y);
  };
  const rule = (y: number) => {
    ctx.fillStyle = RULE;
    ctx.fillRect(M, y, W - 2 * M, 3);
  };

  const logo = await loadImage('/images/hedonia-lockup.svg').catch(() => null);
  if (logo) {
    const h = 150;
    ctx.drawImage(logo, M, M, (h * logo.naturalWidth) / logo.naturalHeight, h);
  } else text('HÉDONIA', M, M + 110, `500 110px ${SERIF}`);
  const today = new Date().toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' });
  text('Devis', W - M, M + 70, `500 92px ${SERIF}`, INK, 'right');
  text(`${doc.number} · ${today}`, W - M, M + 140, `400 40px ${SANS}`, MUTED, 'right');

  let y = M + 330;
  text(doc.model, M, y, `500 84px ${SERIF}`);
  text(`${doc.item} · ${doc.dims}`, M, y + 70, `400 42px ${SANS}`, MUTED);

  // Rendus 2 colonnes × 3 rangées
  y += 130;
  const gap = 36;
  const cw = (W - 2 * M - gap) / 2;
  const ch = cw * 0.5;
  const imgs = await Promise.all(doc.renders.slice(0, 6).map((u) => loadImage(u).catch(() => null)));
  imgs.forEach((im, i) => {
    const x = M + (i % 2) * (cw + gap);
    const yy = y + Math.floor(i / 2) * (ch + gap);
    ctx.fillStyle = '#f4ece1';
    ctx.fillRect(x, yy, cw, ch);
    if (!im) return;
    const s = Math.max(cw / im.naturalWidth, ch / im.naturalHeight);
    const sw = cw / s;
    const sh = ch / s;
    ctx.drawImage(im, (im.naturalWidth - sw) / 2, (im.naturalHeight - sh) / 2, sw, sh, x, yy, cw, ch);
  });
  y += 3 * ch + 2 * gap + 110;

  // Lignes de prix
  const row = (label: string, value: string, opts: { bold?: boolean; muted?: boolean; size?: number } = {}) => {
    const size = opts.size ?? 44;
    const w = opts.bold ? 500 : 400;
    text(label, M, y, `${w} ${size}px ${SANS}`, opts.muted ? MUTED : INK);
    text(value, W - M, y, `${w} ${size}px ${SANS}`, opts.muted ? MUTED : INK, 'right');
    y += size * 1.65;
  };
  const { q } = doc;
  row('Coffret garni', fmtMad(q.box));
  for (const it of q.items) row(it.label, fmtMad(it.mad), { muted: true, size: 38 });
  if (q.rate) row(`Remise série −${Math.round(q.rate * 100)} %`, `−${fmtMad(q.perBox - q.perBoxNet)}`, { muted: true, size: 38 });
  rule(y - 40);
  y += 20;
  row('Prix par coffret', fmtMad(q.unit), { bold: true });
  row(`Quantité`, `× ${q.qty}`);
  for (const it of q.setupList) row(`${it.label} (unique)`, fmtMad(it.mad));
  rule(y - 40);
  y += 40;
  row('Total TTC', fmtMad(q.total), { bold: true, size: 64 });

  y += 30;
  text(
    `Minimum ${MIN_QTY} coffrets · BAT sous 48 h · Fabrication 10 jours ouvrés après BAT · Acompte 50 % · Validité 30 jours`,
    M,
    y,
    `400 34px ${SANS}`,
    MUTED,
  );

  rule(H - M - 90);
  text(`${ENTITY.name} — ${ENTITY.street}, ${ENTITY.locality}`, M, H - M, `400 34px ${SANS}`, MUTED);
  text(`${ENTITY.phoneDisplay} · ${ENTITY.email}`, W - M, H - M, `400 34px ${SANS}`, MUTED, 'right');

  return canvasPdf(c, 595.28, 841.89);
}
