import { Suspense, useLayoutEffect, useMemo, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import {
  ContactShadows,
  Environment,
  Lightformer,
  OrbitControls,
  RoundedBox,
  useGLTF,
  useTexture,
} from '@react-three/drei';
import { Bloom, EffectComposer, N8AO, Vignette } from '@react-three/postprocessing';
import * as THREE from 'three';
import OpenBookBox, { type BookBoxDims } from './OpenBookBox';

type GlbAsset = {
  id: string;
  file: string;
  label: string;
  kind: 'shell' | 'insert' | 'scene' | 'prop';
  scalable: 'high' | 'mid' | 'low';
  brandFace: string;
  fits: string[];
  note: string;
};

const ASSETS: GlbAsset[] = [
  {
    id: 'cc-open',
    file: '',
    label: 'CC ouvert (livre)',
    kind: 'shell',
    scalable: 'high',
    brandFace: 'Dessus, flancs et intérieur couvercle (motif + logo)',
    fits: ['CC1 21×21', 'CC2 24×24', 'CC3 28×28', 'CC4 30×30'],
    note: 'Boîte livre procédurale : charnière dos, bac noir 3×3, pralines.',
  },
  {
    id: 'rigid',
    file: 'hq/rigid-gift-box-mockup-hq.glb',
    label: 'Rigid gift (lid à côté)',
    kind: 'shell',
    scalable: 'high',
    brandFace: 'Dessus du couvercle + ceinture (UV dieline Print)',
    fits: ['CC1 21×21', 'CC2 24×24', 'CC3 28×28', 'CC4 30×30', 'ART BOX', 'BOÎTES SIGNATURE (peu profond)'],
    note: 'Shell #1 HQ Blender (bevel + papier PBR). Scale XZ catalogue.',
  },
  {
    id: 'magnetic',
    file: 'hq/magnetic-flap-box-mockup-hq.glb',
    label: 'Magnetic flap (livre ouvert)',
    kind: 'shell',
    scalable: 'high',
    brandFace: 'Couverture flap + dos (UV dieline)',
    fits: ['Collection Privée (boîtes / livres)', 'Cadeau flip luxe'],
    note: 'Shell #2 HQ Blender. Ouverture livre.',
  },
  {
    id: 'mailer',
    file: 'hq/mailer-box-mockup-hq.glb',
    label: 'Mailer (hinge)',
    kind: 'shell',
    scalable: 'mid',
    brandFace: 'Faces externes UV',
    fits: ['Shipping / e-com'],
    note: 'Shell mailer HQ kraft — pas boutique cœur.',
  },
  {
    id: 'fitted',
    file: 'fitted-bonbon-box.glb',
    label: 'Fitted bonbon + grille 6',
    kind: 'insert',
    scalable: 'mid',
    brandFace: 'Corps boîte (retexture)',
    fits: ['Insert 6 cases', 'Signature 250–500g'],
    note: 'Vraie grille. Passer à 12 = edit Blender plus tard.',
  },
  {
    id: 'insert6',
    file: 'gift-box-insert-6.glb',
    label: 'Insert carton 6',
    kind: 'insert',
    scalable: 'high',
    brandFace: 'Papier insert (teint)',
    fits: ['Combo sous rigid lid', 'Poids 250–550g'],
    note: 'Insert seul → stack sous shell rigid.',
  },
  {
    id: 'tray12',
    file: 'shell-mould-tray-12-factory.glb',
    label: 'Tray 12 alvéoles',
    kind: 'insert',
    scalable: 'mid',
    brandFace: 'Non (usine)',
    fits: ['Ref 2×6', 'Prototype grille 12'],
    note: 'Compte de cases OK, look usine.',
  },
  {
    id: 'grab3d',
    file: 'chocolate-truffle-box-grab3d.glb',
    label: 'Truffle box ouverte (Grab3D)',
    kind: 'scene',
    scalable: 'low',
    brandFace: 'Lid (mesh déjà peinte)',
    fits: ['Moodboard / hero 3D'],
    note: 'Mood only — pas shell productizable.',
  },
  {
    id: 'praline15',
    file: 'praline-shell-tray-15.glb',
    label: 'Plateau pralines 15',
    kind: 'prop',
    scalable: 'mid',
    brandFace: '—',
    fits: ['Remplissage plateau'],
    note: 'Prop fill.',
  },
  {
    id: 'crate',
    file: 'crate-finished-boxes.glb',
    label: 'Caisse + boîtes blank',
    kind: 'prop',
    scalable: 'low',
    brandFace: 'Lids blank',
    fits: ['Stack / entrepôt scène'],
    note: 'Prop scène.',
  },
];

const CATALOG_SHAPES = [
  { id: 'CC1', label: 'CC1 Carré Cachemire', dims: '21×21', shell: 'cc-open', scale: 21 / 22, cm: [21, 21, 4.5] },
  { id: 'CC2', label: 'CC2', dims: '24×24', shell: 'cc-open', scale: 24 / 22, cm: [24, 24, 4.5] },
  { id: 'CC3', label: 'CC3', dims: '28×28', shell: 'cc-open', scale: 28 / 22, cm: [28, 28, 4.5] },
  { id: 'CC4', label: 'CC4', dims: '30×30', shell: 'cc-open', scale: 30 / 22, cm: [30, 30, 4.5] },
  { id: 'PAON', label: 'ART BOX PAON', dims: '31×31×4.5', shell: 'rigid', scale: 31 / 22 },
  { id: 'PLUME', label: 'ART BOX PLUME', dims: '35×35×4.5', shell: 'rigid', scale: 35 / 22 },
  { id: 'SIG', label: 'BOÎTES SIGNATURE', dims: 'poids 250g→1kg', shell: 'rigid', scale: 1 },
  { id: 'PRIV', label: 'Collection Privée', dims: 'livres / écrins', shell: 'magnetic', scale: 1 },
];

const SHELL_IDS = new Set(['rigid', 'magnetic', 'mailer']);
const GLB_BASE = '/3d/chocolate-boxes';
const WOOD_TEX = '/3d/textures/table';
const PAPER_TEX = '/3d/textures/paper';
const CHOCO = '#3a1f14';
const CHOCO_MILK = '#5c3424';

function assetUrl(file: string) {
  const base = `${GLB_BASE}/${file}`;
  // bust cache après rebuild Blender HQ
  return file.includes('hq/') ? `${base}?v=6` : base;
}

function prepMaps(
  maps: { map?: THREE.Texture; normalMap?: THREE.Texture; roughnessMap?: THREE.Texture },
  repeat: [number, number],
) {
  for (const tex of Object.values(maps)) {
    if (!tex) continue;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat[0], repeat[1]);
    tex.anisotropy = 8;
    tex.needsUpdate = true;
  }
  if (maps.map) maps.map.colorSpace = THREE.SRGBColorSpace;
  if (maps.normalMap) maps.normalMap.colorSpace = THREE.NoColorSpace;
  if (maps.roughnessMap) maps.roughnessMap.colorSpace = THREE.NoColorSpace;
}

