import { useEffect, type RefObject } from 'react';
import { gsap } from 'gsap';
import { useReducedMotion } from './useReducedMotion';

/**
 * 页面/列表入场 stagger。动效代码只允许集中在这里，组件不直接调用 gsap。
 * reduced motion 为 true 时直接跳过，不创建任何 GSAP 实例。
 */
export function useEnterStagger<T extends HTMLElement>(
  ref: RefObject<T>,
  deps: readonly unknown[] = [],
): void {
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (reducedMotion) return;
    const root = ref.current;
    if (!root) return;

    const items = Array.from(root.querySelectorAll<HTMLElement>('[data-stagger-item]'));
    if (items.length === 0) return;

    const context = gsap.context(() => {
      gsap.from(items, {
        opacity: 0,
        y: 18,
        duration: 0.55,
        ease: 'power3.out',
        stagger: 0.06,
        clearProps: 'opacity,transform',
      });
    }, root);

    return () => context.revert();
  }, [reducedMotion, ref, ...deps]);
}
