import * as THREE from 'three';
import type { Decor } from './boxDesigns';

/**
 * Surfaces procédurales chocolat / emballages (canvas → textures PBR).
 * Tuiles périodiques 512² : enrobage tempéré, éclats de noisette (rocher),
 * poudre cacao (truffe), aluminium froissé (doré / cuivré), papier froissé.
 * Décors non tuilés pour les dessus : zébrures, feuille d'or, grué, transfert.
 */

const N = 512;

export type Surface = 'enrobe' | 'rocher' | 'dust' | 'foil' | 'paper';

function mulberry(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Bruit valeur périodique (p cellules / tuile), x,y ∈ [0,1). */
function valueNoise(seed: number, p: number) {
  const r = mulberry(seed);
  const g = Float32Array.from({ length: p * p }, () => r());
  return (x: number, y: number) => {
    const fx = x * p;
    const fy = y * p;
    const ix = Math.floor(fx);
    const iy = Math.floor(fy);
    const tx = fx - ix;
    const ty = fy - iy;
    const sx = tx * tx * (3 - 2 * tx);
    const sy = ty * ty * (3 - 2 * ty);
    const x0 = ((ix % p) + p) % p;
    const y0 = ((iy % p) + p) % p;
    const x1 = (x0 + 1) % p;
    const y1 = (y0 + 1) % p;
    const a = g[y0 * p + x0] + (g[y0 * p + x1] - g[y0 * p + x0]) * sx;
    const b = g[y1 * p + x0] + (g[y1 * p + x1] - g[y1 * p + x0]) * sx;
    return a + (b - a) * sy;
  };
}

function fbm(seed: number, base: number, oct: number) {
  const layers = Array.from({ length: oct }, (_, o) => valueNoise(seed + o * 101, base << o));
  return (x: number, y: number) => {
    let s = 0;
    let w = 1;
    let n = 0;
    for (const l of layers) {
      s += l(x, y) * w;
      n += w;
      w *= 0.5;
    }
    return s / n;
  };
}

type Cell = { d1: number; d2: number; id: number; cx: number; cy: number };

/** Voronoï périodique sur grille g×g jittée. */
function voronoi(seed: number, g: number) {
  const r = mulberry(seed);
  const pts = Array.from({ length: g * g }, () => [r(), r()] as const);
  const out: Cell = { d1: 0, d2: 0, id: 0, cx: 0, cy: 0 };
  return (x: number, y: number) => {
    const gx = x * g;
    const gy = y * g;
    const ix = Math.floor(gx);
    const iy = Math.floor(gy);
    out.d1 = out.d2 = 9;
    for (let j = -1; j <= 1; j++) {
      for (let i = -1; i <= 1; i++) {
        const cx = ix + i;
        const cy = iy + j;
        const k = (((cy % g) + g) % g) * g + (((cx % g) + g) % g);
        const px = cx + pts[k][0];
        const py = cy + pts[k][1];
        const d = Math.hypot(px - gx, py - gy);
        if (d < out.d1) {
          out.d2 = out.d1;
          out.d1 = d;
          out.id = k;
          out.cx = px - gx;
          out.cy = py - gy;
        } else if (d < out.d2) out.d2 = d;
      }
    }
    return out;
  };
}

function canvas2d(size = N) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  return { c, ctx: c.getContext('2d')! };
}

function tex(c: HTMLCanvasElement, color: boolean, repeat = 1) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat, repeat);
  t.anisotropy = 8;
  return t;
}

