import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

export type V3 = [number, number, number];
export type Shot = { pos: V3; target: V3 };

type Controls = THREE.EventDispatcher<{ start: object }> & { target: THREE.Vector3; update: () => void };

/** Glisse caméra + cible vers `shot` à chaque nouveau `shotKey` ; rend la main dès que l'utilisateur manipule. */
export default function CameraRig({ shot, shotKey, off }: { shot: Shot; shotKey: string; off?: boolean }) {
  const camera = useThree((s) => s.camera);
  const controls = useThree((s) => s.controls) as unknown as Controls | null;
  const until = useRef(0);
  const P = useMemo(() => new THREE.Vector3(), []);
  const T = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    until.current = performance.now() + 2600;
  }, [shotKey]);

  useEffect(() => {
    if (!controls) return;
    const stop = () => {
      until.current = 0;
    };
    controls.addEventListener('start', stop);
    return () => controls.removeEventListener('start', stop);
  }, [controls]);

  useFrame((_, dt) => {
    if (off || !controls || performance.now() > until.current) return;
    const a = 1 - Math.exp(-Math.min(dt, 0.05) * 3.2);
    P.set(...shot.pos);
    T.set(...shot.target);
    camera.position.lerp(P, a);
    controls.target.lerp(T, a);
    controls.update();
    if (camera.position.distanceToSquared(P) < 1e-7 && controls.target.distanceToSquared(T) < 1e-7) until.current = 0;
  });

  return null;
}
