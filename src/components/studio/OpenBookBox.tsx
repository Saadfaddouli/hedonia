import { useLayoutEffect, useMemo, type ReactElement } from 'react';
import { RoundedBox, useTexture } from '@react-three/drei';
import * as THREE from 'three';

/** cm → unités scène (CC3 28 cm ≈ 0.73). */
const CM = 0.026;

export type BookBoxDims = { w: number; d: number; h: number };

const TEX = '/3d/textures/cc3';
const PAPER = '/3d/textures/paper';

const GREEN = '#7da390';
const INNER_BLACK = '#161817';
const CHOCO = {
  dark: '#2a160e',
  milk: '#6a3d25',
  white: '#e8dcc5',
  matcha: '#3d8b78',
};

function useBookTextures() {
  const [top, inner, side, paperNor] = useTexture([
    `${TEX}/cc3-lid.jpg`,
    `${TEX}/cc3-lid-inner.jpg`,
    `${TEX}/cc3-side.jpg`,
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
  return { top, inner, side, paperNor };
}

function paperMat(map: THREE.Texture | null, normal: THREE.Texture, color = '#ffffff') {
  return new THREE.MeshPhysicalMaterial({
    color: map ? color : GREEN,
    map,
    normalMap: normal,
    normalScale: new THREE.Vector2(0.25, 0.25),
    roughness: 0.92,
    metalness: 0,
    specularIntensity: 0.35,
    sheen: 0.04,
    sheenColor: new THREE.Color('#9fbfae'),
    envMapIntensity: 0.5,
  });
}

/** Ordre faces BoxGeometry : +x, -x, +y, -y, +z, -z */
type Faces = [THREE.Material, THREE.Material, THREE.Material, THREE.Material, THREE.Material, THREE.Material];

function Slab({ size, position, faces }: { size: [number, number, number]; position: [number, number, number]; faces: Faces }) {
  return (
    <mesh position={position} material={faces} castShadow receiveShadow>
      <boxGeometry args={size} />
    </mesh>
  );
}

type Piece = { kind: 'disc' | 'rocher' | 'bar' | 'cube'; color: string };
const COMPARTMENTS: Piece[] = [
  { kind: 'rocher', color: CHOCO.milk },
  { kind: 'bar', color: CHOCO.milk },
  { kind: 'disc', color: CHOCO.dark },
  { kind: 'bar', color: CHOCO.milk },
  { kind: 'cube', color: CHOCO.matcha },
  { kind: 'rocher', color: CHOCO.milk },
  { kind: 'disc', color: CHOCO.white },
  { kind: 'disc', color: CHOCO.milk },
  { kind: 'bar', color: CHOCO.dark },
];

function chocoMat(color: string, kind: Piece['kind']) {
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness: kind === 'rocher' ? 0.75 : 0.32,
    clearcoat: kind === 'rocher' ? 0.1 : 0.55,
    clearcoatRoughness: 0.25,
    sheen: 0.3,
    sheenRoughness: 0.5,
    sheenColor: new THREE.Color('#a67c52'),
  });
}

