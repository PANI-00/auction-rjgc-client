import { useCallback, useEffect, useState } from 'react';
import { useReducedMotion } from './useReducedMotion';

export interface FeaturedCarouselController {
  activeIndex: number;
  setActiveIndex: (index: number) => void;
  next: () => void;
  previous: () => void;
  paused: boolean;
  setPaused: (paused: boolean) => void;
  reducedMotion: boolean;
  autoPlay: boolean;
}

/**
 * Featured 轮播状态：6 秒自动切换，悬停暂停；reduce-motion 下禁止自动切换。
 * 组件只负责渲染与键盘事件，计时逻辑集中在这里。
 */
export function useFeaturedCarousel(
  count: number,
  intervalMs = 6_000,
): FeaturedCarouselController {
  const reducedMotion = useReducedMotion();
  const [activeIndex, setActiveIndexState] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    setActiveIndexState((current) =>
      count <= 0 ? 0 : Math.min(current, count - 1),
    );
  }, [count]);

  useEffect(() => {
    if (reducedMotion || paused || count < 2) return;
    const timer = window.setInterval(() => {
      setActiveIndexState((current) => (current + 1) % count);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [count, intervalMs, paused, reducedMotion]);

  const setActiveIndex = useCallback(
    (index: number) => {
      if (count <= 0) return;
      setActiveIndexState(Math.max(0, Math.min(count - 1, index)));
    },
    [count],
  );

  const next = useCallback(() => {
    setActiveIndexState((current) => (count > 0 ? (current + 1) % count : 0));
  }, [count]);

  const previous = useCallback(() => {
    setActiveIndexState((current) =>
      count > 0 ? (current - 1 + count) % count : 0,
    );
  }, [count]);

  return {
    activeIndex,
    setActiveIndex,
    next,
    previous,
    paused,
    setPaused,
    reducedMotion,
    autoPlay: !reducedMotion,
  };
}
