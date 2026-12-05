import { useEffect, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ApiError } from '../api/errors';
import { endpoints } from '../api/endpoints';
import { queryKeys } from '../api/hooks';
import { useSessionStore } from '../stores/session';
import { StateView } from '../components/ui/StateView';
import { Loader2 } from '../components/icons';

function BootScreen({ children }: { children: ReactNode }) {
  return (
    <div className="boot-screen">
      <div className="boot-card">
        <span className="boot-brand">落槌</span>
        {children}
      </div>
    </div>
  );
}

/**
 * 启动时恢复会话：GET /api/session。
 * 401 视为未登录；其他错误显示可重试的 StateView。
 */
export function SessionBootstrap({ children }: { children: ReactNode }) {
  const status = useSessionStore((state) => state.status);
  const session = useQuery({
    queryKey: queryKeys.session,
    queryFn: endpoints.session,
    retry: false,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  });

  useEffect(() => {
    if (session.isSuccess) {
      useSessionStore.getState().setViewer(session.data);
      return;
    }
    if (!session.isError) return;

    if (session.error instanceof ApiError && session.error.status === 401) {
      useSessionStore.getState().clear();
    }
  }, [session.data, session.error, session.isError, session.isSuccess]);

  if (session.isPending) {
    return (
      <BootScreen>
        <p className="boot-text">
          <Loader2 size={20} className="state-spinner" aria-hidden="true" />
          正在恢复登录状态…
        </p>
      </BootScreen>
    );
  }

  if (session.isError) {
    const unauthorized =
      session.error instanceof ApiError && session.error.status === 401;
    if (!unauthorized) {
      return (
        <BootScreen>
          <StateView
            status="error"
            error={session.error}
            onRetry={() => {
              void session.refetch();
            }}
          />
        </BootScreen>
      );
    }
    // 401 后 effect 会把 status 置为 anon；等 store 更新后再渲染登录路由。
    if (status === 'unknown') {
      return (
        <BootScreen>
          <p className="boot-text">正在进入登录页…</p>
        </BootScreen>
      );
    }
  }

  if (status === 'unknown') {
    return (
      <BootScreen>
        <p className="boot-text">正在初始化…</p>
      </BootScreen>
    );
  }

  return <>{children}</>;
}
