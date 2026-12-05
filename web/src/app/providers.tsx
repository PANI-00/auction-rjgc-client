import {
  MutationCache,
  QueryCache,
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { ApiError } from '../api/errors';
import { emitUnauthorized } from '../api/unauthorized';
import { useSessionStore } from '../stores/session';

/**
 * 全局 API 错误入口：
 * - 401 交给 AuthExpiryListener 统一清会话、跳登录、弹一次 toast；
 * - /login 的 401 是“密码错误”，/session 的 401 是“未登录”，都不算会话过期。
 * - client.ts 本身只抛错，不做跳转。
 */
export function handleGlobalApiError(error: unknown): void {
  if (!(error instanceof ApiError) || error.status !== 401) return;
  if (error.path === '/login' || error.path === '/logout' || error.path === '/session') return;
  if (useSessionStore.getState().status !== 'authed') return;
  emitUnauthorized(error.path);
}

export function createQueryClient(): QueryClient {
  return new QueryClient({
    queryCache: new QueryCache({ onError: handleGlobalApiError }),
    mutationCache: new MutationCache({ onError: handleGlobalApiError }),
    defaultOptions: {
      queries: {
        // 详情/目录会按页面需要覆盖轮询；这里是全局兜底。
        staleTime: 5_000,
        retry: 1,
        refetchOnWindowFocus: true,
      },
      mutations: {
        retry: 0,
      },
    },
  });
}

export const queryClient = createQueryClient();

export function AppProviders({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
