/** Point normalisé (0–1) ou pixel. */
export type Pt = { x: number; y: number };

function bilinear(quad: [Pt, Pt, Pt, Pt], u: number, v: number): Pt {
  const [tl, tr, br, bl] = quad;
  const topX = tl.x + (tr.x - tl.x) * u;
  const topY = tl.y + (tr.y - tl.y) * u;
  const botX = bl.x + (br.x - bl.x) * u;
  const botY = bl.y + (br.y - bl.y) * u;
  return { x: topX + (botX - topX) * v, y: topY + (botY - topY) * v };
}

/** Affine 3 points source → 3 points dest, puis drawImage clipé. */
function drawTriangle(
  ctx: CanvasRenderingContext2D,
  img: CanvasImageSource,
  s0: Pt,
  s1: Pt,
  s2: Pt,
  d0: Pt,
  d1: Pt,
  d2: Pt,
) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(d0.x, d0.y);
  ctx.lineTo(d1.x, d1.y);
  ctx.lineTo(d2.x, d2.y);
  ctx.closePath();
  ctx.clip();

  const denom = s0.x * (s1.y - s2.y) + s1.x * (s2.y - s0.y) + s2.x * (s0.y - s1.y);
  if (Math.abs(denom) < 1e-6) {
    ctx.restore();
    return;
  }

  const m11 = (d0.x * (s1.y - s2.y) + d1.x * (s2.y - s0.y) + d2.x * (s0.y - s1.y)) / denom;
  const m12 = (d0.x * (s2.x - s1.x) + d1.x * (s0.x - s2.x) + d2.x * (s1.x - s0.x)) / denom;
  const m21 = (d0.y * (s1.y - s2.y) + d1.y * (s2.y - s0.y) + d2.y * (s0.y - s1.y)) / denom;
  const m22 = (d0.y * (s2.x - s1.x) + d1.y * (s0.x - s2.x) + d2.y * (s1.x - s0.x)) / denom;
  const dx =
    (d0.x * (s1.x * s2.y - s2.x * s1.y) +
      d1.x * (s2.x * s0.y - s0.x * s2.y) +
      d2.x * (s0.x * s1.y - s1.x * s0.y)) /
    denom;
  const dy =
    (d0.y * (s1.x * s2.y - s2.x * s1.y) +
      d1.y * (s2.x * s0.y - s0.x * s2.y) +
      d2.y * (s0.x * s1.y - s1.x * s0.y)) /
    denom;

  ctx.transform(m11, m21, m12, m22, dx, dy);
  ctx.drawImage(img, 0, 0);
  ctx.restore();
}

/**
 * Plaque une image (logo) dans un quad perspective sur le canvas.
 * `quad` = coins TL → TR → BR → BL en pixels canvas.
 */
export function warpImageToQuad(
  ctx: CanvasRenderingContext2D,
  img: CanvasImageSource,
  imgW: number,
  imgH: number,
  quad: [Pt, Pt, Pt, Pt],
  steps = 18,
) {
  if (imgW < 2 || imgH < 2) return;
  for (let yi = 0; yi < steps; yi++) {
    for (let xi = 0; xi < steps; xi++) {
      const u0 = xi / steps;
      const u1 = (xi + 1) / steps;
      const v0 = yi / steps;
      const v1 = (yi + 1) / steps;

      const s00 = { x: u0 * imgW, y: v0 * imgH };
      const s10 = { x: u1 * imgW, y: v0 * imgH };
      const s01 = { x: u0 * imgW, y: v1 * imgH };
      const s11 = { x: u1 * imgW, y: v1 * imgH };

      const d00 = bilinear(quad, u0, v0);
      const d10 = bilinear(quad, u1, v0);
      const d01 = bilinear(quad, u0, v1);
      const d11 = bilinear(quad, u1, v1);

      drawTriangle(ctx, img, s00, s10, s01, d00, d10, d01);
      drawTriangle(ctx, img, s10, s11, s01, d10, d11, d01);
    }
  }
}

/** Réduit le quad (marge 0–0.45) pour une plaque logo centrée. */
export function insetQuad(quad: [Pt, Pt, Pt, Pt], margin: number): [Pt, Pt, Pt, Pt] {
  const m = Math.min(0.45, Math.max(0, margin));
  const [tl, tr, br, bl] = quad;
  return [
    bilinear(quad, m, m),
    bilinear(quad, 1 - m, m),
    bilinear(quad, 1 - m, 1 - m),
    bilinear(quad, m, 1 - m),
  ];
}

export function normToPx(quad: [Pt, Pt, Pt, Pt], w: number, h: number): [Pt, Pt, Pt, Pt] {
  return quad.map((p) => ({ x: p.x * w, y: p.y * h })) as [Pt, Pt, Pt, Pt];
}
