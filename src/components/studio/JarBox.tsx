import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import * as THREE from 'three';
import type { TelescopeDesign } from './boxDesigns';
import { noisyBlob } from './chocoSurface';
import { ballMat, ballTint } from './liquorice';
import { lakridsMarks, type LakridsMarks } from './lakrids';
import { clientLogo, grain, logoSlot, satinMat } from './lockedFaces';
import { CM, canvasTex } from './OpenBookBox';
import type { Personalization } from './personalization';

const PAPER_NOR = '/3d/textures/paper/paper_nor_1k.jpg';
const SANS = '"Montserrat", Jost, "Helvetica Neue", Arial, sans-serif';
/** Bille (cm), verre (cm), étiquette : arc (rad) et hauteur (cm), arrondi couvercle (cm). */
const BALL = 2.3;
const GLASS = 0.3;
const BAND_ARC = Math.PI * 2 * 0.93;
const BAND_H = 5.5;
const LID_EDGE = 0.55;

type Jar = Extract<TelescopeDesign['content'], { type: 'jar' }>;

const STORY =
  'LAKRIDS BY BÜLOW IS THE STORY OF PASSIONATE CRAFTSMANSHIP FOR GOURMET LIQUORICE. IN 2007 WE CREATED EXCEPTIONAL DANISH LIQUORICE, AND TODAY WE CONTINUE OUR JOURNEY OF CREATING SURPRISING COMBINATIONS AND SENSORIAL TASTE EXPERIENCES WITH LIQUORICE AS OUR CORE. THE AMBITION HAS REMAINED THE SAME: TO INSPIRE PEOPLE AROUND THE WORLD.';
const NUTRI =
  'ENERGY / ENERGI 2003 KJ / 479 KCAL · FAT / FEDT 24 G · OF WHICH SATURATES / HERAF MÆTTEDE 15 G · CARBOHYDRATE / KULHYDRAT 59 G · OF WHICH SUGARS / HERAF SUKKERARTER 46 G · PROTEIN 4,6 G · SALT 0,52 G · INGREDIENTS: MILK CHOCOLATE, SUGAR, GLUCOSE SYRUP, LIQUORICE EXTRACT.';

function para(g: CanvasRenderingContext2D, text: string, x: number, y: number, w: number, lh: number) {
  let line = '';
  for (const word of text.split(' ')) {
    const t = line ? `${line} ${word}` : word;
    if (g.measureText(t).width > w && line) {
      g.fillText(line, x, y);
      y += lh;
      line = word;
    } else line = t;
  }
  if (line) g.fillText(line, x, y);
  return y + lh;
}

/** Étiquette Lakrids : façade (logo empilé, pavé lettre, saveur) + colonnes latérales. */
function bandTex(c: Jar, marks: LakridsMarks, arcCm: number) {
  const k = 80;
  const cv = document.createElement('canvas');
  cv.width = Math.round(arcCm * k);
  cv.height = Math.round(BAND_H * k);
  const g = cv.getContext('2d')!;
  const cx = cv.width / 2;
  g.fillStyle = '#1b1b1d';
  g.fillRect(0, 0, cv.width, cv.height);

  const sw = 4.1 * k;
  g.drawImage(marks.stack, cx - sw / 2, 0.45 * k, sw, (sw * marks.stack.height) / marks.stack.width);
  g.fillStyle = c.band;
  g.fillRect(cx - 1.85 * k, 2.2 * k, 3.7 * k, 1.75 * k);
  g.fillStyle = '#1b1b1d';
  g.textAlign = 'center';
  g.font = `600 ${1.3 * k}px ${SANS}`;
  g.fillText(c.mark, cx, 3.55 * k);
  g.fillStyle = '#efeae2';
  g.font = `700 ${0.36 * k}px ${SANS}`;
  g.fillText(c.flavor, cx, 4.55 * k);
  g.font = `600 ${0.17 * k}px ${SANS}`;
  g.fillText('CHOCOLATE COATED LIQUORICE', cx, 4.88 * k);

  g.textAlign = 'left';
  const col = 3.1 * k;
  const left = cx - 5.4 * k - col / 2;
  g.font = `700 ${0.16 * k}px ${SANS}`;
  g.fillText('DANISH CONFECTIONERY', left, 0.6 * k);
  g.font = `500 ${0.13 * k}px ${SANS}`;
  g.fillStyle = 'rgba(239,234,226,0.78)';
  const yEnd = para(g, STORY, left, 0.85 * k, col, 0.19 * k);
  g.strokeStyle = 'rgba(239,234,226,0.8)';
  g.lineWidth = 2;
  g.beginPath();
  for (let i = 0; i <= 30; i++) g.lineTo(left + i * 0.025 * k, yEnd + 0.15 * k - Math.sin(i * 1.7) * 0.12 * k);
  g.stroke();
  g.font = `600 ${0.11 * k}px ${SANS}`;
  g.fillText('JOHAN BÜLOW', left, yEnd + 0.55 * k);

  const right = cx + 5.4 * k - col / 2;
  g.fillStyle = '#efeae2';
  g.font = `700 ${0.14 * k}px ${SANS}`;
  g.fillText('NUTRITION INFORMATION / 100 G', right, 0.6 * k);
  g.font = `500 ${0.13 * k}px ${SANS}`;
  g.fillStyle = 'rgba(239,234,226,0.78)';
  para(g, NUTRI, right, 0.85 * k, col, 0.19 * k);
  return canvasTex(cv);
}

