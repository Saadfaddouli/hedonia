import type { Pt } from './warpQuad';

/**
 * matrix3d CSS : mappe le rectangle 0..w × 0..h vers le quad TL→TR→BR→BL.
 * Formule classique (homographie) — fiable pour plaque logo sur photo produit.
 */
export function matrix3dFromQuad(w: number, h: number, quad: [Pt, Pt, Pt, Pt]): string {
  const [tl, tr, br, bl] = quad;
  const from: [number, number][] = [
    [0, 0],
    [w, 0],
    [w, h],
    [0, h],
  ];
  const to: [number, number][] = [
    [tl.x, tl.y],
    [tr.x, tr.y],
    [br.x, br.y],
    [bl.x, bl.y],
  ];

  const A: number[][] = [];
  for (let i = 0; i < 4; i++) {
    const [x, y] = from[i];
    const [u, v] = to[i];
    A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]);
    A.push([0, 0, 0, x, y, 1, -v * x, -v * y]);
  }
  const b = to.flatMap(([u, v]) => [u, v]);
  const h8 = solve8(A, b);
  if (!h8) return 'none';

  const H = [...h8, 1];
  // CSS matrix3d column-major 4×4
  const m = [
    H[0],
    H[3],
    0,
    H[6],
    H[1],
    H[4],
    0,
    H[7],
    0,
    0,
    1,
    0,
    H[2],
    H[5],
    0,
    H[8],
  ];
  return `matrix3d(${m.map((n) => Number(n.toFixed(8))).join(',')})`;
}

/** Gauss-Jordan 8×8. */
function solve8(Ain: number[][], bIn: number[]): number[] | null {
  const n = 8;
  const M = Ain.map((row, i) => [...row, bIn[i]]);
  for (let col = 0; col < n; col++) {
    let piv = col;
    for (let r = col + 1; r < n; r++) {
      if (Math.abs(M[r][col]) > Math.abs(M[piv][col])) piv = r;
    }
    if (Math.abs(M[piv][col]) < 1e-10) return null;
    if (piv !== col) {
      const tmp = M[col];
      M[col] = M[piv];
      M[piv] = tmp;
    }
    const div = M[col][col];
    for (let c = col; c <= n; c++) M[col][c] /= div;
    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const f = M[r][col];
      for (let c = col; c <= n; c++) M[r][c] -= f * M[col][c];
    }
  }
  return M.map((row) => row[n]);
}
