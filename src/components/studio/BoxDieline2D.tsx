import { useEffect, useState } from 'react';
import type { BookDesign } from './boxDesigns';
import { loadFaceImages, renderFace, type Personalization } from './personalization';

const CUT = '#141414';
const FOLD = '#b31f24';
const BLEED_COLOR = '#b9b9b9';
const LABEL = '#6b6b6b';
const FONT = 'Jost, "Helvetica Neue", sans-serif';

/** Rempli + retour (cm), dos (cm), fond perdu (cm), écart groupe intérieur (cm). */
const TURN = 0.7;
const SPINE_EXTRA = 0.6;
const BLEED = 0.3;
const GAP = 2.5;
const PX_PER_CM = 24;

type Faces = { cover: string; spine: string; inner: string };

const fmt = (v: number) => `${v.toFixed(1).replace('.', ',')} cm`;

type DimProps = { x1: number; y1: number; x2: number; y2: number; label: string; fs: number; side?: 1 | -1 };

/** Cote : ligne + flèches pleines + libellé centré (au-dessus / à gauche par défaut). */
function Dim({ x1, y1, x2, y2, label, fs, side = -1 }: DimProps) {
  const vertical = x1 === x2;
  const a = fs * 0.45;
  const b = fs * 0.18;
  const head = (px: number, py: number, dir: 1 | -1) =>
    vertical
      ? `${px},${py} ${px - b},${py + dir * a} ${px + b},${py + dir * a}`
      : `${px},${py} ${px + dir * a},${py - b} ${px + dir * a},${py + b}`;
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const off = fs * 0.45;
  return (
    <g>
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={LABEL} strokeWidth={0.6} vectorEffect="non-scaling-stroke" />
      <polygon points={head(x1, y1, 1)} fill={LABEL} />
      <polygon points={head(x2, y2, -1)} fill={LABEL} />
      {vertical ? (
        <text
          x={mx + side * off}
          y={my}
          transform={`rotate(-90 ${mx + side * off} ${my})`}
          textAnchor="middle"
          fontSize={fs}
          fontFamily={FONT}
          fontWeight={300}
          fill={LABEL}
        >
          {label}
        </text>
      ) : (
        <text
          x={mx}
          y={side < 0 ? my - off : my + off + fs * 0.7}
          textAnchor="middle"
          fontSize={fs}
          fontFamily={FONT}
          fontWeight={300}
          fill={LABEL}
        >
          {label}
        </text>
      )}
    </g>
  );
}

