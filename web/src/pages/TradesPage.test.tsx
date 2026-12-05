/* @vitest-environment jsdom */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import type { AuctionDetail, AuctionSummary } from '../api/types';
import { createQueryClient } from '../app/providers';
import { useSessionStore } from '../stores/session';
import { TradesPage } from './TradesPage';

function LocationProbe() {
  const location = useLocation();
  return <div data-testid="location">{`${location.pathname}${location.search}`}</div>;
}

const soldSummary: AuctionSummary = {
  auctionId: 9,
  listingId: 90,
  title: '青芜小筑 · 6 号楼 502 室',
  community: '青芜小筑',
  area: 72.8,
  layout: '两室一厅',
  imageUrl: null,
  startAt: '2026-12-01T10:00:00+08:00',
  endAt: '2026-12-02T10:00:00+08:00',
  status: 'SOLD',
  phase: 'SOLD',
  startPrice: 760000,
  step: 5000,
  currentPrice: 905000,
};

const soldDetail: AuctionDetail = {
  ...soldSummary,
  address: '青芜路 5 号 六栋 502',
  serverTime: '2026-12-02T10:00:00+08:00',
  minNextPrice: null,
  leader: { userId: 2, displayName: 'buyer_a' },
  result: {
    outcome: 'SOLD',
    winner: { userId: 2, displayName: 'buyer_a' },
    finalPrice: 905000,
  },
  sellerName: null,
};

function response(data: unknown) {
  return {
    ok: true,
    status: 200,
    text: async () => JSON.stringify(data),
  } as Response;
}

function renderTrades(initialEntry: string) {
  const client = createQueryClient();
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter
        initialEntries={[initialEntry]}
        future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      >
        <Routes>
          <Route
            path="/me/trades"
            element={
              <>
                <TradesPage />
                <LocationProbe />
              </>
            }
          />
          <Route path="/403" element={<div>forbidden</div>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return client;
}

beforeEach(() => {
  useSessionStore.setState({ viewer: null, status: 'anon' });
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  useSessionStore.setState({ viewer: null, status: 'unknown' });
});

describe('TradesPage tabs', () => {
  it('URL、标题、激活 tab 一致，切换 tab 更新 URL', async () => {
    useSessionStore.setState({
      viewer: { userId: 8, username: 'seller_demo', role: 'SELLER' },
      status: 'authed',
    });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response([])));

    const client = renderTrades('/me/trades?tab=listed');

    await waitFor(() => {
      expect(screen.getByTestId('location').textContent).toBe(
        '/me/trades?tab=listed',
      );
    });
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('我发布的');
    expect(
      screen.getByRole('tab', { name: '我发布的' }).getAttribute('aria-selected'),
    ).toBe('true');

    fireEvent.click(screen.getByRole('tab', { name: '我卖出的' }));

    await waitFor(() => {
      expect(screen.getByTestId('location').textContent).toBe(
        '/me/trades?tab=sold',
      );
    });
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('我卖出的');
    client.clear();
  });

  it('BIDDER 的无权限 tab 被修正为 bought，并显示真实成交信息', async () => {
    useSessionStore.setState({
      viewer: { userId: 2, username: 'buyer_a', role: 'BIDDER' },
      status: 'authed',
    });
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith('/api/auctions')) return response([soldSummary]);
      if (url.endsWith('/api/auctions/9')) return response(soldDetail);
      return response([]);
    });
    vi.stubGlobal('fetch', fetchMock);

    const client = renderTrades('/me/trades?tab=listed');

    await waitFor(() => {
      expect(screen.getByTestId('location').textContent).toBe(
        '/me/trades?tab=bought',
      );
    });
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('我买到的');
    expect(await screen.findByText(/卖方信息不可用/)).toBeTruthy();
    expect(screen.getByText('青芜小筑 · 6 号楼 502 室')).toBeTruthy();
    expect(screen.queryByText('—')).toBeNull();
    client.clear();
  });
});
