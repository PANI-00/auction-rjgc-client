import { describe, expect, it } from 'vitest';
import type { AuctionDetail } from '../api/types';
import {
  TRADE_TAB_LABELS,
  filterPurchasedDetails,
  resolveTradeTab,
  visibleTradeTabs,
} from './trades';

function detail(auctionId: number, winnerId: number | null): AuctionDetail {
  return {
    auctionId,
    listingId: auctionId * 10,
    title: `场次 ${auctionId}`,
    address: '地址',
    community: '小区',
    area: 90,
    layout: '三室两厅',
    imageUrl: null,
    startAt: '2026-12-01T10:00:00+08:00',
    endAt: '2026-12-02T10:00:00+08:00',
    serverTime: '2026-12-02T10:00:00+08:00',
    status: 'SOLD',
    phase: 'SOLD',
    startPrice: 100,
    step: 10,
    currentPrice: 200,
    leader: winnerId ? { userId: winnerId, displayName: 'buyer' } : null,
    minNextPrice: null,
    result:
      winnerId === null
        ? { outcome: 'UNSOLD', winner: null, finalPrice: null }
        : {
            outcome: 'SOLD',
            winner: { userId: winnerId, displayName: 'buyer' },
            finalPrice: 200,
          },
    sellerName: 'seller_demo',
  };
}

describe('trade tabs', () => {
  it('按角色修正无权限 tab', () => {
    expect(resolveTradeTab('SELLER', 'listed')).toBe('listed');
    expect(resolveTradeTab('SELLER', 'bought')).toBe('sold');
    expect(resolveTradeTab('SELLER', null)).toBe('sold');
    expect(resolveTradeTab('BIDDER', 'listed')).toBe('bought');
    expect(resolveTradeTab('BIDDER', null)).toBe('bought');
    expect(resolveTradeTab('REVIEWER', 'sold')).toBeNull();
    expect(resolveTradeTab(null, 'sold')).toBeNull();
  });

  it('可见 tab 与角色一致，标题集中定义', () => {
    expect(visibleTradeTabs('SELLER').map((tab) => tab.key)).toEqual([
      'sold',
      'listed',
    ]);
    expect(visibleTradeTabs('BIDDER').map((tab) => tab.key)).toEqual(['bought']);
    expect(visibleTradeTabs('REVIEWER')).toEqual([]);
    expect(TRADE_TAB_LABELS.bought).toBe('我买到的');
  });

  it('只保留 winner 为当前用户的 SOLD 场次', () => {
    const result = filterPurchasedDetails(
      [detail(1, 2), detail(2, 3), detail(3, null)],
      2,
    );
    expect(result.map((item) => item.auctionId)).toEqual([1]);
  });
});