type PaperMaps = {
  map: THREE.Texture;
  normalMap: THREE.Texture;
  roughnessMap: THREE.Texture;
};

function luminance(c: THREE.Color) {
  return c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722;
}

/** Cache placeholder mockup → papier / carton luxe PBR. */
function upgradeShellMaterials(root: THREE.Object3D, paper: PaperMaps, shellId: string) {
  const isMailer = shellId === 'mailer';

  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;

    const matLabel = Array.isArray(mesh.material)
      ? mesh.material.map((m) => m?.name || '').join(' ')
      : (mesh.material as THREE.Material | undefined)?.name || '';
    const n = `${mesh.name} ${matLabel}`.toLowerCase();

    // Planes icônes / placeholders UV
    if (/image|placeholder|icon|picture|decal|mockup_img|plane0/.test(n)) {
      mesh.visible = false;
      return;
    }

    // Petits planes plats = souvent stickers mockup
    const geo = mesh.geometry;
    if (geo?.boundingBox == null && geo?.computeBoundingBox) geo.computeBoundingBox();
    const bb = geo?.boundingBox;
    if (bb) {
      const size = bb.getSize(new THREE.Vector3());
      const dims = [size.x, size.y, size.z].sort((a, b) => a - b);
      if (dims[0] < 0.002 && dims[2] > 0.05 && /plane|quad|decal|image/.test(n || 'plane')) {
        mesh.visible = false;
        return;
      }
    }

    mesh.castShadow = true;
    mesh.receiveShadow = true;

    const srcMats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    const next = srcMats.map((mat) => {
      if (!mat || !('color' in mat)) return mat;
      const std = mat as THREE.MeshStandardMaterial;

      // Couleur mapée souvent blanche + texture sombre → lire la map est trompeur.
      // Heuristique: intérieur vs extérieur.
      const isInner = /inner|insert|foam|filler|inside|interior|cushion|base_in|tray_in|white|papier/.test(n);
      const hasMap = !!std.map;
      const lum = luminance(std.color);
      // Si map placeholder + color claire → traiter comme face brand extérieur sombre
      const treatAsOuter = !isInner && (lum < 0.55 || hasMap);

      let color: THREE.Color;
      let usePaperAlbedo = false;
      let roughness = 0.8;
      let sheen = 0.45;
      let clearcoat = 0.08;

      if (isMailer) {
        color = isInner ? new THREE.Color('#f3ebe0') : new THREE.Color('#b8956a');
        usePaperAlbedo = !isInner;
        roughness = 0.88;
        sheen = 0.12;
        clearcoat = 0;
      } else if (isInner) {
        color = new THREE.Color('#f2eee6');
        usePaperAlbedo = true;
        roughness = 0.9;
        sheen = 0.2;
        clearcoat = 0;
      } else if (treatAsOuter) {
        // Extérieur soft-black papier luxe (rigid / magnetic)
        color = new THREE.Color('#1f1e1d');
        usePaperAlbedo = false;
        roughness = 0.76;
        sheen = 0.5;
        clearcoat = 0.14;
      } else {
        color = new THREE.Color('#e6e0d6');
        usePaperAlbedo = true;
        roughness = 0.84;
        sheen = 0.35;
        clearcoat = 0;
      }

      if (std.map) {
        std.map.dispose();
        std.map = null;
      }

      const phys = new THREE.MeshPhysicalMaterial({
        color,
        map: usePaperAlbedo ? paper.map : null,
        normalMap: paper.normalMap,
        normalScale: new THREE.Vector2(0.5, 0.5),
        roughnessMap: paper.roughnessMap,
        roughness,
        metalness: 0,
        sheen,
        sheenColor: new THREE.Color(isMailer ? '#d4b896' : '#a89880'),
        sheenRoughness: 0.65,
        envMapIntensity: 0.5,
        clearcoat,
        clearcoatRoughness: 0.5,
      });
      phys.name = std.name || 'shell-paper';
      std.dispose();
      return phys;
    });

    mesh.material = next.length === 1 ? next[0] : next;
  });
}

