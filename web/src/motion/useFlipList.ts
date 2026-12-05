import { useCallback, useLayoutEffect, useRef, type RefObject } from 'react';
import { gsap } from 'gsap';
import { Flip } from 'gsap/Flip';
import { useReducedMotion } from './useReducedMotion';

gsap.registerPlugin(Flip);

/**
 * 列表删除 FLIP：删除前 capture，列表长度变化后 Flip.from。
 * reduce-motion 时不 capture、不播放。
 */
export function useFlipList<T extends HTMLElement>(
  containerRef: RefObject<T>,
  dependency: unknown,
): (selector: string) => void {
  const reducedMotion = useReducedMotion();
  const stateRef = useRef<ReturnType<typeof Flip.getState> | null>(null);

  const capture = useCallback(
    (selector: string) => {
      if (reducedMotion || !containerRef.current) return;
      stateRef.current = Flip.getState(
        containerRef.current.querySelectorAll(selector),
      );
    },
    [containerRef, reducedMotion],
  );

  useLayoutEffect(() => {
    const state = stateRef.current;
    stateRef.current = null;
    if (!state || reducedMotion) return;
    Flip.from(state, { duration: 0.3, ease: 'power2.out' });
  }, [dependency, reducedMotion]);

  return capture;
}
