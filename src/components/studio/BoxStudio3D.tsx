import { Suspense, useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState, type MutableRefObject } from 'react';
import { createPortal } from 'react-dom';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer, OrbitControls, useProgress, useTexture } from '@react-three/drei';
import { EffectComposer, N8AO } from '@react-three/postprocessing';
import * as THREE from 'three';
import OpenBookBox from './OpenBookBox';
import { BOOK_DESIGNS, TELESCOPE_DESIGNS, isTelescope, type StudioDesign } from './boxDesigns';
import TelescopeBox from './TelescopeBox';
import HeartBox from './HeartBox';
import JarBox from './JarBox';
import FlowPack from './FlowPack';
import BoxDieline2D from './BoxDieline2D';
import PersonalizePanel, { STEPS, type MotifSrc, type Step, type Zone } from './PersonalizePanel';
import CameraRig, { type Shot } from './CameraRig';
import { DEFAULT_PERSONALIZATION, INNER_BODY, MOTIFS, applyBrand, type Personalization } from './personalization';
import BrandShelf from './BrandShelf';
import TechSheet, { SnapBridge, type Snap } from './TechSheet';
import { TELESCOPE_TURN, COVER_TURN, download, fmtCm, logoSizeCm, useLogoAspect } from './studioTech';
import { MIN_QTY, quote, type StudioProduct } from './pricing';
import { OrderBody, OrderFoot } from './OrderStep';
import { quoteNumber, quotePdf } from './quotePdf';
import { packageLabel, type PricePackage } from '../../lib/catalog';
import { signatureBoxFor } from '../../lib/studioBoxes';
import { useCartStore } from '../../store/cartStore';

const BG = '#f4ece1';
const LINEN_TEX = '/3d/textures/linen';

