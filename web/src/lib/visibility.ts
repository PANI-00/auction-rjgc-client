import { useSyncExternalStore } from 'react';

function subscribe(callback: () => void): () => void {
  if (typeof document === 'undefined') return () => undefined;
  document.addEventListener('visibilitychange', callback);
  return () => document.removeEventListener('visibilitychange', callback);
}

function getSnapshot(): boolean {
  if (typeof document === 'undefined') return true;
  return document.visibilityState === 'visible';
}

function getServerSnapshot(): boolean {
  return true;
}

/** 页面可见时才允许轮询；隐藏时暂停，恢复可见后自动继续。 */
export function usePageVisible(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
