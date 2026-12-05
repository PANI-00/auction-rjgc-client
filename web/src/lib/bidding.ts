import type { AuctionDetail } from '../api/types';

/** 出价校验只需要价格三要素。 */
export type BidDetail = Pick<AuctionDetail, 'startPrice' | 'step' | 'currentPrice'>;

export type BidValidationCode = 'EMPTY' | 'NOT_INTEGER' | 'TOO_LOW' | 'INVALID_STEP';

export type BidValidation =
  | { ok: true }
  | { ok: false; code: BidValidationCode; minNext?: number };

/**
 * 与后端 `AuctionPricing.minimumNextPrice` 语义一致
 * （auction/AuctionPricing.java）：
 * - 无 currentPrice 时返回 startPrice；
 * - 否则返回 currentPrice + step。
 */
export function minimumNextPrice(detail: BidDetail): number {
  if (detail.currentPrice === null) return detail.startPrice;
  return detail.currentPrice + detail.step;
}

function normalizeAmount(amount: number | string | null | undefined): number | null {
  if (amount === null || amount === undefined) return null;
  if (typeof amount === 'number') return Number.isFinite(amount) ? amount : Number.NaN;

  const text = amount.trim();
  if (text === '') return null;
  // 只接受纯整数文本；"1.5" / "1e3" / "1,000" 都视为非整数。
  if (!/^[+-]?\d+$/.test(text)) return Number.NaN;
  return Number(text);
}

/**
 * 校验绝对总价（不是加价幅度），顺序严格为：
 * EMPTY -> NOT_INTEGER -> TOO_LOW -> INVALID_STEP。
 */
export function validateBidAmount(
  amount: number | string | null | undefined,
  detail: BidDetail,
): BidValidation {
  const value = normalizeAmount(amount);

  if (value === null) return { ok: false, code: 'EMPTY' };
  if (!Number.isSafeInteger(value) || value <= 0) {
    return { ok: false, code: 'NOT_INTEGER' };
  }

  const minNext = minimumNextPrice(detail);
  if (value < minNext) return { ok: false, code: 'TOO_LOW', minNext };

  if (
    !Number.isSafeInteger(detail.startPrice) ||
    !Number.isSafeInteger(detail.step) ||
    detail.step <= 0 ||
    (value - detail.startPrice) % detail.step !== 0
  ) {
    return { ok: false, code: 'INVALID_STEP', minNext };
  }

  return { ok: true };
}

/** 快捷加价纯数据：[最低可报, +1 步, +2 步]。 */
export function quickBidOptions(detail: BidDetail): number[] {
  const min = minimumNextPrice(detail);
  return [min, min + detail.step, min + detail.step * 2];
}
