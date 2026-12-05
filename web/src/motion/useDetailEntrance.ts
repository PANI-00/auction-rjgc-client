import { useLayoutEffect, type RefObject } from 'react';
import { gsap } from 'gsap';
import { useReducedMotion } from './useReducedMotion';

/**
 * 详情入场：主图 1.04 → 1，右侧信息依次入场，总时长 ≤ 1s。
 * reduce-motion 时直接跳过。
 */
export function useDetailEntrance<T extends HTMLElement>(ref: RefObject<T>): void {
  const reducedMotion = useReducedMotion();

  useLayoutEffect(() => {
    if (reducedMotion) return;
    const root = ref.current;
    if (!root) return;

    const media = root.querySelector<HTMLElement>('[data-detail-media]');
    const steps = Array.from(root.querySelectorAll<HTMLElement>('[data-detail-step]'));

    const context = gsap.context(() => {
      if (media) {
        gsap.fromTo(
          media,
          { scale: 1.04 },
          {
            scale: 1,
            duration: 0.7,
            ease: 'power2.out',
            clearProps: 'transform',
          },
        );
      }
      if (steps.length > 0) {
        gsap.fromTo(
          steps,
          { opacity: 0, y: 14 },
          {
            opacity: 1,
            y: 0,
            duration: 0.4,
            delay: 0.08,
            stagger: 0.08,
            ease: 'power2.out',
            clearProps: 'opacity,transform',
          },
        );
      }
    }, root);

    return () => context.revert();
  }, [reducedMotion, ref]);
}
