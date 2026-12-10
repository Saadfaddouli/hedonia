import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactElement, type Ref } from 'react';
import { useFrame } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { CHOCO, type BookDesign, type Decor, type GridPiece, type Row } from './boxDesigns';
import { crumpleGeometry, decorMat, noisyBlob, surfaceMat } from './chocoSurface';
import { useBonbon, useDoree, useVague } from './glbPieces';
import { loadFaceImages, renderFace, type Personalization } from './personalization';

const RIBBON_CM = 2.6;
const RIBBON_TEX_CM = 60;

type PersonalFaces = { cover: THREE.Texture | null; inner: THREE.Texture; spine: THREE.Texture; ribbon: THREE.Texture };

export function canvasTex(c: HTMLCanvasElement) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Faces personnalisées (canvas partagé avec la vue 2D) → textures. */
function usePersonalFaces(design: BookDesign, p: Personalization | undefined, onReady?: () => void) {
  const [faces, setFaces] = useState<PersonalFaces | null>(null);
  const ready = useRef(onReady);
  ready.current = onReady;
  useEffect(() => {
    if (!p?.on) {
      setFaces(null);
      ready.current?.();
      return;
    }
    let dead = false;
    const id = window.setTimeout(async () => {
      const im = await loadFaceImages(p);
      if (dead) return;
      const [w, d, h] = design.cm;
      const ribbon = canvasTex(renderFace('ribbon', RIBBON_TEX_CM, RIBBON_CM, p, im));
      ribbon.wrapS = ribbon.wrapT = THREE.RepeatWrapping;
      setFaces({
        cover: p.cover.mode === 'catalogue' && !p.cover.motif ? null : canvasTex(renderFace('cover', w + 0.7, d + 0.7, p, im)),
        inner: canvasTex(renderFace('inner', w + 0.7, d + 0.7, p, im)),
        spine: canvasTex(renderFace('spine', w + 0.7, h + 0.6, p, im)),
        ribbon,
      });
      ready.current?.();
    }, 60);
    return () => {
      dead = true;
      window.clearTimeout(id);
    };
  }, [design.cm, p]);
  useEffect(
    () => () => {
      if (!faces) return;
      for (const t of [faces.cover, faces.inner, faces.spine, faces.ribbon]) t?.dispose();
    },
    [faces],
  );
  return faces;
}

