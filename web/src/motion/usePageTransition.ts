import { useLayoutEffect, type RefObject } from 'react';
import { gsap } from 'gsap';
import { useReducedMotion } from './useReducedMotion';

/** 页面切换：内容淡入 + 上移 4px，0.4s。 */
export function usePageTransition<T extends HTMLElement>(
  ref: RefObject<T>,
  key: string,
): void {
  const reducedMotion = useReducedMotion();

  useLayoutEffect(() => {
    if (reducedMotion) return;
    const element = ref.current;
    if (!element) return;

    const context = gsap.context(() => {
      gsap.fromTo(
        element,
        { opacity: 0, y: 4 },
        {
          opacity: 1,
          y: 0,
          duration: 0.4,
          ease: 'power2.out',
          clearProps: 'opacity,transform',
        },
      );
    }, element);

    return () => context.revert();
  }, [key, reducedMotion, ref]);
}
