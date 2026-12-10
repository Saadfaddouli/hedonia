import * as THREE from 'three';

/** Billes Lakrids : poudrage sucre/cacao (grain + velours) ou nacré (paillettes irisées). */
const S = 512;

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

/** Champ de hauteur : grains (bosses gaussiennes) + ondulation basse fréquence, raccord en tuile. */
function grains(seed: number, count: number, rMin: number, rMax: number, low: number) {
  const h = new Float32Array(S * S);
  const r = mulberry(seed);
  for (let n = 0; n < count; n++) {
    const cx = r() * S;
    const cy = r() * S;
    const rad = rMin + r() * (rMax - rMin);
    const amp = 0.4 + r() * 0.6;
    const ext = Math.ceil(rad * 2);
    for (let dy = -ext; dy <= ext; dy++)
      for (let dx = -ext; dx <= ext; dx++) {
        const d2 = (dx * dx + dy * dy) / (rad * rad);
        if (d2 > 4) continue;
        const x = (((Math.floor(cx) + dx) % S) + S) % S;
        const y = (((Math.floor(cy) + dy) % S) + S) % S;
        h[y * S + x] += amp * Math.exp(-d2 * 1.6);
      }
  }
  const lows = Array.from({ length: 6 }, () => [1 + Math.floor(r() * 3), 1 + Math.floor(r() * 3), r() * 6.28] as const);
  let max = 0;
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      let w = 0;
      for (const [fx, fy, ph] of lows) w += Math.sin(((x * fx + y * fy) / S) * Math.PI * 2 + ph);
      const i = y * S + x;
      h[i] += (w / lows.length) * low;
      max = Math.max(max, h[i]);
    }
  for (let i = 0; i < h.length; i++) h[i] = Math.max(0, h[i] / max);
  return h;
}

function normalMap(h: Float32Array, strength: number) {
  const d = new Uint8Array(S * S * 4);
  const at = (x: number, y: number) => h[(((y % S) + S) % S) * S + (((x % S) + S) % S)];
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const nx = (at(x - 1, y) - at(x + 1, y)) * strength;
      const ny = (at(x, y - 1) - at(x, y + 1)) * strength;
      const l = Math.hypot(nx, ny, 1);
      const i = (y * S + x) * 4;
      d[i] = (nx / l) * 127 + 128;
      d[i + 1] = (ny / l) * 127 + 128;
      d[i + 2] = (1 / l) * 127 + 128;
      d[i + 3] = 255;
    }
  return tex(new THREE.DataTexture(d, S, S), false);
}

function tex<T extends THREE.Texture>(t: T, srgb: boolean) {
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = 8;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.needsUpdate = true;
  return t;
}

/** Albédo : teinte × relief, cristaux de sucre clairs et éclats de cacao sombres. */
function albedo(color: string, h: Float32Array, seed: number, light: number, dark: number, crystal: string) {
  const c = new THREE.Color(color).convertLinearToSRGB();
  const k = new THREE.Color(crystal).convertLinearToSRGB();
  const d = new Uint8Array(S * S * 4);
  const r = mulberry(seed);
  for (let i = 0; i < S * S; i++) {
    let f = 0.84 + 0.3 * h[i] + (r() - 0.5) * 0.08;
    let R = c.r * f;
    let G = c.g * f;
    let B = c.b * f;
    const p = r();
    if (p < light) {
      const m = 0.35 + r() * 0.45;
      R += (k.r - R) * m;
      G += (k.g - G) * m;
      B += (k.b - B) * m;
    } else if (p < light + dark) {
      f = 0.55 + r() * 0.2;
      R *= f;
      G *= f;
      B *= f;
    }
    const j = i * 4;
    d[j] = Math.min(255, R * 255);
    d[j + 1] = Math.min(255, G * 255);
    d[j + 2] = Math.min(255, B * 255);
    d[j + 3] = 255;
  }
  return tex(new THREE.DataTexture(d, S, S), true);
}

let DUST_H: Float32Array | null = null;
let PEARL_H: Float32Array | null = null;
let DUST_N: THREE.Texture | null = null;
let PEARL_N: THREE.Texture | null = null;
const MATS = new Map<string, THREE.MeshPhysicalMaterial>();

function rep<T extends THREE.Texture>(t: T, n: number) {
  t.repeat.set(n, n);
  return t;
}

export function ballMat(finish: 'dust' | 'pearl', color: string) {
  const key = `${finish}|${color}`;
  const hit = MATS.get(key);
  if (hit) return hit;
  let m: THREE.MeshPhysicalMaterial;
  if (finish === 'dust') {
    DUST_H ??= grains(17, 26000, 0.8, 2.4, 0.18);
    DUST_N ??= rep(normalMap(DUST_H, 2.2), 2);
    m = new THREE.MeshPhysicalMaterial({
      map: rep(albedo(color, DUST_H, 5, 0.035, 0.03, '#f4e6cf'), 2),
      normalMap: DUST_N,
      normalScale: new THREE.Vector2(1.1, 1.1),
      roughness: 0.93,
      specularIntensity: 0.2,
      // Poudre : rétro-diffusion veloutée sur la silhouette.
      sheen: 1,
      sheenRoughness: 0.42,
      sheenColor: new THREE.Color(color).lerp(new THREE.Color('#f1dcc0'), 0.55),
      envMapIntensity: 0.7,
    });
  } else {
    PEARL_H ??= grains(29, 9000, 1.5, 4, 0.35);
    PEARL_N ??= rep(normalMap(PEARL_H, 1.4), 2);
    m = new THREE.MeshPhysicalMaterial({
      map: rep(albedo(color, PEARL_H, 9, 0.05, 0.01, '#ffffff'), 2),
      normalMap: PEARL_N,
      normalScale: new THREE.Vector2(0.35, 0.35),
      metalness: 0.45,
      roughness: 0.3,
      clearcoat: 1,
      clearcoatRoughness: 0.12,
      iridescence: 0.45,
      iridescenceIOR: 1.35,
      iridescenceThicknessRange: [200, 520],
      sheen: 0.3,
      sheenColor: new THREE.Color('#ffffff'),
      envMapIntensity: 1.35,
    });
  }
  MATS.set(key, m);
  return m;
}

/** Variation de teinte par bille (fait main). */
export function ballTint(i: number) {
  const f = Math.abs(Math.sin(i * 91.345 + 7.1) * 43758.5453) % 1;
  return new THREE.Color().setScalar(0.9 + f * 0.16);
}