function enableShadowsGeneric(root: THREE.Object3D) {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
  });
}

function usePaperMaps(): PaperMaps {
  const [map, normalMap, roughnessMap] = useTexture([
    `${PAPER_TEX}/paper_diff_1k.jpg`,
    `${PAPER_TEX}/paper_nor_1k.jpg`,
    `${PAPER_TEX}/paper_rough_1k.jpg`,
  ]);
  useLayoutEffect(() => {
    prepMaps({ map, normalMap, roughnessMap }, [4, 4]);
  }, [map, normalMap, roughnessMap]);
  return { map, normalMap, roughnessMap };
}

type Look = 'packshot' | 'soleil';

/** Colorimétrie mesurée sur la photo catalogue CC3-g0 (sRGB). */
const CC3 = {
  bg: '#f4ece1',
  outer: '#7da390',
  inner: '#1d201f',
};
const CC3_TEX = '/3d/textures/cc3';

type Cc3Print = { top: THREE.Texture; side: THREE.Texture };

function useCc3Print(): Cc3Print {
  const [top, side] = useTexture([`${CC3_TEX}/cc3-lid.jpg`, `${CC3_TEX}/cc3-side.jpg`]);
  useLayoutEffect(() => {
    for (const t of [top, side]) {
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      t.needsUpdate = true;
    }
  }, [top, side]);
  return { top, side };
}

/**
 * Impression CC3 projetée en espace objet (UV du mockup inutilisables) :
 * face haute du couvercle = motif cachemire, flancs = frise, reste = papier uni.
 */
