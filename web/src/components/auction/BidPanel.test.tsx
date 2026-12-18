/* @vitest-environment jsdom */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClientProvider } from '@tanstack/react-query';
import type { AuctionDetail } from '../../api/types';
import { createQueryClient } from '../../app/providers';
import { deriveAuctionView } from '../../lib/phase';
import { BidPanel } from './BidPanel';

const baseDetail: AuctionDetail = {
  auctionId: 1,
  listingId: 10,
  title: '春和苑 · 12 号楼 301 室',
  address: '春和路 18 号',
  community: '春和苑',
  area: 89.5,
  layout: '三室两厅',
  imageUrl: null,
  status: 'APPROVED',
  phase: 'OPEN',
  startAt: '2026-12-10T10:00:00+08:00',
  endAt: '2026-12-12T10:00:00+08:00',
  serverTime: '2026-12-10T10:00:00+08:00',
  startPrice: 1_000_000,
  step: 10_000,
  currentPrice: null,
  leader: null,
  minNextPrice: 1_000_000,
  result: null,
  sellerName: 'seller_demo',
};

const bidder = { userId: 2, role: 'BIDDER' as const };

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('BidPanel', () => {
  it('view.canBid=false 时 DOM 中没有 input 和提交按钮', () => {
    const closedDetail: AuctionDetail = {
      ...baseDetail,
      phase: 'UNSOLD',
      result: { outcome: 'UNSOLD', winner: null, finalPrice: null },
    };
    const view = deriveAuctionView(closedDetail, Date.now(), bidder);
    const { container } = render(
      <BidPanel auctionId={1} detail={closedDetail} view={view} />,
    );

    expect(container.querySelector('input')).toBeNull();
    expect(screen.queryByRole('button', { name: '提交出价' })).toBeNull();
    expect(screen.queryByText('最低可报')).toBeNull();
  });

  it('可出价时提供输入、快捷加价与提交，空值就地报错且不发请求', () => {
    const view = deriveAuctionView(baseDetail, Date.now(), bidder);
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const client = createQueryClient();

    render(
      <QueryClientProvider client={client}>
        <BidPanel auctionId={1} detail={baseDetail} view={view} />
      </QueryClientProvider>,
    );

    expect(screen.getByLabelText('出价金额')).not.toBeNull();
    expect(screen.getByRole('button', { name: '提交出价' })).not.toBeNull();
    expect(screen.getByText('最低可报 ¥1,000,000')).not.toBeNull();

    fireEvent.click(screen.getByRole('button', { name: '提交出价' }));

    expect(screen.getByRole('alert').textContent).toContain('请输入出价金额');
    expect(fetchSpy).not.toHaveBeenCalled();
    client.clear();
  });

  it('出价成功后按钮短暂变为勾选/成功态，再恢复', async () => {
    const view = deriveAuctionView(baseDetail, Date.now(), bidder);
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      status: 201,
      text: async () =>
        JSON.stringify({
          bidId: 1,
          auctionId: 1,
          amount: 1_000_000,
          leader: { userId: 2, displayName: 'buyer_a' },
          acceptedAt: '2026-12-10T10:01:00+08:00',
        }),
    } as Response);
    const client = createQueryClient();

    render(
      <QueryClientProvider client={client}>
        <BidPanel auctionId={1} detail={baseDetail} view={view} />
      </QueryClientProvider>,
    );

    fireEvent.change(screen.getByLabelText('出价金额'), {
      target: { value: '1000000' },
    });
    fireEvent.click(screen.getByRole('button', { name: '提交出价' }));

    await waitFor(() => expect(screen.getByText('出价成功')).toBeTruthy());
    await waitFor(() => expect(screen.queryByText('出价成功')).toBeNull(), {
      timeout: 1_500,
    });

    client.clear();
  });

  it('超过 maxNextPrice 时前端就地拦截，不发请求', () => {
    const cappedDetail: AuctionDetail = {
      ...baseDetail,
      currentPrice: 1_000_000,
      minNextPrice: 1_010_000,
      maxNextPrice: 1_100_000,
    };
    const view = deriveAuctionView(cappedDetail, Date.now(), bidder);
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const client = createQueryClient();

    render(
      <QueryClientProvider client={client}>
        <BidPanel auctionId={1} detail={cappedDetail} view={view} />
      </QueryClientProvider>,
    );

    expect(screen.getByText('可报 ¥1,010,000 – ¥1,100,000')).not.toBeNull();
    fireEvent.change(screen.getByLabelText('出价金额'), {
      target: { value: '1110000' },
    });
    fireEvent.click(screen.getByRole('button', { name: '提交出价' }));

    expect(screen.getByRole('alert').textContent).toContain('报价过高，最高可报 ¥1,100,000');
    expect(fetchSpy).not.toHaveBeenCalled();
    client.clear();
  });
});