export default function BoxDieline2D({ design, p, onReady }: { design: BookDesign; p: Personalization; onReady?: () => void }) {
  const [W, D, H] = design.cm;
  const P = W + TURN;
  const Q = D + TURN;
  const S = H + SPINE_EXTRA;

  const [faces, setFaces] = useState<Faces | null>(null);

  useEffect(() => {
    let cancelled = false;
    const t = window.setTimeout(async () => {
      const im = await loadFaceImages(p);
      if (cancelled) return;
      const url = (c: HTMLCanvasElement) => c.toDataURL('image/jpeg', 0.9);
      setFaces({
        cover: url(renderFace('cover', P, Q, p, im, PX_PER_CM)),
        spine: url(renderFace('spine', Q, S, p, im, PX_PER_CM)),
        inner: url(renderFace('inner', P, Q, p, im, PX_PER_CM)),
      });
    }, 120);
    return () => {
      cancelled = true;
      window.clearTimeout(t);
    };
  }, [p, P, Q, S]);

  useEffect(() => {
    if (faces) onReady?.();
  }, [faces, onReady]);

  /* Repères wrap : couvercle | dos | fond, parois du plateau autour du fond. */
  const xSpine = P;
  const xBase = P + S;
  const xSide = 2 * P + S;
  const wrapW = 2 * P + S + H;
  const wrapH = Q + 2 * H;
  const y0 = H;
  const y1 = H + Q;
  const xInner = wrapW + GAP;
  const contentW = xInner + P;

  const fs = contentW * 0.0145;
  const cap = fs * 0.78;
  const m = fs * 3.4;

  const vbX = -m;
  const vbY = -m;
  const vbW = contentW + 2 * m;
  const vbH = Math.max(wrapH, y1 + fs * 4) + 2 * m;

  const outline = [
    [0, y0], [xBase, y0], [xBase, 0], [xSide, 0], [xSide, y0], [wrapW, y0],
    [wrapW, y1], [xSide, y1], [xSide, wrapH], [xBase, wrapH], [xBase, y1], [0, y1],
  ];
  const b = BLEED;
  const bleed = [
    [-b, y0 - b], [xBase - b, y0 - b], [xBase - b, -b], [xSide + b, -b], [xSide + b, y0 - b], [wrapW + b, y0 - b],
    [wrapW + b, y1 + b], [xSide + b, y1 + b], [xSide + b, wrapH + b], [xBase - b, wrapH + b], [xBase - b, y1 + b], [-b, y1 + b],
  ];
  const pts = (a: number[][]) => a.map(([x, y]) => `${x},${y}`).join(' ');

  const folds: [number, number, number, number][] = [
    [xSpine, y0, xSpine, y1],
    [xBase, y0, xBase, y1],
    [xBase, y0, xSide, y0],
    [xBase, y1, xSide, y1],
    [xSide, y0, xSide, y1],
  ];

  const stroke = { vectorEffect: 'non-scaling-stroke' as const, fill: 'none' };
  const caption = (x: number, y: number, text: string) => (
    <text
      x={x}
      y={y}
      textAnchor="middle"
      fontSize={cap}
      fontFamily={FONT}
      fontWeight={400}
      letterSpacing={cap * 0.12}
      fill={LABEL}
      style={{ fontVariant: 'small-caps' }}
    >
      {text}
    </text>
  );

  const capY = y1 + fs * 1.15;
  const dimY = y1 + fs * 2.4;

  return (
    <svg
      viewBox={`${vbX} ${vbY} ${vbW} ${vbH}`}
      width="100%"
      height="100%"
      preserveAspectRatio="xMidYMid meet"
      style={{ display: 'block' }}
      role="img"
      aria-label={`Schéma à plat ${design.label}`}
    >
      <polygon points={pts(bleed)} stroke={BLEED_COLOR} strokeWidth={0.8} strokeDasharray="1 2.5" {...stroke} />

      <rect x={xBase} y={0} width={P} height={wrapH} fill={p.paper} />
      <rect x={xSide} y={y0} width={H} height={Q} fill={p.paper} />
      {faces ? (
        <>
          <image href={faces.cover} x={0} y={y0} width={P} height={Q} preserveAspectRatio="none" />
          <image
            href={faces.spine}
            x={-Q / 2}
            y={-S / 2}
            width={Q}
            height={S}
            preserveAspectRatio="none"
            transform={`translate(${xSpine + S / 2} ${y0 + Q / 2}) rotate(-90)`}
          />
          <image href={faces.inner} x={xInner} y={y0} width={P} height={Q} preserveAspectRatio="none" />
        </>
      ) : (
        <>
          <rect x={0} y={y0} width={P + S} height={Q} fill={p.paper} />
          <rect x={xInner} y={y0} width={P} height={Q} fill={p.paper} />
        </>
      )}

      <polygon points={pts(outline)} stroke={CUT} strokeWidth={0.6} {...stroke} />
      <rect x={xInner} y={y0} width={P} height={Q} stroke={CUT} strokeWidth={0.6} {...stroke} />
      {folds.map(([ax, ay, bx, by], i) => (
        <line key={i} x1={ax} y1={ay} x2={bx} y2={by} stroke={FOLD} strokeWidth={1} strokeDasharray="4 3" vectorEffect="non-scaling-stroke" />
      ))}

      {caption(P / 2, capY, 'Couvercle')}
      {caption(xSpine + S / 2, capY, 'Dos')}
      {caption(xBase + P / 2, wrapH + fs * 1.15, 'Fond')}
      {caption(xInner + P / 2, capY, 'Intérieur couvercle')}

      <Dim x1={-b} y1={-fs * 1.6} x2={wrapW + b} y2={-fs * 1.6} label={fmt(wrapW + 2 * b)} fs={fs} />
      <Dim x1={-fs * 1.6} y1={-b} x2={-fs * 1.6} y2={wrapH + b} label={fmt(wrapH + 2 * b)} fs={fs} />
      <Dim x1={0} y1={dimY} x2={P} y2={dimY} label={fmt(P)} fs={fs} side={1} />
      <Dim x1={xSpine} y1={dimY} x2={xBase} y2={dimY} label={fmt(S)} fs={fs} side={1} />
      <Dim x1={xSide} y1={y0 - fs * 0.9} x2={wrapW} y2={y0 - fs * 0.9} label={fmt(H)} fs={fs} />
      <Dim x1={xInner} y1={dimY} x2={xInner + P} y2={dimY} label={fmt(P)} fs={fs} side={1} />
      <Dim x1={xInner + P + fs * 1.2} y1={y0} x2={xInner + P + fs * 1.2} y2={y1} label={fmt(Q)} fs={fs} side={1} />
    </svg>
  );
}
