import { useCallback, useRef, useState } from 'react';

export type AddPhase = 'idle' | 'adding' | 'added';

/** Feedback CTA luxe : « Ajout en cours » → « Ajouté » sans ouvrir le tiroir. */
export function useAddFeedback(resetMs = 1600) {
  const [phase, setPhase] = useState<AddPhase>('idle');
  const [flashKey, setFlashKey] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const run = useCallback(
    (key: string, action: () => void) => {
      if (timer.current) clearTimeout(timer.current);
      setFlashKey(key);
      setPhase('adding');
      action();
      requestAnimationFrame(() => {
        setPhase('added');
        timer.current = setTimeout(() => {
          setPhase('idle');
          setFlashKey(null);
        }, resetMs);
      });
    },
    [resetMs],
  );

  return { phase, flashKey, run };
}
