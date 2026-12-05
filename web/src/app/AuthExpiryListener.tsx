import { useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { onUnauthorized } from '../api/unauthorized';
import { loginUrlFor } from '../lib/navigation';
import { useSessionStore } from '../stores/session';
import { showToast } from '../stores/toast';

/**
 * 全局 401 出口：清 session、跳登录并只弹一次“登录已过期”。
 * 必须挂在 Router 内部。
 */
export function AuthExpiryListener() {
  const navigate = useNavigate();
  const location = useLocation();
  const status = useSessionStore((state) => state.status);
  const handled = useRef(false);

  useEffect(() => {
    if (status !== 'authed') handled.current = false;
  }, [status]);

  useEffect(() => {
    if (location.pathname === '/login') handled.current = false;
  }, [location.pathname]);

  useEffect(
    () =>
      onUnauthorized(() => {
        if (handled.current) return;
        if (useSessionStore.getState().status !== 'authed') return;
        if (location.pathname === '/login') return;

        handled.current = true;
        useSessionStore.getState().clear();
        showToast('登录已过期，请重新登录', 'error');
        navigate(loginUrlFor(location), { replace: true });
      }),
    [location, navigate],
  );

  return null;
}