function Compartment({ cell, piece, floorY, seed }: { cell: number; piece: Piece; floorY: number; seed: number }) {
  const mat = useMemo(() => chocoMat(piece.color, piece.kind), [piece]);
  const rocher = useMemo(() => {
    const g = new THREE.IcosahedronGeometry(1, 3);
    const p = g.getAttribute('position');
    const v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const n = Math.sin(v.x * 17 + seed) * Math.cos(v.y * 13) * Math.sin(v.z * 19 + seed);
      v.multiplyScalar(1 + 0.12 * n);
      p.setXYZ(i, v.x, v.y * 0.8, v.z);
    }
    g.computeVertexNormals();
    return g;
  }, [seed]);

  const cols = 3;
  const rows = 3;
  const sx = cell / cols;
  const sz = cell / rows;
  const items: ReactElement[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = -cell / 2 + sx * (c + 0.5);
      const z = -cell / 2 + sz * (r + 0.5);
      const k = `${r}-${c}`;
      const jitter = ((seed * 7 + r * 3 + c * 5) % 5) * 0.08;
      if (piece.kind === 'disc') {
        // Palets en écailles, inclinés vers l'avant comme dans l'écrin
        items.push(
          <mesh key={k} position={[x, floorY + sx * 0.3, z]} rotation={[0.6, jitter * 0.5, 0]} material={mat} castShadow receiveShadow>
            <cylinderGeometry args={[sx * 0.48, sx * 0.48, sx * 0.13, 40]} />
          </mesh>,
        );
      } else if (piece.kind === 'rocher') {
        items.push(
          <mesh key={k} geometry={rocher} position={[x, floorY + sx * 0.34, z]} scale={sx * 0.52} rotation={[0, jitter * 4, 0]} material={mat} castShadow receiveShadow />,
        );
      } else {
        const bar = piece.kind === 'bar';
        items.push(
          <RoundedBox
            key={k}
            args={bar ? [sx * 0.92, sx * 0.4, sz * 0.8] : [sx * 0.8, sx * 0.62, sz * 0.8]}
            radius={sx * 0.07}
            smoothness={3}
            position={[x, floorY + (bar ? sx * 0.2 : sx * 0.31), z]}
            rotation={[0, jitter, 0]}
            material={mat}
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
 * Boîte « livre » CC (Carré de Cachemire) : fond + dos + couvercle à charnière,
 * bac noir 3×3, intérieur couvercle = motif + logo Hédonia.
 */
export default function OpenBookBox({ dims, open = 1.86, filled = true }: { dims: BookBoxDims; open?: number; filled?: boolean }) {
  const tex = useBookTextures();
  const W = dims.w * CM;
  const D = dims.d * CM;
  const H = dims.h * CM;
  const t = 0.3 * CM;
  const m = 0.35 * CM;
  const tw = 0.25 * CM;
  const Wl = W + 2 * m;
  const Dl = D + 2 * m;

  const mats = useMemo(() => {
    const plain = paperMat(null, tex.paperNor);
    const black = new THREE.MeshPhysicalMaterial({ color: INNER_BLACK, roughness: 1, specularIntensity: 0.3, envMapIntensity: 0.15 });
    const side = paperMat(tex.side, tex.paperNor);
    const top = paperMat(tex.top, tex.paperNor);
    const inner = paperMat(tex.inner, tex.paperNor);
    return { plain, black, side, top, inner };
  }, [tex]);

  const { plain: P, black: K, side: S } = mats;
  // Faux fond : les pralines affleurent sous le haut des croisillons
  const floorY = t + H * 0.38;
  const innerW = W - 2 * tw;
  const innerD = D - 2 * tw;
  const div = 0.18 * CM;
  const cell = (innerW - 2 * div) / 3;
  const cellD = (innerD - 2 * div) / 3;
  const divH = H * 0.92 - (floorY - t);

  return (
    <group position={[0, 0, Dl * 0.12]}>
      {/* Fond (planche) */}
      <Slab size={[Wl, t, Dl]} position={[0, t / 2, 0]} faces={[P, P, P, P, P, P]} />
      {/* Dos / charnière */}
      <Slab size={[Wl, H + t, t]} position={[0, t + (H + t) / 2 - t / 2, -Dl / 2 - t / 2]} faces={[P, P, P, P, P, P]} />

      {/* Bac : murs imprimés dehors, noirs dedans */}
      <Slab size={[W, H, tw]} position={[0, t + H / 2, D / 2 - tw / 2]} faces={[P, P, P, P, S, K]} />
      <Slab size={[W, H, tw]} position={[0, t + H / 2, -D / 2 + tw / 2]} faces={[P, P, P, P, K, S]} />
      <Slab size={[tw, H, D - 2 * tw]} position={[W / 2 - tw / 2, t + H / 2, 0]} faces={[S, K, P, P, P, P]} />
      <Slab size={[tw, H, D - 2 * tw]} position={[-W / 2 + tw / 2, t + H / 2, 0]} faces={[K, S, P, P, P, P]} />
      {/* Faux fond du bac */}
      <Slab size={[innerW, floorY - t, innerD]} position={[0, t + (floorY - t) / 2, 0]} faces={[K, K, K, K, K, K]} />
      {/* Croisillons 3×3 */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <Slab size={[div, divH, innerD]} position={[s * (cell / 2 + div / 2), floorY + divH / 2, 0]} faces={[K, K, K, K, K, K]} />
          <Slab size={[innerW, divH, div]} position={[0, floorY + divH / 2, s * (cellD / 2 + div / 2)]} faces={[K, K, K, K, K, K]} />
        </group>
      ))}

      {filled
        ? COMPARTMENTS.map((piece, i) => {
            const cx = (i % 3) - 1;
            const cz = Math.floor(i / 3) - 1;
            return (
              <group key={i} position={[cx * (cell + div), 0, cz * (cellD + div)]}>
                <Compartment cell={Math.min(cell, cellD) * 0.92} piece={piece} floorY={floorY} seed={i + 1} />
              </group>
            );
          })
        : null}

      {/* Couvercle : pivot sur l'arête haute du dos */}
      <group position={[0, t + H + t, -Dl / 2]} rotation-x={-open}>
        <Slab size={[Wl, t, Dl]} position={[0, -t / 2, Dl / 2]} faces={[P, P, mats.top, mats.inner, P, P]} />
      </group>
    </group>
  );
}
