import { describe, expect, it } from 'vitest';
import { validateListing, validateRegister, type ListingValues } from './validation';

const validListing: ListingValues = {
  title: '南八小区 3 室 2 厅',
  address: '南八小区 8 栋 801',
  community: '南八',
  area: 120.5,
  layout: '3室2厅',
  startPrice: 1_000_000,
  step: 100_000,
  startAt: '2026-12-10T10:00:00+08:00',
  endAt: '2026-12-12T10:00:00+08:00',
  images: ['/uploads/cover.jpg'],
};

describe('validateRegister', () => {
  it('合法注册通过', () => {
    expect(validateRegister({ username: 'buyer_a', password: '12345678', role: 'BIDDER' })).toEqual({
      ok: true,
    });
    expect(validateRegister({ username: 'seller_a', password: '12345678', role: 'SELLER' })).toEqual({
      ok: true,
    });
  });

  it('用户名必须 3–20 个字符', () => {
    const short = validateRegister({ username: 'ab', password: '12345678', role: 'BIDDER' });
    const long = validateRegister({
      username: 'a'.repeat(21),
      password: '12345678',
      role: 'BIDDER',
    });

    expect(short.ok).toBe(false);
    expect(long.ok).toBe(false);
    if (!short.ok) expect(short.errors.username).toBeDefined();
    if (!long.ok) expect(long.errors.username).toBeDefined();
  });

  it('密码至少 8 个字符', () => {
    const result = validateRegister({ username: 'buyer_a', password: '1234567', role: 'BIDDER' });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.password).toBeDefined();
  });

  it('禁止注册 REVIEWER', () => {
    const result = validateRegister({
      username: 'reviewer_a',
      password: '12345678',
      role: 'REVIEWER',
    });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.role).toBeDefined();
  });
});

describe('validateListing', () => {
  it('合法发布通过', () => {
    expect(validateListing(validListing)).toEqual({ ok: true });
  });

  it('起拍价必须为正整数', () => {
    for (const startPrice of [0, -1, 1.5, 'abc']) {
      const result = validateListing({ ...validListing, startPrice });
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.errors.startPrice).toBeDefined();
    }
  });

  it('加价步长必须为正整数', () => {
    for (const step of [0, -100, 1.2, '']) {
      const result = validateListing({ ...validListing, step });
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.errors.step).toBeDefined();
    }
  });

  it('开拍时间必须早于截止时间', () => {
    const same = validateListing({
      ...validListing,
      startAt: '2026-12-10T10:00:00+08:00',
      endAt: '2026-12-10T10:00:00+08:00',
    });
    const reversed = validateListing({
      ...validListing,
      startAt: '2026-12-12T10:00:00+08:00',
      endAt: '2026-12-10T10:00:00+08:00',
    });

    expect(same.ok).toBe(false);
    expect(reversed.ok).toBe(false);
    if (!same.ok) expect(same.errors.endAt).toBeDefined();
    if (!reversed.ok) expect(reversed.errors.endAt).toBeDefined();
  });

  it('图片必须 1–6 张', () => {
    const empty = validateListing({ ...validListing, images: [] });
    const tooMany = validateListing({
      ...validListing,
      images: Array.from({ length: 7 }, (_, index) => `/uploads/${index}.jpg`),
    });
    const six = validateListing({
      ...validListing,
      images: Array.from({ length: 6 }, (_, index) => `/uploads/${index}.jpg`),
    });

    expect(empty.ok).toBe(false);
    expect(tooMany.ok).toBe(false);
    expect(six.ok).toBe(true);
    if (!empty.ok) expect(empty.errors.images).toBeDefined();
    if (!tooMany.ok) expect(tooMany.errors.images).toBeDefined();
  });

  it('基本资料不能为空', () => {
    const result = validateListing({
      ...validListing,
      title: ' ',
      address: '',
      layout: '',
      area: 0,
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors.title).toBeDefined();
      expect(result.errors.address).toBeDefined();
      expect(result.errors.layout).toBeDefined();
      expect(result.errors.area).toBeDefined();
    }
  });
});