/** Boucle de nœud = bande plate (largeur 1 sur z) suivant une goutte dans le plan XY, longueur 1. */
const BOW_LOOP = (() => {
  const N = 64;
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * Math.PI * 2;
    const k = (1 - Math.cos(a)) / 2;
    const x = k;
    const y = 0.62 * Math.sin(a) * k;
    pos.push(x, y, -0.5, x, y, 0.5);
    uv.push(i / N, 0, i / N, 1);
    if (i < N) {
      const b = i * 2;
      idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
})();

/** Ruban satin croisé + nœud, posé sur le dessus du couvercle (repère local couvercle). */
export function Ribbon({
  Wl,
  Dl,
  tex,
  color,
  fx = -0.24,
  fz = 0.7,
  drop = 0,
  backZ = 0,
  dropRef,
}: {
  Wl: number;
  Dl: number;
  tex: THREE.Texture;
  color: string;
  /** Croisement : x en fraction de Wl (centre 0), z en fraction de Dl (0 = charnière). */
  fx?: number;
  fz?: number;
  /** Retombée verticale sur les 4 faces (hauteur sous le dessus). */
  drop?: number;
  /** Face arrière décalée (épaisseur du dos). */
  backZ?: number;
  dropRef?: Ref<THREE.Group>;
}) {
  const rw = RIBBON_CM * CM;
  const x = Wl * fx;
  const z = Dl * fz;
  const { alongX, alongZ, satin } = useMemo(() => {
    const ax = tex.clone();
    ax.repeat.set(Wl / (RIBBON_TEX_CM * CM), 1);
    ax.needsUpdate = true;
    const az = tex.clone();
    az.center.set(0.5, 0.5);
    az.rotation = Math.PI / 2;
    az.repeat.set(Dl / (RIBBON_TEX_CM * CM), 1);
    az.needsUpdate = true;
    const glow = new THREE.Color(color).lerp(new THREE.Color('#ffffff'), 0.35);
    const mk = (map: THREE.Texture | null) =>
      new THREE.MeshPhysicalMaterial({
        map,
        color: map ? '#ffffff' : color,
        roughness: 0.42,
        sheen: 0.35,
        sheenRoughness: 0.35,
        sheenColor: glow,
        specularIntensity: 0.5,
        side: THREE.DoubleSide,
      });
    return { alongX: mk(ax), alongZ: mk(az), satin: mk(null) };
  }, [tex, Wl, Dl, color]);
  const y = 0.0006;
  return (
    <group>
      <mesh material={alongX} position={[0, y, z]} rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[Wl + 0.002, rw]} />
      </mesh>
      <mesh material={alongZ} position={[x, y * 2, Dl / 2]} rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[rw, Dl + 0.002]} />
      </mesh>
      {drop > 0 ? (
        <group ref={dropRef} position-y={-drop / 2 + y}>
          {(
            [
              [x, Dl + y, 0, rw],
              [x, -backZ - y, Math.PI, rw],
              [Wl / 2 + y, z, Math.PI / 2, rw],
              [-Wl / 2 - y, z, -Math.PI / 2, rw],
            ] as const
          ).map(([px, pz, ry, wd], i) => (
            <mesh key={i} material={satin} position={[px, 0, pz]} rotation-y={ry} receiveShadow>
              <planeGeometry args={[wd, drop + y]} />
            </mesh>
          ))}
        </group>
      ) : null}
      <group position={[x, y * 3, z]} scale={THREE.MathUtils.clamp(Math.min(Wl, Dl) / (21 * CM), 0.55, 1)}>
        {[-1, 1].map((s) =>
          [0, 1].map((j) => (
            <group key={`${s}${j}`} rotation-y={(s < 0 ? Math.PI : 0) + (j ? 0.55 : -0.25) * s}>
              <group rotation-z={j ? 0.5 : 0.28} position-y={rw * 0.5}>
                <mesh geometry={BOW_LOOP} material={satin} rotation-x={Math.PI / 2} scale={[rw * (j ? 2 : 2.5), rw * (j ? 1.3 : 1.6), rw * 0.95]} castShadow receiveShadow />
              </group>
            </group>
          )),
        )}
        {[-1, 1].map((s) => (
          <mesh key={`t${s}`} material={satin} position={[s * rw * 0.7 + rw * 0.4, 0.0004, rw * 1.7]} rotation={[-Math.PI / 2, 0, s * 0.38 - 0.2]} castShadow receiveShadow>
            <planeGeometry args={[rw * 0.95, rw * 3.4]} />
          </mesh>
        ))}
        <mesh material={satin} position={[0, rw * 0.22, 0]} scale={[1.1, 0.6, 0.9]} castShadow>
          <sphereGeometry args={[rw * 0.5, 20, 14]} />
        </mesh>
      </group>
    </group>
  );
}

/** cm → unités scène (CC3 28 cm ≈ 0.73). */
export const CM = 0.026;

const TEX = '/3d/textures/cc3';
const ART = '/3d/textures/art';
const PAPER = '/3d/textures/paper';
export const BOARD_EDGE = '#e8dccb';

function useBookTextures() {
  const [top, inner, side, mTop, mInner, mSide, paperNor] = useTexture([
    `${TEX}/cc3-lid.jpg`,
    `${TEX}/cc3-lid-inner.jpg`,
    `${TEX}/cc3-side.jpg`,
    `${TEX}/cc-mask-lid.png`,
    `${TEX}/cc-mask-lid-inner.png`,
    `${TEX}/cc-mask-side.png`,
    `${PAPER}/paper_nor_1k.jpg`,
  ]);
  useLayoutEffect(() => {
    for (const t of [top, inner, side]) {
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      t.needsUpdate = true;
    }
    paperNor.colorSpace = THREE.NoColorSpace;
    paperNor.wrapS = paperNor.wrapT = THREE.RepeatWrapping;
    paperNor.repeat.set(3, 3);
    paperNor.needsUpdate = true;
  }, [top, inner, side, paperNor]);
  return { top, inner, side, mTop, mInner, mSide, paperNor };
}

