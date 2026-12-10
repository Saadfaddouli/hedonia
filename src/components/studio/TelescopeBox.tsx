import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactElement } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox, useTexture } from '@react-three/drei';
import * as THREE from 'three';
import type { HoneyJar, Row, TeaBox, TelescopeDesign } from './boxDesigns';
import { BOARD_EDGE, CM, Ribbon, Slab, TrayRow, canvasTex, paperMat, wrapMat } from './OpenBookBox';
import { DEFAULT_PERSONALIZATION, FONTS, loadFaceImages, renderFace, type Personalization } from './personalization';

const ART = '/3d/textures/art';
const PAPER_NOR = '/3d/textures/paper/paper_nor_1k.jpg';
/** Couvercle debout derrière le fond, incliné vers l'arrière. */
const LEAN = Math.PI / 2 - 0.2;

/** Personnalisation implicite d'un coffret Signature (dorure Hédonia + ruban rouge). */
function signatureFaces(d: TelescopeDesign): Personalization {
  return {
    ...DEFAULT_PERSONALIZATION,
    on: true,
    paper: d.paper,
    ink: d.ink,
    interior: d.interior,
    cover: { ...DEFAULT_PERSONALIZATION.cover, mode: 'logo', logoUrl: null, logoScale: d.cm[0] > 20 ? 0.36 : 0.62 },
    ribbon: { on: true, color: '#d8263a', ink: d.ink, text: 'Hédonia' },
  };
}

function useLidFaces(d: TelescopeDesign, p: Personalization | undefined, onReady?: () => void) {
  const [faces, setFaces] = useState<{ top: THREE.Texture | null; ribbon: THREE.Texture | null }>({ top: null, ribbon: null });
  const ready = useRef(onReady);
  ready.current = onReady;
  useEffect(() => {
    const src = p?.on ? p : d.art ? null : signatureFaces(d);
    if (!src) {
      setFaces({ top: null, ribbon: null });
      ready.current?.();
      return;
    }
    let dead = false;
    const id = window.setTimeout(async () => {
      const im = await loadFaceImages(src);
      if (dead) return;
      const [w, dd] = d.cm;
      const ribbon = canvasTex(renderFace('ribbon', 60, 2.6, src, im));
      ribbon.wrapS = ribbon.wrapT = THREE.RepeatWrapping;
      const top = src.cover.mode === 'catalogue' && d.art && !src.cover.motif ? null : canvasTex(renderFace('cover', w + 0.6, dd + 0.6, src, im));
      setFaces({ top, ribbon: src.ribbon.on ? ribbon : null });
      ready.current?.();
    }, 60);
    return () => {
      dead = true;
      window.clearTimeout(id);
    };
  }, [d, p]);
  return faces;
}

/* ------------------------------------------------------------------ */
/* Canvas étiquettes                                                   */
/* ------------------------------------------------------------------ */

function canvas(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!);
  return canvasTex(c);
}

function teaFront(t: TeaBox) {
  return canvas(512, 820, (g) => {
    g.fillStyle = t.body;
    g.fillRect(0, 0, 512, 820);
    g.fillStyle = '#efdcbc';
    g.fillRect(0, 700, 512, 120);
    g.fillStyle = '#2a2624';
    g.fillRect(186, 0, 140, 74);
    g.fillStyle = '#f4ead8';
    g.textAlign = 'center';
    g.font = `600 17px ${FONTS.jost.css}`;
    g.fillText('LA ROUTE DES', 256, 32);
    g.fillText('COMPTOIRS', 256, 56);
    g.fillStyle = '#f7efdf';
    g.fillRect(96, 96, 320, 210);
    g.fillStyle = t.body === '#8a3a52' ? '#6e2a40' : '#9a5a28';
    g.font = `600 34px ${FONTS.cinzel.css}`;
    const words = t.name.split(' ');
    const lines = words.length > 1 && t.name.length > 10 ? [words[0], words.slice(1).join(' ')] : [t.name];
    lines.forEach((l, i) => g.fillText(l, 256, 156 + i * 40 - (lines.length - 1) * 8));
    g.font = `400 22px ${FONTS.jost.css}`;
    g.fillText(t.sub, 256, 270);
    // bol
    g.fillStyle = t.bowl;
    g.beginPath();
    g.moveTo(110, 360);
    g.lineTo(402, 360);
    g.quadraticCurveTo(396, 520, 256, 530);
    g.quadraticCurveTo(116, 520, 110, 360);
    g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.75)';
    g.lineWidth = 6;
    for (let x = 130; x < 390; x += 26) {
      g.beginPath();
      g.arc(x, 400, 9, 0, Math.PI * 2);
      g.stroke();
    }
    g.fillStyle = '#ffffff';
    g.fillRect(86, 600, 60, 38);
    g.fillRect(160, 600, 40, 38);
  });
}

