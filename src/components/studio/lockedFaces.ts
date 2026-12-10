import * as THREE from 'three';
import { DEFAULT_PERSONALIZATION, loadFaceImages, renderFace, type Personalization } from './personalization';

type Colors = { paper: string; ink: string; interior: string };

/**
 * Coloris maison imposés (noir Hédonia) : seul le logo client passe.
 * `client: false` = signature Hédonia (dorure du lockup).
 */
export function lockedFaces(d: Colors, p: Personalization | undefined, logoScale: number, client = true): Personalization {
  const logoUrl = client && p?.on ? p.cover.logoUrl : null;
  return {
    ...DEFAULT_PERSONALIZATION,
    on: true,
    paper: d.paper,
    ink: d.ink,
    interior: d.interior,
    cover: { ...DEFAULT_PERSONALIZATION.cover, mode: 'logo', logoUrl, foil: logoUrl ? (p?.cover.foil ?? false) : false, title: '', logoScale },
  };
}

/** Logo client seul (zone autorisée), `null` tant qu'aucun logo n'est chargé. */
export async function clientLogo(d: Colors, p: Personalization | undefined, wCm: number, hCm: number, logoScale: number) {
  const src = lockedFaces(d, p, logoScale);
  if (!src.cover.logoUrl) return null;
  return renderFace('cover', wCm, hCm, src, await loadFaceImages(src));
}

/** Emplacement logo par défaut (« YL  VOTRE LOGO » comme les maquettes B2B), centré dans w × h px. */
export function logoSlot(w: number, h: number, ink: string) {
  const c = document.createElement('canvas');
  c.width = Math.ceil(w);
  c.height = Math.ceil(h);
  const g = c.getContext('2d')!;
  const font = '"Montserrat", Jost, "Helvetica Neue", Arial, sans-serif';
  const s = h * 0.9;
  g.font = `600 ${s * 0.34}px ${font}`;
  const label = 'VOTRE LOGO';
  const tw = g.measureText(label).width;
  const iw = s * 0.42;
  const x0 = (w - (iw + s * 0.12 + tw)) / 2;
  g.fillStyle = ink;
  g.textBaseline = 'alphabetic';
  g.font = `600 ${s * 0.55}px ${font}`;
  g.fillText('Y', x0, h / 2 + s * 0.02);
  g.fillText('L', x0 + s * 0.14, h / 2 + s * 0.46);
  g.font = `600 ${s * 0.34}px ${font}`;
  g.fillText(label, x0 + iw + s * 0.12, h / 2 + s * 0.17);
  return c;
}

/** Carton soft-touch noir : grain papier, lustre satiné, reflet doux sur les arêtes. */
export function satinMat(color: string, normal: THREE.Texture, map: THREE.Texture | null = null) {
  return new THREE.MeshPhysicalMaterial({
    color: map ? '#ffffff' : color,
    map,
    normalMap: normal,
    normalScale: new THREE.Vector2(0.35, 0.35),
    roughness: 0.58,
    metalness: 0,
    specularIntensity: 0.55,
    sheen: 0.45,
    sheenRoughness: 0.45,
    sheenColor: new THREE.Color('#4a4a4e'),
    clearcoat: 0.18,
    clearcoatRoughness: 0.45,
    envMapIntensity: 0.9,
  });
}

/** Grain papier fin, répété (texture partagée → clone par usage). */
export function grain(nor: THREE.Texture, repeat: number) {
  const t = nor.clone();
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat, repeat);
  t.needsUpdate = true;
  return t;
}