/** Nappe lin neutre sous la boîte (tissage procédural tileable). */
function LinenCloth() {
  const [map, normalMap, roughnessMap] = useTexture([`${LINEN_TEX}/linen_ao.jpg`, `${LINEN_TEX}/linen_nor.jpg`, `${LINEN_TEX}/linen_rough.jpg`]);
  useLayoutEffect(() => {
    for (const t of [map, normalMap, roughnessMap]) {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(22, 22);
      t.anisotropy = 8;
      t.needsUpdate = true;
    }
    map.colorSpace = THREE.SRGBColorSpace;
    normalMap.colorSpace = THREE.NoColorSpace;
    roughnessMap.colorSpace = THREE.NoColorSpace;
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
function PackshotScene({ design, open, personal, onReady }: { design: StudioDesign; open: number; personal: Personalization; onReady: () => void }) {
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
        <Lightformer form="rect" intensity={0.22} color={BG} position={[0, -1.5, 0]} rotation-x={-Math.PI / 2} scale={[8, 8, 1]} />
      </Environment>

      <LinenCloth />
      <ContactShadows key={design.id} position={[0, 0.002, 0]} opacity={0.45} scale={3.2} blur={2.2} far={0.6} resolution={1024} color="#4e3c28" />

      <group position={[0, 0.004, 0]}>
        {isTelescope(design) && design.content.type === 'heart' ? (
          <HeartBox design={design} open={open} personal={personal} onReady={onReady} />
        ) : isTelescope(design) && design.content.type === 'jar' ? (
          <JarBox design={design} open={open} personal={personal} onReady={onReady} />
        ) : isTelescope(design) && design.content.type === 'flowpack' ? (
          <FlowPack design={design} open={open} personal={personal} onReady={onReady} />
        ) : isTelescope(design) ? (
          <TelescopeBox design={design} open={open} personal={personal} onReady={onReady} />
        ) : (
          <OpenBookBox design={design} open={open} personal={personal} onReady={onReady} />
        )}
      </group>

      <EffectComposer enableNormalPass={false} multisampling={0}>
        <N8AO aoRadius={0.06} intensity={0.7} distanceFalloff={0.6} quality="medium" halfRes color="#2a2418" />
      </EffectComposer>
    </>
  );
}

const OPEN = 1.86;
const STUDIO_DESIGNS: StudioDesign[] = [...BOOK_DESIGNS, ...TELESCOPE_DESIGNS];

/** Noms boutique (fiche produit) + coloris d'origine du modèle 3D. */
const NAMES: Record<string, [string, string?]> = {
  CC1: ['Cachemire 1', 'Framboise'],
  CC2: ['Cachemire 2', 'Ivoire'],
  CC2T: ['Cachemire 2', 'Terracotta'],
  CC3: ['Cachemire 3', 'Sauge'],
  CC4: ['Cachemire 4', 'Bleu ciel'],
  CC4P: ['Cachemire 4', 'Poudre'],
  PAON: ['Art Box Paon'],
  PLUME: ['Art Box Plume'],
  'SIG-S': ['Signature', '250 – 350 g'],
  'SIG-M': ['Signature', '500 – 750 g'],
  'SIG-L': ['Signature', '1 kg'],
  HONEY: ['Honey & Tea Box'],
  DISCO: ['Discovery Box'],
  LOVE: ['Love Box', 'Cœur'],
  JAR: ['Bocal', 'Noir'],
  SACHET: ['Étui', 'Flow-pack'],
};
const nameOf = (d: StudioDesign) => (NAMES[d.id] ? NAMES[d.id].filter(Boolean).join(' · ') : d.label);
const GROUPS = ['Petites', 'Moyennes', 'Grandes'] as const;
const groupOf = (d: StudioDesign) => {
  const s = Math.max(d.cm[0], d.cm[1]);
  return s <= 24 ? 'Petites' : s <= 31 ? 'Moyennes' : 'Grandes';
};

function originMotif(d: StudioDesign): MotifSrc {
  if (d.art) return { url: `/3d/textures/art/${d.art.top}` };
  if (isTelescope(d)) return { url: '/images/hedonia-lockup.svg' };
  if (d.print === 'photo') return { url: '/3d/textures/cc3/cc3-lid.jpg' };
  return { url: '/3d/textures/cc3/cc-mask-lid.png', tint: true, paper: d.paper, ink: d.ink };
}

/** Orbite lente + légère montée/descente tant que personne ne touche la scène. */
function IdleOrbit({ active, onStop, shotKey }: { active: boolean; onStop: () => void; shotKey: string }) {
  const camera = useThree((s) => s.camera);
  const controls = useThree((s) => s.controls) as unknown as (THREE.EventDispatcher<{ start: object }> & { target: THREE.Vector3; update: () => void }) | null;
  const since = useRef(0);
  const phi0 = useRef(0);
  const sph = useMemo(() => new THREE.Spherical(), []);
  const off = useMemo(() => new THREE.Vector3(), []);
  const stop = useRef(onStop);
  stop.current = onStop;
  useEffect(() => {
    if (!controls) return;
    const h = () => stop.current();
    controls.addEventListener('start', h);
    return () => controls.removeEventListener('start', h);
  }, [controls]);
  // Nouveau cadrage → laisse CameraRig finir avant de reprendre
  useEffect(() => {
    since.current = 0;
  }, [active, shotKey]);
  useFrame((state, dt) => {
    if (!active || !controls) return;
    since.current += dt;
    off.copy(camera.position).sub(controls.target);
    sph.setFromVector3(off);
    if (since.current < 3) {
      phi0.current = sph.phi;
      return;
    }
    // montée en douceur sur 2,5 s (laisse finir le cadrage CameraRig)
    const k = THREE.MathUtils.smoothstep(since.current, 3, 5.5);
    sph.theta += dt * 0.14 * k;
    sph.phi = THREE.MathUtils.lerp(phi0.current, THREE.MathUtils.clamp(phi0.current + Math.sin(state.clock.elapsedTime * 0.35) * 0.09, 0.5, Math.PI / 2.3), k);
    off.setFromSpherical(sph);
    camera.position.copy(controls.target).add(off);
    controls.update();
  });
  return null;
}

const frameK = (d: StudioDesign, open = 0) =>
  isTelescope(d) ? (d.content.type === 'heart' ? Math.max(d.cm[0], d.cm[1]) * (open > 0.5 ? 1.3 : 0.95) : d.content.type === 'jar' ? d.cm[2] * 1.35 : d.content.type === 'flowpack' ? d.cm[1] * 0.78 : Math.max(d.cm[0] * 0.66, d.cm[1] * 1.3)) / 28 : d.cm[0] / 28;

/** Cadrages : vue d'ensemble, dessus du couvercle (fermée), intérieur du couvercle (ouverte). */
function shotFor(d: StudioDesign, zone: Zone, open: number, zs: number): Shot {
  const k = frameK(d, open);
  const tele = isTelescope(d);
  if (zone === 'cover')
    return {
      pos: [0.4 * k * zs, 2.25 * k, 1.35 * k * zs],
      target: [0, 0.06 * k, 0.02 * k],
    };
  if (zone === 'inner' && !tele && open > 0.5) {
    const ty = 0.12 + 0.35 * k;
    const tz = -0.47 * k;
    return {
      pos: [0.32 * k * zs, ty + 0.68 * k, (tz + 2.2 * k) * zs],
      target: [0, ty, tz * zs],
    };
  }
  return {
    pos: [1.3 * k * zs, 2.4 * k, 1.95 * k * zs],
    target: [0, open > 0.5 ? (isHeart(d) ? 0.02 : tele ? 0.1 : 0.27 * k) : 0.05, 0],
  };
}

/** Cœur ouvert : couvercle posé à plat, rien ne dépasse la hauteur de la boîte. */
const isHeart = (d: StudioDesign) => isTelescope(d) && d.content.type === 'heart';

const FOV = 28;
const FOV_ASPECT = 1.05;

/** Portrait (mobile) : garde le champ horizontal des cadrages paysage, sinon la boîte est coupée sur les côtés. */
function FitFov() {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const aspect = useThree((s) => s.size.width / s.size.height);
  useLayoutEffect(() => {
    const half = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    camera.fov = aspect >= FOV_ASPECT ? FOV : Math.min(55, THREE.MathUtils.radToDeg(2 * Math.atan((half * FOV_ASPECT) / aspect)));
    camera.updateProjectionMatrix();
  }, [camera, aspect]);
  return null;
}

type Cam = (shot: Shot) => Promise<string>;

const nextFrames = (n: number) =>
  new Promise<void>((resolve) => {
    const tick = (k: number) => (k <= 0 ? resolve() : requestAnimationFrame(() => tick(k - 1)));
    tick(n);
  });

/** Dans le <Canvas> : pose la caméra sur un cadrage exact et capture l'image. */
function CamBridge({ api }: { api: MutableRefObject<Cam | null> }) {
  const get = useThree((s) => s.get);
  useEffect(() => {
    api.current = async (shot) => {
      const { camera, controls } = get() as unknown as { camera: THREE.Camera; controls: { target: THREE.Vector3; update: () => void } | null };
      camera.position.set(...shot.pos);
      controls?.target.set(...shot.target);
      controls?.update();
      await nextFrames(4);
      return get().gl.domElement.toDataURL('image/jpeg', 0.9);
    };
    return () => {
      api.current = null;
    };
  }, [api, get]);
  return null;
}

/** 6 vues : 3 fermée (¾, dessus, dos rasant), 3 ouverte (¾, intérieur, plongée). */
function renderShots(d: StudioDesign): [Shot[], Shot[]] {
  const k = frameK(d);
  const ko = frameK(d, OPEN);
  const tele = isTelescope(d);
  return [
    [shotFor(d, 'overview', 0, 1), { pos: [0, 2.9 * k, 1.45 * k], target: [0, 0, 0.02 * k] }, { pos: [-1.25 * k, 0.9 * k, -1.9 * k], target: [0, 0.06 * k, 0] }],
    [
      shotFor(d, 'overview', OPEN, 1),
      tele ? { pos: [0.2 * ko, 1.05 * ko, 2.3 * ko], target: [0, isHeart(d) ? 0.02 : 0.08, 0] } : shotFor(d, 'inner', OPEN, 1),
      { pos: [0.3 * ko, 3.1 * ko, 1.75 * ko], target: [0, isHeart(d) ? 0 : 0.1 * ko, -0.05 * ko] },
    ],
  ];
}

async function shrink(url: string, w = 240) {
  const img = new Image();
  img.src = url;
  await img.decode();
  const c = document.createElement('canvas');
  c.width = w;
  c.height = Math.round((w * img.naturalHeight) / img.naturalWidth);
  c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.8);
}

/** Plein écran blanc tant que textures + faces perso ne sont pas appliquées. */
function Loader({ done }: { done: boolean }) {
  const { progress } = useProgress();
  return (
    <div className={`studio-loader${done ? ' is-done' : ''}`} aria-hidden={done} role="status">
      <img src="/images/hedonia-lockup.svg" alt="" />
      <span className="studio-loader__bar">
        <span
          style={{
            transform: `scaleX(${done ? 1 : Math.max(0.08, progress / 100) * 0.9})`,
          }}
        />
      </span>
    </div>
  );
}

function Viewer({
  design,
  personal,
  open,
  snap,
  zone,
  hidden,
  onReady,
  idle,
  onWork,
  cam,
  frozen,
}: {
  design: StudioDesign;
  personal: Personalization;
  open: number;
  snap: MutableRefObject<Snap | null>;
  zone: Zone;
  hidden: boolean;
  onReady: (id: string) => void;
  idle: boolean;
  onWork: () => void;
  cam: MutableRefObject<Cam | null>;
  frozen: boolean;
}) {
  const q = new URLSearchParams(location.search);
  const zs = q.get('view') === 'spine' ? -1 : 1;
  const shot = shotFor(design, zone, open, zs);
  const [initial] = useState(shot);
  const shotKey = `${design.id}|${zone}|${open > 0.5}`;
  return (
    <div className={`box-studio__canvas-wrap${hidden ? ' is-swapping' : ''}`}>
      <Canvas
        className="box-studio__canvas"
        shadows="percentage"
        dpr={[1, 1.85]}
        camera={{ position: initial.pos, fov: FOV, near: 0.01, far: 80 }}
        gl={{
          antialias: true,
          alpha: false,
          powerPreference: 'high-performance',
          preserveDrawingBuffer: true,
          // Neutral (Khronos PBR) garde la teinte albedo → colorimétrie catalogue
          toneMapping: THREE.NeutralToneMapping,
          toneMappingExposure: 0.96,
        }}
        onCreated={({ gl }) => gl.setClearColor(BG)}
      >
        <Suspense fallback={null}>
          <PackshotScene design={design} open={open} personal={personal} onReady={() => onReady(design.id)} />
        </Suspense>
        <FitFov />
        <SnapBridge api={snap} />
        <CamBridge api={cam} />
        <OrbitControls
          makeDefault
          enablePan={false}
          minDistance={0.5}
          maxDistance={4.2}
          minPolarAngle={0.45}
          maxPolarAngle={Math.PI / 2.25}
          target={initial.target}
          enableDamping
          dampingFactor={0.05}
        />
        <CameraRig shot={shot} shotKey={shotKey} off={frozen} />
        <IdleOrbit active={idle && !frozen} onStop={onWork} shotKey={shotKey} />
      </Canvas>
    </div>
  );
}

const STORE = 'hedonia-studio';

type Saved = { id: string; personal: Personalization };

function loadSaved(): Saved | null {
  try {
    const s = JSON.parse(localStorage.getItem(STORE) ?? 'null') as Saved | null;
    if (!s?.personal) return null;
    return {
      id: s.id,
      personal: {
        ...DEFAULT_PERSONALIZATION,
        ...s.personal,
        inner: { ...DEFAULT_PERSONALIZATION.inner, ...s.personal.inner },
        on: true,
      },
    };
  } catch {
    return null;
  }
}

const FADE_MS = 220;
const keyOf = (k: PricePackage) => `${k.price_level}|${k.weight_g}|${k.fill_label ?? ''}`;

export default function BoxStudio3D({ products = {} }: { products?: Record<string, StudioProduct> }) {
  const q = new URLSearchParams(location.search);
  const [saved0] = useState(() => (q.has('pz') || q.has('box') ? null : loadSaved()));
  const [pkg0] = useState(() => {
    const box = q.get('box');
    const k = box ? products[box]?.packages[Number(q.get('pkg') ?? 0)] : undefined;
    return k ? { box: box!.startsWith('SIG-') ? signatureBoxFor(k.weight_g) : box!, key: keyOf(k) } : null;
  });
  const [id, setId] = useState(() => pkg0?.box ?? q.get('box') ?? saved0?.id ?? 'CC3');
  const [open, setOpen] = useState(() => Number(q.get('open') ?? OPEN));
  const [flat, setFlat] = useState(() => q.get('flat') === '1');
  const [zone, setZone] = useState<Zone>('overview');
  const [swapping, setSwapping] = useState(false);
  const [personal, setPersonal] = useState<Personalization>(() => {
    if (saved0) return saved0.personal;
    if (q.get('pz') !== '1') return { ...DEFAULT_PERSONALIZATION, on: true };
    const img = q.get('img');
    const logo = q.get('logo');
    const base = DEFAULT_PERSONALIZATION;
    return {
      ...base,
      on: true,
      ribbon: { ...base.ribbon, on: q.get('ribbon') !== '0' },
      cover: img ? { ...base.cover, mode: 'image', imageUrl: img } : { ...base.cover, logoUrl: logo },
      inner: logo ? { ...base.inner, logo: 'client' } : base.inner,
    };
  });
  // Panneau réactif tout de suite ; la 3D suit sans bloquer le clic.
  const view = useDeferredValue(personal);
  const design = STUDIO_DESIGNS.find((b) => b.id === id) ?? STUDIO_DESIGNS[0];
  const snap = useRef<Snap | null>(null);
  const [sheet, setSheet] = useState<{ render: string | null } | null>(null);
  const aspect = useLogoAspect(personal);
  const logo = aspect ? logoSizeCm(personal, design.cm[0], design.cm[1], aspect, isTelescope(design) ? TELESCOPE_TURN : COVER_TURN) : null;

  async function openSheet() {
    setSheet({ render: null });
    const render = (await snap.current?.(3).catch(() => null)) ?? null;
    setSheet({ render });
  }

  const swapTimer = useRef(0);
  function pick(next: string) {
    setMenu(false);
    if (next === id) return;
    const g = groupOf(STUDIO_DESIGNS.find((b) => b.id === next) ?? design);
    setGroups((gs) => (gs.includes(g) ? gs : [...gs, g]));
    setSwapping(true);
    window.clearTimeout(swapTimer.current);
    swapTimer.current = window.setTimeout(() => {
      setZone('overview');
      setId(next);
      swapTimer.current = window.setTimeout(() => setSwapping(false), 5000);
    }, FADE_MS);
  }
  const toggle = (o: number) => {
    setZone('overview');
    setOpen(o);
  };
  const [booted, setBooted] = useState(false);
  const idRef = useRef(id);
  idRef.current = id;
  // 2 frames : laisse compiler les shaders avant de révéler (sinon flash).
  const onReady = useRef((readyId: string) => {
    if (readyId !== idRef.current) return;
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        window.clearTimeout(swapTimer.current);
        setSwapping(false);
        setBooted(true);
      }),
    );
  }).current;
  useEffect(() => {
    if (!booted) return;
    const urls = STUDIO_DESIGNS.flatMap((d) =>
      d.art ? Object.values(d.art).filter((v): v is string => typeof v === 'string' && /\.(jpe?g|png)$/.test(v)) : [],
    );
    for (const u of urls) useTexture.preload(`/3d/textures/art/${u}`);
  }, [booted]);

  function focus(z: Zone) {
    work();
    setZone(z);
    if (z === 'cover') setOpen(0);
    else if (z === 'inner') setOpen(OPEN);
  }

  // Sauvegarde auto (les blob: locaux ne survivent pas au rechargement).
  useEffect(() => {
    const t = window.setTimeout(() => {
      const clean = (u: string | null) => (u?.startsWith('blob:') ? null : u);
      const data: Saved = {
        id,
        personal: { ...personal, cover: { ...personal.cover, logoUrl: clean(personal.cover.logoUrl), imageUrl: clean(personal.cover.imageUrl) } },
      };
      localStorage.setItem(STORE, JSON.stringify(data));
    }, 600);
    return () => window.clearTimeout(t);
  }, [personal, id]);

  // Orbite au repos : coupée dès qu'on travaille, reprend après 25 s sans geste.
  const [idle, setIdle] = useState(true);
  const idleTimer = useRef(0);
  const work = useRef(() => {
    setIdle(false);
    window.clearTimeout(idleTimer.current);
    idleTimer.current = window.setTimeout(() => setIdle(true), 25000);
  }).current;
  useEffect(() => () => window.clearTimeout(idleTimer.current), []);

  const [groups, setGroups] = useState<string[]>(() => [groupOf(design)]);
  const textMm = `${fmtCm((design.cm[1] + 0.7) * INNER_BODY * (personal.inner.scale ?? 1) * 10)} mm`;

  // Étapes → Commande : rendus 2×3, garniture, quantité, panier, devis.
  const [tab, setTab] = useState<Step>('logo');

  // Mobile : modèles dans un tiroir (burger), panneau en bottom sheet repliable.
  const [menu, setMenu] = useState(false);
  const [sheetMin, setSheetMin] = useState(false);
  const [menuHost, setMenuHost] = useState<HTMLElement | null>(null);
  useEffect(() => setMenuHost(document.getElementById('studio-menu')), []);
  useEffect(() => setSheetMin(false), [tab]);
  useEffect(() => {
    if (!menu) return;
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setMenu(false);
    addEventListener('keydown', esc);
    return () => removeEventListener('keydown', esc);
  }, [menu]);
  const stepAt = STEPS.findIndex(([t]) => t === tab);
  const cam = useRef<Cam | null>(null);
  const [renders, setRenders] = useState<string[]>([]);
  const [rendering, setRendering] = useState(false);
  const rendersKey = useRef('');
  const sig = JSON.stringify([id, personal]);
  useEffect(() => {
    if (tab !== 'order' || !booted || swapping || rendersKey.current === sig) return;
    rendersKey.current = sig;
    let dead = false;
    let done = false;
    (async () => {
      setRendering(true);
      setRenders([]);
      let out: string[] = [];
      const [closed, opened] = renderShots(design);
      for (const [o, shots] of [
        [0, closed],
        [OPEN, opened],
      ] as const) {
        setOpen(o);
        await new Promise((r) => setTimeout(r, 1600));
        for (const s of shots) {
          if (dead) return;
          const u = await cam.current?.(s).catch(() => undefined);
          if (u) setRenders((out = [...out, u]));
        }
      }
      done = true;
      setRendering(false);
    })();
    return () => {
      dead = true;
      if (!done) {
        rendersKey.current = '';
        setRendering(false);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, sig, booted, swapping]);

  const product = products[id] ?? null;
  const [pkgKey, setPkgKey] = useState(() => pkg0?.key ?? '');
  const [qty, setQty] = useState(MIN_QTY);
  const isSig = id.startsWith('SIG-');
  const pkgs = product?.packages ?? [];
  const found = pkgs.findIndex((k) => keyOf(k) === pkgKey);
  const pkgIdx = found >= 0 ? found : Math.max(0, isSig ? pkgs.findIndex((k) => signatureBoxFor(k.weight_g) === id) : 0);
  const pkg = pkgs[pkgIdx] ?? null;
  // Signature : le grammage choisi bascule sur le format de boîte réel.
  const choosePkg = (i: number) => {
    setPkgKey(keyOf(pkgs[i]));
    if (isSig) pick(signatureBoxFor(pkgs[i].weight_g));
  };
  const bill = quote(personal, design, pkg, Math.max(MIN_QTY, qty));
  const name = nameOf(design);
  const dims = `${design.cm[0]} × ${design.cm[1]} × ${design.cm[2]} cm`;
  const specs = bill.items.slice(1).map((i) => i.label);
  const [addedKey, setAddedKey] = useState('');
  const orderKey = `${sig}|${pkgIdx}|${bill.qty}`;
  const addCustom = useCartStore((s) => s.addCustom);

  async function addToCart() {
    if (!product || !pkg) return;
    const thumb = renders[0] ? await shrink(renders[0]).catch(() => null) : null;
    const group = crypto.randomUUID?.() ?? `${Date.now()}`;
    const clean = (u: string | null) => (u?.startsWith('blob:') ? null : u);
    const custom = {
      studio: design.id,
      personal: { ...personal, cover: { ...personal.cover, logoUrl: clean(personal.cover.logoUrl), imageUrl: clean(personal.cover.imageUrl) } },
      motif: MOTIFS.find((m) => m.url === personal.cover.motif)?.label ?? null,
      quote: { perBox: bill.perBoxNet, rate: bill.rate, items: bill.items },
      pricing: { box: bill.box, perBox: bill.perBox },
    };
    addCustom([
      {
        productId: product.id,
        priceLevelId: pkg.id ?? null,
        priceLevel: pkg.price_level,
        quantity: bill.qty,
        minQty: MIN_QTY,
        label: `${product.name} · ${packageLabel(pkg)}${!isSig && NAMES[id]?.[1] ? ` · ${NAMES[id][1]}` : ''} — personnalisé`,
        packageLabel: packageLabel(pkg),
        unitPriceMad: bill.unit,
        collection: specs.join(' · ') || 'Personnalisation',
        pageImage: thumb ?? product.image,
        ref: product.ref,
        group,
        custom,
      },
      {
        productId: 'PERSO-SETUP',
        priceLevelId: null,
        priceLevel: 0,
        quantity: 1,
        minQty: 1,
        maxQty: 1,
        label: `Création & BAT — ${name}`,
        packageLabel: '',
        unitPriceMad: bill.setup,
        collection: bill.setupList.map((i) => i.label).join(' · '),
        pageImage: thumb,
        ref: design.id,
        group,
        custom: { studio: design.id },
      },
    ]);
    setAddedKey(orderKey);
  }

  async function checkout() {
    if (addedKey !== orderKey) await addToCart();
    location.href = '/commande';
  }

  const [pdfBusy, setPdfBusy] = useState(false);
  async function pdf() {
    setPdfBusy(true);
    try {
      const item = product && pkg ? `${product.name} · ${packageLabel(pkg)}` : name;
      download(await quotePdf({ number: quoteNumber(), model: name, item, dims, renders, q: bill }), `devis-hedonia-${design.id.toLowerCase()}.pdf`);
    } finally {
      setPdfBusy(false);
    }
  }

  return (
    <div
      className={`box-studio${menu ? ' is-menu' : ''}${sheetMin ? ' is-min' : ''}`}
      onPointerDownCapture={work}
      onWheelCapture={work}
      onKeyDownCapture={work}
    >
      {menuHost
        ? createPortal(
            <button type="button" className={`studio-burger${menu ? ' is-on' : ''}`} aria-label="Modèles" aria-expanded={menu} aria-controls="studio-models" onClick={() => setMenu(!menu)}>
              <span />
            </button>,
            menuHost,
          )
        : null}
      {menu ? <button type="button" className="box-studio__scrim" aria-label="Fermer" onClick={() => setMenu(false)} /> : null}
      <div className="box-studio__layout">
        <nav id="studio-models" className="box-studio__list" aria-label="Modèles">
          {GROUPS.map((g) => {
            const items = STUDIO_DESIGNS.filter((b) => groupOf(b) === g);
            const isOpen = groups.includes(g);
            return (
              <section key={g} className={`box-studio__group${isOpen ? ' is-open' : ''}`}>
                <button type="button" className="box-studio__group-h" aria-expanded={isOpen} onClick={() => setGroups((gs) => (gs.includes(g) ? gs.filter((x) => x !== g) : [...gs, g]))}>
                  {g}
                  <span>{items.length}</span>
                </button>
                <ul>
                  {items.map((b) => (
                    <li key={b.id}>
                      <button type="button" title={b.id} className={`box-studio__item${b.id === id ? ' is-on' : ''}`} onClick={() => pick(b.id)}>
                        <span className="box-studio__item-label">{NAMES[b.id]?.[0] ?? b.label}</span>
                        <span className="box-studio__dims">
                          {NAMES[b.id]?.[1] ? `${NAMES[b.id][1]} · ` : ''}
                          {b.cm[0]} × {b.cm[1]} cm
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </nav>
        <div className="box-studio__stage">
          <Viewer
            design={design}
            personal={view}
            open={open}
            snap={snap}
            zone={zone}
            hidden={swapping}
            onReady={onReady}
            idle={idle && booted && !sheet && tab !== 'order'}
            onWork={work}
            cam={cam}
            frozen={rendering}
          />
          {tab === 'order' ? (
            <ul className={`box-studio__renders${rendering ? ' is-busy' : ''}`} aria-label="Rendus">
              {Array.from({ length: isTelescope(design) ? 6 : 5 }, (_, i) => (
                <li key={i}>{renders[i] ? <img src={renders[i]} alt="" /> : null}</li>
              ))}
              {isTelescope(design) ? null : (
                <li className="box-studio__plan">
                  <button type="button" aria-label="Plan 2D — plein écran" onClick={openSheet}>
                    <BoxDieline2D design={design} p={view} />
                  </button>
                </li>
              )}
            </ul>
          ) : null}
          {flat && !isTelescope(design) ? (
            <div className="box-studio__flat">
              <BoxDieline2D design={design} p={view} />
            </div>
          ) : null}
          <div className="box-studio__seg" hidden={tab === 'order'}>
            <button type="button" className={open > 0.5 ? 'is-on' : ''} onClick={() => toggle(OPEN)}>
              Ouverte
            </button>
            <button type="button" className={open <= 0.5 ? 'is-on' : ''} onClick={() => toggle(0)}>
              Fermée
            </button>
            {isTelescope(design) ? null : (
              <button type="button" className={flat ? 'is-on' : ''} onClick={() => setFlat(!flat)}>
                À plat
              </button>
            )}
          </div>
          {tab === 'order' ? null : (
            <BrandShelf
              current={personal.cover.logoUrl}
              onPick={(b) => {
                focus('cover');
                setPersonal(applyBrand(personal, b));
              }}
            />
          )}
        </div>
        <button type="button" className="box-studio__grip" aria-expanded={!sheetMin} onClick={() => setSheetMin(!sheetMin)}>
          <span className="box-studio__grip-n">
            {stepAt + 1}/{STEPS.length}
          </span>
          {STEPS[stepAt]?.[1]}
          <span className="box-studio__grip-name">{name}</span>
        </button>
        <PersonalizePanel
          p={personal}
          onChange={setPersonal}
          logoCm={logo ? `${fmtCm(logo.w)} × ${fmtCm(logo.h)} cm` : null}
          textMm={isTelescope(design) ? null : textMm}
          origin={originMotif(design)}
          onZone={focus}
          tab={tab}
          onTab={setTab}
          order={
            <OrderBody product={product} dims={dims} pkg={pkgIdx} onPkg={choosePkg} qty={qty} onQty={setQty} q={bill} onPdf={pdf} onSheet={openSheet} busy={pdfBusy || rendering} />
          }
          orderFoot={<OrderFoot disabled={!product || rendering} added={addedKey === orderKey} onAdd={addToCart} onCheckout={checkout} />}
        />
      </div>
      <Loader done={booted} />
      {sheet ? <TechSheet design={design} p={personal} render={sheet.render} onClose={() => setSheet(null)} /> : null}
    </div>
  );
}