function jarLabel(j: HoneyJar) {
  return canvas(512, 300, (g) => {
    g.fillStyle = j.tint;
    g.fillRect(0, 0, 512, 300);
    g.fillStyle = '#3a2a22';
    g.textAlign = 'center';
    g.font = `italic 400 30px ${FONTS.cormorant.css}`;
    g.fillText('Préparation à base de', 256, 66);
    g.font = `600 46px ${FONTS.cormorant.css}`;
    const name = j.name.replace('MIEL ', '');
    g.fillText('MIEL', 256, 140);
    g.font = `600 ${name.length > 14 ? 34 : 44}px ${FONTS.cormorant.css}`;
    g.fillText(name, 256, 200);
  });
}

function jarLidTop(j: HoneyJar) {
  return canvas(256, 256, (g) => {
    g.fillStyle = '#141414';
    g.fillRect(0, 0, 256, 256);
    g.fillStyle = j.lid === 'cream' ? '#f1e8d6' : '#141414';
    g.beginPath();
    g.arc(128, 128, 100, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = j.lid === 'cream' ? '#5a4a3a' : '#f1e8d6';
    g.textAlign = 'center';
    g.font = `600 22px ${FONTS.cinzel.css}`;
    g.fillText('LES ABEILLES DE', 128, 112);
    g.font = `600 30px ${FONTS.cinzel.css}`;
    g.fillText('MALESCOT', 128, 148);
  });
}

function lakridsLabel(name: string, band: string) {
  return canvas(1024, 256, (g) => {
    g.fillStyle = '#1b1b1b';
    g.fillRect(0, 0, 1024, 256);
    g.fillStyle = '#f2f2f2';
    g.textAlign = 'center';
    g.font = `600 44px ${FONTS.jost.css}`;
    g.fillText('LAKRIDS', 512, 92);
    g.font = `400 20px ${FONTS.jost.css}`;
    g.fillText('BY', 448, 128);
    g.font = `600 44px ${FONTS.jost.css}`;
    g.fillText('BÜLOW', 540, 134);
    g.fillStyle = band;
    g.fillRect(420, 172, 184, 44);
    g.fillStyle = '#1b1b1b';
    g.font = `600 20px ${FONTS.jost.css}`;
    g.fillText(name, 512, 201);
  });
}

/* ------------------------------------------------------------------ */
/* Contenus                                                            */
/* ------------------------------------------------------------------ */

function Columns({ rows, innerW, innerD, floorY, H }: { rows: Row[]; innerW: number; innerD: number; floorY: number; H: number }) {
  const div = 0.15 * CM;
  const n = rows.length;
  const rowW = (innerW - (n - 1) * div) / n;
  const x0 = -innerW / 2 + rowW / 2;
  const mats = useMemo(() => rows.map((r) => (r.wrap ? wrapMat(r.wrap) : null)), [rows]);
  const cream = useMemo(() => new THREE.MeshStandardMaterial({ color: BOARD_EDGE, roughness: 1 }), []);
  const divH = H * 0.5;
  return (
    <>
      {rows.slice(1).map((_, k) => (
        <Slab key={`d${k}`} size={[div, divH, innerD]} position={[x0 + (k + 0.5) * (rowW + div), floorY + divH / 2, 0]} faces={[cream, cream, cream, cream, cream, cream]} />
      ))}
      {rows.map((row, k) => (
        <group key={k} position={[x0 + k * (rowW + div), 0, 0]}>
          <TrayRow row={row} w={rowW} len={innerD * 0.96} floorY={floorY} seed={k + 2} wrapMat={mats[k]} />
        </group>
      ))}
    </>
  );
}

function HoneyTea({ teas, jars, innerW, innerD, floorY }: { teas: TeaBox[]; jars: HoneyJar[]; innerW: number; innerD: number; floorY: number }) {
  const tw = (innerW * 0.94) / teas.length;
  const td = 3 * CM;
  const th = 10.2 * CM;
  const jw = (innerW * 0.95) / jars.length;
  const js = jw * 0.86;
  const jh = 5 * CM;
  const kraft = useMemo(() => new THREE.MeshStandardMaterial({ color: '#e9d4b2', roughness: 0.9 }), []);
  const teaMats = useMemo(
    () =>
      teas.map((t) => {
        const side = new THREE.MeshStandardMaterial({ color: t.body, roughness: 0.85 });
        const front = new THREE.MeshStandardMaterial({ map: teaFront(t), roughness: 0.8 });
        return [kraft, kraft, side, kraft, front, side] as THREE.Material[];
      }),
    [teas, kraft],
  );
  const honey = useMemo(() => new THREE.MeshPhysicalMaterial({ color: '#7a3e10', roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05, specularIntensity: 1 }), []);
  const lidBlack = useMemo(() => new THREE.MeshStandardMaterial({ color: '#151515', roughness: 0.45 }), []);
  const jarMats = useMemo(
    () =>
      jars.map((j) => ({
        label: new THREE.MeshStandardMaterial({ map: jarLabel(j), roughness: 0.75 }),
        top: new THREE.MeshStandardMaterial({ map: jarLidTop(j), roughness: 0.5 }),
      })),
    [jars],
  );
  const flag = useMemo(() => ['#1f3a8a', '#f4f4f4', '#d0202a'].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6 })), []);
  const tz = -innerD / 2 + td / 2 + 0.25 * CM;
  const jz = innerD / 2 - js / 2 - 0.35 * CM;
  return (
    <>
      {teas.map((t, i) => (
        <mesh key={t.name} position={[-innerW * 0.47 + tw * (i + 0.5), floorY + th / 2, tz]} material={teaMats[i]} castShadow receiveShadow>
          <boxGeometry args={[tw * 0.95, th, td]} />
        </mesh>
      ))}
      {jars.map((j, i) => {
        const x = -innerW * 0.475 + jw * (i + 0.5);
        return (
          <group key={j.name} position={[x, floorY, jz]}>
            <RoundedBox args={[js, jh, js]} radius={js * 0.16} smoothness={3} position={[0, jh / 2, 0]} material={honey} castShadow receiveShadow />
            <mesh position={[0, jh * 0.3, js / 2 + 0.0004]} material={jarMats[i].label}>
              <planeGeometry args={[js * 0.92, jh * 0.52]} />
            </mesh>
            <mesh position={[0, jh + 0.7 * CM, 0]} material={[lidBlack, jarMats[i].top, lidBlack]} castShadow>
              <cylinderGeometry args={[js * 0.5, js * 0.5, 1.4 * CM, 40]} />
            </mesh>
            {flag.map((m, k) => (
              <mesh key={k} position={[(k - 1) * js * 0.055, jh * 0.78, js / 2 + 0.0006]} material={m}>
                <planeGeometry args={[js * 0.055, jh * 0.36]} />
              </mesh>
            ))}
          </group>
        );
      })}
    </>
  );
}