function applyCc3Print(mesh: THREE.Mesh, mat: THREE.MeshPhysicalMaterial, print: Cc3Print) {
  const pos = mesh.geometry.getAttribute('position');
  const nor = mesh.geometry.getAttribute('normal');
  // Face haute du couvercle (posé à côté, tourné) → repère local centre / axe / demi-côté
  const top: THREE.Vector3[] = [];
  for (let i = 0; i < pos.count; i++) {
    if (nor.getY(i) > 0.95) top.push(new THREE.Vector3().fromBufferAttribute(pos, i));
  }
  if (top.length < 4) return;
  const lidC = top.reduce((a, b) => a.add(b), new THREE.Vector3()).divideScalar(top.length);
  const v0 = top[0];
  const v1 = top.slice(1).reduce((a, b) => (a.distanceTo(v0) < b.distanceTo(v0) ? a : b));
  const edge = new THREE.Vector2(v1.x - v0.x, v1.z - v0.z);
  const lidHalf = edge.length() / 2;
  const lidAxis = edge.normalize();
  const lidH = lidC.y;
  const lidMinX = Math.min(...top.map((p) => p.x));

  const baseMin = new THREE.Vector3(Infinity, Infinity, Infinity);
  const baseMax = new THREE.Vector3(-Infinity, -Infinity, -Infinity);
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    if (v.x >= lidMinX - 0.005) continue;
    baseMin.min(v);
    baseMax.max(v);
  }
  const baseC = Number.isFinite(baseMin.x) ? baseMin.clone().add(baseMax).multiplyScalar(0.5) : lidC.clone();
  const baseHalf = Number.isFinite(baseMin.x) ? (baseMax.x - baseMin.x) / 2 : lidHalf;
  const baseH = Number.isFinite(baseMin.x) ? baseMax.y : lidH;

  mat.color.set('#ffffff');
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      uCcTop: { value: print.top },
      uCcSide: { value: print.side },
      uCcPlain: { value: new THREE.Color(CC3.outer) },
      uCcLidMinX: { value: lidMinX },
      uCcLid: { value: new THREE.Vector4(lidC.x, lidC.z, lidHalf, lidH) },
      uCcLidAxis: { value: lidAxis },
      uCcBase: { value: new THREE.Vector4(baseC.x, baseC.z, baseHalf, baseH) },
    });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vCcPos;\nvarying vec3 vCcNor;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCcPos = position;\nvCcNor = normal;');
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vCcPos;
varying vec3 vCcNor;
uniform sampler2D uCcTop;
uniform sampler2D uCcSide;
uniform vec3 uCcPlain;
uniform float uCcLidMinX;
uniform vec4 uCcLid, uCcBase;
uniform vec2 uCcLidAxis;`,
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
{
  vec3 n = normalize(vCcNor);
  vec3 p = vCcPos;
  vec3 print = uCcPlain;
  bool onLid = p.x >= uCcLidMinX - 0.004;
  vec4 f = onLid ? uCcLid : uCcBase;
  vec2 ax = onLid ? uCcLidAxis : vec2(1.0, 0.0);
  vec2 ay = vec2(-ax.y, ax.x);
  vec2 d = p.xz - f.xy;
  vec2 l = vec2(dot(d, ax), dot(d, ay)) / (2.0 * f.z) + 0.5;
  vec2 nl = vec2(dot(n.xz, ax), dot(n.xz, ay));
  if (onLid && n.y > 0.9) {
    print = texture2D(uCcTop, vec2(l.x, 1.0 - l.y)).rgb;
  } else if (abs(n.y) < 0.5) {
    float u;
    if (abs(nl.y) >= abs(nl.x)) u = nl.y > 0.0 ? l.x : 1.0 - l.x;
    else u = nl.x > 0.0 ? 1.0 - l.y : l.y;
    print = texture2D(uCcSide, vec2(u, clamp(p.y / f.w, 0.0, 1.0))).rgb;
  }
  diffuseColor.rgb *= print;
}`,
      );
  };
  mat.customProgramCacheKey = () => 'cc3-print';
}

function BoxModel({
  url,
  scale,
  assetId,
  look,
}: {
  url: string;
  scale: number;
  assetId: string;
  kind: GlbAsset['kind'];
  look: Look;
}) {
  const { scene } = useGLTF(url);
  const paper = usePaperMaps();
  const print = useCc3Print();
  const isShell = SHELL_IDS.has(assetId);
  const isHq = url.includes('/hq/');

  const prepared = useMemo(() => {
    const clone = scene.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = box.getSize(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z) || 1;
    const norm = (1.12 * scale) / maxDim;
    clone.scale.setScalar(norm);
    box.setFromObject(clone);
    const center = box.getCenter(new THREE.Vector3());
    clone.position.set(-center.x, -box.min.y, -center.z);

    if (isHq) {
      // HQ Blender: garder albedo, mais tuer sheen blanc exporté (lave le soft-black en gris).
      enableShadowsGeneric(clone);
      clone.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (!mesh.isMesh) return;
        const mats = (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).map((m) => m.clone());
        mesh.material = Array.isArray(mesh.material) ? mats : mats[0];
        for (const mat of mats) {
          if (!mat || !('color' in mat)) continue;
          const phys = mat as THREE.MeshPhysicalMaterial;
          const name = (phys.name || '').toLowerCase();
          const isOuter = name.includes('outer') || name.includes('print') || name.includes('kraft');
          const isTissue = name.includes('tissue');
          const isBoard = name.includes('board');

          if (look === 'packshot') {
            phys.clearcoat = 0;
            phys.sheenRoughness = 0.8;
            if (isOuter) {
              phys.color.set(CC3.outer);
              if (assetId === 'rigid') applyCc3Print(mesh, phys, print);
              phys.roughness = 0.92;
              phys.specularIntensity = 0.35;
              phys.sheen = 0.04;
              phys.sheenColor = new THREE.Color('#9fbfae');
              phys.envMapIntensity = 0.5;
            } else {
              phys.map = null;
              phys.color.set(CC3.inner);
              phys.roughness = 1;
              phys.normalScale?.set(0.15, 0.15);
              phys.sheen = 0.06;
              phys.sheenColor = new THREE.Color('#3a3f3c');
              phys.envMapIntensity = 0.15;
            }
          } else if (isOuter) {
            // Soft-black lisible sous Environment studio
            if (luminance(phys.color) < 0.2) {
              phys.color.set('#141312');
            }
            phys.sheen = 0.2;
            phys.sheenColor = new THREE.Color('#2a241c');
            phys.sheenRoughness = 0.7;
            phys.clearcoat = Math.min(phys.clearcoat ?? 0, 0.1);
            phys.clearcoatRoughness = 0.55;
            phys.envMapIntensity = 0.35;
            phys.roughness = Math.max(phys.roughness ?? 0.7, 0.72);
          } else if (isBoard) {
            phys.sheen = 0.05;
            phys.sheenColor = new THREE.Color('#1a1816');
            phys.envMapIntensity = 0.4;
          } else if (isTissue) {
            // Texture papier beige exportée → vire orange au soleil : papier de soie blanc neutre
            phys.map = null;
            phys.color.set('#ece8e1');
            phys.envMapIntensity = 0.35;
            phys.sheen = Math.min(phys.sheen ?? 0.25, 0.25);
            phys.roughness = Math.max(phys.roughness ?? 0.9, 0.88);
          } else {
            phys.envMapIntensity = 0.45;
          }
          phys.needsUpdate = true;
        }
      });
    } else if (isShell) {
      upgradeShellMaterials(clone, paper, assetId);
    } else {
      enableShadowsGeneric(clone);
    }

    return clone;
  }, [scene, scale, paper, print, assetId, isShell, isHq, look]);

  return <primitive object={prepared} />;
}

