import { useMemo } from 'react';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';

const BASE = '/3d/pieces';
const DOREE = `${BASE}/bouchee-doree.glb`;
const BONBON = `${BASE}/papillotes.glb`;
const VAGUE = `${BASE}/praline-vague.glb`;

export type Part = { geometry: THREE.BufferGeometry; material: THREE.MeshStandardMaterial };

/**
 * Meshes GLB → géométries en repère monde, posées sur y=0, centrées,
 * empreinte horizontale max = 2 (même échelle que les pièces procédurales rayon 1).
 * `flat` couche la pièce sur son axe le plus fin.
 */
function normalize(scene: THREE.Object3D, flat: boolean, only?: number): Part[] {
  scene.updateMatrixWorld(true);
  const parts: Part[] = [];
  scene.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    parts.push({ geometry: m.geometry.clone().applyMatrix4(m.matrixWorld), material: m.material as THREE.MeshStandardMaterial });
  });
  const picked = only === undefined ? parts : [parts[only]];
  const box = new THREE.Box3();
  const size = new THREE.Vector3();
  const bounds = () => {
    box.makeEmpty();
    for (const p of picked) {
      p.geometry.computeBoundingBox();
      box.union(p.geometry.boundingBox!);
    }
    return box.getSize(size);
  };
  bounds();
  if (flat) {
    const r = new THREE.Matrix4();
    if (size.x < size.y && size.x <= size.z) r.makeRotationZ(Math.PI / 2);
    else if (size.z < size.y) r.makeRotationX(Math.PI / 2);
    for (const p of picked) p.geometry.applyMatrix4(r);
    bounds();
  }
  const c = box.getCenter(new THREE.Vector3());
  const k = 2 / Math.max(size.x, size.z);
  const m = new THREE.Matrix4().makeScale(k, k, k).multiply(new THREE.Matrix4().makeTranslation(-c.x, -box.min.y, -c.z));
  for (const p of picked) {
    p.geometry.applyMatrix4(m);
    if (!p.geometry.getAttribute('uv')) planarUv(p.geometry);
    if (signedVolume(p.geometry) < 0) flipWinding(p.geometry);
    p.geometry.computeBoundingBox();
  }
  return picked;
}

function tri(g: THREE.BufferGeometry, f: (a: number, b: number, c: number, i: number) => void) {
  const idx = g.getIndex();
  const n = idx ? idx.count : g.getAttribute('position').count;
  for (let i = 0; i < n; i += 3) f(idx ? idx.getX(i) : i, idx ? idx.getX(i + 1) : i + 1, idx ? idx.getX(i + 2) : i + 2, i);
}

function signedVolume(g: THREE.BufferGeometry) {
  const p = g.getAttribute('position');
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  let v = 0;
  tri(g, (i, j, k) => {
    a.fromBufferAttribute(p, i);
    b.fromBufferAttribute(p, j);
    c.fromBufferAttribute(p, k);
    v += a.dot(b.cross(c));
  });
  return v;
}

/** Maillages STL à l'envers : inverse l'ordre des triangles et les normales. */
function flipWinding(g: THREE.BufferGeometry) {
  const idx = g.getIndex();
  if (idx) {
    for (let i = 0; i < idx.count; i += 3) {
      const t = idx.getX(i + 1);
      idx.setX(i + 1, idx.getX(i + 2));
      idx.setX(i + 2, t);
    }
    idx.needsUpdate = true;
  } else {
    for (const name of Object.keys(g.attributes)) {
      const at = g.getAttribute(name);
      for (let i = 0; i < at.count; i += 3) {
        for (let c = 0; c < at.itemSize; c++) {
          const t = at.getComponent(i + 1, c);
          at.setComponent(i + 1, c, at.getComponent(i + 2, c));
          at.setComponent(i + 2, c, t);
        }
      }
      at.needsUpdate = true;
    }
  }
  g.computeVertexNormals();
}

/** UV planaires vue de dessus (pièces livrées sans UV). */
function planarUv(g: THREE.BufferGeometry) {
  const p = g.getAttribute('position');
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    uv[i * 2] = (p.getX(i) + 1) / 2;
    uv[i * 2 + 1] = (p.getZ(i) + 1) / 2;
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

/** Bouchée dorée : boule sous aluminium + caissette plissée (textures PBR scannées). */
export function useDoree(color: string) {
  const { scene } = useGLTF(DOREE);
  const parts = useMemo(() => normalize(scene, false), [scene]);
  return useMemo(
    () =>
      parts.map((p, i) => {
        const m = p.material.clone();
        if (i === 0) {
          // Albedo jaune vif → teinte de la pièce (or / cuivre)
          m.color.set(color).lerp(new THREE.Color('#ffffff'), 0.25);
          m.envMapIntensity = 1.6;
        } else {
          m.side = THREE.DoubleSide;
        }
        return { geometry: p.geometry, material: m };
      }),
    [parts, color],
  );
}

/** Papillote torsadée : relief + rugosité scannés, papier recoloré (mat ou métallisé). */
export function useBonbon(color: string, metal = false) {
  const { scene } = useGLTF(BONBON);
  const part = useMemo(() => normalize(scene, true, 0)[0], [scene]);
  const material = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color,
        normalMap: part.material.normalMap,
        roughnessMap: part.material.roughnessMap,
        roughness: 1,
        metalness: metal ? 1 : 0,
        clearcoat: metal ? 0.2 : 0.45,
        clearcoatRoughness: 0.18,
        sheen: metal ? 0 : 0.2,
        sheenColor: new THREE.Color(color).lerp(new THREE.Color('#ffffff'), 0.4),
        envMapIntensity: metal ? 1.6 : 0.8,
      }),
    [part, color, metal],
  );
  return { geometry: part.geometry, material };
}

/** Praline vague : géométrie seule (enrobage = matériau procédural). */
export function useVague() {
  const { scene } = useGLTF(VAGUE);
  return useMemo(() => normalize(scene, true)[0].geometry, [scene]);
}

useGLTF.preload(DOREE);
useGLTF.preload(BONBON);
useGLTF.preload(VAGUE);