/** Masque encre (0 papier → 1 encre) recoloré en linéaire → CanvasTexture sRGB. */
function tintMask(mask: THREE.Texture, paper: string, ink: string) {
  const img = mask.image as HTMLImageElement;
  const canvas = document.createElement('canvas');
  canvas.width = img.width;
  canvas.height = img.height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0);
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const p = new THREE.Color(paper);
  const i = new THREE.Color(ink);
  const lut = new Uint8ClampedArray(256 * 3);
  const c = new THREE.Color();
  for (let v = 0; v < 256; v++) {
    c.copy(p).lerp(i, v / 255);
    const s = c.getStyle(THREE.SRGBColorSpace).match(/\d+/g)!;
    lut[v * 3] = +s[0];
    lut[v * 3 + 1] = +s[1];
    lut[v * 3 + 2] = +s[2];
  }
  const d = data.data;
  for (let k = 0; k < d.length; k += 4) {
    const v = d[k];
    d[k] = lut[v * 3];
    d[k + 1] = lut[v * 3 + 1];
    d[k + 2] = lut[v * 3 + 2];
    d[k + 3] = 255;
  }
  ctx.putImageData(data, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

let paperRough: THREE.Texture | null = null;
function paperRoughness() {
  if (paperRough) return paperRough;
  paperRough = new THREE.TextureLoader().load(`${PAPER}/paper_rough_1k.jpg`);
  paperRough.colorSpace = THREE.NoColorSpace;
  paperRough.wrapS = paperRough.wrapT = THREE.RepeatWrapping;
  paperRough.repeat.set(3, 3);
  return paperRough;
}

export function paperMat(map: THREE.Texture | null, normal: THREE.Texture, paper: string) {
  return new THREE.MeshPhysicalMaterial({
    color: map ? '#ffffff' : paper,
    map,
    normalMap: normal,
    normalScale: new THREE.Vector2(0.55, 0.55),
    // Texel moyen ≈ 0.58 → ×1.6 ≈ 0.93, grain ±0.04 (clampé à 1)
    roughnessMap: paperRoughness(),
    roughness: 1.6,
    metalness: 0,
    specularIntensity: 0.35,
    sheen: 0.04,
    sheenColor: new THREE.Color(paper).lerp(new THREE.Color('#ffffff'), 0.3),
    envMapIntensity: 0.5,
  });
}

/** Ordre faces BoxGeometry : +x, -x, +y, -y, +z, -z */
export type Faces = [THREE.Material, THREE.Material, THREE.Material, THREE.Material, THREE.Material, THREE.Material];

export function Slab({ size, position, faces }: { size: [number, number, number]; position: [number, number, number]; faces: Faces }) {
  return (
    <mesh position={position} material={faces} castShadow receiveShadow>
      <boxGeometry args={size} />
    </mesh>
  );
}

/** Enrobage tempéré (miroir) ou rocher (éclats de noisette). */
export function chocoMat(color: string, rough = false) {
  return surfaceMat(rough ? 'rocher' : 'enrobe', color);
}

/** Goutte : base arrondie, pointe effilée (lathe). */
const DROP_GEO = (() => {
  const pts: THREE.Vector2[] = [new THREE.Vector2(0, 0)];
  for (let k = 0; k <= 32; k++) {
    const t = k / 32;
    const r = t < 0.35 ? Math.sin((t / 0.35) * (Math.PI / 2)) : Math.pow((1 - t) / 0.65, 0.85);
    pts.push(new THREE.Vector2(Math.max(r, 0.0001), t));
  }
  return new THREE.LatheGeometry(pts, 56);
})();

type Spot = { p: [number, number, number]; r: [number, number, number] };

/** Bouchées dorées (GLB scanné, couche aluminium + caissette). */
function DoreeSet({ s, color, spots }: { s: number; color: string; spots: Spot[] }) {
  const parts = useDoree(color);
  return (
    <>
      {spots.map((sp, i) => (
        <group key={i} position={sp.p} rotation={sp.r} scale={s}>
          {parts.map((pt, j) => (
            <mesh key={j} geometry={pt.geometry} material={pt.material} castShadow receiveShadow />
          ))}
        </group>
      ))}
    </>
  );
}

/** Papillotes torsadées (GLB scanné, papier recoloré). */
function BonbonSet({ s, color, metal, spots }: { s: number; color: string; metal?: boolean; spots: Spot[] }) {
  const { geometry, material } = useBonbon(color, metal);
  return (
    <>
      {spots.map((sp, i) => (
        <mesh key={i} geometry={geometry} material={material} position={sp.p} rotation={sp.r} scale={s} castShadow receiveShadow />
      ))}
    </>
  );
}

/** Pralines vague (GLB) sous enrobage tempéré procédural. */
function VagueSet({ s, color, spots }: { s: number; color: string; spots: Spot[] }) {
  const geometry = useVague();
  const material = useMemo(() => {
    const m = chocoMat(color).clone();
    m.side = THREE.DoubleSide;
    return m;
  }, [color]);
  return (
    <>
      {spots.map((sp, i) => (
        <mesh key={i} geometry={geometry} material={material} position={sp.p} rotation={sp.r} scale={s} castShadow receiveShadow />
      ))}
    </>
  );
}

/** Pavé arrondi UV 0..1 par face (dessus = index 2), froissé si `crumple`. */
function useBlock(size: [number, number, number], radius: number, crumple = 0, seed = 1) {
  return useMemo(() => {
    const g = new RoundedBoxGeometry(size[0], size[1], size[2], crumple ? 5 : 3, Math.min(radius, Math.min(...size) / 2 - 1e-5));
    if (crumple) crumpleGeometry(g, crumple, seed);
    return g;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size[0], size[1], size[2], radius, crumple, seed]);
}

/** Faces pavé : dessus décoré si `top`. */
function blockFaces(side: THREE.Material, top?: THREE.Material): THREE.Material[] {
  return [side, side, top ?? side, side, side, side];
}

/** Faces cylindre [côté, dessus, dessous] ; dessus décoré si `decor`. */
function discFaces(color: string, decor?: Decor, seed = 1): THREE.Material | THREE.Material[] {
  const side = surfaceMat('enrobe', color);
  return decor ? [side, decorMat(decor, color, seed), side] : side;
}

export function TrayRow({ row, w, len, floorY, seed, wrapMat }: { row: Row; w: number; len: number; floorY: number; seed: number; wrapMat: THREE.Material | null }) {
  const color = row.kind === 'flor' ? CHOCO.caramel : (row.color ?? CHOCO.milk);
  const decor = row.decor ?? (row.gold ? 'leaf' : undefined);
  const mat = useMemo(() => chocoMat(color, row.kind === 'rocher' || row.kind === 'flor'), [color, row.kind]);
  const disc = useMemo(() => (row.kind === 'disc' ? discFaces(color, decor, seed) : null), [row.kind, color, decor, seed]);
  const blob = useMemo(
    () => (row.kind === 'rocher' ? noisyBlob(seed, 0.8, 0.14) : row.kind === 'flor' ? noisyBlob(seed, 0.12, 0.06) : null),
    [row.kind, seed],
  );
  const s = w * 0.88;
  const wrapGeo = useBlock([s, s, w * 0.22], w * 0.05, row.kind === 'wrap' ? 0.05 : 0, seed);
  const pitch = { drop: 0.8, disc: 0.42, rocher: 0.86, wrap: 0.44, flor: 0.44, doree: 0.9, bonbon: 0.75, vague: 0.9 }[row.kind] * w;
  const n = Math.floor(len / pitch);
  const z0 = -((n - 1) * pitch) / 2;
  if (row.kind === 'doree' || row.kind === 'bonbon' || row.kind === 'vague') {
    const spots: Spot[] = Array.from({ length: n }, (_, k) => ({
      p: [0, floorY, z0 + k * pitch],
      r: [0, (((seed * 7 + k * 5) % 7) / 7 - 0.5) * (row.kind === 'doree' ? 6 : 0.3), 0],
    }));
    if (row.kind === 'doree') return <DoreeSet s={w * 0.4} color={color} spots={spots} />;
    if (row.kind === 'vague') return <VagueSet s={w * 0.42} color={color} spots={spots} />;
    return <BonbonSet s={w * 0.45} color={row.wrap?.paper ?? color} metal={row.wrap?.metal} spots={spots} />;
  }
  const items: ReactElement[] = [];
  for (let k = 0; k < n; k++) {
    const z = z0 + k * pitch;
    const j = (((seed * 7 + k * 5) % 7) / 7 - 0.5) * 0.12;
    const key = `${row.kind}-${k}`;
    if (row.kind === 'drop') {
      items.push(
        <mesh key={key} geometry={DROP_GEO} material={mat} position={[0, floorY, z]} rotation={[0.35, j, 0]} scale={[w * 0.42, w * 0.72, w * 0.38]} castShadow receiveShadow />,
      );
    } else if (row.kind === 'disc') {
      const r = w * 0.46;
      items.push(
        <mesh key={key} material={disc!} position={[0, floorY + r * 0.78, z]} rotation={[1.0, j, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[r, r * 0.97, w * 0.1, 48]} />
        </mesh>,
      );
    } else if (row.kind === 'flor') {
      const r = w * 0.46;
      items.push(
        <mesh key={key} geometry={blob!} material={mat} position={[0, floorY + r * 0.8, z]} rotation={[1.05, j * 3, 0]} scale={r} castShadow receiveShadow />,
      );
    } else if (row.kind === 'rocher') {
      items.push(
        <mesh key={key} geometry={blob!} material={mat} position={[0, floorY + w * 0.34, z]} rotation={[0, j * 10, 0]} scale={w * 0.46} castShadow receiveShadow />,
      );
    } else {
      items.push(
        <mesh
          key={key}
          geometry={wrapGeo}
          position={[0, floorY + s * 0.42, z]}
          rotation={[-0.75, j, 0]}
          material={wrapMat ?? undefined}
          castShadow
          receiveShadow
        />,
      );
    }
  }
  return <>{items}</>;
}

/** Papillote : papier froissé (encre optionnelle) ou aluminium froissé. */
export function wrapMat(wrap: NonNullable<Row['wrap']>, map: THREE.Texture | null = null) {
  if (wrap.metal) return surfaceMat('foil', wrap.paper);
  const paper = surfaceMat('paper', wrap.paper);
  if (!map) return paper;
  const m = paper.clone();
  m.map = map;
  m.color.set('#ffffff');
  return m;
}

function pieceMat(piece: GridPiece) {
  if (piece.kind === 'wrap') return piece.metal ? surfaceMat('foil', piece.color) : surfaceMat('paper', piece.color);
  if (piece.kind === 'ball') return piece.metal ? surfaceMat('foil', piece.color) : surfaceMat('dust', piece.color);
  return chocoMat(piece.color, piece.kind === 'rocher');
}

function Compartment({ cell, piece, floorY, seed }: { cell: number; piece: GridPiece; floorY: number; seed: number }) {
  const sx = cell / 3;
  const mat = useMemo(() => pieceMat(piece), [piece]);
  const top = useMemo(() => (piece.decor ? decorMat(piece.decor, piece.color, seed) : undefined), [piece, seed]);
  const faces = useMemo(() => (piece.kind === 'disc' ? discFaces(piece.color, piece.decor, seed) : blockFaces(mat, top)), [piece, mat, top, seed]);
  const rocher = useMemo(() => noisyBlob(seed, 0.8, 0.12), [seed]);
  const bar = useBlock([sx * 0.92, sx * 0.4, sx * 0.8], sx * 0.07);
  const cube = useBlock([sx * 0.8, sx * 0.62, sx * 0.8], sx * 0.07);
  const wrap = useBlock([sx * 0.86, sx * 0.42, sx * 0.86], sx * 0.16, 0.06, seed);
  const glb = piece.kind === 'doree' || piece.kind === 'bonbon' || piece.kind === 'vague' || (piece.kind === 'ball' && piece.metal);
  if (glb) {
    const spots: Spot[] = [];
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        spots.push({ p: [-cell / 2 + sx * (c + 0.5), floorY, -cell / 2 + sx * (r + 0.5)], r: [0, ((seed * 7 + r * 3 + c * 5) % 5) * 0.6, 0] });
      }
    }
    if (piece.kind === 'bonbon') return <BonbonSet s={sx * 0.45} color={piece.color} metal={piece.metal} spots={spots} />;
    if (piece.kind === 'vague') return <VagueSet s={sx * 0.42} color={piece.color} spots={spots} />;
    return <DoreeSet s={sx * 0.4} color={piece.color} spots={spots} />;
  }
  const items: ReactElement[] = [];
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      const x = -cell / 2 + sx * (c + 0.5);
      const z = -cell / 2 + sx * (r + 0.5);
      const k = `${piece.kind}-${r}-${c}`;
      const jitter = ((seed * 7 + r * 3 + c * 5) % 5) * 0.08;
      if (piece.kind === 'disc') {
        items.push(
          <mesh key={k} position={[x, floorY + sx * 0.3, z]} rotation={[0.6, jitter * 0.5, 0]} material={faces} castShadow receiveShadow>
            <cylinderGeometry args={[sx * 0.48, sx * 0.46, sx * 0.13, 48]} />
          </mesh>,
        );
      } else if (piece.kind === 'rocher') {
        items.push(
          <mesh key={k} geometry={rocher} position={[x, floorY + sx * 0.34, z]} scale={sx * 0.52} rotation={[0, jitter * 4, 0]} material={mat} castShadow receiveShadow />,
        );
      } else if (piece.kind === 'ball') {
        items.push(
          <mesh key={k} geometry={rocher} position={[x, floorY + sx * 0.38, z]} scale={sx * 0.4} rotation={[0, jitter * 4, 0]} material={mat} castShadow receiveShadow />,
        );
      } else if (piece.kind === 'wrap') {
        items.push(
          <mesh key={k} geometry={wrap} position={[x, floorY + sx * 0.21, z]} rotation={[0, jitter * 0.6, 0]} material={mat} castShadow receiveShadow />,
        );
      } else {
        const isBar = piece.kind === 'bar';
        items.push(
          <mesh
            key={k}
            geometry={isBar ? bar : cube}
            position={[x, floorY + (isBar ? sx * 0.2 : sx * 0.31), z]}
            rotation={[0, jitter, 0]}
            material={faces}
            castShadow
            receiveShadow
          />,
        );
      }
    }
  }
  return <>{items}</>;
}