function WoodTable() {
  const [map, normalMap, roughnessMap] = useTexture([
    `${WOOD_TEX}/wood_diff_1k.jpg`,
    `${WOOD_TEX}/wood_nor_1k.jpg`,
    `${WOOD_TEX}/wood_rough_1k.jpg`,
  ]);

  useLayoutEffect(() => {
    prepMaps({ map, normalMap, roughnessMap }, [2.2, 1.5]);
  }, [map, normalMap, roughnessMap]);

  return (
    <group>
      <mesh position={[0, -0.04, 0]} receiveShadow>
        <boxGeometry args={[2.9, 0.085, 1.75]} />
        <meshStandardMaterial
          map={map}
          normalMap={normalMap}
          normalScale={new THREE.Vector2(0.5, 0.5)}
          roughnessMap={roughnessMap}
          color="#e6d3b8"
          roughness={1}
          metalness={0}
          envMapIntensity={0.25}
        />
      </mesh>
      <mesh position={[0, -0.1, 0]} receiveShadow>
        <boxGeometry args={[2.92, 0.035, 1.77]} />
        <meshStandardMaterial map={map} color="#d9c4a6" roughnessMap={roughnessMap} roughness={0.78} metalness={0} />
      </mesh>
    </group>
  );
}

function ChocolateScatter() {
  const pieces = useMemo(
    () => [
      { pos: [0.72, 0.02, 0.32] as const, rot: [0.1, 0.4, 0.05] as const, s: [0.068, 0.032, 0.068] as const, c: CHOCO },
      { pos: [0.86, 0.022, 0.2] as const, rot: [0.05, -0.3, 0.1] as const, s: [0.058, 0.036, 0.058] as const, c: CHOCO_MILK },
      { pos: [0.68, 0.018, 0.16] as const, rot: [0.15, 0.8, -0.05] as const, s: [0.05, 0.026, 0.05] as const, c: CHOCO },
      { pos: [0.94, 0.02, 0.36] as const, rot: [-0.05, 1.1, 0.08] as const, s: [0.06, 0.028, 0.06] as const, c: CHOCO_MILK },
      { pos: [-0.78, 0.022, 0.26] as const, rot: [0.08, 0.5, 0.12] as const, s: [0.064, 0.034, 0.064] as const, c: CHOCO },
      { pos: [-0.9, 0.02, 0.14] as const, rot: [0.12, -0.9, 0] as const, s: [0.052, 0.028, 0.052] as const, c: CHOCO_MILK },
    ],
    [],
  );

  return (
    <group>
      {pieces.map((p, i) => (
        <RoundedBox
          key={i}
          args={[...p.s]}
          radius={0.007}
          smoothness={4}
          position={p.pos}
          rotation={p.rot}
          castShadow
          receiveShadow
        >
          <meshPhysicalMaterial
            color={p.c}
            roughness={0.28}
            metalness={0.02}
            clearcoat={0.7}
            clearcoatRoughness={0.18}
            sheen={0.35}
            sheenRoughness={0.5}
            sheenColor="#a67c52"
          />
        </RoundedBox>
      ))}
      <mesh position={[0.98, 0.032, 0.08]} castShadow>
        <sphereGeometry args={[0.034, 28, 28]} />
        <meshPhysicalMaterial color="#2c1810" roughness={0.45} clearcoat={0.35} clearcoatRoughness={0.4} />
      </mesh>
    </group>
  );
}

const SUN_POS: [number, number, number] = [-3.1, 2.5, 1.3];

