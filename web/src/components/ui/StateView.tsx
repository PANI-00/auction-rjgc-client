import type { ReactNode } from 'react';
import { AlertCircle, Loader2, RefreshCw, SearchX } from '../icons';
import { errorMessage } from '../../api/errors';
import { Button } from './Button';

export type StateViewStatus = 'loading' | 'empty' | 'error' | 'ready';

export interface StateViewProps {
  status: StateViewStatus;
  children?: ReactNode;
  emptyText?: string;
  error?: unknown;
  onRetry?: () => void;
  skeleton?: ReactNode;
}

/** 统一 loading / empty / error(+retry) 容器。 */
export function StateView({
  status,
  children,
  emptyText = '暂无数据',
  error,
  onRetry,
  skeleton,
}: StateViewProps) {
  if (status === 'loading') {
    return (
      <div className="state-view state-view-loading" role="status" aria-live="polite">
        {skeleton ?? (
          <>
            <Loader2 className="state-spinner" size={24} aria-hidden="true" />
            <p>正在加载…</p>
          </>
        )}
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div className="state-view state-view-error" role="alert">
        <AlertCircle size={24} aria-hidden="true" />
        <p>{errorMessage(error)}</p>
        {onRetry ? (
          <Button
            variant="secondary"
            onClick={onRetry}
            icon={<RefreshCw size={16} aria-hidden="true" />}
          >
            重试
          </Button>
        ) : null}
      </div>
    );
  }

  if (status === 'empty') {
    return (
      <div className="state-view state-view-empty" role="status">
        <SearchX size={24} aria-hidden="true" />
        <p>{emptyText}</p>
      </div>
    );
  }

  return <>{children}</>;
}