/**
 * Boîte « livre » CC : fond + dos + couvercle à charnière,
 * bac (3×3 ou rangées), intérieur couvercle = motif + logo Hédonia.
 */
export default function OpenBookBox({
  design,
  open = 1.86,
  filled = true,
  personal,
  onReady,
}: {
  design: BookDesign;
  open?: number;
  filled?: boolean;
  personal?: Personalization;
  /** Faces personnalisées appliquées (évite d'afficher la couche catalogue avant). */
  onReady?: () => void;
}) {
  const tex = useBookTextures();
  const faces = usePersonalFaces(design, personal, onReady);
  const lid = useRef<THREE.Group>(null);
  const shown = useRef(open);
  const drop = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (!lid.current) return;
    shown.current = THREE.MathUtils.damp(shown.current, open, 5, dt);
    lid.current.rotation.x = -shown.current;
    // Retombées du ruban seulement couvercle posé
    if (drop.current) drop.current.visible = shown.current < 0.02;
  });
  const artMaps = useTexture(design.art ? [`${ART}/${design.art.top}`, `${ART}/${design.art.spine}`] : [`${PAPER}/paper_nor_1k.jpg`]);
  useLayoutEffect(() => {
    if (!design.art) return;
    for (const t of artMaps) {
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      t.needsUpdate = true;
    }
  }, [artMaps, design.art]);
  const [w, d, h] = design.cm;
  const W = w * CM;
  const D = d * CM;
  const H = h * CM;
  const t = 0.3 * CM;
  const m = 0.35 * CM;
  const tw = 0.25 * CM;
  const Wl = W + 2 * m;
  const Dl = D + 2 * m;

  const mats = useMemo(() => {
    const art = design.print === 'art' && design.art;
    const maps =
      design.print === 'photo'
        ? { top: tex.top, inner: tex.inner, side: tex.side }
        : art
          ? { top: artMaps[0], inner: null, side: null }
          : {
              top: tintMask(tex.mTop, design.paper, design.ink),
              inner: tintMask(tex.mInner, design.paper, design.ink),
              side: tintMask(tex.mSide, design.paper, design.ink),
            };
    const interior = new THREE.MeshPhysicalMaterial({ color: design.interior, roughness: 1, specularIntensity: 0.3, envMapIntensity: 0.15 });
    const edge = new THREE.MeshPhysicalMaterial({ color: BOARD_EDGE, roughness: 1, envMapIntensity: 0.3 });
    const wraps = new Map<Row, THREE.Material>();
    if (design.tray.type === 'rows') {
      for (const row of design.tray.rows) {
        if (!row.wrap) continue;
        const map = row.wrap.ink ? tintMask(tex.mTop, row.wrap.paper, row.wrap.ink) : null;
        if (map) {
          map.repeat.set(0.42, 0.42);
          map.offset.set(0.03, 0.03);
        }
        wraps.set(row, wrapMat(row.wrap, map));
      }
    }
    if (faces && personal) {
      const plain = paperMat(null, tex.paperNor, personal.paper);
      return {
        plain,
        side: plain,
        top: faces.cover ? paperMat(faces.cover, tex.paperNor, personal.paper) : paperMat(maps.top, tex.paperNor, design.paper),
        inner: paperMat(faces.inner, tex.paperNor, personal.paper),
        spine: paperMat(faces.spine, tex.paperNor, personal.paper),
        lidEdge: plain,
        interior: new THREE.MeshPhysicalMaterial({ color: personal.interior, roughness: 1, specularIntensity: 0.3, envMapIntensity: 0.15 }),
        edge,
        wraps,
      };
    }
    const plain = paperMat(null, tex.paperNor, design.paper);
    const top = paperMat(maps.top, tex.paperNor, design.paper);
    return {
      plain,
      side: paperMat(maps.side, tex.paperNor, design.paper),
      top,
      inner: paperMat(maps.inner, tex.paperNor, art ? art.lidInner : design.paper),
      spine: art ? paperMat(artMaps[1], tex.paperNor, design.paper) : plain,
      lidEdge: art ? top : plain,
      interior,
      edge,
      wraps,
    };
  }, [tex, design, artMaps, faces, personal]);

  const { plain: P, interior: K, side: S, edge: E, spine: SP, lidEdge: LE } = mats;
  const floorY = t + H * (design.tray.type === 'rows' ? 0.3 : 0.38);
  const innerW = W - 2 * tw;
  const innerD = D - 2 * tw;
  const div = 0.18 * CM;
  const divH = H * 0.92 - (floorY - t);
  const tray = design.tray;

  let fill: ReactElement | null = null;
  if (tray.type === 'grid3') {
    const cell = (innerW - 2 * div) / 3;
    const cellD = (innerD - 2 * div) / 3;
    fill = (
      <>
        {[-1, 1].map((s) => (
          <group key={s}>
            <Slab size={[div, divH, innerD]} position={[s * (cell / 2 + div / 2), floorY + divH / 2, 0]} faces={[K, K, K, K, K, K]} />
            <Slab size={[innerW, divH, div]} position={[0, floorY + divH / 2, s * (cellD / 2 + div / 2)]} faces={[K, K, K, K, K, K]} />
          </group>
        ))}
        {filled
          ? tray.cells.map((piece, i) => (
              <group key={i} position={[((i % 3) - 1) * (cell + div), 0, (Math.floor(i / 3) - 1) * (cellD + div)]}>
                <Compartment cell={Math.min(cell, cellD) * 0.92} piece={piece} floorY={floorY} seed={i + 1} />
              </group>
            ))
          : null}
      </>
    );
  } else {
    const n = tray.rows.length;
    const rowW = (innerW - (n - 1) * div) / n;
    const x0 = -innerW / 2 + rowW / 2;
    // Rangées perpendiculaires à la charnière ; séparateurs = carton à tranche claire
    const rowDivH = H * 0.66;
    fill = (
      <>
        {tray.rows.slice(1).map((_, k) => (
          <Slab
            key={k}
            size={[div, rowDivH, innerD]}
            position={[x0 + (k + 0.5) * (rowW + div), floorY + rowDivH / 2, 0]}
            faces={[K, K, E, K, K, K]}
          />
        ))}
        {filled
          ? tray.rows.map((row, k) => (
              <group key={k} position={[x0 + k * (rowW + div), 0, 0]}>
                <TrayRow row={row} w={rowW} len={innerD * 0.97} floorY={floorY} seed={k + 3} wrapMat={mats.wraps.get(row) ?? null} />
              </group>
            ))
          : null}
      </>
    );
  }

  return (
    <group position={[0, 0, Dl * 0.12]}>
      {/* Fond (planche) */}
      <Slab size={[Wl, t, Dl]} position={[0, t / 2, 0]} faces={[P, P, P, P, P, P]} />
      {/* Dos / charnière */}
      <Slab size={[Wl, H + t, t]} position={[0, t + (H + t) / 2 - t / 2, -Dl / 2 - t / 2]} faces={[P, P, P, P, P, SP]} />

      {/* Bac : murs imprimés dehors, couleur intérieure dedans */}
      <Slab size={[W, H, tw]} position={[0, t + H / 2, D / 2 - tw / 2]} faces={[P, P, K, P, S, K]} />
      <Slab size={[W, H, tw]} position={[0, t + H / 2, -D / 2 + tw / 2]} faces={[P, P, K, P, K, S]} />
      <Slab size={[tw, H, D - 2 * tw]} position={[W / 2 - tw / 2, t + H / 2, 0]} faces={[S, K, K, P, P, P]} />
      <Slab size={[tw, H, D - 2 * tw]} position={[-W / 2 + tw / 2, t + H / 2, 0]} faces={[K, S, K, P, P, P]} />
      {/* Faux fond du bac */}
      <Slab size={[innerW, floorY - t, innerD]} position={[0, t + (floorY - t) / 2, 0]} faces={[K, K, K, K, K, K]} />
      {fill}

      {/* Couvercle : pivot sur l'arête haute du dos */}
      <group ref={lid} position={[0, t + H + t, -Dl / 2]}>
        <Slab size={[Wl, t, Dl]} position={[0, -t / 2, Dl / 2]} faces={[LE, LE, mats.top, mats.inner, LE, P]} />
        {faces && personal?.ribbon.on ? (
          <Ribbon Wl={Wl} Dl={Dl} tex={faces.ribbon} color={personal.ribbon.color} drop={H + 2 * t} backZ={t} dropRef={drop} />
        ) : null}
      </group>
    </group>
  );
}