function SunLights() {
  return (
    <>
      {/* Ciel froid + rebond bois chaud — pas d'ambient plat */}
      <hemisphereLight args={['#d6e1f2', '#6b4a2e', 0.22]} />
      <directionalLight
        castShadow
        position={SUN_POS}
        intensity={5}
        color="#ffe7cc"
        shadow-mapSize={[4096, 4096]}
        shadow-bias={-0.00015}
        shadow-normalBias={0.02}
        shadow-radius={5}
        shadow-blurSamples={16}
        shadow-camera-left={-1.8}
        shadow-camera-right={1.8}
        shadow-camera-top={1.8}
        shadow-camera-bottom={-1.8}
        shadow-camera-near={0.5}
        shadow-camera-far={12}
      />
      {/* Fill ciel côté opposé au soleil */}
      <directionalLight position={[2.6, 2.2, -1.4]} intensity={0.5} color="#c4d4ee" />
      <WindowGobo />
    </>
  );
}

/** Croisillon de fenêtre invisible : ne fait que projeter des ombres de soleil sur la table. */
const GOBO_POS = new THREE.Vector3(...SUN_POS).multiplyScalar(0.55);
const GOBO_QUAT = (() => {
  const o = new THREE.Object3D();
  o.position.copy(GOBO_POS);
  o.lookAt(0, 0, 0);
  return o.quaternion.clone();
})();
const GOBO_BARS: { p: [number, number, number]; s: [number, number, number] }[] = [
  { p: [0, 0, 0], s: [0.05, 2.6, 0.02] },
  { p: [0, 0, 0], s: [2.6, 0.05, 0.02] },
  { p: [-1.3, 0, 0], s: [0.09, 2.6, 0.02] },
  { p: [1.3, 0, 0], s: [0.09, 2.6, 0.02] },
];

function WindowGobo() {
  return (
    <group position={GOBO_POS} quaternion={GOBO_QUAT}>
      {GOBO_BARS.map((b, i) => (
        <mesh key={i} position={b.p} castShadow>
          <boxGeometry args={b.s} />
          <meshBasicMaterial colorWrite={false} depthWrite={false} />
        </mesh>
      ))}
    </group>
  );
}

const LINEN_TEX = '/3d/textures/linen';

/** Nappe lin neutre sous la boîte (tissage procédural tileable). */
function LinenCloth() {
  const [map, normalMap, roughnessMap] = useTexture([
    `${LINEN_TEX}/linen_ao.jpg`,
    `${LINEN_TEX}/linen_nor.jpg`,
    `${LINEN_TEX}/linen_rough.jpg`,
  ]);
  useLayoutEffect(() => {
    prepMaps({ map, normalMap, roughnessMap }, [22, 22]);
  }, [map, normalMap, roughnessMap]);
  return (
    <mesh rotation-x={-Math.PI / 2} receiveShadow>
      <planeGeometry args={[14, 14]} />
      <meshStandardMaterial
        map={map}
        normalMap={normalMap}
        normalScale={new THREE.Vector2(0.6, 0.6)}
        roughnessMap={roughnessMap}
        color="#e6e6e3"
        roughness={1}
        metalness={0}
        envMapIntensity={0.4}
      />
    </mesh>
  );
}

const PACK_SUN: [number, number, number] = [-2.6, 1.9, 1.6];

/** Packshot catalogue : softbox au-dessus + soleil rasant chaud, nappe lin neutre. */
type SceneProps = {
  url: string;
  scale: number;
  assetId: string;
  kind: GlbAsset['kind'];
  book?: BookBoxDims;
};

function Subject({ book, look, ...props }: SceneProps & { look: Look }) {
  if (props.assetId === 'cc-open' && book) return <OpenBookBox dims={book} />;
  return <BoxModel {...props} look={look} />;
}

