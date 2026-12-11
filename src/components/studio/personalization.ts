/**
 * Personnalisation boîte-livre — état partagé 3D / vue 2D dépliée.
 * Les faces imprimées sont rendues en canvas 2D (mêmes pixels en 3D et en 2D).
 */

export type CoverMode = 'catalogue' | 'logo' | 'image';
export type FontId = 'cormorant' | 'jost' | 'playfair' | 'cinzel' | 'greatvibes' | 'amiri';
export type Align = 'center' | 'left';

export type Personalization = {
  /** false = rendu catalogue d'origine (aucune face custom). */
  on: boolean;
  paper: string;
  ink: string;
  interior: string;
  cover: {
    mode: CoverMode;
    logoUrl: string | null;
    imageUrl: string | null;
    /** Largeur logo en fraction de la largeur du couvercle. */
    logoScale: number;
    /** Logo client en dorure à chaud (monochrome couleur dorure). */
    foil: boolean;
    /** Titre de couverture optionnel (ex. « DIMA MAGHRIB »). */
    title: string;
    titleFont?: FontId;
    /** Motif catalogue appliqué en mode 'catalogue' (null = motif d'origine du modèle). */
    motif?: string | null;
  };
  spine: { text: string };
  inner: {
    /** Occasion choisie (`occasions.ts`) ; 'custom' = texte libre. */
    occasion: string;
    title: string;
    body: string;
    signature: string;
    font: FontId;
    color: string;
    align: Align;
    /** Échelle du texte intérieur (1 = défaut). */
    scale?: number;
    /** Logo Hédonia (ou logo client) en tête du texte intérieur. */
    logo: 'hedonia' | 'client' | 'none';
  };
  ribbon: { on: boolean; color: string; ink: string; text: string };
};

export const FONTS: Record<FontId, { label: string; css: string }> = {
  cormorant: { label: 'Cormorant', css: '"Cormorant Garamond", Georgia, serif' },
  playfair: { label: 'Playfair', css: '"Playfair Display", Georgia, serif' },
  cinzel: { label: 'Cinzel', css: 'Cinzel, "Trajan Pro", serif' },
  jost: { label: 'Jost', css: 'Jost, "Helvetica Neue", sans-serif' },
  greatvibes: { label: 'Great Vibes', css: '"Great Vibes", cursive' },
  amiri: { label: 'Amiri', css: 'Amiri, "Times New Roman", serif' },
};

export const GOOGLE_FONTS_HREF =
  'https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=Cinzel:wght@400;600&family=Cormorant+Garamond:ital,wght@0,400;0,600;1,400&family=Great+Vibes&family=Playfair+Display:ital,wght@0,400;0,600;1,400&display=swap';

/** Papiers mesurés sur les photos catalogue (public/160–170, 153, 19–22, 52–54). */
export const PAPERS: { id: string; label: string; paper: string; ink: string; interior: string }[] = [
  { id: 'sapin', label: 'Vert sapin', paper: '#1f7a4c', ink: '#c9a54e', interior: '#1a6a42' },
  { id: 'rouge', label: 'Rouge Hédonia', paper: '#c3242c', ink: '#d9b45f', interior: '#a11d24' },
  { id: 'roi', label: 'Bleu roi', paper: '#1f5fb0', ink: '#ffffff', interior: '#14191f' },
  { id: 'nuit', label: 'Nuit', paper: '#1b2233', ink: '#c9a54e', interior: '#16c0d6' },
  { id: 'noir', label: 'Noir', paper: '#1a1817', ink: '#c9a54e', interior: '#b12a2e' },
  { id: 'olive', label: 'Olive', paper: '#5b6a3c', ink: '#e8dcc0', interior: '#b8693a' },
  { id: 'cuivre', label: 'Cuivre', paper: '#b8693a', ink: '#e8dcc0', interior: '#5b6a3c' },
  { id: 'ivoire', label: 'Ivoire', paper: '#efe6d6', ink: '#8a6a32', interior: '#2a2420' },
];

