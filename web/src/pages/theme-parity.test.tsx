/* @vitest-environment jsdom */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { QueryClientProvider } from '@tanstack/react-query';
import type { AuctionDetail } from '../api/types';
import { createQueryClient } from '../app/providers';
import { AuctionDetailView } from '../pages/AuctionDetailPage';
import { deriveAuctionView } from '../lib/phase';
import { usePrefsStore } from '../stores/prefs';

const detail: AuctionDetail = {
  auctionId: 7,
  listingId: 70,
  title: '春和苑 · 12 号楼 301 室',
  address: '春和路 18 号 十二栋 一单元 301',
  community: '春和苑',
  area: 89.5,
  layout: '三室两厅',
  imageUrl: 'https://images.example.com/home.jpg',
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

beforeEach(() => {
  usePrefsStore.setState({ reduceMotion: 'on' });
});

afterEach(() => {
  cleanup();
  usePrefsStore.setState({ reduceMotion: 'system' });
  document.documentElement.dataset.theme = 'a';
});

function renderForTheme(theme: 'a' | 'b') {
  document.documentElement.dataset.theme = theme;
  const view = deriveAuctionView(detail, Date.now(), bidder);
  return render(
    <QueryClientProvider client={createQueryClient()}>
      <AuctionDetailView
        detail={detail}
        view={view}
        history={[]}
        offsetMs={0}
        onExpire={() => undefined}
      />
    </QueryClientProvider>,
  );
}

describe('A/B 同构', () => {
  it('同一详情状态下 DOM 标签序列、按钮数、文案一致', () => {
    const a = renderForTheme('a');
    const aTags = Array.from(a.container.querySelectorAll('*')).map((el) => el.tagName);
    const aButtons = a.container.querySelectorAll('button').length;
    const aText = a.container.textContent;
    a.unmount();

    const b = renderForTheme('b');
    const bTags = Array.from(b.container.querySelectorAll('*')).map((el) => el.tagName);
    const bButtons = b.container.querySelectorAll('button').length;
    const bText = b.container.textContent;

    expect(bTags).toEqual(aTags);
    expect(bButtons).toBe(aButtons);
    expect(bText).toBe(aText);
  });
});