function useJarFaces(d: TelescopeDesign, c: Jar, arcCm: number, lidCm: number, p: Personalization | undefined, onReady?: () => void) {
  const [faces, setFaces] = useState<{ band: THREE.Texture | null; top: THREE.Texture | null }>({ band: null, top: null });
  const ready = useRef(onReady);
  ready.current = onReady;
  useEffect(() => {
    let dead = false;
    const id = window.setTimeout(async () => {
      const [marks, logo] = await Promise.all([lakridsMarks(d.ink), clientLogo(d, p, lidCm, lidCm, 0.55)]);
      if (dead) return;
      let top = logo;
      if (!top) {
        top = document.createElement('canvas');
        top.width = top.height = Math.round(lidCm * 80);
        const g = top.getContext('2d')!;
        g.fillStyle = d.paper;
        g.fillRect(0, 0, top.width, top.height);
        const slot = logoSlot(top.width * 0.66, top.width * 0.2, d.ink);
        g.drawImage(slot, (top.width - slot.width) / 2, (top.height - slot.height) / 2);
      }
      setFaces({ band: bandTex(c, marks, arcCm), top: canvasTex(top) });
      ready.current?.();
    }, 60);
    return () => {
      dead = true;
      window.clearTimeout(id);
    };
  }, [d, c, p, arcCm, lidCm]);
  return faces;
}

/** Quart de cercle (profil de révolution) de (x0, y0) vers le coin arrondi. */
function corner(cx: number, cy: number, r: number, a0: number, a1: number, n = 8) {
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / n;
    return new THREE.Vector2(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
  });
}

/** Billes empilées en couches décalées dans le cylindre. */
function Fill({ R, H, color, dust }: { R: number; H: number; color: string; dust: boolean }) {
  const r = (BALL / 2) * CM;
  const geo = useMemo(() => noisyBlob(7, 0.97, 0.03).scale(r, r, r), [r]);
  const mat = useMemo(() => ballMat(dust ? 'dust' : 'pearl', color), [color, dust]);
  const spots = useMemo(() => {
    const out: THREE.Vector3[] = [];
    const step = 2 * r * 1.02;
    const lim = R - r;
    for (let layer = 0, y = r; y < H - r * 0.5; layer++, y += r * 1.72) {
      const off = (layer % 2) * step * 0.5;
      for (let row = 0, z = -lim; z <= lim; row++, z += step * 0.87)
        for (let x = -lim; x <= lim; x += step) {
          const px = x + off + (row % 2) * step * 0.5;
          if (Math.hypot(px, z + off * 0.5) <= lim) out.push(new THREE.Vector3(px, y, z + off * 0.5));
        }
    }
    return out;
  }, [R, H, r]);
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    spots.forEach((p, i) => {
      const f = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;
      m.compose(p, q.setFromEuler(e.set(f * 6, f * 9, f * 3)), new THREE.Vector3(1, 1, 1).multiplyScalar(0.95 + f * 0.08));
      ref.current!.setMatrixAt(i, m);
      ref.current!.setColorAt(i, ballTint(i));
    });
    ref.current!.instanceMatrix.needsUpdate = true;
    if (ref.current!.instanceColor) ref.current!.instanceColor.needsUpdate = true;
  }, [spots]);
  return <instancedMesh ref={ref} args={[geo, mat, spots.length]} castShadow receiveShadow />;
}