/** Marques démo : logo + papier/dorure accordés à la charte. */
export const BRANDS: { id: string; label: string; logo: string; paper: string; ink: string; interior: string }[] = [
  { id: 'skoda', label: 'Škoda', logo: '/images/brands/skoda.png', paper: '#0f3a30', ink: '#77f9ae', interior: '#0a2a22' },
  { id: 'atlantique', label: 'Atlantique Club', logo: '/images/brands/atlantique-club.png', paper: '#1f86c5', ink: '#ffffff', interior: '#15183a' },
  { id: 'trois-golfs', label: 'Les Trois Golfs', logo: '/images/brands/les-trois-golfs.png', paper: '#0f1b33', ink: '#c8a45a', interior: '#1a2740' },
  { id: 'green-lotus', label: 'Green Lotus', logo: '/images/brands/green-lotus.svg', paper: '#1f4a30', ink: '#fbf3dc', interior: '#42432f' },
];
export type Brand = (typeof BRANDS)[number];

export function applyBrand(p: Personalization, b: Brand): Personalization {
  return {
    ...p,
    on: true,
    paper: b.paper,
    ink: b.ink,
    interior: b.interior,
    cover: { ...p.cover, mode: 'logo', logoUrl: b.logo, foil: false },
    inner: { ...p.inner, color: b.ink, logo: p.inner.logo === 'hedonia' ? 'client' : p.inner.logo },
  };
}

const MASKS = '/3d/textures/cc3';
const ARTS = '/3d/textures/art';

/** Motifs catalogue Hédonia. `tint` = masque recoloré papier → dorure. */
/** `focus` = object-position de la vignette carrée (logo décentré dans l’art). */
export const MOTIFS: { id: string; label: string; url: string | null; tint?: boolean; focus?: string }[] = [
  { id: 'origine', label: 'D’origine', url: null },
  { id: 'bandana', label: 'Bandana', url: `${MASKS}/cc-mask-lid.png`, tint: true },
  { id: 'bandana-logo', label: 'Bandana logo', url: `${MASKS}/cc-mask-lid-inner.png`, tint: true },
  { id: 'floral', label: 'Floral', url: `${ARTS}/floral-top.jpg`, focus: '58.5% 50%' },
  { id: 'paon', label: 'Paon', url: `${ARTS}/paon-top.jpg` },
  { id: 'plume', label: 'Plume', url: `${ARTS}/plume-top.jpg` },
];
export const isTintMotif = (url: string | null | undefined) => !!url && MOTIFS.some((m) => m.url === url && m.tint);

/** Masque gris (noir papier → blanc encre) recoloré. */
export function tintMaskCanvas(img: HTMLImageElement, paper: string, ink: string, max = 1024) {
  const c = document.createElement('canvas');
  const s = Math.min(1, max / img.width);
  c.width = Math.round(img.width * s);
  c.height = Math.round(img.height * s);
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0, c.width, c.height);
  const data = ctx.getImageData(0, 0, c.width, c.height);
  const hex = (h: string) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const [pr, pg, pb] = hex(paper);
  const [ir, ig, ib] = hex(ink);
  const d = data.data;
  for (let k = 0; k < d.length; k += 4) {
    const v = d[k] / 255;
    d[k] = pr + (ir - pr) * v;
    d[k + 1] = pg + (ig - pg) * v;
    d[k + 2] = pb + (ib - pb) * v;
    d[k + 3] = 255;
  }
  ctx.putImageData(data, 0, 0);
  return c;
}

/** Teintes de dorure (titre, logo dorure, texte intérieur). */
export const INKS: { id: string; label: string; color: string }[] = [
  { id: 'or', label: 'Or', color: '#c9a54e' },
  { id: 'argent', label: 'Argent', color: '#c8ccd0' },
  { id: 'cuivre', label: 'Cuivre', color: '#b87333' },
  { id: 'blanc', label: 'Blanc', color: '#ffffff' },
  { id: 'noir', label: 'Noir', color: '#1a1817' },
  { id: 'rouge', label: 'Rouge', color: '#c3242c' },
];

