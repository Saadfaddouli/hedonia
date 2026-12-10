import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import * as THREE from 'three';
import type { HeartSector, TelescopeDesign } from './boxDesigns';
import { noisyBlob } from './chocoSurface';
import { ballMat, ballTint } from './liquorice';
import { lakridsMarks } from './lakrids';
import { clientLogo, grain, satinMat } from './lockedFaces';
import { CM, canvasTex } from './OpenBookBox';
import type { Personalization } from './personalization';

const PAPER_NOR = '/3d/textures/paper/paper_nor_1k.jpg';
/** Diamètre bille (cm), médaillon (cm). */
const BALL = 1.75;
const MEDAL = 5;
/** Médaillon remonté vers le centre visuel du cœur (fraction de la profondeur). */
const LIFT = 0.09;
/** Cloisons : rayons depuis le médaillon (degrés, repère forme : y = fond de la boîte). */
const DIVIDERS = [90, 30, -30, -90, -150, 150];

/** Contour cœur (courbe classique), centré sur sa boîte englobante, w × d en unités scène. */
function heartPoints(w: number, d: number, n = 160) {
  const raw: THREE.Vector2[] = [];
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2;
    raw.push(new THREE.Vector2(16 * Math.sin(t) ** 3, 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)));
  }
  const box = new THREE.Box2().setFromPoints(raw);
  const size = box.getSize(new THREE.Vector2());
  const c = box.getCenter(new THREE.Vector2());
  return raw.map((p) => new THREE.Vector2(((p.x - c.x) / size.x) * w, ((p.y - c.y) / size.y) * d));
}

const scaled = (pts: THREE.Vector2[], sx: number, sy: number) => pts.map((p) => new THREE.Vector2(p.x * sx, p.y * sy));

function inside(p: THREE.Vector2, poly: THREE.Vector2[]) {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i];
    const b = poly[j];
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) hit = !hit;
  }
  return hit;
}

function edgeDist(p: THREE.Vector2, poly: THREE.Vector2[]) {
  let m = Infinity;
  const ab = new THREE.Vector2();
  const ap = new THREE.Vector2();
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    ab.subVectors(poly[i], poly[j]);
    ap.subVectors(p, poly[j]);
    const k = THREE.MathUtils.clamp(ap.dot(ab) / ab.lengthSq(), 0, 1);
    m = Math.min(m, ap.sub(ab.multiplyScalar(k)).length());
  }
  return m;
}

/** Longueur d'un rayon depuis `o` jusqu'au bord du polygone. */
function rayLen(deg: number, o: THREE.Vector2, poly: THREE.Vector2[]) {
  const dir = new THREE.Vector2(Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180));
  let l = 0;
  const p = new THREE.Vector2();
  while (l < 2 && inside(p.copy(dir).multiplyScalar(l + 0.002).add(o), poly)) l += 0.002;
  return l;
}

/** Caps → UV 0..1 sur la boîte englobante (la face imprimée couvre tout le cœur). */
function boxUv(g: THREE.BufferGeometry) {
  g.computeBoundingBox();
  const bb = g.boundingBox!;
  const pos = g.getAttribute('position');
  const uv = g.getAttribute('uv');
  for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) - bb.min.x) / (bb.max.x - bb.min.x), (pos.getY(i) - bb.min.y) / (bb.max.y - bb.min.y));
  uv.needsUpdate = true;
  return g;
}

function ring(outer: THREE.Vector2[], inner: THREE.Vector2[], depth: number) {
  const s = new THREE.Shape(outer);
  s.holes.push(new THREE.Path([...inner].reverse()));
  // Arêtes adoucies : accroche la lumière comme un carton rigide gainé.
  const b = 0.05 * CM;
  return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: 2, curveSegments: 1 });
}

/** Boîte Lakrids toujours noire : logo marque au couvercle, logo client au médaillon seulement (sinon monogramme LB). */
function useHeartFaces(d: TelescopeDesign, lidCm: [number, number], p: Personalization | undefined, onReady?: () => void) {
  const [faces, setFaces] = useState<{ top: THREE.Texture | null; medal: THREE.Texture | null }>({ top: null, medal: null });
  const ready = useRef(onReady);
  ready.current = onReady;
  useEffect(() => {
    let dead = false;
    const id = window.setTimeout(async () => {
      const [marks, client] = await Promise.all([lakridsMarks(d.ink), clientLogo(d, p, MEDAL, MEDAL, 0.62)]);
      if (dead) return;
      const k = 60;
      const lid = document.createElement('canvas');
      lid.width = lidCm[0] * k;
      lid.height = lidCm[1] * k;
      const g = lid.getContext('2d')!;
      g.fillStyle = d.paper;
      g.fillRect(0, 0, lid.width, lid.height);
      const lw = lid.width * 0.42;
      const lh = (lw * marks.full.height) / marks.full.width;
      g.drawImage(marks.full, (lid.width - lw) / 2, lid.height * 0.4 - lh / 2, lw, lh);
      let medalCv = client;
      if (!medalCv) {
        medalCv = document.createElement('canvas');
        medalCv.width = medalCv.height = MEDAL * k;
        const m = medalCv.getContext('2d')!;
        m.fillStyle = d.paper;
        m.fillRect(0, 0, medalCv.width, medalCv.height);
        const s = medalCv.width * 0.62;
        m.drawImage(marks.monogram, (medalCv.width - s) / 2, (medalCv.height - s) / 2, s, s);
      }
      setFaces({ top: canvasTex(lid), medal: canvasTex(medalCv) });
      ready.current?.();
    }, 60);
    return () => {
      dead = true;
      window.clearTimeout(id);
    };
  }, [d, p, lidCm]);
  return faces;
}