export default function JarBox({ design, open = 1, personal, onReady }: { design: TelescopeDesign; open?: number; personal?: Personalization; onReady?: () => void }) {
  const c = design.content as Jar;
  const paperNor = useTexture(PAPER_NOR);
  const Rcm = design.cm[0] / 2 - 0.2;
  const R = Rcm * CM;
  const Hb = (design.cm[2] - design.lidH + 1.1) * CM;
  const LH = design.lidH * CM;
  const Rl = R + 0.2 * CM;
  const e = LID_EDGE * CM;
  const arcCm = Rcm * BAND_ARC;
  const topCm = ((Rl - e) / CM) * 2;
  const faces = useJarFaces(design, c, arcCm, topCm, personal, onReady);

  const geo = useMemo(() => {
    const rb = 0.45 * CM;
    const glass = new THREE.LatheGeometry([new THREE.Vector2(0.0001, 0), ...corner(R - rb, rb, rb, -Math.PI / 2, 0), new THREE.Vector2(R, Hb)], 96);
    const lid = new THREE.LatheGeometry([new THREE.Vector2(Rl - 0.25 * CM, 0), new THREE.Vector2(Rl, 0), new THREE.Vector2(Rl, LH - e), ...corner(Rl - e, LH - e, e, 0, Math.PI / 2, 10)], 128);
    return { glass, lid };
  }, [R, Hb, Rl, LH, e]);

  const mats = useMemo(() => {
    const fine = grain(paperNor, 5);
    const glass = new THREE.MeshPhysicalMaterial({
      color: '#ffffff',
      transmission: 1,
      thickness: GLASS * CM * 2,
      roughness: 0.03,
      ior: 1.5,
      attenuationColor: new THREE.Color('#c9cec8'),
      attenuationDistance: 0.35,
      specularIntensity: 1,
      clearcoat: 1,
      clearcoatRoughness: 0.03,
      envMapIntensity: 1.5,
      side: THREE.DoubleSide,
    });
    // Couvercle noir mat poudré (PP soft-touch), reflet large et doux.
    const lid = new THREE.MeshPhysicalMaterial({ color: '#0f0f10', roughness: 0.55, sheen: 0.35, sheenRoughness: 0.5, sheenColor: new THREE.Color('#3a3a3e'), clearcoat: 0.12, clearcoatRoughness: 0.6, normalMap: fine, normalScale: new THREE.Vector2(0.08, 0.08), envMapIntensity: 0.8, side: THREE.DoubleSide });
    const lidTop = faces.top ? satinMat('#0f0f10', fine, faces.top) : lid;
    const band = new THREE.MeshPhysicalMaterial({ map: faces.band, color: faces.band ? '#ffffff' : '#1b1b1d', roughness: 0.55, sheen: 0.3, sheenColor: new THREE.Color('#555'), clearcoat: 0.2, clearcoatRoughness: 0.4 });
    return { glass, lid, lidTop, band };
  }, [paperNor, faces]);

  const lidRef = useRef<THREE.Group>(null);
  const shown = useRef(open);
  useFrame((_, dt) => {
    if (!lidRef.current) return;
    shown.current = THREE.MathUtils.damp(shown.current, open > 0.5 ? 1 : 0, 4, dt);
    const k = shown.current;
    // Dévissé puis posé à droite du pot, dessus visible.
    const lift = Math.sin(Math.PI * k) * 5 * CM;
    lidRef.current.position.set(THREE.MathUtils.lerp(0, R * 2.5, k), THREE.MathUtils.lerp(Hb - 1.1 * CM, 0, k) + lift, THREE.MathUtils.lerp(0, R * 0.6, k));
    lidRef.current.rotation.y = -k * 1.3;
  });

  return (
    <group>
      <mesh geometry={geo.glass} material={mats.glass} />
      <group position-y={0.4 * CM}>
        <Fill R={R - GLASS * CM} H={Hb - 1.6 * CM} color={c.ball.color} dust={c.ball.finish === 'dust'} />
      </group>
      <mesh position={[0, Hb - (BAND_H / 2 + 1.15) * CM, 0]} material={mats.band}>
        <cylinderGeometry args={[R + 0.025 * CM, R + 0.025 * CM, BAND_H * CM, 96, 1, true, -BAND_ARC / 2, BAND_ARC]} />
      </mesh>

      {/* Couvercle noir arrondi : dessus = zone logo client */}
      <group ref={lidRef}>
        <mesh geometry={geo.lid} material={mats.lid} castShadow receiveShadow />
        <mesh position-y={LH} rotation-x={-Math.PI / 2} material={mats.lidTop} receiveShadow>
          <circleGeometry args={[Rl - e + 0.0001, 96]} />
        </mesh>
      </group>
    </group>
  );
}
