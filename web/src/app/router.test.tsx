/* @vitest-environment jsdom */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { RequireAuth, RequireRole } from './router';
import { useSessionStore } from '../stores/session';

function LocationProbe() {
  const location = useLocation();
  return <div data-testid="location">{`${location.pathname}${location.search}`}</div>;
}

beforeEach(() => {
  useSessionStore.setState({ viewer: null, status: 'anon' });
});

afterEach(() => {
  cleanup();
  useSessionStore.setState({ viewer: null, status: 'unknown' });
});

describe('路由守卫', () => {
  it('未登录访问 /seller 跳转登录并保留 returnUrl', () => {
    render(
      <MemoryRouter
        initialEntries={['/seller']}
        future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      >
        <Routes>
          <Route element={<RequireAuth />}>
            <Route path="/seller" element={<div>seller</div>} />
          </Route>
          <Route path="/login" element={<LocationProbe />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByTestId('location').textContent).toBe(
      '/login?returnUrl=%2Fseller',
    );
  });

  it('BIDDER 访问 /review 跳转 /403', () => {
    useSessionStore.setState({
      viewer: { userId: 9, username: 'buyer_a', role: 'BIDDER' },
      status: 'authed',
    });

    render(
      <MemoryRouter
        initialEntries={['/review']}
        future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      >
        <Routes>
          <Route element={<RequireRole role="REVIEWER" />}>
            <Route path="/review" element={<div>review</div>} />
          </Route>
          <Route path="/403" element={<LocationProbe />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByTestId('location').textContent).toBe('/403');
  });

  it('REVIEWER 访问 /seller 跳转 /403', () => {
    useSessionStore.setState({
      viewer: { userId: 3, username: 'reviewer_demo', role: 'REVIEWER' },
      status: 'authed',
    });

    render(
      <MemoryRouter
        initialEntries={['/seller']}
        future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      >
        <Routes>
          <Route element={<RequireRole role="SELLER" />}>
            <Route path="/seller" element={<div>seller</div>} />
          </Route>
          <Route path="/403" element={<LocationProbe />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByTestId('location').textContent).toBe('/403');
  });

  it('未登录访问 /me/trades 跳登录并带 returnUrl', () => {
    render(
      <MemoryRouter
        initialEntries={['/me/trades?tab=bought']}
        future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      >
        <Routes>
          <Route element={<RequireAuth />}>
            <Route path="/me/trades" element={<div>trades</div>} />
          </Route>
          <Route path="/login" element={<LocationProbe />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByTestId('location').textContent).toBe(
      '/login?returnUrl=%2Fme%2Ftrades%3Ftab%3Dbought',
    );
  });

  it('SELLER 可以进入 /seller', () => {
    useSessionStore.setState({
      viewer: { userId: 8, username: 'seller_demo', role: 'SELLER' },
      status: 'authed',
    });

    render(
      <MemoryRouter
        initialEntries={['/seller']}
        future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      >
        <Routes>
          <Route element={<RequireRole role="SELLER" />}>
            <Route path="/seller" element={<div>seller center</div>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText('seller center')).toBeTruthy();
  });
});
