import { useEffect, useRef, useState, type MutableRefObject, type ReactNode } from 'react';
import { useThree } from '@react-three/fiber';
import BoxDieline2D from './BoxDieline2D';
import { isTelescope, type BookDesign, type StudioDesign, type TelescopeDesign } from './boxDesigns';
import { FONTS, HEDONIA_LOGO_URL, MOTIFS, loadFaceImages, renderFace, type Personalization } from './personalization';
import {
  BOARD,
  COVER_TURN,
  TELESCOPE_TURN,
  canvasPdf,
  canvasPng,
  download,
  fmtCm,
  logoSizeCm,
  svgString,
  svgToCanvas,
  useLogoAspect,
} from './studioTech';

const turnOf = (d: StudioDesign) => (isTelescope(d) ? TELESCOPE_TURN : COVER_TURN);

export type Snap = (dpr?: number) => Promise<string>;

const frames = (n: number) =>
  new Promise<void>((resolve) => {
    const tick = (k: number) => (k <= 0 ? resolve() : requestAnimationFrame(() => tick(k - 1)));
    tick(n);
  });

/** Dans le <Canvas> : expose une capture HQ (dpr relevé le temps d'une image). */
export function SnapBridge({ api }: { api: MutableRefObject<Snap | null> }) {
  const get = useThree((s) => s.get);
  useEffect(() => {
    api.current = async (dpr = 3) => {
      const s = get();
      const prev = s.viewport.dpr;
      const { width, height, top, left } = s.size;
      s.setDpr(dpr);
      s.setSize(width, height, top, left);
      await frames(4);
      const url = get().gl.domElement.toDataURL('image/jpeg', 0.94);
      s.setDpr(prev);
      get().setSize(width, height, top, left);
      return url;
    };
    return () => {
      api.current = null;
    };
  }, [api, get]);
  return null;
}

/* ------------------------------------------------------------------ */
/* Feuille A3 (unités mm)                                              */
/* ------------------------------------------------------------------ */

const SW = 420;
const SH = 297;
const F = 'Arial, Helvetica, sans-serif';
const INK = '#141414';
const DIM = '#333333';
const ACC = '#b31f24';
const SCALES = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10];
const pickScale = (cm: number, mm: number) => SCALES.find((s) => (cm * 10) / s <= mm) ?? 10;
const FS = 2.6;

function Arrow({ x, y, dx, dy }: { x: number; y: number; dx: number; dy: number }) {
  const a = 2.2;
  const b = 0.75;
  const px = -dy;
  const py = dx;
  return <polygon points={`${x},${y} ${x + dx * a + px * b},${y + dy * a + py * b} ${x + dx * a - px * b},${y + dy * a - py * b}`} fill={DIM} />;
}

/** Cote horizontale <——> à la hauteur y, lignes d'attache depuis `from`. */
function DimH({ x1, x2, y, from, label, below }: { x1: number; x2: number; y: number; from?: number; label: string; below?: boolean }) {
  const ext = (x: number) =>
    from === undefined ? null : <line x1={x} y1={from} x2={x} y2={y + (y > from ? 1.2 : -1.2)} stroke={DIM} strokeWidth={0.15} />;
  return (
    <g>
      {ext(x1)}
      {ext(x2)}
      <line x1={x1} y1={y} x2={x2} y2={y} stroke={DIM} strokeWidth={0.18} />
      <Arrow x={x1} y={y} dx={1} dy={0} />
      <Arrow x={x2} y={y} dx={-1} dy={0} />
      <text x={(x1 + x2) / 2} y={below ? y + FS + 0.8 : y - 0.9} textAnchor="middle" fontSize={FS} fontFamily={F} fill={INK}>
        {label}
      </text>
    </g>
  );
}

function DimV({ y1, y2, x, from, label, right }: { y1: number; y2: number; x: number; from?: number; label: string; right?: boolean }) {
  const ext = (y: number) =>
    from === undefined ? null : <line x1={from} y1={y} x2={x + (x > from ? 1.2 : -1.2)} y2={y} stroke={DIM} strokeWidth={0.15} />;
  const tx = right ? x + 1.1 + FS * 0.75 : x - 1.1;
  const ty = (y1 + y2) / 2;
  return (
    <g>
      {ext(y1)}
      {ext(y2)}
      <line x1={x} y1={y1} x2={x} y2={y2} stroke={DIM} strokeWidth={0.18} />
      <Arrow x={x} y={y1} dx={0} dy={1} />
      <Arrow x={x} y={y2} dx={0} dy={-1} />
      <text x={tx} y={ty} transform={`rotate(-90 ${tx} ${ty})`} textAnchor="middle" fontSize={FS} fontFamily={F} fill={INK}>
        {label}
      </text>
    </g>
  );
}