/** Billes en quinconce, 1 InstancedMesh par secteur. */
function Balls({ sectors, poly, o, y }: { sectors: HeartSector[]; poly: THREE.Vector2[]; o: THREE.Vector2; y: number }) {
  const r = (BALL / 2) * CM;
  // Billes légèrement irrégulières (dragéification à la main).
  const geo = useMemo(() => noisyBlob(3, 0.97, 0.025).scale(r, r, r), [r]);
  const mats = useMemo(() => sectors.map((s) => ballMat(s.finish, s.color)), [sectors]);
  const spots = useMemo(() => {
    const out: THREE.Vector2[][] = sectors.map(() => []);
    const step = 2 * r * 1.06;
    const rowH = step * Math.sin(Math.PI / 3);
    const medal = (MEDAL / 2) * CM + 0.3 * CM;
    const bb = new THREE.Box2().setFromPoints(poly);
    const p = new THREE.Vector2();
    for (let row = 0, yy = bb.min.y; yy <= bb.max.y; row++, yy += rowH) {
      for (let xx = bb.min.x + (row % 2) * step * 0.5; xx <= bb.max.x; xx += step) {
        p.set(xx, yy);
        const len = p.distanceTo(o);
        if (len < medal + r || !inside(p, poly) || edgeDist(p, poly) < r * 1.04) continue;
        const ang = (Math.atan2(yy - o.y, xx - o.x) * 180) / Math.PI;
        const near = Math.min(...DIVIDERS.map((dv) => Math.abs((((ang - dv) % 360) + 540) % 360 - 180)));
        if (near < 90 && len * Math.sin((near * Math.PI) / 180) < r * 1.08) continue;
        const k = (((Math.round((120 - ang) / 60) % 6) + 6) % 6) as number;
        out[k].push(p.clone());
      }
    }
    return out;
  }, [sectors, poly, o, r]);
  const refs = useRef<(THREE.InstancedMesh | null)[]>([]);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const s = new THREE.Vector3(1, 1, 1);
    spots.forEach((list, k) => {
      const mesh = refs.current[k];
      if (!mesh) return;
      list.forEach((pt, i) => {
        const j = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
        const f = j - Math.floor(j);
        q.setFromEuler(e.set(f * 6, f * 3, f * 9));
        s.setScalar(0.96 + f * 0.07);
        m.compose(new THREE.Vector3(pt.x, y + r * 0.92, -pt.y), q, s);
        mesh.setMatrixAt(i, m);
        mesh.setColorAt(i, ballTint(i + k * 31));
      });
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    });
  }, [spots, y, r]);
  return (
    <>
      {spots.map((list, k) => (
        <instancedMesh
          key={k}
          ref={(el) => {
            refs.current[k] = el;
          }}
          args={[geo, mats[k], list.length]}
          castShadow
          receiveShadow
        />
      ))}
    </>
  );
}