/** Champ de hauteur → normal map tangent (Sobel périodique). */
function normalFrom(h: Float32Array, strength: number) {
  const { c, ctx } = canvas2d();
  const img = ctx.createImageData(N, N);
  const at = (x: number, y: number) => h[((y + N) % N) * N + ((x + N) % N)];
  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const dx = at(x + 1, y - 1) + 2 * at(x + 1, y) + at(x + 1, y + 1) - at(x - 1, y - 1) - 2 * at(x - 1, y) - at(x - 1, y + 1);
      const dy = at(x - 1, y + 1) + 2 * at(x, y + 1) + at(x + 1, y + 1) - at(x - 1, y - 1) - 2 * at(x, y - 1) - at(x + 1, y - 1);
      let nx = -dx * strength;
      let ny = dy * strength;
      const l = Math.hypot(nx, ny, 1);
      nx /= l;
      ny /= l;
      const k = (y * N + x) * 4;
      img.data[k] = (nx * 0.5 + 0.5) * 255;
      img.data[k + 1] = (ny * 0.5 + 0.5) * 255;
      img.data[k + 2] = (1 / l) * 0.5 * 255 + 127.5;
      img.data[k + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

function grayFrom(v: Float32Array) {
  const { c, ctx } = canvas2d();
  const img = ctx.createImageData(N, N);
  for (let i = 0; i < v.length; i++) {
    const g = THREE.MathUtils.clamp(v[i], 0, 1) * 255;
    img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = g;
    img.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

/** Albedo : couleur de base modulée (lin) par un facteur ; mix optionnel vers une 2e couleur. */
function albedoFrom(base: string, f: Float32Array, alt?: { color: string; mix: Float32Array }) {
  const { c, ctx } = canvas2d();
  const img = ctx.createImageData(N, N);
  const a = new THREE.Color(base);
  const b = alt ? new THREE.Color(alt.color) : a;
  const t = new THREE.Color();
  for (let i = 0; i < f.length; i++) {
    t.copy(a);
    if (alt) t.lerp(b, alt.mix[i]);
    t.multiplyScalar(f[i]);
    const s = t.clone().convertLinearToSRGB();
    img.data[i * 4] = THREE.MathUtils.clamp(s.r, 0, 1) * 255;
    img.data[i * 4 + 1] = THREE.MathUtils.clamp(s.g, 0, 1) * 255;
    img.data[i * 4 + 2] = THREE.MathUtils.clamp(s.b, 0, 1) * 255;
    img.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

type Fields = { h: Float32Array; rough: Float32Array; shade: Float32Array; mix?: Float32Array };

function field(fn: (u: number, v: number, i: number, o: Fields) => void, withMix = false): Fields {
  const o: Fields = { h: new Float32Array(N * N), rough: new Float32Array(N * N), shade: new Float32Array(N * N) };
  if (withMix) o.mix = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) fn(x / N, y / N, y * N + x, o);
  return o;
}

/* --------------------------- champs de base --------------------------- */

const FIELDS: Partial<Record<Surface, Fields>> = {};

function enrobeFields() {
  // Coque tempérée : quasi miroir, ondulations d'enrobage + micro-marbrures
  const n = fbm(11, 4, 5);
  const m = fbm(23, 8, 3);
  return field((u, v, i, o) => {
    const ripple = Math.sin((v + 0.06 * n(u, v)) * Math.PI * 2 * 6) * 0.5 + 0.5;
    o.h[i] = 0.55 * n(u, v) + 0.25 * ripple;
    const smudge = m(u, v);
    o.rough[i] = 0.16 + 0.22 * Math.pow(smudge, 2.2);
    o.shade[i] = 0.93 + 0.09 * n(u * 2 % 1, v);
  });
}

function rocherFields() {
  // Éclats de noisette / amande enrobés : facettes vives, creux mats
  const a = voronoi(37, 9);
  const b = voronoi(53, 19);
  const n = fbm(61, 16, 3);
  const r = mulberry(71);
  const lift = Float32Array.from({ length: 19 * 19 }, () => r());
  const tilt = Float32Array.from({ length: 9 * 9 * 2 }, () => r() * 2 - 1);
  return field((u, v, i, o) => {
    const c1 = a(u, v);
    const e1 = THREE.MathUtils.smoothstep(c1.d2 - c1.d1, 0, 0.22);
    const h1 = e1 * (0.6 + 0.4 * (tilt[c1.id * 2] * c1.cx + tilt[c1.id * 2 + 1] * c1.cy));
    const c2 = b(u, v);
    const e2 = THREE.MathUtils.smoothstep(c2.d2 - c2.d1, 0, 0.18);
    const bit = lift[c2.id] > 0.72 ? e2 : 0;
    o.h[i] = h1 * 0.8 + bit * 0.35 + 0.15 * n(u, v);
    o.rough[i] = 0.32 + 0.45 * (1 - e1) + 0.1 * n(u, v);
    o.shade[i] = 0.78 + 0.28 * e1;
    // Noisette nue sur les arêtes saillantes
    o.mix![i] = bit * THREE.MathUtils.smoothstep(n(u, v), 0.45, 0.7) * 0.75;
  }, true);
}

function dustFields() {
  // Truffe roulée cacao : poudre fine, aucune brillance
  const n = fbm(83, 32, 4);
  const g = fbm(89, 6, 2);
  return field((u, v, i, o) => {
    o.h[i] = n(u, v) * 0.7 + g(u, v) * 0.3;
    o.rough[i] = 0.9 + 0.1 * n(u, v);
    o.shade[i] = 0.82 + 0.3 * n(u, v);
  });
}

function crumple(seed: number, cells: number, sharp: number) {
  // Froissé : chaque cellule = facette plane inclinée, plis aux frontières
  const a = voronoi(seed, cells);
  const b = voronoi(seed + 7, cells * 3);
  const r = mulberry(seed + 13);
  const ga = Float32Array.from({ length: cells * cells * 3 }, () => r());
  const gb = Float32Array.from({ length: cells * cells * 9 * 3 }, () => r());
  return (u: number, v: number) => {
    const c1 = a(u, v);
    const id1 = c1.id;
    const f1 = (ga[id1 * 3] * 2 - 1) * c1.cx + (ga[id1 * 3 + 1] * 2 - 1) * c1.cy;
    const crease1 = Math.exp(-(c1.d2 - c1.d1) * sharp);
    const c2 = b(u, v);
    const id2 = c2.id;
    const f2 = (gb[id2 * 3] * 2 - 1) * c2.cx + (gb[id2 * 3 + 1] * 2 - 1) * c2.cy;
    const crease2 = Math.exp(-(c2.d2 - c2.d1) * sharp * 1.4);
    return {
      h: f1 * 0.55 + f2 * 0.18 - crease1 * 0.12 - crease2 * 0.05,
      cell: ga[id1 * 3 + 2],
      crease: Math.max(crease1, crease2 * 0.6),
    };
  };
}

function foilFields() {
  const c = crumple(97, 7, 28);
  return field((u, v, i, o) => {
    const k = c(u, v);
    o.h[i] = k.h;
    o.rough[i] = 0.1 + 0.2 * k.cell + 0.25 * k.crease;
    o.shade[i] = 0.82 + 0.22 * k.cell - 0.2 * k.crease;
  });
}

function paperFields() {
  const c = crumple(131, 4, 18);
  const fib = fbm(137, 48, 2);
  return field((u, v, i, o) => {
    const k = c(u, v);
    o.h[i] = k.h * 0.6 + fib(u, v) * 0.08;
    o.rough[i] = 0.55 + 0.25 * fib(u, v) + 0.1 * k.crease;
    o.shade[i] = 0.9 + 0.1 * k.cell - 0.12 * k.crease;
  });
}

function fields(s: Surface) {
  if (!FIELDS[s]) {
    FIELDS[s] = { enrobe: enrobeFields, rocher: rocherFields, dust: dustFields, foil: foilFields, paper: paperFields }[s]();
  }
  return FIELDS[s]!;
}

const STRENGTH: Record<Surface, number> = { enrobe: 0.9, rocher: 7, dust: 2.5, foil: 6, paper: 2.2 };
const NORMALS: Partial<Record<Surface, THREE.Texture>> = {};
const ROUGHS: Partial<Record<Surface, THREE.Texture>> = {};

function normalTex(s: Surface) {
  return (NORMALS[s] ??= tex(normalFrom(fields(s).h, STRENGTH[s]), false));
}
function roughTex(s: Surface) {
  return (ROUGHS[s] ??= tex(grayFrom(fields(s).rough), false));
}

const NUT = '#b98552';
const ALBEDOS = new Map<string, THREE.Texture>();
function albedoTex(s: Surface, color: string) {
  const key = `${s}|${color}`;
  let t = ALBEDOS.get(key);
  if (!t) {
    const f = fields(s);
    t = tex(albedoFrom(color, f.shade, f.mix ? { color: NUT, mix: f.mix } : undefined), true);
    ALBEDOS.set(key, t);
  }
  return t;
}

/** Répétition par surface (UV 0..1 par face / sphère). */
const REPEAT: Record<Surface, number> = { enrobe: 1, rocher: 2, dust: 2, foil: 2, paper: 1 };

function withRepeat(t: THREE.Texture, r: number) {
  if (t.repeat.x === r) return t;
  const c = t.clone();
  c.repeat.set(r, r);
  c.needsUpdate = true;
  return c;
}

/* ------------------------------ matériaux ----------------------------- */

const MATS = new Map<string, THREE.MeshPhysicalMaterial>();

/**
 * Matériau PBR pour une surface donnée.
 * `scale` multiplie la répétition (pièces allongées / grandes papillotes).
 */
export function surfaceMat(s: Surface, color: string, scale = 1) {
  const key = `${s}|${color}|${scale}`;
  const hit = MATS.get(key);
  if (hit) return hit;
  const r = REPEAT[s] * scale;
  const map = withRepeat(albedoTex(s, color), r);
  const normalMap = withRepeat(normalTex(s), r);
  const roughnessMap = withRepeat(roughTex(s), r);
  let m: THREE.MeshPhysicalMaterial;
  if (s === 'foil') {
    m = new THREE.MeshPhysicalMaterial({
      map,
      normalMap,
      normalScale: new THREE.Vector2(1, 1),
      roughnessMap,
      roughness: 1,
      metalness: 1,
      envMapIntensity: 1.6,
      clearcoat: 0.25,
      clearcoatRoughness: 0.2,
    });
  } else if (s === 'paper') {
    m = new THREE.MeshPhysicalMaterial({
      map,
      normalMap,
      roughnessMap,
      roughness: 1,
      specularIntensity: 0.45,
      sheen: 0.25,
      sheenRoughness: 0.6,
      sheenColor: new THREE.Color(color).lerp(new THREE.Color('#ffffff'), 0.4),
      envMapIntensity: 0.6,
    });
  } else if (s === 'dust') {
    m = new THREE.MeshPhysicalMaterial({
      map,
      normalMap,
      roughnessMap,
      roughness: 1,
      specularIntensity: 0.15,
      sheen: 0.6,
      sheenRoughness: 0.8,
      sheenColor: new THREE.Color(color).lerp(new THREE.Color('#d9b08a'), 0.5),
    });
  } else {
    const rocher = s === 'rocher';
    m = new THREE.MeshPhysicalMaterial({
      map,
      normalMap,
      normalScale: new THREE.Vector2(rocher ? 1 : 0.35, rocher ? 1 : 0.35),
      roughnessMap,
      roughness: 1,
      ior: 1.55,
      specularIntensity: 0.9,
      // Vernis tempéré : reflet net par-dessus le grain
      clearcoat: rocher ? 0.25 : 0.7,
      clearcoatRoughness: rocher ? 0.35 : 0.08,
      sheen: 0.18,
      sheenRoughness: 0.5,
      sheenColor: new THREE.Color('#a67c52'),
      envMapIntensity: 1.1,
    });
  }
  MATS.set(key, m);
  return m;
}

/* -------------------------------- décors ------------------------------ */

const GOLD_LEAF = '#e0b65c';

function lum(hex: string) {
  const c = new THREE.Color(hex);
  return 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
}

/** Décor dessus (UV 0..1 non tuilé) : albedo + relief + métal + rugosité. */
function decorCanvases(d: Decor, base: string, seed: number) {
  const S = 512;
  const col = canvas2d(S);
  const bump = canvas2d(S);
  const metal = canvas2d(S);
  const rough = canvas2d(S);
  const r = mulberry(seed * 977 + d.length);
  col.ctx.fillStyle = base;
  col.ctx.fillRect(0, 0, S, S);
  bump.ctx.fillStyle = '#000';
  bump.ctx.fillRect(0, 0, S, S);
  metal.ctx.fillStyle = '#000';
  metal.ctx.fillRect(0, 0, S, S);
  rough.ctx.fillStyle = '#3a3a3a';
  rough.ctx.fillRect(0, 0, S, S);
  const all = [col.ctx, bump.ctx, metal.ctx, rough.ctx];
  const light = lum(base) > 0.35;

  if (d === 'drizzle') {
    // Zébrures : fils de chocolat contrasté en diagonale
    const ink = light ? '#3a1f12' : '#efe2cb';
    const n = 5 + Math.floor(r() * 3);
    for (let k = 0; k < n; k++) {
      const off = (k / (n - 1) - 0.5) * S * 0.9 + (r() - 0.5) * 18;
      const wv = 3 + r() * 3;
      for (const [ctx, style, lw] of [
        [col.ctx, ink, wv],
        [bump.ctx, '#ffffff', wv + 2],
        [rough.ctx, '#2c2c2c', wv],
      ] as const) {
        ctx.strokeStyle = style;
        ctx.lineWidth = lw;
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (let t = -0.1; t <= 1.1; t += 0.02) {
          const x = t * S;
          const y = S / 2 + off + (x - S / 2) * 0.55 + Math.sin(t * 9 + k) * 6;
          if (t <= -0.1) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    }
  } else if (d === 'leaf') {
    // Feuille d'or : éclat irrégulier froissé, légèrement décentré
    const cx = S * (0.45 + r() * 0.15);
    const cy = S * (0.4 + r() * 0.15);
    const R = S * (0.13 + r() * 0.06);
    const pts = Array.from({ length: 14 }, (_, k) => {
      const a = (k / 14) * Math.PI * 2;
      const rr = R * (0.55 + r() * 0.65);
      return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.8] as const;
    });
    for (const [ctx, style] of [
      [col.ctx, GOLD_LEAF],
      [metal.ctx, '#ffffff'],
      [bump.ctx, '#8a8a8a'],
      [rough.ctx, '#4a4a4a'],
    ] as const) {
      ctx.fillStyle = style;
      ctx.beginPath();
      pts.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.closePath();
      ctx.fill();
    }
    // Paillettes satellites
    for (let k = 0; k < 9; k++) {
      const x = cx + (r() - 0.5) * R * 3.2;
      const y = cy + (r() - 0.5) * R * 2.6;
      const s = 3 + r() * 7;
      for (const [ctx, style] of [
        [col.ctx, GOLD_LEAF],
        [metal.ctx, '#ffffff'],
        [bump.ctx, '#7a7a7a'],
      ] as const) {
        ctx.fillStyle = style;
        ctx.fillRect(x, y, s, s * (0.5 + r()));
      }
    }
  } else if (d === 'nibs') {
    // Grué / éclats caramélisés parsemés
    for (let k = 0; k < 140; k++) {
      const x = S * (0.12 + r() * 0.76);
      const y = S * (0.12 + r() * 0.76);
      const s = 5 + r() * 12;
      const a = r() * Math.PI;
      const tone = r() > 0.5 ? '#c08a4f' : r() > 0.5 ? '#7a4422' : '#e3c08b';
      for (const [ctx, style] of [
        [col.ctx, tone],
        [bump.ctx, `rgb(${150 + r() * 105},${150 + r() * 105},${150 + r() * 105})`],
        [rough.ctx, '#a8a8a8'],
      ] as const) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(a);
        ctx.fillStyle = style;
        ctx.beginPath();
        ctx.moveTo(-s / 2, 0);
        ctx.lineTo(0, -s * 0.35);
        ctx.lineTo(s / 2, s * 0.05);
        ctx.lineTo(0, s * 0.4);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }
  } else {
    // Transfert : rameau de feuilles or imprimé (beurre de cacao coloré)
    const ink = light ? '#7a4a2a' : '#c9a35a';
    for (const ctx of all) ctx.save();
    for (const [ctx, style] of [
      [col.ctx, ink],
      [metal.ctx, light ? '#000' : '#9a9a9a'],
      [bump.ctx, '#303030'],
      [rough.ctx, '#5a5a5a'],
    ] as const) {
      ctx.strokeStyle = ctx.fillStyle = style;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(S * 0.1, S * 0.85);
      ctx.quadraticCurveTo(S * 0.5, S * 0.55, S * 0.9, S * 0.12);
      ctx.stroke();
      for (let k = 1; k < 8; k++) {
        const t = k / 8;
        const x = S * (0.1 + 0.8 * t);
        const y = S * (0.85 - 0.73 * t) + Math.sin(t * Math.PI) * -S * 0.06;
        for (const side of [-1, 1]) {
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(-0.75 + side * 0.9);
          ctx.beginPath();
          ctx.ellipse(S * 0.07, 0, S * 0.07, S * 0.025, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
    }
    for (const ctx of all) ctx.restore();
  }
  // Fond légèrement marbré sous le décor (enrobage)
  const f = fields('enrobe');
  const img = col.ctx.getImageData(0, 0, S, S);
  for (let i = 0; i < S * S; i++) {
    const k = f.shade[i];
    img.data[i * 4] *= k;
    img.data[i * 4 + 1] *= k;
    img.data[i * 4 + 2] *= k;
  }
  col.ctx.putImageData(img, 0, 0);
  bump.ctx.filter = 'blur(1.5px)';
  bump.ctx.drawImage(bump.c, 0, 0);
  return { col: col.c, bump: bump.c, metal: metal.c, rough: rough.c };
}

const DECOR_MATS = new Map<string, THREE.MeshPhysicalMaterial>();

/** Matériau dessus décoré (même enrobage + décor). */
export function decorMat(d: Decor, base: string, seed = 1) {
  const key = `${d}|${base}|${seed % 3}`;
  const hit = DECOR_MATS.get(key);
  if (hit) return hit;
  const c = decorCanvases(d, base, seed % 3);
  const clamp = (t: THREE.Texture) => {
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    return t;
  };
  const m = new THREE.MeshPhysicalMaterial({
    map: clamp(tex(c.col, true)),
    bumpMap: clamp(tex(c.bump, false)),
    bumpScale: 1.2,
    metalnessMap: clamp(tex(c.metal, false)),
    metalness: 1,
    roughnessMap: clamp(tex(c.rough, false)),
    roughness: 1,
    ior: 1.55,
    specularIntensity: 0.9,
    clearcoat: d === 'nibs' ? 0.3 : 0.65,
    clearcoatRoughness: 0.1,
    sheen: 0.15,
    sheenColor: new THREE.Color('#a67c52'),
    envMapIntensity: 1.1,
  });
  DECOR_MATS.set(key, m);
  return m;
}

/* ------------------------------ géométries ---------------------------- */

/** Icosaèdre bruité multi-octave : rocher (aplati) ou florentin (galette). */
export function noisyBlob(seed: number, flat: number, amp: number) {
  const g = new THREE.IcosahedronGeometry(1, 4);
  const p = g.getAttribute('position');
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n =
      Math.sin(v.x * 7 + seed) * Math.cos(v.y * 5 + seed * 0.7) * Math.sin(v.z * 6 + seed) * 0.6 +
      Math.sin(v.x * 17 + seed) * Math.cos(v.y * 13 + seed * 0.7) * Math.sin(v.z * 19 + seed) * 0.3 +
      Math.abs(Math.sin(v.x * 31 + v.z * 27 + seed * 1.3)) * 0.25;
    v.multiplyScalar(1 + amp * n);
    p.setXYZ(i, v.x, v.y * flat, v.z);
  }
  g.computeVertexNormals();
  return g;
}

/**
 * Froisse une géométrie (papillote) : déplacement radial fonction de la position
 * seule, donc les sommets dupliqués aux arêtes restent soudés.
 */
export function crumpleGeometry(g: THREE.BufferGeometry, amp: number, seed: number) {
  g.computeBoundingBox();
  const bb = g.boundingBox!;
  const size = bb.getSize(new THREE.Vector3());
  const m = Math.max(size.x, size.y, size.z);
  const p = g.getAttribute('position');
  const v = new THREE.Vector3();
  const d = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const x = v.x / m;
    const y = v.y / m;
    const z = v.z / m;
    const n =
      Math.sin(x * 23 + seed) * Math.sin(y * 19 + seed * 1.3) * Math.sin(z * 21 + seed * 0.7) +
      0.5 * Math.sin(x * 47 - z * 31 + seed) * Math.sin(y * 41 + seed * 2.1);
    d.set(x / (size.x / m), y / (size.y / m), z / (size.z / m));
    const l = d.length() || 1;
    v.addScaledVector(d.divideScalar(l), n * amp * m * 0.5);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}
