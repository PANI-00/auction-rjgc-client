/* @vitest-environment jsdom */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act, cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { ApiError } from '../api/errors';
import { useSessionStore } from '../stores/session';
import { useToastStore } from '../stores/toast';
import { AuthExpiryListener } from './AuthExpiryListener';
import { handleGlobalApiError } from './providers';

function LocationProbe() {
  const location = useLocation();
  return <div data-testid="location">{`${location.pathname}${location.search}`}</div>;
}

beforeEach(() => {
  useSessionStore.setState({
    viewer: { userId: 2, username: 'buyer_a', role: 'BIDDER' },
    status: 'authed',
  });
  useToastStore.setState({ items: [] });
});

afterEach(() => {
  cleanup();
  useSessionStore.setState({ viewer: null, status: 'unknown' });
  useToastStore.setState({ items: [] });
});

describe('401 统一处理', () => {
  it('ApiError(401) 清 session、跳登录并只弹一次 toast', () => {
    render(
      <MemoryRouter
        initialEntries={['/auctions/7']}
        future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      >
        <AuthExpiryListener />
        <Routes>
          <Route path="*" element={<LocationProbe />} />
        </Routes>
      </MemoryRouter>,
    );

    const unauthorized = () =>
      new ApiError(
        401,
        { code: 'UNAUTHENTICATED', message: '请先登录' },
        '/auctions/7/bids',
      );

    act(() => {
      handleGlobalApiError(unauthorized());
      handleGlobalApiError(unauthorized());
    });

    expect(screen.getByTestId('location').textContent).toBe(
      '/login?returnUrl=%2Fauctions%2F7',
    );
    expect(useSessionStore.getState().status).toBe('anon');
    expect(useToastStore.getState().items).toHaveLength(1);
    expect(useToastStore.getState().items[0].message).toBe(
      '登录已过期，请重新登录',
    );
  });

  it('登录接口的 401 不触发全局会话过期', () => {
    const loginError = new ApiError(
      401,
      { code: 'INVALID_CREDENTIALS', message: '用户名或密码错误' },
      '/login',
    );

    handleGlobalApiError(loginError);

    expect(useSessionStore.getState().status).toBe('authed');
    expect(useToastStore.getState().items).toHaveLength(0);
  });
});