function PackshotScene({ url, scale, assetId, kind, book }: SceneProps) {
  return (
    <>
      <hemisphereLight args={['#ffffff', '#efe4d4', 0.18]} />
      <directionalLight
        castShadow
        position={[1.6, 4.2, -1.2]}
        intensity={0.7}
        color="#fffaf3"
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0002}
        shadow-normalBias={0.02}
        shadow-radius={14}
        shadow-blurSamples={24}
        shadow-camera-left={-1.6}
        shadow-camera-right={1.6}
        shadow-camera-top={1.6}
        shadow-camera-bottom={-1.6}
        shadow-camera-near={0.5}
        shadow-camera-far={10}
      />
      <directionalLight
        castShadow
        position={PACK_SUN}
        intensity={1.1}
        color="#ffeedb"
        shadow-mapSize={[4096, 4096]}
        shadow-bias={-0.00015}
        shadow-normalBias={0.02}
        shadow-radius={6}
        shadow-blurSamples={16}
        shadow-camera-left={-1.6}
        shadow-camera-right={1.6}
        shadow-camera-top={1.6}
        shadow-camera-bottom={-1.6}
        shadow-camera-near={0.5}
        shadow-camera-far={10}
      />
      <directionalLight position={[2.4, 1.2, 2.2]} intensity={0.35} color="#e6eff5" />
      <Environment resolution={256} environmentIntensity={0.45}>
        <Lightformer form="rect" intensity={3} color="#ffffff" position={[0.6, 5, -0.6]} rotation-x={Math.PI / 2} scale={[5, 5, 1]} />
        <Lightformer form="rect" intensity={0.45} color="#f4f7f8" position={[4, 2, -1]} scale={[3, 3, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={0.3} color="#eef3f6" position={[-4, 1.5, 2]} scale={[3, 2, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={0.22} color={CC3.bg} position={[0, -1.5, 0]} rotation-x={-Math.PI / 2} scale={[8, 8, 1]} />
      </Environment>

      <LinenCloth />
      <ContactShadows position={[0, 0.002, 0]} opacity={0.45} scale={3.2} blur={2.2} far={0.6} resolution={1024} color="#4e3c28" />

      <group position={[0, 0.004, 0]}>
        <Subject url={url} scale={scale} assetId={assetId} kind={kind} book={book} look="packshot" />
      </group>

      <EffectComposer enableNormalPass={false} multisampling={0}>
        <N8AO aoRadius={0.06} intensity={0.7} distanceFalloff={0.6} quality="medium" halfRes color="#2a2418" />
      </EffectComposer>
    </>
  );
}

function SunScene({ url, scale, assetId, kind, book }: SceneProps) {
  const showChoco = SHELL_IDS.has(assetId);

  return (
    <>
      <SunLights />
      {/* Env = reflets only (fenêtre soleil + ciel), jamais affiché en fond */}
      <Environment resolution={256} environmentIntensity={0.42}>
        <Lightformer form="rect" intensity={2.4} color="#ffe6c8" position={[-4, 3, 1.6]} scale={[2.6, 2.2, 1]} target={[0, 0, 0]} />
        <Lightformer form="rect" intensity={1.4} color="#d6e2f4" position={[0, 5, 0]} rotation-x={Math.PI / 2} scale={[6, 6, 1]} />
        <Lightformer form="rect" intensity={0.6} color="#b08a62" position={[0, -1.5, 0]} rotation-x={-Math.PI / 2} scale={[6, 6, 1]} />
        <Lightformer form="rect" intensity={0.8} color="#c8d6ec" position={[4, 1.6, -1.5]} scale={[3, 2, 1]} target={[0, 0, 0]} />
      </Environment>
      <WoodTable />
      {/* Ombres de contact collées à la table — pas de plan « sol » gris */}
      <ContactShadows
        position={[0, 0.005, 0]}
        opacity={0.5}
        scale={2.6}
        blur={1.8}
        far={1.2}
        resolution={1024}
        color="#24180e"
      />

      <group position={[0, 0.006, 0]}>
        <Subject url={url} scale={scale} assetId={assetId} kind={kind} book={book} look="soleil" />
        {showChoco ? <ChocolateScatter /> : null}
      </group>

      <EffectComposer enableNormalPass={false} multisampling={0}>
        <N8AO aoRadius={0.4} intensity={1.2} distanceFalloff={0.85} quality="medium" halfRes color="#1a1208" />
        <Bloom mipmapBlur luminanceThreshold={0.92} luminanceSmoothing={0.2} intensity={0.22} />
        <Vignette offset={0.3} darkness={0.3} />
      </EffectComposer>
    </>
  );
}

function Viewer({ url, scale, assetId, kind, look, book }: SceneProps & { look: Look }) {
  const packshot = look === 'packshot';
  const isBook = assetId === 'cc-open';
  return (
    <div className="box-studio__canvas-wrap">
      <Canvas
        className="box-studio__canvas"
        shadows="percentage"
        dpr={[1, 1.85]}
        camera={{
          position: isBook ? [-1.45, 1.85, 2.4] : packshot ? [0.55, 1.2, 1.25] : [1.45, 1.05, 1.95],
          fov: 28,
          near: 0.01,
          far: 80,
        }}
        gl={{
          antialias: true,
          alpha: false,
          powerPreference: 'high-performance',
          // Neutral (Khronos PBR) garde la teinte albedo → colorimétrie catalogue
          toneMapping: packshot ? THREE.NeutralToneMapping : THREE.ACESFilmicToneMapping,
          toneMappingExposure: packshot ? 0.96 : 0.95,
        }}
        onCreated={({ gl }) => {
          gl.setClearColor(CC3.bg);
        }}
      >
        <Suspense fallback={null}>
          {packshot ? (
            <PackshotScene url={url} scale={scale} assetId={assetId} kind={kind} book={book} />
          ) : (
            <SunScene url={url} scale={scale} assetId={assetId} kind={kind} book={book} />
          )}
        </Suspense>
        <OrbitControls
          makeDefault
          enablePan={false}
          minDistance={packshot ? 0.7 : 1.15}
          maxDistance={4.2}
          minPolarAngle={0.45}
          maxPolarAngle={Math.PI / 2.25}
          target={isBook ? [0, 0.27, 0] : packshot ? [0, 0.04, 0] : [0, 0.2, 0]}
          enableDamping
          dampingFactor={0.05}
        />
      </Canvas>
      <div className="box-studio__vignette" aria-hidden />
      <p className="box-studio__hint">Drag pour tourner · scroll zoom</p>
    </div>
  );
}

export default function BoxStudio3D() {
  const [activeId, setActiveId] = useState('cc-open');
  const [shapeId, setShapeId] = useState('CC3');
  const [filter, setFilter] = useState<'all' | GlbAsset['kind']>('all');
  const [look, setLook] = useState<Look>('packshot');

  const active = ASSETS.find((a) => a.id === activeId) || ASSETS[0];
  const shape = CATALOG_SHAPES.find((s) => s.id === shapeId) || CATALOG_SHAPES[0];
  const list = useMemo(
    () => (filter === 'all' ? ASSETS : ASSETS.filter((a) => a.kind === filter)),
    [filter],
  );

  const modelScale =
    active.id === 'rigid' || active.id === 'magnetic' ? shape.scale : 1;

  const scaleHint =
    active.id === 'rigid' || active.id === 'magnetic'
      ? `Scale ≈ ${shape.scale.toFixed(2)}× (empreinte ${shape.dims} vs base ~22 cm)`
      : 'Scale libre — insert / prop';

  const src = active.file ? assetUrl(active.file) : `book-${shape.id}`;
  const cm = shape.cm ?? [28, 28, 4.5];
  const book: BookBoxDims = { w: cm[0], d: cm[1], h: cm[2] };

  return (
    <div className="box-studio">
      <header className="box-studio__head">
        <p className="box-studio__eyebrow">Studio 3D · bois réception · shells PBR</p>
        <h1 className="box-studio__title">Boîtes · shells scalables</h1>
        <p className="box-studio__lede">
          <strong>Rigid / Magnetic / Mailer</strong> = matière papier reconstruite (plus de placeholders). Table bois
          Poly Haven.
        </p>
      </header>

      <div className="box-studio__layout">
        <aside className="box-studio__side">
          <div className="box-studio__filters" role="tablist" aria-label="Type">
            {(['all', 'shell', 'insert', 'scene', 'prop'] as const).map((k) => (
              <button
                key={k}
                type="button"
                role="tab"
                aria-selected={filter === k}
                className={filter === k ? 'is-on' : undefined}
                onClick={() => setFilter(k)}
              >
                {k}
              </button>
            ))}
          </div>

          <ul className="box-studio__list">
            {list.map((a) => (
              <li key={a.id}>
                <button
                  type="button"
                  className={`box-studio__item${a.id === active.id ? ' is-on' : ''}`}
                  onClick={() => setActiveId(a.id)}
                >
                  <span className="box-studio__item-label">{a.label}</span>
                  <span className={`box-studio__scalable box-studio__scalable--${a.scalable}`}>
                    {a.scalable}
                  </span>
                </button>
              </li>
            ))}
          </ul>

          <div className="box-studio__shapes">
            <p className="box-studio__shapes-label">Empreinte catalogue</p>
            <div className="box-studio__shape-row">
              {CATALOG_SHAPES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className={s.id === shape.id ? 'is-on' : undefined}
                  onClick={() => {
                    setShapeId(s.id);
                    setActiveId(s.shell);
                  }}
                >
                  {s.id}
                  <em>{s.dims}</em>
                </button>
              ))}
            </div>
          </div>
        </aside>

        <section className="box-studio__stage">
          <div className="box-studio__filters" role="tablist" aria-label="Rendu">
            {(['packshot', 'soleil'] as const).map((k) => (
              <button
                key={k}
                type="button"
                role="tab"
                aria-selected={look === k}
                className={look === k ? 'is-on' : undefined}
                onClick={() => setLook(k)}
              >
                {k}
              </button>
            ))}
          </div>
          <Viewer key={`${src}-${look}`} url={src} scale={modelScale} assetId={active.id} kind={active.kind} look={look} book={book} />

          <div className="box-studio__meta">
            <h2>{active.label}</h2>
            <p>{active.note}</p>
            <p>
              <span className="box-studio__k">Table</span> Bois réception (Poly Haven)
            </p>
            <p>
              <span className="box-studio__k">Brand</span> {active.brandFace}
            </p>
            <p>
              <span className="box-studio__k">Catalogue</span> {active.fits.join(' · ')}
            </p>
            <p>
              <span className="box-studio__k">Shape</span> {shape.label} · {scaleHint}
            </p>
            {active.file ? (
              <p className="box-studio__file">
                <a href={src} download>
                  {active.file}
                </a>
              </p>
            ) : null}
          </div>
        </section>
      </div>
    </div>
  );
}