export const RIBBONS: { id: string; label: string; color: string; ink: string }[] = [
  { id: 'rouge', label: 'Satin rouge', color: '#c8202a', ink: '#1d5a35' },
  { id: 'or', label: 'Satin or', color: '#c9a54e', ink: '#6a4a1a' },
  { id: 'ivoire', label: 'Satin ivoire', color: '#eee4d2', ink: '#8a6a32' },
  { id: 'noir', label: 'Satin noir', color: '#1a1817', ink: '#c9a54e' },
];

/** Messages intérieurs — demandes typiques entreprises / fin d'année. */
export const MESSAGES: { id: string; label: string; title: string; body: string; signature: string; font: FontId }[] = [
  {
    id: 'voeux2027',
    label: 'Bonne année 2027',
    title: 'Bonne année 2027',
    body: 'Que cette nouvelle année vous apporte\nsuccès, sérénité et moments précieux.',
    signature: '',
    font: 'cormorant',
  },
  {
    id: 'merci',
    label: 'Merci pour cette année',
    title: 'Merci',
    body: 'Pour votre confiance et votre fidélité\ntout au long de cette belle année.',
    signature: '',
    font: 'playfair',
  },
  {
    id: 'meilleurs-voeux',
    label: 'Meilleurs vœux',
    title: 'Meilleurs vœux',
    body: 'Toute l’équipe vous souhaite\nde très belles fêtes de fin d’année.',
    signature: '',
    font: 'greatvibes',
  },
  {
    id: 'ar2027',
    label: 'سنة سعيدة 2027',
    title: 'سنة سعيدة 2027',
    body: 'كل عام وأنتم بخير',
    signature: '',
    font: 'amiri',
  },
  {
    id: 'mission',
    label: 'Notre mission',
    title: 'Notre mission :',
    body: 'Vous sélectionner les meilleurs produits\nà travers le monde pour faire de votre instant\nde dégustation un moment privilégié.',
    signature: '',
    font: 'cinzel',
  },
  {
    id: 'citation',
    label: 'Citation',
    title: '',
    body: '« Un éclat de douceur,\ncomme un trait de couleur\nsur le temps. »',
    signature: 'Hédonia',
    font: 'cormorant',
  },
];

export const IMAGE_PRESETS: { id: string; label: string; url: string }[] = [
  { id: 'hassan2', label: 'Mosquée Hassan II', url: '/studio/photos/casablanca.jpg' },
];

export const DEFAULT_PERSONALIZATION: Personalization = {
  on: false,
  paper: PAPERS[0].paper,
  ink: PAPERS[0].ink,
  interior: PAPERS[0].interior,
  cover: { mode: 'logo', logoUrl: null, imageUrl: null, logoScale: 0.42, foil: false, title: '' },
  spine: { text: 'Hédonia' },
  inner: {
    occasion: 'nouvel-an',
    title: MESSAGES[0].title,
    body: MESSAGES[0].body,
    signature: '',
    font: MESSAGES[0].font,
    color: PAPERS[0].ink,
    align: 'center',
    logo: 'hedonia',
  },
  ribbon: { on: true, color: RIBBONS[0].color, ink: RIBBONS[0].ink, text: 'Hédonia' },
};

export const HEDONIA_LOGO_URL = '/images/hedonia-lockup.svg';

/* ------------------------------------------------------------------ */
/* Images                                                              */
/* ------------------------------------------------------------------ */

const imgCache = new Map<string, Promise<HTMLImageElement>>();

export function loadImage(url: string): Promise<HTMLImageElement> {
  let p = imgCache.get(url);
  if (!p) {
    p = new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.decoding = 'async';
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error(`image ${url}`));
      img.src = url;
    });
    imgCache.set(url, p);
  }
  return p;
}

export type FaceImages = { logo: HTMLImageElement | null; image: HTMLImageElement | null; hedonia: HTMLImageElement | null; motif: HTMLImageElement | null };

