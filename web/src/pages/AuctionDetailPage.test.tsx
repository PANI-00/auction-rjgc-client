/* @vitest-environment jsdom */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { QueryClientProvider } from '@tanstack/react-query';
import type { AuctionDetail, BidHistoryEntry } from '../api/types';
import { createQueryClient } from '../app/providers';
import { AuctionDetailView } from './AuctionDetailPage';
import { deriveAuctionView } from '../lib/phase';
import { usePrefsStore } from '../stores/prefs';

const baseDetail: AuctionDetail = {
  auctionId: 7,
  listingId: 70,
  title: '春和苑 · 12 号楼 301 室',
  address: '春和路 18 号 十二栋 一单元 301',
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
  currentPrice: 1_200_000,
  leader: { userId: 1, displayName: 'buyer_a' },
  minNextPrice: 1_210_000,
  result: null,
  sellerName: 'seller_demo',
};

const bidder = { userId: 2, role: 'BIDDER' as const };
const leadingBidder = { userId: 1, role: 'BIDDER' as const };

beforeEach(() => {
  usePrefsStore.setState({ reduceMotion: 'on' });
});

afterEach(() => {
  cleanup();
  usePrefsStore.setState({ reduceMotion: 'system' });
  vi.restoreAllMocks();
});

function renderDetail(
  detail: AuctionDetail,
  viewer = bidder,
  history: BidHistoryEntry[] = [],
) {
  const view = deriveAuctionView(detail, Date.now(), viewer);
  return render(
    <QueryClientProvider client={createQueryClient()}>
      <AuctionDetailView
        detail={detail}
        view={view}
        history={history}
        offsetMs={0}
        onExpire={() => undefined}
      />
    </QueryClientProvider>,
  );
}

describe('AuctionDetailView · 终态与领先态', () => {
  it('UNSOLD 不渲染最低可报和提交出价，显示流拍文案', () => {
    const detail: AuctionDetail = {
      ...baseDetail,
      phase: 'UNSOLD',
      currentPrice: null,
      leader: null,
      minNextPrice: null,
      result: { outcome: 'UNSOLD', winner: null, finalPrice: null },
    };
    const { container } = renderDetail(detail);

    expect(screen.queryByText('最低可报')).toBeNull();
    expect(screen.queryByText('提交出价')).toBeNull();
    expect(container.querySelector('input')).toBeNull();
    expect(container.querySelector('.phase-live-dot')).toBeNull();
    expect(screen.getByText('无人出价，本场流拍')).not.toBeNull();
  });

  it('SOLD 不渲染最低可报和提交出价，显示成交信息', () => {
    const detail: AuctionDetail = {
      ...baseDetail,
      phase: 'SOLD',
      result: {
        outcome: 'SOLD',
        winner: { userId: 1, displayName: 'buyer_a' },
        finalPrice: 1_200_000,
      },
    };
    renderDetail(detail);

    expect(screen.queryByText('最低可报')).toBeNull();
    expect(screen.queryByText('提交出价')).toBeNull();
    expect(screen.getAllByText('已成交').length).toBeGreaterThan(0);
    expect(screen.getByText('buyer_a')).not.toBeNull();
  });

  it('CLOSING 不渲染最低可报和提交出价，显示结算中', () => {
    const detail: AuctionDetail = {
      ...baseDetail,
      phase: 'CLOSING',
      minNextPrice: null,
      result: null,
    };
    renderDetail(detail);

    expect(screen.queryByText('最低可报')).toBeNull();
    expect(screen.queryByText('提交出价')).toBeNull();
    expect(screen.getAllByText('结算中').length).toBeGreaterThan(0);
  });

  it('领先者视图无输入框，且点击不会发请求', () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const { container } = renderDetail(baseDetail, leadingBidder);

    expect(container.querySelector('input')).toBeNull();
    expect(screen.queryByRole('button', { name: '提交出价' })).toBeNull();
    expect(screen.getByText('你已领先，等待其他买家出价')).not.toBeNull();

    const event = new MouseEvent('click', { bubbles: true });
    container.dispatchEvent(event);
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});

describe('AuctionDetailView · 出价历史', () => {
  it('高亮最高出价（最后一条），时间精确到秒', () => {
    const history: BidHistoryEntry[] = [
      {
        bidId: 1,
        bidder: { userId: 2, displayName: 'buyer_b' },
        amount: 1_200_000,
        acceptedAt: '2026-12-10T10:01:05+08:00',
      },
      {
        bidId: 2,
        bidder: { userId: 1, displayName: 'buyer_a' },
        amount: 1_210_000,
        acceptedAt: '2026-12-10T10:02:09+08:00',
      },
    ];
    const { container } = renderDetail(baseDetail, bidder, history);
    const rows = container.querySelectorAll('.history-row');

    expect(rows).toHaveLength(2);
    expect(rows[0].classList.contains('is-top')).toBe(false);
    expect(rows[1].classList.contains('is-top')).toBe(true);
    expect(screen.getByText('2026-12-10 10:01:05')).not.toBeNull();
    expect(screen.getByText('2026-12-10 10:02:09')).not.toBeNull();
  });
});
