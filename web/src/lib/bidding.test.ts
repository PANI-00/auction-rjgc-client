import { describe, expect, it } from 'vitest';
import {
  minimumNextPrice,
  quickBidOptions,
  validateBidAmount,
  type BidDetail,
} from './bidding';

const firstBid: BidDetail = { startPrice: 100, step: 10, currentPrice: null };
const laterBid: BidDetail = { startPrice: 100, step: 10, currentPrice: 130 };

describe('minimumNextPrice', () => {
  it('无 currentPrice 时返回起拍价（与 AuctionPricing 一致）', () => {
    expect(minimumNextPrice(firstBid)).toBe(100);
  });

  it('有 currentPrice 时返回 currentPrice + step', () => {
    expect(minimumNextPrice(laterBid)).toBe(140);
  });
});

describe('validateBidAmount · 校验顺序', () => {
  it('EMPTY：null / undefined / 空字符串 / 空白', () => {
    expect(validateBidAmount(null, firstBid)).toEqual({ ok: false, code: 'EMPTY' });
    expect(validateBidAmount(undefined, firstBid)).toEqual({ ok: false, code: 'EMPTY' });
    expect(validateBidAmount('', firstBid)).toEqual({ ok: false, code: 'EMPTY' });
    expect(validateBidAmount('   ', firstBid)).toEqual({ ok: false, code: 'EMPTY' });
  });

  it('NOT_INTEGER：非数字、小数、0、负数、非安全整数', () => {
    for (const amount of ['abc', '1.5', '1e3', 1.5, 0, -10, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(validateBidAmount(amount, firstBid)).toEqual({
        ok: false,
        code: 'NOT_INTEGER',
      });
    }
  });

  it('TOO_LOW：低于最低可报，并回传 minNext', () => {
    expect(validateBidAmount(99, firstBid)).toEqual({
      ok: false,
      code: 'TOO_LOW',
      minNext: 100,
    });
    expect(validateBidAmount(139, laterBid)).toEqual({
      ok: false,
      code: 'TOO_LOW',
      minNext: 140,
    });
  });

  it('TOO_LOW 优先于 INVALID_STEP', () => {
    expect(validateBidAmount(95, firstBid)).toEqual({
      ok: false,
      code: 'TOO_LOW',
      minNext: 100,
    });
  });

  it('INVALID_STEP：达到最低可报但不是阶梯整数倍', () => {
    expect(validateBidAmount(105, firstBid)).toEqual({
      ok: false,
      code: 'INVALID_STEP',
      minNext: 100,
    });
    expect(validateBidAmount(145, laterBid)).toEqual({
      ok: false,
      code: 'INVALID_STEP',
      minNext: 140,
    });
  });

  it('首次出价等于起拍价时通过', () => {
    expect(validateBidAmount(100, firstBid)).toEqual({ ok: true });
    expect(validateBidAmount('100', firstBid)).toEqual({ ok: true });
  });

  it('后续出价等于 currentPrice + step 时通过', () => {
    expect(validateBidAmount(140, laterBid)).toEqual({ ok: true });
  });
});

describe('quickBidOptions', () => {
  it('返回 [minNext, minNext + step, minNext + 2 * step]', () => {
    expect(quickBidOptions(firstBid)).toEqual([100, 110, 120]);
    expect(quickBidOptions(laterBid)).toEqual([140, 150, 160]);
  });
});