export async function loadFaceImages(p: Personalization): Promise<FaceImages> {
  const safe = (u: string | null | undefined) => (u ? loadImage(u).catch(() => null) : Promise.resolve(null));
  const [logo, image, hedonia, motif] = await Promise.all([
    safe(p.cover.logoUrl),
    safe(p.cover.imageUrl),
    safe(HEDONIA_LOGO_URL),
    safe(p.cover.mode === 'catalogue' ? p.cover.motif : null),
  ]);
  if (typeof document !== 'undefined' && document.fonts) {
    const f = FONTS[p.inner.font].css.split(',')[0];
    const t = FONTS[p.cover.titleFont ?? 'cinzel'].css.split(',')[0];
    await Promise.all([document.fonts.load(`64px ${f}`), document.fonts.load(`600 64px ${t}`), document.fonts.load(`600 64px Cinzel`)]).catch(() => undefined);
  }
  return { logo, image, hedonia, motif };
}

/* ------------------------------------------------------------------ */
/* Rendu faces                                                         */
/* ------------------------------------------------------------------ */

/** px par cm pour les canvas de faces. */
export const PX_PER_CM = 48;

type Drawable = HTMLImageElement | HTMLCanvasElement;

function drawContain(ctx: CanvasRenderingContext2D, img: Drawable, cx: number, cy: number, maxW: number, maxH: number) {
  const r = Math.min(maxW / img.width, maxH / img.height);
  const w = img.width * r;
  const h = img.height * r;
  ctx.drawImage(img, cx - w / 2, cy - h / 2, w, h);
}

/** Logo monochrome (dorure / encre) : alpha du logo, couleur unie. */
function tinted(img: HTMLImageElement, color: string) {
  const c = document.createElement('canvas');
  const s = Math.min(1, 1600 / img.width);
  c.width = Math.round(img.width * s);
  c.height = Math.round(img.height * s);
  const ctx = c.getContext('2d')!;
  ctx.drawImage(img, 0, 0, c.width, c.height);
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, c.width, c.height);
  return c;
}

function drawCoverFit(ctx: CanvasRenderingContext2D, img: Drawable, w: number, h: number) {
  const r = Math.max(w / img.width, h / img.height);
  const sw = w / r;
  const sh = h / r;
  ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, 0, 0, w, h);
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxW: number) {
  const out: string[] = [];
  for (const para of text.split('\n')) {
    const words = para.split(/\s+/).filter(Boolean);
    let line = '';
    for (const word of words) {
      const next = line ? `${line} ${word}` : word;
      if (ctx.measureText(next).width > maxW && line) {
        out.push(line);
        line = word;
      } else line = next;
    }
    out.push(line);
  }
  return out;
}

/** Dessus du couvercle (w×h cm). */
export function drawCover(ctx: CanvasRenderingContext2D, w: number, h: number, p: Personalization, im: FaceImages) {
  ctx.fillStyle = p.paper;
  ctx.fillRect(0, 0, w, h);
  if (p.cover.mode === 'image' && im.image) {
    drawCoverFit(ctx, im.image, w, h);
  } else if (p.cover.mode === 'catalogue' && im.motif) {
    drawCoverFit(ctx, isTintMotif(p.cover.motif) ? tintMaskCanvas(im.motif, p.paper, p.ink) : im.motif, w, h);
  } else if (p.cover.mode === 'logo') {
    const logo = im.logo ? (p.cover.foil ? tinted(im.logo, p.ink) : im.logo) : im.hedonia ? tinted(im.hedonia, p.ink) : null;
    if (logo) drawContain(ctx, logo, w / 2, h / 2, w * p.cover.logoScale, h * p.cover.logoScale);
  }
  if (p.cover.title) {
    ctx.fillStyle = p.ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.font = `600 ${Math.round(h * 0.07)}px ${FONTS[p.cover.titleFont ?? 'cinzel'].css}`;
    ctx.fillText(p.cover.title, w / 2, h * 0.9);
  }
}

/** Corps du message intérieur en fraction de la hauteur de face. */
export const INNER_BODY = 0.034;