export default function HeartBox({
  design,
  open = 1,
  personal,
  onReady,
}: {
  design: TelescopeDesign;
  open?: number;
  personal?: Personalization;
  onReady?: () => void;
}) {
  const paperNor = useTexture(PAPER_NOR);
  useLayoutEffect(() => {
    paperNor.wrapS = paperNor.wrapT = THREE.RepeatWrapping;
    paperNor.repeat.set(3, 3);
  }, [paperNor]);
  const [w, d, h] = design.cm;
  const W = w * CM;
  const D = d * CM;
  const H = h * CM;
  const t = 0.25 * CM;
  const m = 0.3 * CM;
  const LH = design.lidH * CM;
  const lidCm = useMemo<[number, number]>(() => [w + 0.6, d + 0.6], [w, d]);
  const faces = useHeartFaces(design, lidCm, personal, onReady);
  const sectors = design.content.type === 'heart' ? design.content.sectors : [];

  const geo = useMemo(() => {
    const outer = heartPoints(W, D);
    const inner = scaled(outer, (W - 2 * t) / W, (D - 2 * t) / D);
    const lidOut = scaled(outer, (W + 2 * m) / W, (D + 2 * m) / D);
    const lidIn = scaled(outer, (W + 2 * m - 2 * t) / W, (D + 2 * m - 2 * t) / D);
    const trayPoly = scaled(inner, 0.985, 0.985);
    return {
      inner,
      trayPoly,
      o: new THREE.Vector2(0, D * LIFT),
      floor: new THREE.ExtrudeGeometry(new THREE.Shape(outer), { depth: t, bevelEnabled: false, curveSegments: 1 }),
      wall: ring(outer, inner, H),
      tray: new THREE.ExtrudeGeometry(new THREE.Shape(inner), { depth: H * 0.34, bevelEnabled: false, curveSegments: 1 }),
      lidWall: ring(lidOut, lidIn, LH),
      lidTop: boxUv(new THREE.ExtrudeGeometry(new THREE.Shape(lidOut), { depth: t, bevelEnabled: false, curveSegments: 1 })),
      lidUnder: new THREE.ShapeGeometry(new THREE.Shape(lidIn)),
    };
  }, [W, D, H, LH, t, m]);

  const mats = useMemo(() => {
    const fine = grain(paperNor, 7);
    const P = satinMat(design.paper, fine);
    // Calage intérieur : noir velours, mat.
    const K = new THREE.MeshPhysicalMaterial({ color: design.interior, roughness: 0.92, sheen: 0.7, sheenRoughness: 0.7, sheenColor: new THREE.Color('#2e2e33'), specularIntensity: 0.2, envMapIntensity: 0.25 });
    const T = faces.top ? satinMat(design.paper, fine, faces.top) : P;
    const M = faces.medal ? satinMat(design.paper, fine, faces.medal) : P;
    const R = new THREE.MeshPhysicalMaterial({ color: '#b9b9bd', metalness: 0.8, roughness: 0.3 });
    // Cloisons : gris anthracite satiné, lisérés visibles comme sur la photo.
    const V = new THREE.MeshPhysicalMaterial({ color: '#3b3b3f', roughness: 0.5, sheen: 0.4, sheenColor: new THREE.Color('#6a6a70'), clearcoat: 0.25 });
    return { P, K, T, M, R, V };
  }, [paperNor, design, faces]);
  const { P, K, T, M, R, V } = mats;

  const root = useRef<THREE.Group>(null);
  const lid = useRef<THREE.Group>(null);
  const shown = useRef(open);
  const closedY = t + H + t - LH;
  // Ouvert : couvercle posé à plat sur la table, en retrait à droite (un cœur debout tomberait).
  const openX = W * 0.66;
  const openZ = -D * 0.82;
  useFrame((_, dt) => {
    if (!lid.current || !root.current) return;
    shown.current = THREE.MathUtils.damp(shown.current, open > 0.5 ? 1 : 0, 4, dt);
    const k = shown.current;
    const lift = Math.sin(Math.PI * k) * 6 * CM;
    lid.current.position.set(openX * k, THREE.MathUtils.lerp(closedY, 0.001, k) + lift, openZ * k);
    lid.current.rotation.y = -0.3 * k;
    root.current.position.set((-openX / 2) * k, 0, (-openZ / 2) * k);
  });

  const trayY = t + H * 0.34;
  const divH = H * 0.5;
  const medalR = (MEDAL / 2) * CM;
  const medalH = H * 0.52;
  const flat = -Math.PI / 2;
  return (
    <group ref={root}>
      {/* Fond + parois en cœur */}
      <mesh geometry={geo.floor} rotation-x={flat} material={[K, P]} castShadow receiveShadow />
      <mesh geometry={geo.wall} rotation-x={flat} position-y={t} material={[P, P]} castShadow receiveShadow />
      {open > 0.5 ? (
        <>
          <mesh geometry={geo.tray} rotation-x={flat} position-y={t} material={[K, K]} receiveShadow />
          {DIVIDERS.map((deg) => {
            const len = rayLen(deg, geo.o, geo.inner) - medalR;
            const a = (deg * Math.PI) / 180;
            const mid = medalR + len / 2;
            return (
              <mesh key={deg} position={[geo.o.x + Math.cos(a) * mid, trayY + divH / 2, -geo.o.y - Math.sin(a) * mid]} rotation-y={a} material={V} castShadow receiveShadow>
                <boxGeometry args={[len, divH, 0.16 * CM]} />
              </mesh>
            );
          })}
          {/* Cap cylindre : haut de l'image vers le fond de la boîte. */}
          <mesh position={[geo.o.x, trayY + medalH / 2, -geo.o.y]} rotation-y={Math.PI / 2} material={[K, M, K]} castShadow receiveShadow>
            <cylinderGeometry args={[medalR, medalR, medalH, 64]} />
          </mesh>
          <mesh position={[geo.o.x, trayY + medalH + 0.0003, -geo.o.y]} rotation-x={flat} material={R}>
            <ringGeometry args={[medalR * 0.86, medalR * 0.89, 72]} />
          </mesh>
          <Balls sectors={sectors} poly={geo.trayPoly} o={geo.o} y={trayY} />
        </>
      ) : null}

      {/* Couvercle en cœur (repère : y 0 = bas des chants, y LH = dessus) */}
      <group ref={lid}>
        <mesh geometry={geo.lidWall} rotation-x={flat} material={[P, P]} castShadow receiveShadow />
        <mesh geometry={geo.lidTop} rotation-x={flat} position-y={LH - t + 0.06 * CM} material={[T, P]} castShadow receiveShadow />
        <mesh geometry={geo.lidUnder} rotation={[Math.PI / 2, 0, Math.PI]} position-y={LH - t} material={K} />
      </group>
    </group>
  );
}
