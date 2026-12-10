import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import type { TelescopeDesign } from './boxDesigns';
import { noisyBlob } from './chocoSurface';
import { ballMat } from './liquorice';
import { lakridsMarks } from './lakrids';
import { clientLogo, logoSlot } from './lockedFaces';
import { CM, canvasTex } from './OpenBookBox';
import type { Personalization } from './personalization';

type Pack = Extract<TelescopeDesign['content'], { type: 'flowpack' }>;

/** Soudures haut/bas (cm), bille (cm), 2 billes + fenêtre (fractions largeur / hauteur, mesurées sur b2b.jpeg). */
const SEAL_T = 0.4;
const SEAL_B = 0.6;
const BALL = 2.4;
const BALLS: [number, number][] = [
  [0.285, 0.665],
  [0.715, 0.665],
];
const WIN = { y0: 0.5, y1: 0.84 };
const SANS = '"Montserrat", Jost, "Helvetica Neue", Arial, sans-serif';

function hash(x: number, y: number) {
  return (Math.abs(Math.sin(x * 127.1 + y * 311.7) * 43758.5453) % 1) * 2 - 1;
}
/** Bruit lisse 2D pour les plis du film. */
function wrinkle(x: number, y: number) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const fx = x - xi;
  const fy = y - yi;
  const s = (t: number) => t * t * (3 - 2 * t);
  const a = hash(xi, yi);
  const b = hash(xi + 1, yi);
  const c = hash(xi, yi + 1);
  const d = hash(xi + 1, yi + 1);
  return THREE.MathUtils.lerp(THREE.MathUtils.lerp(a, b, s(fx)), THREE.MathUtils.lerp(c, d, s(fx)), s(fy));
}

const smooth = (a: number, b: number, x: number) => {
  const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

/**
 * Coussin flow-pack vu à plat : film tendu, une seule bosse large sur les 2 billes
 * (le film ne moule pas chaque bille), bords pliés nets, soudures crantées.
 */
function pillow(wCm: number, dCm: number) {
  const g = new THREE.PlaneGeometry(wCm * CM, dCm * CM, 140, 200);
  const p = g.getAttribute('position');
  const r = BALL / 2;
  const top = 2 * r + 0.12;
  const [a, b] = BALLS.map(([bx, by]) => new THREE.Vector2(bx * wCm, by * dCm));
  const seg = new THREE.Line3(new THREE.Vector3(a.x, a.y, 0), new THREE.Vector3(b.x, b.y, 0));
  const q = new THREE.Vector3();
  const on = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    const xc = p.getX(i) / CM + wCm / 2;
    const yc = dCm / 2 - p.getY(i) / CM;
    let z: number;
    if (yc < SEAL_T || yc > dCm - SEAL_B) {
      z = 0.05 + 0.025 * Math.max(0, Math.sin((xc * 2 * Math.PI) / 0.12));
    } else {
      const side = smooth(0, 0.35, Math.min(xc, wCm - xc));
      const end = smooth(0, 0.9, Math.min(yc - SEAL_T, dCm - SEAL_B - yc));
      seg.closestPointToPoint(q.set(xc, yc, 0), true, on);
      const dd = on.distanceTo(q) / (r * 1.5);
      const hump = dd < 1 ? top * Math.pow(1 - dd * dd, 0.55) : 0;
      // Film vide au-dessus : léger matelas d'air.
      const air = 0.55;
      z = Math.max(air, hump) * side * end + 0.05;
      // Plis en éventail qui partent des soudures, ridules très douces ailleurs.
      const nearSeal = 1 - smooth(0, 1.1, Math.min(yc - SEAL_T, dCm - SEAL_B - yc));
      z += 0.03 * nearSeal * Math.sin(xc * 9 + wrinkle(xc, yc) * 2) + 0.012 * wrinkle(xc * 1.4, yc * 1.1);
    }
    p.setZ(i, z * CM);
  }
  g.computeVertexNormals();
  return g;
}