/** Intérieur du couvercle : logo + titre + message + signature. */
export function drawInner(ctx: CanvasRenderingContext2D, w: number, h: number, p: Personalization, im: FaceImages) {
  ctx.fillStyle = p.paper;
  ctx.fillRect(0, 0, w, h);
  const font = FONTS[p.inner.font].css;
  const left = p.inner.align === 'left';
  const x = left ? w * 0.14 : w / 2;
  ctx.textAlign = left ? 'left' : 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = p.inner.color;
  let y = h * 0.17;
  const logo =
    p.inner.logo === 'client' && im.logo
      ? p.cover.foil
        ? tinted(im.logo, p.inner.color)
        : im.logo
      : p.inner.logo === 'hedonia' && im.hedonia
        ? tinted(im.hedonia, p.inner.color)
        : null;
  if (logo) {
    const lh = h * 0.16;
    const lw = Math.min(w * 0.36, (logo.width / logo.height) * lh);
    const lx = left ? x + lw / 2 : x;
    drawContain(ctx, logo, lx, y + lh / 2, lw, lh);
    y += lh + h * 0.11;
  } else y = h * 0.32;
  const k = p.inner.scale ?? 1;
  if (p.inner.title) {
    const size = Math.round(h * k * (p.inner.font === 'greatvibes' ? 0.1 : 0.075));
    ctx.font = `${p.inner.font === 'jost' ? 400 : 600} ${size}px ${font}`;
    ctx.fillText(p.inner.title, x, y);
    y += size * 0.9;
  }
  const size = Math.round(h * k * INNER_BODY);
  ctx.font = `${p.inner.font === 'greatvibes' ? 400 : 'italic 400'} ${p.inner.font === 'greatvibes' ? size * 1.3 : size}px ${p.inner.font === 'greatvibes' ? FONTS.cormorant.css : font}`;
  const lines = wrapLines(ctx, p.inner.body, w * 0.8);
  for (const line of lines) {
    y += size * 1.45;
    ctx.fillText(line, x, y);
  }
  if (p.inner.signature) {
    y += size * 2;
    ctx.font = `400 ${Math.round(size * 0.85)}px ${FONTS.jost.css}`;
    ctx.fillText(p.inner.signature, left ? x : w * 0.72, y);
  }
}

/** Dos (charnière) : texte vertical lisible depuis le côté. */
export function drawSpine(ctx: CanvasRenderingContext2D, w: number, h: number, p: Personalization) {
  ctx.fillStyle = p.paper;
  ctx.fillRect(0, 0, w, h);
  if (!p.spine.text) return;
  ctx.fillStyle = p.ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `600 ${Math.round(h * 0.42)}px ${FONTS.cinzel.css}`;
  ctx.fillText(p.spine.text, w / 2, h / 2);
}

/** Bande de ruban satin (motif texte répété). */
export function drawRibbon(ctx: CanvasRenderingContext2D, w: number, h: number, p: Personalization) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, p.ribbon.color);
  g.addColorStop(0.5, shade(p.ribbon.color, 0.18));
  g.addColorStop(1, p.ribbon.color);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  if (!p.ribbon.text) return;
  ctx.fillStyle = p.ribbon.ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `600 ${Math.round(h * 0.42)}px ${FONTS.cinzel.css}`;
  const step = h * 5;
  for (let x = step / 2; x < w; x += step) {
    ctx.fillText(p.ribbon.text, x, h / 2);
    ctx.fillText('✶', x + step / 2, h / 2);
  }
}

function shade(hex: string, amt: number) {
  const n = parseInt(hex.slice(1), 16);
  const f = (c: number) => Math.min(255, Math.round(c + (255 - c) * amt));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}

export type FaceId = 'cover' | 'inner' | 'spine' | 'ribbon';

/** Canvas d'une face aux dimensions cm données. */
export function renderFace(face: FaceId, wCm: number, hCm: number, p: Personalization, im: FaceImages, pxPerCm = PX_PER_CM) {
  const c = document.createElement('canvas');
  c.width = Math.max(8, Math.round(wCm * pxPerCm));
  c.height = Math.max(8, Math.round(hCm * pxPerCm));
  const ctx = c.getContext('2d')!;
  if (face === 'cover') drawCover(ctx, c.width, c.height, p, im);
  else if (face === 'inner') drawInner(ctx, c.width, c.height, p, im);
  else if (face === 'spine') drawSpine(ctx, c.width, c.height, p);
  else drawRibbon(ctx, c.width, c.height, p);
  return c;
}
