/* @vitest-environment jsdom */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { QueryClientProvider, useQuery } from '@tanstack/react-query';
import {
  MemoryRouter,
  Route,
  Routes,
  useLocation,
} from 'react-router-dom';
import { endpoints } from '../api/endpoints';
import { createQueryClient } from './providers';
import { AuthExpiryListener } from './AuthExpiryListener';
import { useSessionStore } from '../stores/session';
import { useToastStore } from '../stores/toast';

function LocationProbe() {
  const location = useLocation();
  return <div data-testid="location">{`${location.pathname}${location.search}`}</div>;
}

function UnauthorizedQuery() {
  useQuery({
    queryKey: ['unauthorized-probe'],
    queryFn: () => endpoints.getAuction(1),
    retry: false,
  });
  return <LocationProbe />;
}

beforeEach(() => {
  useSessionStore.setState({
    viewer: { userId: 2, username: 'buyer_a', role: 'BIDDER' },
    status: 'authed',
  });
  useToastStore.setState({ items: [] });
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      text: async () =>
        JSON.stringify({ code: 'UNAUTHENTICATED', message: '请先登录' }),
    } as Response),
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  useSessionStore.setState({ viewer: null, status: 'unknown' });
  useToastStore.setState({ items: [] });
});

describe('401 响应链路', () => {
  it('fetch 401 → ApiError → 全局监听 → /login?returnUrl=', async () => {
    const client = createQueryClient();

    render(
      <QueryClientProvider client={client}>
        <MemoryRouter
          initialEntries={['/auctions/7']}
          future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
        >
          <AuthExpiryListener />
          <Routes>
            <Route path="*" element={<UnauthorizedQuery />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('location').textContent).toBe(
        '/login?returnUrl=%2Fauctions%2F7',
      );
    });

    expect(useSessionStore.getState().status).toBe('anon');
    expect(useToastStore.getState().items).toHaveLength(1);
    client.clear();
  });
});