function Title({ x, y, children }: { x: number; y: number; children: ReactNode }) {
  return (
    <text x={x} y={y} fontSize={2.9} fontFamily={F} fontWeight={700} letterSpacing={0.35} fill={INK}>
      {children}
    </text>
  );
}

type Assets = { cover: string | null; logo: string | null };

function useSheetAssets(design: StudioDesign, p: Personalization): Assets | null {
  const [assets, setAssets] = useState<Assets | null>(null);
  useEffect(() => {
    let dead = false;
    (async () => {
      const [W, D] = design.cm;
      const t = turnOf(design);
      const im = await loadFaceImages(p);
      const cover = p.on && (p.cover.mode !== 'catalogue' || p.cover.motif) ? renderFace('cover', W + t, D + t, p, im, 40).toDataURL('image/jpeg', 0.9) : null;
      const svg = await fetch(HEDONIA_LOGO_URL).then((r) => (r.ok ? r.text() : null)).catch(() => null);
      const logo = svg ? `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(svg)))}` : null;
      if (!dead) setAssets({ cover, logo });
    })();
    return () => {
      dead = true;
    };
  }, [design, p]);
  return assets;
}

function Sheet({
  design,
  p,
  render,
  assets,
  svgRef,
  onDielineReady,
}: {
  design: StudioDesign;
  p: Personalization;
  render: string | null;
  assets: Assets;
  svgRef: MutableRefObject<SVGSVGElement | null>;
  onDielineReady: () => void;
}) {
  const [W, D, H] = design.cm;
  const tele = isTelescope(design);
  const kind = tele ? (design as TelescopeDesign).content.type : 'book';
  const heart = kind === 'heart';
  const jar = kind === 'jar';
  const flow = kind === 'flowpack';
  // Lakrids (cœur, bocal, flow-pack) : coloris marque imposés, logo client sur sa zone seulement.
  const locked = heart || jar || flow;
  const turn = turnOf(design);
  const aspect = useLogoAspect(p);
  const paper = p.on && !locked ? p.paper : design.paper;
  const ink = p.on && !locked ? p.ink : design.ink;
  const interior = p.on && !locked ? p.interior : design.interior;
  const showLogo = !locked && p.on && p.cover.mode === 'logo' && aspect;
  const clientLogo = p.on && p.cover.logoUrl ? 'Logo client' : 'Emplacement logo';
  const logo = showLogo ? logoSizeCm(p, W, D, aspect, turn) : null;
  const today = new Date();
  const date = today.toLocaleDateString('fr-FR');
  const ref = `HED-${design.id}-${today.toISOString().slice(0, 10).replace(/-/g, '')}`;

  /* Vue de dessus */
  const n1 = pickScale(Math.max(W, D), 98);
  const k1 = 10 / n1;
  const tvX = 146 + 10 + (128 - W * k1) / 2;
  const tvY = 24 + (108 - D * k1) / 2;
  const bw = W * k1;
  const bd = D * k1;
  const cy = tvY + bd / 2;
  const ct = turn * k1;

  /* Coupe A–A — livre : fond + dos + couvercle autour du bac ; télescope : couvercle emboîté sur le fond. */
  const n2 = Math.max(pickScale(W, 92), pickScale(H, 34));
  const k2 = 10 / n2;
  const e = BOARD;
  const g = 0.1;
  const lidH = tele ? (design as TelescopeDesign).lidH : 0;
  const xa = e + g;
  const xb = tele ? W - e - g : W - g;
  const ht = H - 2 * e - 0.05;
  const baseH = tele ? H - e - 0.05 : ht;
  const innerW = xb - xa - 2 * e;
  const innerH = tele ? baseH - e : ht - e;
  const floor = tele ? e : 2 * e;
  const sections = tele
    ? [
        [0, H - e, W, e],
        [0, H - lidH, e, lidH],
        [W - e, H - lidH, e, lidH],
        [xa, 0, e, baseH],
        [xb - e, 0, e, baseH],
        [xa, 0, xb - xa, e],
      ]
    : [
        [0, 0, W, e],
        [0, 0, e, H],
        [0, H - e, W, e],
        [xa, e, e, ht],
        [xb - e, e, e, ht],
        [xa, e, xb - xa, e],
      ];
  const sx = 296 + (104 - W * k2) / 2;
  const sy = 64;
  const X = (c: number) => sx + c * k2;
  const Y = (c: number) => sy - c * k2;
  const board = (x: number, y: number, w: number, h: number, key: string) => (
    <rect key={key} x={X(x)} y={Y(y + h)} width={w * k2} height={h * k2} fill="#3a3a3a" stroke={INK} strokeWidth={0.12} />
  );

  const specs: [string, ReactNode][] = heart
    ? [
        ['Format', `${fmtCm(W)} × ${fmtCm(D)} × ${fmtCm(H)} cm`],
        ['Papier', <Swatch key="p" c={paper} />],
        ['Encre', <Swatch key="i" c={ink} />],
        ['Calage', <Swatch key="b" c={interior} />],
        ['Couvercle', 'Lakrids by Bülow (fixe)'],
        ['Médaillon', p.on && p.cover.logoUrl ? `Logo client Ø ${fmtCm(HEART_MEDAL)} cm` : `Monogramme LB Ø ${fmtCm(HEART_MEDAL)} cm`],
        ['Contenu', '6 secteurs · billes dragéifiées'],
        ['Carton', `gris ${fmtCm(BOARD * 10)} mm`],
      ]
    : jar
      ? [
          ['Format', `Ø ${fmtCm(W)} × ${fmtCm(H)} cm`],
          ['Bouchon', <Swatch key="p" c={paper} />],
          ['Encre', <Swatch key="i" c={ink} />],
          ['Dessus bouchon', `${clientLogo} · Ø ${fmtCm(W)} cm`],
          ['Étiquette', `bandeau ${fmtCm(JAR_BAND)} cm · Lakrids by Bülow`],
          ['Contenant', 'verre'],
        ]
      : flow
        ? [
            ['Format', `${fmtCm(W)} × ${fmtCm(D)} × ${fmtCm(H)} cm`],
            ['Film', <Swatch key="p" c={paper} />],
            ['Encre', <Swatch key="i" c={ink} />],
            ['Face avant', `${clientLogo} · ${fmtCm(W * 0.8)} × ${fmtCm(D * 0.13)} cm`],
            ['Soudures', `haut ${fmtCm(FLOW_SEAL_T * 10)} mm · bas ${fmtCm(FLOW_SEAL_B * 10)} mm · dos ${fmtCm(FLOW_FIN * 10)} mm`],
          ]
        : [
    ['Format', `${fmtCm(W)} × ${fmtCm(D)} × ${fmtCm(H)} cm`],
    ['Papier', <Swatch key="p" c={paper} />],
    [p.on && p.cover.foil ? 'Dorure à chaud' : 'Encre / dorure', <Swatch key="i" c={ink} />],
    ['Bac', <Swatch key="b" c={interior} />],
    [
      'Couverture',
      !p.on || p.cover.mode === 'catalogue'
        ? `Motif ${MOTIFS.find((m) => m.url === (p.cover.motif ?? null))?.label ?? 'catalogue'}`
        : p.cover.mode === 'image'
          ? 'Image pleine face'
          : logo
            ? `Logo ${fmtCm(logo.w)} × ${fmtCm(logo.h)} cm, centré`
            : 'Logo',
    ],
    ['Titre couverture', p.on && p.cover.title ? p.cover.title : '—'],
    ['Dos', p.on && p.spine.text ? p.spine.text : '—'],
    ['Message', p.on ? `${FONTS[p.inner.font].label} — ${p.inner.title || '—'}` : '—'],
    ['Ruban', p.on && p.ribbon.on ? <Swatch key="r" c={p.ribbon.color} text={p.ribbon.text} /> : '—'],
    ['Carton', `gris ${fmtCm(BOARD * 10)} mm`],
    ['Rempli · fond perdu', `${fmtCm(turn * 10)} mm · 3 mm`],
  ];

  return (
    <svg ref={svgRef} xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${SW} ${SH}`} className="tech__svg" fontFamily={F}>
      <defs>
        <clipPath id="tv-clip">
          <rect x={tvX} y={tvY} width={bw} height={bd} />
        </clipPath>
        <clipPath id="rd-clip">
          <rect x={14} y={20} width={124} height={118} />
        </clipPath>
      </defs>
      <rect width={SW} height={SH} fill="#fff" />
      <rect x={8} y={8} width={SW - 16} height={SH - 16} fill="none" stroke={INK} strokeWidth={0.5} />
      <line x1={142} y1={8} x2={142} y2={144} stroke={INK} strokeWidth={0.25} />
      <line x1={290} y1={8} x2={290} y2={SH - 8} stroke={INK} strokeWidth={0.25} />
      <line x1={8} y1={144} x2={290} y2={144} stroke={INK} strokeWidth={0.25} />
      <line x1={290} y1={80} x2={SW - 8} y2={80} stroke={INK} strokeWidth={0.25} />

      {/* Rendu */}
      <Title x={14} y={16}>RENDU 3D</Title>
      {render ? (
        <image href={render} x={14} y={20} width={124} height={118} preserveAspectRatio="xMidYMid slice" clipPath="url(#rd-clip)" />
      ) : null}

      {/* Vue de dessus */}
      <Title x={148} y={16}>{`VUE DE DESSUS  1:${String(n1).replace('.', ',')}`}</Title>
      {heart ? (
        <path d={heartPath(tvX, tvY, bw, bd)} fill={paper} stroke={INK} strokeWidth={0.35} />
      ) : jar ? (
        <circle cx={tvX + bw / 2} cy={tvY + bd / 2} r={bw / 2} fill={paper} stroke={INK} strokeWidth={0.35} />
      ) : (
        <rect x={tvX} y={tvY} width={bw} height={bd} fill={paper} />
      )}
      {assets.cover && !locked ? (
        <image
          href={assets.cover}
          x={tvX - ct / 2}
          y={tvY - ct / 2}
          width={bw + ct}
          height={bd + ct}
          preserveAspectRatio="none"
          clipPath="url(#tv-clip)"
        />
      ) : null}
      {heart || jar ? null : <rect x={tvX} y={tvY} width={bw} height={bd} fill="none" stroke={INK} strokeWidth={0.35} />}
      {logo ? (
        (() => {
          const lw = logo.w * k1;
          const lh = logo.h * k1;
          const lx = tvX + (bw - lw) / 2;
          const ly = tvY + (bd - lh) / 2;
          const mx = (W - logo.w) / 2;
          const my = (D - logo.h) / 2;
          return (
            <g>
              <rect x={lx} y={ly} width={lw} height={lh} fill="none" stroke={ACC} strokeWidth={0.2} strokeDasharray="1.2 0.8" />
              <DimH x1={lx} x2={lx + lw} y={ly - 3} from={ly} label={fmtCm(logo.w)} />
              <DimV y1={ly} y2={ly + lh} x={lx + lw + 3} from={lx + lw} label={fmtCm(logo.h)} right />
              <DimH x1={tvX} x2={lx} y={ly + lh + 4} label={fmtCm(mx)} below />
              <DimV y1={tvY} y2={ly} x={lx + lw * 0.25} label={fmtCm(my)} />
            </g>
          );
        })()
      ) : null}
      <line x1={tvX - 5} y1={cy} x2={tvX + bw + 5} y2={cy} stroke={ACC} strokeWidth={0.2} strokeDasharray="5 1 1 1" />
      {[tvX - 5, tvX + bw + 5].map((x) => (
        <g key={x}>
          <Arrow x={x} y={cy + 3.4} dx={0} dy={-1} />
          <line x1={x} y1={cy} x2={x} y2={cy + 1.4} stroke={DIM} strokeWidth={0.18} />
          <text x={x} y={cy - 1.4} textAnchor="middle" fontSize={3} fontWeight={700} fontFamily={F} fill={ACC}>
            A
          </text>
        </g>
      ))}
      <DimH x1={tvX} x2={tvX + bw} y={tvY + bd + 7} from={tvY + bd} label={`${fmtCm(W)} cm`} below />
      <DimV y1={tvY} y2={tvY + bd} x={tvX - 8} from={tvX} label={`${fmtCm(D)} cm`} />

      {/* Coupe A–A */}
      <Title x={296} y={16}>{`COUPE A–A  1:${String(n2).replace('.', ',')}`}</Title>
      {sections.map(([x, y, w, h], i) => board(x, y, w, h, String(i)))}
      <line x1={X(W / 2)} y1={Y(H) - 3} x2={X(W / 2)} y2={Y(0) + 3} stroke={DIM} strokeWidth={0.12} strokeDasharray="5 1 1 1" />
      <DimH x1={X(0)} x2={X(W)} y={Y(0) + 7} from={Y(0)} label={`${fmtCm(W)} cm`} below />
      <DimV y1={Y(H)} y2={Y(0)} x={X(W) + 6} from={X(W)} label={`${fmtCm(H)} cm`} right />
      {tele ? <DimV y1={Y(H)} y2={Y(H - lidH)} x={X(0) - 4} from={X(0)} label={fmtCm(lidH)} /> : null}
      <DimH x1={X(xa + e)} x2={X(xb - e)} y={Y(floor) - (innerH * k2) / 2} label={`int. ${fmtCm(innerW)}`} />
      <DimV y1={Y(floor + innerH)} y2={Y(floor)} x={X(W * 0.82)} label={fmtCm(innerH)} right />
      <line x1={X(W * 0.3)} y1={Y(H - e / 2)} x2={X(W * 0.3) + 6} y2={Y(H) - 5} stroke={DIM} strokeWidth={0.15} />
      <text x={X(W * 0.3) + 6.6} y={Y(H) - 5.4} fontSize={FS} fontFamily={F} fill={INK}>
        {`carton ${fmtCm(BOARD * 10)} mm`}
      </text>

      {/* Spécifications */}
      <Title x={296} y={88}>SPÉCIFICATIONS</Title>
      {specs.map(([k, v], i) => (
        <g key={k} transform={`translate(296 ${96 + i * 11.4})`}>
          <text y={0} fontSize={2.4} fontFamily={F} fill="#777">
            {k.toUpperCase()}
          </text>
          <g transform="translate(0 4.6)">{typeof v === 'string' ? <text fontSize={3.1} fontFamily={F} fill={INK}>{v}</text> : v}</g>
          <line x1={0} y1={7.2} x2={108} y2={7.2} stroke="#d6d6d6" strokeWidth={0.15} />
        </g>
      ))}

      {/* Gabarit à plat */}
      <Title x={14} y={152}>GABARIT À PLAT — COTES EN CM</Title>
      <line x1={14} y1={284} x2={20} y2={284} stroke={INK} strokeWidth={0.3} />
      <text x={22} y={285} fontSize={2.3} fontFamily={F} fill="#555">
        coupe
      </text>
      <line x1={36} y1={284} x2={42} y2={284} stroke={ACC} strokeWidth={0.3} strokeDasharray="1.2 0.8" />
      <text x={44} y={285} fontSize={2.3} fontFamily={F} fill="#555">
        pli
      </text>
      <line x1={54} y1={284} x2={60} y2={284} stroke="#b9b9b9" strokeWidth={0.3} strokeDasharray="0.4 0.8" />
      <text x={62} y={285} fontSize={2.3} fontFamily={F} fill="#555">
        fond perdu
      </text>
      {heart ? (
        <HeartDieline design={design as TelescopeDesign} paper={paper} />
      ) : jar ? (
        <JarDieline design={design as TelescopeDesign} paper={paper} />
      ) : flow ? (
        <FlowDieline design={design as TelescopeDesign} paper={paper} />
      ) : tele ? (
        <TelescopeDieline design={design as TelescopeDesign} paper={paper} cover={assets.cover} turn={turn} />
      ) : (
        <svg x={14} y={156} width={272} height={124} viewBox="0 0 272 124" overflow="visible">
          <BoxDieline2D design={design as BookDesign} p={p} onReady={onDielineReady} />
        </svg>
      )}

      {/* Cartouche */}
      <g transform={`translate(290 ${SH - 8 - 34})`}>
        <rect width={SW - 8 - 290} height={34} fill="none" stroke={INK} strokeWidth={0.35} />
        <line x1={0} y1={14} x2={122} y2={14} stroke={INK} strokeWidth={0.2} />
        <line x1={0} y1={24} x2={122} y2={24} stroke={INK} strokeWidth={0.2} />
        <line x1={61} y1={14} x2={61} y2={34} stroke={INK} strokeWidth={0.2} />
        {assets.logo ? <image href={assets.logo} x={4} y={2.5} width={34} height={9} preserveAspectRatio="xMinYMid meet" /> : null}
        <text x={118} y={6.4} textAnchor="end" fontSize={2.4} fontFamily={F} fill="#777">
          PERSONNALISATION EN LIGNE
        </text>
        <text x={118} y={11.2} textAnchor="end" fontSize={3.4} fontWeight={700} fontFamily={F} fill={INK}>
          {jar || flow ? design.label : `${tele ? 'Boîte télescope' : 'Boîte-livre'} ${design.label}`}
        </text>
        <Cell x={3} y={18} k="Réf." v={ref} />
        <Cell x={64} y={18} k="Date" v={date} />
        <Cell x={3} y={28} k="Unités" v="cm (cotes) · mm (feuille)" />
        <Cell x={64} y={28} k="Format" v="A3 paysage · 1/1" />
      </g>
    </svg>
  );
}

const HEART_MEDAL = 5;
/** Jeu du couvercle télescope autour du fond (cm, par côté) — idem HeartBox. */
const HEART_PLAY = 0.3;

/** Contour cœur (même courbe que la 3D) normalisé dans w × d, origine coin haut-gauche. */
function heartPts(w: number, d: number, n = 120) {
  const raw = Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2;
    return [16 * Math.sin(t) ** 3, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))];
  });
  const xs = raw.map((p) => p[0]);
  const ys = raw.map((p) => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  return raw.map(([x, y]) => [((x - x0) / (x1 - x0)) * w, ((y - y0) / (y1 - y0)) * d]);
}

const heartPath = (x: number, y: number, w: number, d: number) =>
  `M${heartPts(w, d).map(([px, py]) => `${(x + px).toFixed(2)},${(y + py).toFixed(2)}`).join('L')}Z`;

const heartPerimeter = (w: number, d: number) =>
  heartPts(w, d, 400).reduce((s, p, i, a) => {
    const q = a[(i + 1) % a.length];
    return s + Math.hypot(q[0] - p[0], q[1] - p[1]);
  }, 0);

/** Cœur rigide : 2 plaques cœur (couvercle / fond) + 2 bandes de chant avec patte de collage. */
function HeartDieline({ design, paper }: { design: TelescopeDesign; paper: string }) {
  const [W, D, H] = design.cm;
  const tab = 1.5;
  const lid = { w: W + 2 * HEART_PLAY, d: D + 2 * HEART_PLAY, h: design.lidH, label: 'COUVERCLE' };
  const base = { w: W, d: D, h: H, label: 'FOND' };
  const bands = [lid, base].map((b) => ({ ...b, len: heartPerimeter(b.w, b.d) + tab }));
  const gap = 4;
  const totW = Math.max(lid.w + base.w + gap, ...bands.map((b) => b.len));
  const totD = Math.max(lid.d, base.d) + gap + lid.h + base.h + gap;
  const k = Math.min(250 / totW, 100 / totD);
  const ox = 14 + (272 - totW * k) / 2;
  const oy = 162;
  const plates = [lid, base].map((b, i) => {
    const x = ox + (i ? lid.w + gap : 0) * k;
    return (
      <g key={b.label}>
        <path d={heartPath(x, oy, b.w * k, b.d * k)} fill={paper} stroke={INK} strokeWidth={0.3} />
        <DimH x1={x} x2={x + b.w * k} y={oy - 3} from={oy} label={fmtCm(b.w)} />
        <DimV y1={oy} y2={oy + b.d * k} x={x - 3} from={x} label={fmtCm(b.d)} />
        <text x={x + (b.w * k) / 2} y={oy + b.d * k + 4} textAnchor="middle" fontSize={2.6} letterSpacing={0.3} fontFamily={F} fill="#555">
          {`${b.label} · PLAQUE`}
        </text>
      </g>
    );
  });
  let by = oy + (Math.max(lid.d, base.d) + gap) * k + 2;
  const strips = bands.map((b) => {
    const y = by;
    by += (b.h + gap) * k;
    const lw = b.len * k;
    const tw = tab * k;
    return (
      <g key={b.label}>
        <rect x={ox} y={y} width={lw} height={b.h * k} fill={paper} stroke={INK} strokeWidth={0.3} />
        <line x1={ox + lw - tw} y1={y} x2={ox + lw - tw} y2={y + b.h * k} stroke={ACC} strokeWidth={0.25} strokeDasharray="1.2 0.8" />
        <DimH x1={ox} x2={ox + lw} y={y - 2} from={y} label={fmtCm(b.len)} />
        <DimV y1={y} y2={y + b.h * k} x={ox + lw + 3} from={ox + lw} label={fmtCm(b.h)} right />
        <text x={ox + 2} y={y + (b.h * k) / 2 + 1} fontSize={2.3} letterSpacing={0.3} fontFamily={F} fill="#fff">
          {`${b.label} · CHANT (patte ${fmtCm(tab)})`}
        </text>
      </g>
    );
  });
  return (
    <g>
      {plates}
      {strips}
    </g>
  );
}

/** Cotes JarBox / FlowPack (cm). */
const JAR_BAND = 5.5;
const JAR_ARC = 0.93;
const FLOW_SEAL_T = 0.4;
const FLOW_SEAL_B = 0.6;
const FLOW_FIN = 0.8;

const flatLabel = (x: number, y: number, s: string) => (
  <text x={x} y={y} textAnchor="middle" fontSize={2.6} letterSpacing={0.3} fontFamily={F} fill="#555">
    {s}
  </text>
);

/** Bocal : dessus bouchon (disque) + chant bouchon + bandeau étiquette sur verre. */
function JarDieline({ design, paper }: { design: TelescopeDesign; paper: string }) {
  const [dia, , H] = design.cm;
  const cap = { len: Math.PI * dia, h: design.lidH };
  const band = { len: JAR_ARC * Math.PI * (dia - 0.4), h: JAR_BAND };
  const gap = 6;
  const stripW = Math.max(cap.len, band.len);
  const totW = dia + gap + stripW;
  const totD = Math.max(dia, cap.h + gap + band.h);
  const k = Math.min(250 / totW, 96 / totD);
  const ox = 14 + (272 - totW * k) / 2;
  const oy = 166;
  const r = (dia / 2) * k;
  const sx = ox + (dia + gap) * k;
  const strip = (y: number, b: { len: number; h: number }, label: string) => (
    <g>
      <rect x={sx} y={y} width={b.len * k} height={b.h * k} fill={paper} stroke={INK} strokeWidth={0.3} />
      <DimH x1={sx} x2={sx + b.len * k} y={y - 2.5} from={y} label={fmtCm(b.len)} />
      <DimV y1={y} y2={y + b.h * k} x={sx + b.len * k + 3} from={sx + b.len * k} label={fmtCm(b.h)} right />
      {flatLabel(sx + (b.len * k) / 2, y + b.h * k + 5, label)}
    </g>
  );
  return (
    <g>
      <circle cx={ox + r} cy={oy + r} r={r} fill={paper} stroke={INK} strokeWidth={0.3} />
      <rect x={ox + r - r * 0.66} y={oy + r - r * 0.2} width={r * 1.32} height={r * 0.4} fill="none" stroke={ACC} strokeWidth={0.25} strokeDasharray="1.2 0.8" />
      <DimH x1={ox} x2={ox + 2 * r} y={oy - 3} from={oy} label={`Ø ${fmtCm(dia)}`} />
      {flatLabel(ox + r, oy + 2 * r + 5, 'DESSUS BOUCHON')}
      {strip(oy, cap, 'CHANT BOUCHON')}
      {strip(oy + (cap.h + gap) * k, band, `ÉTIQUETTE VERRE · H ${fmtCm(H)}`)}
    </g>
  );
}

/** Flow-pack : film à plat, soudure dorsale + soudures haut / bas, face avant au centre. */
function FlowDieline({ design, paper }: { design: TelescopeDesign; paper: string }) {
  const [W, D, T] = design.cm;
  const filmW = 2 * (W + T / 2) + 2 * FLOW_FIN;
  const k = Math.min(250 / filmW, 100 / D);
  const fw = filmW * k;
  const fd = D * k;
  const ox = 14 + (272 - fw) / 2;
  const oy = 162;
  const fold = (c: number) => ox + c * k;
  const front0 = FLOW_FIN + T / 4 + W / 2 + T / 4;
  const dash = { stroke: ACC, strokeWidth: 0.25, strokeDasharray: '1.2 0.8' };
  return (
    <g>
      <rect x={ox} y={oy} width={fw} height={fd} fill={paper} stroke={INK} strokeWidth={0.3} />
      {[FLOW_FIN, front0, front0 + W, filmW - FLOW_FIN].map((c) => (
        <line key={c} x1={fold(c)} y1={oy} x2={fold(c)} y2={oy + fd} {...dash} />
      ))}
      <line x1={ox} y1={oy + FLOW_SEAL_T * k} x2={ox + fw} y2={oy + FLOW_SEAL_T * k} {...dash} />
      <line x1={ox} y1={oy + fd - FLOW_SEAL_B * k} x2={ox + fw} y2={oy + fd - FLOW_SEAL_B * k} {...dash} />
      <rect x={fold(front0 + W * 0.1)} y={oy + fd * 0.6} width={W * 0.8 * k} height={D * 0.13 * k} fill="none" stroke="#fff" strokeWidth={0.25} strokeDasharray="1.2 0.8" />
      <DimH x1={ox} x2={ox + fw} y={oy + fd + 6} from={oy + fd} label={`film ${fmtCm(filmW)}`} below />
      <DimH x1={fold(front0)} x2={fold(front0 + W)} y={oy - 3} from={oy} label={fmtCm(W)} />
      <DimV y1={oy} y2={oy + fd} x={ox - 3} from={ox} label={fmtCm(D)} />
      {flatLabel(fold(front0 + W / 2), oy + fd + 14, 'FACE AVANT · SOUDURES EN POINTILLÉ')}
    </g>
  );
}

/** Deux flans en croix (couvercle / fond), cotes en cm, dans la zone 272×124 mm. */
function TelescopeDieline({ design, paper, cover, turn }: { design: TelescopeDesign; paper: string; cover: string | null; turn: number }) {
  const [W, D, H] = design.cm;
  const e = BOARD;
  const g = 0.1;
  const lid = { w: W, d: D, h: design.lidH, label: 'COUVERCLE' };
  const bw = W - 2 * (e + g);
  const base = { w: bw, d: D - 2 * (e + g), h: H - e - 0.05, label: 'FOND' };
  const gapCm = 5;
  const totW = lid.w + 2 * lid.h + base.w + 2 * base.h + gapCm;
  const totD = Math.max(lid.d + 2 * lid.h, base.d + 2 * base.h);
  const k = Math.min(250 / totW, 98 / totD);
  const ox = 14 + (272 - totW * k) / 2;
  const oy = 164;

  const blank = (b: typeof lid, x0: number, withCover: boolean) => {
    const { w, d, h } = b;
    const P = (x: number, y: number) => `${x0 + x * k},${oy + y * k}`;
    const pts = [
      P(h, 0), P(h + w, 0), P(h + w, h), P(2 * h + w, h), P(2 * h + w, h + d), P(h + w, h + d),
      P(h + w, 2 * h + d), P(h, 2 * h + d), P(h, h + d), P(0, h + d), P(0, h), P(h, h),
    ].join(' ');
    const cx = x0 + h * k;
    const cy = oy + h * k;
    const t = turn * k;
    const id = `tele-${b.label}`;
    return (
      <g key={b.label}>
        <clipPath id={id}>
          <rect x={cx} y={cy} width={w * k} height={d * k} />
        </clipPath>
        <polygon points={pts} fill={paper} />
        {withCover && cover ? (
          <image href={cover} x={cx - t / 2} y={cy - t / 2} width={w * k + t} height={d * k + t} preserveAspectRatio="none" clipPath={`url(#${id})`} />
        ) : null}
        <polygon points={pts} fill="none" stroke={INK} strokeWidth={0.3} />
        <rect x={cx} y={cy} width={w * k} height={d * k} fill="none" stroke={ACC} strokeWidth={0.25} strokeDasharray="1.2 0.8" />
        <DimH x1={x0} x2={x0 + (w + 2 * h) * k} y={oy + (d + 2 * h) * k + 5} label={fmtCm(w + 2 * h)} below />
        <DimH x1={cx} x2={cx + w * k} y={oy - 3} from={oy} label={fmtCm(w)} />
        <DimV y1={cy} y2={cy + d * k} x={x0 - 3} from={x0} label={fmtCm(d)} />
        <DimV y1={oy} y2={cy} x={cx + w * k + 3} label={fmtCm(h)} right />
        <text x={x0 + (w / 2 + h) * k} y={oy + (d + 2 * h) * k + 13} textAnchor="middle" fontSize={2.6} letterSpacing={0.3} fontFamily={F} fill="#555">
          {b.label}
        </text>
      </g>
    );
  };

  return (
    <g>
      {blank(lid, ox, true)}
      {blank(base, ox + (lid.w + 2 * lid.h + gapCm) * k, false)}
    </g>
  );
}