function Discovery({
  jars,
  rows,
  ends,
  innerW,
  innerD,
  floorY,
  H,
  interior,
}: {
  jars: { name: string; band: string }[];
  rows: Row[];
  ends: [Row, Row];
  innerW: number;
  innerD: number;
  floorY: number;
  H: number;
  interior: THREE.Material;
}) {
  const endW = 2.4 * CM;
  const chanD = 3.3 * CM;
  const div = 0.2 * CM;
  const midW = innerW - 2 * endW - 2 * div;
  const platD = innerD - chanD - div;
  const platH = H * 0.55;
  const jr = Math.min(3.5 * CM, midW / jars.length / 2.2);
  const jh = 5.2 * CM;
  const matte = useMemo(() => new THREE.MeshStandardMaterial({ color: '#1e1e1e', roughness: 0.62 }), []);
  const labels = useMemo(() => jars.map((j) => new THREE.MeshStandardMaterial({ map: lakridsLabel(j.name, j.band), roughness: 0.6 })), [jars]);
  const endMats = useMemo(() => ends.map((r) => wrapMat(r.wrap!)), [ends]);
  const I = interior;
  const segLen = midW / rows.length;
  const lowH = H * 0.4;
  const lowY = floorY + lowH;
  return (
    <>
      <Slab size={[midW, platH, platD]} position={[0, floorY + platH / 2, -innerD / 2 + platD / 2]} faces={[I, I, I, I, I, I]} />
      <Slab size={[midW, lowH, chanD]} position={[0, floorY + lowH / 2, innerD / 2 - chanD / 2]} faces={[I, I, I, I, I, I]} />
      {[-1, 1].map((s) => (
        <Slab key={`e${s}`} size={[endW, lowH, innerD]} position={[s * (innerW / 2 - endW / 2), floorY + lowH / 2, 0]} faces={[I, I, I, I, I, I]} />
      ))}
      {[-1, 1].map((s) => (
        <Slab key={s} size={[div, H * 0.75, innerD]} position={[s * (midW / 2 + div / 2), floorY + (H * 0.75) / 2, 0]} faces={[I, I, I, I, I, I]} />
      ))}
      {jars.map((j, i) => {
        const x = -midW / 2 + (midW / jars.length) * (i + 0.5);
        return (
          <group key={j.name} position={[x, floorY + platH, -innerD / 2 + platD / 2]}>
            <mesh position={[0, jh / 2, 0]} material={[labels[i], matte, matte]} castShadow receiveShadow>
              <cylinderGeometry args={[jr, jr, jh, 48, 1, false, Math.PI]} />
            </mesh>
            <mesh position={[0, jh + 0.75 * CM, 0]} material={matte} castShadow>
              <cylinderGeometry args={[jr * 1.04, jr * 1.04, 1.5 * CM, 48]} />
            </mesh>
          </group>
        );
      })}
      <group position={[0, 0, innerD / 2 - chanD / 2]} rotation-y={Math.PI / 2}>
        {rows.map((row, k) => (
          <group key={k} position={[0, 0, -midW / 2 + segLen * (k + 0.5)]}>
            <TrayRow row={row} w={chanD * 0.9} len={segLen * 0.98} floorY={lowY} seed={k + 5} wrapMat={null} />
          </group>
        ))}
      </group>
      {ends.map((row, k) => (
        <group key={k} position={[(k ? 1 : -1) * (innerW / 2 - endW / 2), 0, 0]}>
          <TrayRow row={row} w={endW} len={innerD * 0.96} floorY={lowY} seed={k + 9} wrapMat={endMats[k]} />
        </group>
      ))}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Boîte                                                               */
/* ------------------------------------------------------------------ */

export default function TelescopeBox({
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
  const art = useTexture(design.art ? [`${ART}/${design.art.top}`, `${ART}/${design.art.side}`] : [PAPER_NOR]);
  useLayoutEffect(() => {
    paperNor.wrapS = paperNor.wrapT = THREE.RepeatWrapping;
    paperNor.repeat.set(3, 3);
    if (design.art) {
      for (const t of art) {
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = 8;
        t.needsUpdate = true;
      }
    }
  }, [paperNor, art, design.art]);
  const faces = useLidFaces(design, personal, onReady);

  const [w, d, h] = design.cm;
  const W = w * CM;
  const D = d * CM;
  const H = h * CM;
  const t = 0.25 * CM;
  const m = 0.3 * CM;
  const Wl = W + 2 * m;
  const Dl = D + 2 * m;
  const LH = design.lidH * CM;
  const paper = personal?.on ? personal.paper : design.paper;

  const mats = useMemo(() => {
    const plain = paperMat(null, paperNor, paper);
    const interior = new THREE.MeshPhysicalMaterial({ color: personal?.on ? personal.interior : design.interior, roughness: 1, specularIntensity: 0.3, envMapIntensity: 0.15 });
    const top = faces.top ? paperMat(faces.top, paperNor, paper) : design.art ? paperMat(art[0], paperNor, paper) : plain;
    const side = design.art && !personal?.on ? paperMat(art[1], paperNor, paper) : plain;
    return { plain, interior, top, side };
  }, [paperNor, paper, personal, design, faces.top, art]);
  const { plain: P, interior: K, top: T, side: S } = mats;

  const lid = useRef<THREE.Group>(null);
  const shown = useRef(open);
  // Fermé : couvercle posé ; ouvert : debout derrière le fond.
  const closedY = t + H + t - LH;
  const openY = (Dl / 2) * Math.sin(LEAN) + 0.002;
  const openZ = -D / 2 - 1.2 * CM - (LH * Math.sin(LEAN) + (Dl / 2) * Math.cos(LEAN));
  useFrame((_, dt) => {
    if (!lid.current) return;
    shown.current = THREE.MathUtils.damp(shown.current, open > 0.5 ? 1 : 0, 4, dt);
    const k = shown.current;
    // Lève d'abord le couvercle, puis le bascule derrière.
    const lift = Math.sin(Math.PI * k) * 6 * CM;
    lid.current.position.set(0, THREE.MathUtils.lerp(closedY, openY, k) + lift, THREE.MathUtils.lerp(0, openZ, k));
    lid.current.rotation.x = LEAN * k;
  });

  const tw = 0.25 * CM;
  const innerW = W - 2 * tw;
  const innerD = D - 2 * tw;
  const c = design.content;
  const floorY = t + (c.type === 'columns' ? H * 0.42 : 0.05 * CM);

  let fill: ReactElement;
  if (c.type === 'columns') fill = <Columns rows={c.rows} innerW={innerW} innerD={innerD} floorY={floorY} H={H} />;
  else if (c.type === 'honeyTea') fill = <HoneyTea teas={c.teas} jars={c.jars} innerW={innerW} innerD={innerD} floorY={floorY} />;
  else if (c.type === 'heart' || c.type === 'jar' || c.type === 'flowpack') fill = <></>;
  else fill = <Discovery jars={c.jars} rows={c.rows} ends={c.ends} innerW={innerW} innerD={innerD} floorY={floorY} H={H} interior={K} />;

  return (
    <group>
      {/* Fond */}
      <Slab size={[W, t, D]} position={[0, t / 2, 0]} faces={[P, P, K, P, P, P]} />
      <Slab size={[W, H, tw]} position={[0, t + H / 2, D / 2 - tw / 2]} faces={[P, P, K, P, P, K]} />
      <Slab size={[W, H, tw]} position={[0, t + H / 2, -D / 2 + tw / 2]} faces={[P, P, K, P, K, P]} />
      <Slab size={[tw, H, innerD]} position={[W / 2 - tw / 2, t + H / 2, 0]} faces={[P, K, K, P, P, P]} />
      <Slab size={[tw, H, innerD]} position={[-W / 2 + tw / 2, t + H / 2, 0]} faces={[K, P, K, P, P, P]} />
      {c.type === 'columns' ? <Slab size={[innerW, floorY - t, innerD]} position={[0, t + (floorY - t) / 2, 0]} faces={[K, K, K, K, K, K]} /> : null}
      {open > 0.5 ? fill : null}

      {/* Couvercle (repère : y 0 = bas des chants, y LH = dessus) */}
      <group ref={lid}>
        <Slab size={[Wl, t, Dl]} position={[0, LH - t / 2, 0]} faces={[P, P, T, K, P, P]} />
        <Slab size={[Wl, LH - t, t]} position={[0, (LH - t) / 2, Dl / 2 - t / 2]} faces={[P, P, P, P, S, K]} />
        <Slab size={[Wl, LH - t, t]} position={[0, (LH - t) / 2, -Dl / 2 + t / 2]} faces={[P, P, P, P, K, S]} />
        <Slab size={[t, LH - t, Dl - 2 * t]} position={[Wl / 2 - t / 2, (LH - t) / 2, 0]} faces={[P, K, P, P, P, P]} />
        <Slab size={[t, LH - t, Dl - 2 * t]} position={[-Wl / 2 + t / 2, (LH - t) / 2, 0]} faces={[K, P, P, P, P, P]} />
        {faces.ribbon ? (
          <group position={[0, LH, -Dl / 2]}>
            <Ribbon Wl={Wl} Dl={Dl} tex={faces.ribbon} color={personal?.on ? personal.ribbon.color : '#d8263a'} fx={-0.3} fz={0.22} drop={LH} />
          </group>
        ) : null}
      </group>
    </group>
  );
}
