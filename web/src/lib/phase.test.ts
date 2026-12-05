import { describe, expect, it } from 'vitest';
import type { Phase } from '../api/types';
import { deriveAuctionView, isTerminalPhase, type AuctionViewInput } from './phase';
import type { Viewer } from './permissions';

const baseDetail = {
  phase: 'UPCOMING',
  startAt: '2026-12-05T10:00:00+08:00',
  endAt: '2026-12-05T12:00:00+08:00',
  currentPrice: null,
  leader: null,
  result: null,
} satisfies AuctionViewInput;

function detailFor(phase: Phase, overrides: Partial<AuctionViewInput> = {}): AuctionViewInput {
  return { ...baseDetail, phase, ...overrides };
}

const bidderLeading: Viewer = { userId: 1, role: 'BIDDER' };
const bidderOther: Viewer = { userId: 2, role: 'BIDDER' };
const seller: Viewer = { userId: 3, role: 'SELLER' };
const reviewer: Viewer = { userId: 4, role: 'REVIEWER' };
const now = 0;

const viewerCases: ReadonlyArray<readonly [string, Viewer | null]> = [
  ['未登录', null],
  ['BIDDER 领先', bidderLeading],
  ['BIDDER 非领先', bidderOther],
  ['SELLER', seller],
  ['REVIEWER', reviewer],
];

describe('deriveAuctionView · UPCOMING', () => {
  it.each(viewerCases)('UPCOMING + %s：隐藏出价，显示距离开拍', (_label, viewer) => {
    const view = deriveAuctionView(detailFor('UPCOMING'), now, viewer);

    expect(view.phase).toBe('UPCOMING');
    expect(view.countdown).toEqual({
      label: '距离开拍',
      targetIso: '2026-12-05T10:00:00+08:00',
    });
    expect(view.priceLabel).toBe('起拍价');
    expect(view.bidState).toBe('hidden');
    expect(view.canBid).toBe(false);
    expect(view.showMinNext).toBe(false);
    expect(view.showLiveDot).toBe(false);
    expect(view.resultKind).toBe('none');
  });
});

describe('deriveAuctionView · OPEN', () => {
  const openWithBid = detailFor('OPEN', {
    currentPrice: 100,
    leader: { userId: 1, displayName: 'buyer_a' },
  });

  const expected: ReadonlyArray<readonly [string, Viewer | null, string]> = [
    ['未登录', null, 'hidden'],
    ['BIDDER 领先', bidderLeading, 'leading'],
    ['BIDDER 非领先', bidderOther, 'form'],
    ['SELLER', seller, 'hidden'],
    ['REVIEWER', reviewer, 'hidden'],
  ];

  it.each(expected)('OPEN + %s：bidState=%s', (_label, viewer, bidState) => {
    const view = deriveAuctionView(openWithBid, now, viewer);

    expect(view.phase).toBe('OPEN');
    expect(view.countdown).toEqual({
      label: '距离结束',
      targetIso: '2026-12-05T12:00:00+08:00',
    });
    expect(view.priceLabel).toBe('当前价');
    expect(view.bidState).toBe(bidState);
    expect(view.canBid).toBe(bidState === 'form');
    expect(view.showMinNext).toBe(bidState === 'form');
    expect(view.showLiveDot).toBe(true);
    expect(view.resultKind).toBe('none');
  });

  it('OPEN 无人出价：BIDDER 可出价，价格标签回落到起拍价，直播点关闭', () => {
    const view = deriveAuctionView(detailFor('OPEN'), now, bidderOther);

    expect(view.priceLabel).toBe('起拍价');
    expect(view.bidState).toBe('form');
    expect(view.showLiveDot).toBe(false);
    expect(view.showMinNext).toBe(true);
  });
});

