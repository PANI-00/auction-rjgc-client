/* @vitest-environment jsdom */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import type { AuctionSummary, PendingListing } from '../api/types';
import { createQueryClient } from '../app/providers';
import { useSessionStore } from '../stores/session';
import { ReviewPage, validateRejectReason } from './ReviewPage';

const pending: PendingListing = {
  listingId: 70,
  auctionId: 7,
  sellerId: 8,
  sellerName: 'seller_demo',
  status: 'PENDING',
  title: '春和苑 · 12 号楼 301 室',
  address: '春和路 18 号',
  community: '春和苑',
  area: 89.5,
  layout: '三室两厅',
  imageUrl: null,
  startPrice: 1000000,
  step: 10000,
  startAt: '2026-12-10T10:00:00+08:00',
  endAt: '2026-12-12T10:00:00+08:00',
};

const approved: AuctionSummary = {
  auctionId: 9,
  listingId: 90,
  title: '青芜小筑 · 6 号楼 502 室',
  community: '青芜小筑',
  area: 72.8,
  layout: '两室一厅',
  imageUrl: null,
  startAt: '2026-12-10T10:00:00+08:00',
  endAt: '2026-12-12T10:00:00+08:00',
  status: 'APPROVED',
  phase: 'UPCOMING',
  startPrice: 760000,
  step: 5000,
  currentPrice: null,
};

function response(data: unknown) {
  return {
    ok: true,
    status: 200,
    text: async () => JSON.stringify(data),
  } as Response;
}

function renderReview() {
  const client = createQueryClient();
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <ReviewPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  return client;
}

beforeEach(() => {
  useSessionStore.setState({
    viewer: { userId: 3, username: 'reviewer_demo', role: 'REVIEWER' },
    status: 'authed',
  });
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('ReviewPage', () => {
  it('驳回原因必填，空值不提交', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL, _init?: RequestInit) => {
      const url = String(input);
      if (url.includes('/api/reviews/pending')) return response([pending]);
      if (url.endsWith('/api/auctions')) return response([]);
      return response({});
    });
    vi.stubGlobal('fetch', fetchMock);
    const client = renderReview();

    const reject = await screen.findByRole('button', { name: '驳回' });
    fireEvent.click(reject);
    expect(screen.getByRole('dialog')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '确认驳回' }));

    expect(await screen.findByText('请填写驳回原因')).toBeTruthy();
    const posts = fetchMock.mock.calls.filter(
      ([, init]) => (init as RequestInit | undefined)?.method === 'POST',
    );
    expect(posts).toHaveLength(0);
    client.clear();
  });

  it('撤销发布先弹二次确认，取消不提交', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL, _init?: RequestInit) => {
      const url = String(input);
      if (url.includes('/api/reviews/pending')) return response([]);
      if (url.endsWith('/api/auctions')) return response([approved]);
      if (url.endsWith('/api/auctions/9')) return response({ ...approved, address: '青芜路', serverTime: approved.startAt, minNextPrice: null, leader: null, result: null, sellerName: 'seller_demo' });
      return response({});
    });
    vi.stubGlobal('fetch', fetchMock);
    const client = renderReview();

    fireEvent.click(await screen.findByRole('tab', { name: '已上架' }));
    const unpublish = await screen.findByRole('button', { name: '撤销发布' });
    fireEvent.click(unpublish);

    expect(screen.getByRole('dialog')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '取消' }));
    expect(screen.queryByRole('dialog')).toBeNull();

    const posts = fetchMock.mock.calls.filter(
      ([, init]) => (init as RequestInit | undefined)?.method === 'POST',
    );
    expect(posts).toHaveLength(0);
    client.clear();
  });

  it('validateRejectReason 拒绝空白', () => {
    expect(validateRejectReason('')).toBe('请填写驳回原因');
    expect(validateRejectReason('   ')).toBe('请填写驳回原因');
    expect(validateRejectReason('地址不完整')).toBeNull();
  });
});
