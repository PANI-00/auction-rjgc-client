import { useSyncExternalStore } from 'react';
import { usePrefsStore } from '../stores/prefs';

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

function subscribe(callback: () => void): () => void {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return () => undefined;
  }
  const media = window.matchMedia(REDUCED_MOTION_QUERY);
  media.addEventListener('change', callback);
  return () => media.removeEventListener('change', callback);
}

function getSystemSnapshot(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

function getServerSnapshot(): boolean {
  return false;
}

/**
 * 减少动效 = 本地偏好（system/on/off）与系统 prefers-reduced-motion 的合成。
 * 动效代码统一在 src/motion/ 内调用，不在组件里散落 GSAP。
 */
export function useReducedMotion(): boolean {
  const pref = usePrefsStore((state) => state.reduceMotion);
  const systemReduced = useSyncExternalStore(subscribe, getSystemSnapshot, getServerSnapshot);

  if (pref === 'on') return true;
  if (pref === 'off') return false;
  return systemReduced;
}