function Cell({ x, y, k, v }: { x: number; y: number; k: string; v: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <text fontSize={2} fontFamily={F} fill="#777">
        {k.toUpperCase()}
      </text>
      <text y={3.8} fontSize={2.8} fontFamily={F} fill={INK}>
        {v}
      </text>
    </g>
  );
}

function Swatch({ c, text }: { c: string; text?: string }) {
  return (
    <g>
      <rect x={0} y={-2.9} width={7} height={3.6} fill={c} stroke="#999" strokeWidth={0.12} />
      <text x={9} fontSize={3.1} fontFamily={F} fill={INK}>
        {c.toUpperCase()}
        {text ? `  ·  ${text}` : ''}
      </text>
    </g>
  );
}

/* ------------------------------------------------------------------ */
/* Overlay                                                             */
/* ------------------------------------------------------------------ */

export default function TechSheet({
  design,
  p,
  render,
  onClose,
}: {
  design: StudioDesign;
  p: Personalization;
  render: string | null;
  onClose: () => void;
}) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const assets = useSheetAssets(design, p);
  const [dieline, setDieline] = useState(isTelescope(design));
  const [busy, setBusy] = useState<string | null>(null);
  const ready = Boolean(assets && dieline && render);
  const name = `hedonia-${design.id.toLowerCase()}-fiche-technique`;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  async function exportAs(kind: 'pdf' | 'png' | 'svg') {
    const svg = svgRef.current;
    if (!svg) return;
    setBusy(kind);
    try {
      if (kind === 'svg') download(new Blob([svgString(svg)], { type: 'image/svg+xml' }), `${name}.svg`);
      else {
        const c = await svgToCanvas(svg, kind === 'pdf' ? 4961 : 3508);
        download(kind === 'pdf' ? await canvasPdf(c) : await canvasPng(c), `${name}.${kind}`);
      }
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="tech" role="dialog" aria-modal="true" aria-label={`Fiche technique ${design.label}`}>
      <div className="tech__bar">
        <span className="tech__name">Fiche technique · {design.label}</span>
        <div className="tech__actions">
          {(['pdf', 'png', 'svg'] as const).map((k) => (
            <button key={k} type="button" disabled={!ready || busy !== null} onClick={() => exportAs(k)}>
              {busy === k ? '…' : k.toUpperCase()}
            </button>
          ))}
          <button type="button" className="tech__close" aria-label="Fermer" onClick={onClose}>
            ×
          </button>
        </div>
      </div>
      <div className="tech__page">
        {assets ? (
          <Sheet design={design} p={p} render={render} assets={assets} svgRef={svgRef} onDielineReady={() => setDieline(true)} />
        ) : null}
      </div>
    </div>
  );
}
