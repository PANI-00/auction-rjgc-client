export interface UnauthorizedEvent {
  path?: string;
}

type Listener = (event: UnauthorizedEvent) => void;

const listeners = new Set<Listener>();

/** 注册全局 401 监听器；返回取消订阅函数。 */
export function onUnauthorized(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/**
 * 由 app 层在 ApiError(status=401) 时触发。
 * client.ts 本身只抛错，不做跳转。
 */
export function emitUnauthorized(path?: string): void {
  for (const listener of [...listeners]) {
    listener({ path });
  }
}