describe('deriveAuctionView · CLOSING', () => {
  const closing = detailFor('CLOSING', { currentPrice: 120 });

  it.each(viewerCases)('CLOSING + %s：结算中，完全关闭出价', (_label, viewer) => {
    const view = deriveAuctionView(closing, now, viewer);

    expect(view.countdown).toEqual({ label: '结算中', targetIso: null });
    expect(view.bidState).toBe('closed');
    expect(view.resultKind).toBe('waiting');
    expect(view.canBid).toBe(false);
    expect(view.showMinNext).toBe(false);
    expect(view.showLiveDot).toBe(false);
    expect(view.priceLabel).toBe('当前价');
  });
});

describe('deriveAuctionView · SOLD', () => {
  const sold = detailFor('SOLD', {
    currentPrice: 150,
    leader: { userId: 1, displayName: 'buyer_a' },
    result: {
      outcome: 'SOLD',
      winner: { userId: 1, displayName: 'buyer_a' },
      finalPrice: 150,
    },
  });

  it.each(viewerCases)('SOLD + %s：已成交，隐藏出价与最低可报', (_label, viewer) => {
    const view = deriveAuctionView(sold, now, viewer);

    expect(view.bidState).toBe('closed');
    expect(view.resultKind).toBe('sold');
    expect(view.priceLabel).toBe('成交价');
    expect(view.canBid).toBe(false);
    expect(view.showMinNext).toBe(false);
    expect(view.showLiveDot).toBe(false);
    expect(view.countdown.label).toBeNull();
  });
});

describe('deriveAuctionView · UNSOLD', () => {
  const unsold = detailFor('UNSOLD', {
    result: { outcome: 'UNSOLD', winner: null, finalPrice: null },
  });

  it.each(viewerCases)('UNSOLD + %s：已流拍，直播点必须为 false', (_label, viewer) => {
    const view = deriveAuctionView(unsold, now, viewer);

    expect(view.bidState).toBe('closed');
    expect(view.resultKind).toBe('unsold');
    expect(view.priceLabel).toBe('起拍价');
    expect(view.canBid).toBe(false);
    expect(view.showMinNext).toBe(false);
    expect(view.showLiveDot).toBe(false);
    expect(view.countdown.label).toBeNull();
  });

  it('UNSOLD 即使残留 leader 数据，也不显示直播点', () => {
    const view = deriveAuctionView(
      detailFor('UNSOLD', { leader: { userId: 1, displayName: 'buyer_a' } }),
      now,
      bidderLeading,
    );

    expect(view.showLiveDot).toBe(false);
  });
});

describe('isTerminalPhase', () => {
  it('SOLD/UNSOLD 与非公开阶段为终态，OPEN/CLOSING/UPCOMING 不是', () => {
    expect(isTerminalPhase('SOLD')).toBe(true);
    expect(isTerminalPhase('UNSOLD')).toBe(true);
    expect(isTerminalPhase('PENDING')).toBe(true);
    expect(isTerminalPhase('REJECTED')).toBe(true);
    expect(isTerminalPhase('WITHDRAWN')).toBe(true);
    expect(isTerminalPhase('OPEN')).toBe(false);
    expect(isTerminalPhase('CLOSING')).toBe(false);
    expect(isTerminalPhase('UPCOMING')).toBe(false);
  });
});

describe('deriveAuctionView · 非公开阶段', () => {
  const hiddenPhases: Phase[] = ['PENDING', 'REJECTED', 'WITHDRAWN'];

  for (const phase of hiddenPhases) {
    it.each(viewerCases)(`${phase} + %s：不抛错，出价隐藏`, (_label, viewer) => {
      const view = deriveAuctionView(detailFor(phase), now, viewer);

      expect(view.phase).toBe(phase);
      expect(view.bidState).toBe('hidden');
      expect(view.canBid).toBe(false);
      expect(view.showMinNext).toBe(false);
      expect(view.showLiveDot).toBe(false);
      expect(view.resultKind).toBe('none');
      expect(view.countdown).toEqual({ label: null, targetIso: null });
    });
  }
});