function useFront(d: TelescopeDesign, c: Pack, p: Personalization | undefined, onReady?: () => void) {
  const [tex, setTex] = useState<THREE.Texture | null>(null);
  const ready = useRef(onReady);
  ready.current = onReady;
  useEffect(() => {
    const [w, dep] = d.cm;
    let dead = false;
    const id = window.setTimeout(async () => {
      const [marks, logo] = await Promise.all([lakridsMarks(d.ink), clientLogo(d, p, w * 0.8, dep * 0.13, 0.9)]);
      if (dead) return;
      const k = 140;
      const cv = document.createElement('canvas');
      cv.width = w * k;
      cv.height = dep * k;
      const g = cv.getContext('2d')!;
      const cx = cv.width / 2;
      g.fillStyle = d.paper;
      g.fillRect(0, 0, cv.width, cv.height);
      const sw = w * 0.56 * k;
      g.drawImage(marks.stack, cx - sw / 2, dep * 0.07 * k, sw, (sw * marks.stack.height) / marks.stack.width);
      // Zone logo client (vide tant qu'aucun logo n'est importé).
      const slot = logo ?? logoSlot(w * 0.8 * k, dep * 0.1 * k, d.ink);
      g.drawImage(slot, cx - w * 0.4 * k, dep * (logo ? 0.215 : 0.235) * k, w * 0.8 * k, (slot.height / slot.width) * w * 0.8 * k);
      g.fillStyle = '#efeae2';
      g.textAlign = 'center';
      g.font = `700 ${0.27 * k}px ${SANS}`;
      g.fillText(c.flavor, cx, dep * 0.385 * k);
      g.font = `600 ${0.115 * k}px ${SANS}`;
      g.fillText('CHOCOLATE COATED LIQUORICE', cx, dep * 0.41 * k);
      // Fenêtre film fumé sur les billes.
      const y0 = WIN.y0 * dep * k;
      const y1 = WIN.y1 * dep * k;
      g.clearRect(0, y0, cv.width, y1 - y0);
      g.fillStyle = 'rgba(20,20,21,0.55)';
      g.fillRect(0, y0, cv.width, y1 - y0);
      setTex(canvasTex(cv));
      ready.current?.();
    }, 60);
    return () => {
      dead = true;
      window.clearTimeout(id);
    };
  }, [d, c, p]);
  return tex;
}

export default function FlowPack({ design, personal, onReady }: { design: TelescopeDesign; open?: number; personal?: Personalization; onReady?: () => void }) {
  const c = design.content as Pack;
  const [w, dep] = design.cm;
  const front = useFront(design, c, personal, onReady);
  const geo = useMemo(() => pillow(w, dep), [w, dep]);
  // Film BOPP noir satiné : reflet doux, pas de miroir.
  const film = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: '#ffffff',
        map: front,
        transparent: true,
        roughness: 0.36,
        metalness: 0,
        clearcoat: 0.55,
        clearcoatRoughness: 0.28,
        specularIntensity: 0.6,
        envMapIntensity: 0.9,
        side: THREE.DoubleSide,
      }),
    [front],
  );
  const back = useMemo(() => new THREE.MeshPhysicalMaterial({ color: design.paper, roughness: 0.3, clearcoat: 0.8 }), [design.paper]);

  const r = (BALL / 2) * CM;
  const ballGeo = useMemo(() => noisyBlob(11, 0.97, 0.03).scale(r, r, r), [r]);
  const balls = useMemo(() => ballMat(c.ball.finish, c.ball.color), [c.ball]);
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    BALLS.forEach(([bx, by], i) => {
      m.compose(new THREE.Vector3((bx - 0.5) * w * CM, r + 0.02 * CM, (by - 0.5) * dep * CM), new THREE.Quaternion().setFromEuler(new THREE.Euler(i, i * 2, 0)), new THREE.Vector3(1, 1, 1));
      ref.current!.setMatrixAt(i, m);
    });
    ref.current!.instanceMatrix.needsUpdate = true;
  }, [w, dep, r]);

  return (
    <group>
      <mesh geometry={geo} rotation-x={-Math.PI / 2} material={film} castShadow receiveShadow />
      <mesh rotation-x={-Math.PI / 2} position-y={0.0004} material={back} receiveShadow>
        <planeGeometry args={[w * CM * 0.98, dep * CM * 0.98]} />
      </mesh>
      <instancedMesh ref={ref} args={[ballGeo, balls, BALLS.length]} castShadow />
    </group>
  );
}
