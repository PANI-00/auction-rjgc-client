import { describe, expect, it } from 'vitest';
import { canAccessRoute, canSeeBidForm, canViewTradeTab, type Viewer } from './permissions';

const bidder: Viewer = { userId: 1, role: 'BIDDER' };
const seller: Viewer = { userId: 2, role: 'SELLER' };
const reviewer: Viewer = { userId: 3, role: 'REVIEWER' };

describe('canAccessRoute', () => {
  it('公开路由未登录可访问', () => {
    expect(canAccessRoute('/login', null)).toBe(true);
    expect(canAccessRoute('/register', null)).toBe(true);
    expect(canAccessRoute('/login?returnUrl=%2F', null)).toBe(true);
  });

  it('受保护路由未登录不可访问', () => {
    expect(canAccessRoute('/', null)).toBe(false);
    expect(canAccessRoute('/auctions/1', null)).toBe(false);
    expect(canAccessRoute('/me/trades', null)).toBe(false);
  });

  it('登录用户可访问普通业务路由', () => {
    for (const viewer of [bidder, seller, reviewer]) {
      expect(canAccessRoute('/', viewer)).toBe(true);
      expect(canAccessRoute('/auctions/12', viewer)).toBe(true);
      expect(canAccessRoute('/me/favorites', viewer)).toBe(true);
      expect(canAccessRoute('/me/history', viewer)).toBe(true);
    }
  });

  it('/seller 只允许 SELLER', () => {
    expect(canAccessRoute('/seller', seller)).toBe(true);
    expect(canAccessRoute('/seller/listings/new', seller)).toBe(true);
    expect(canAccessRoute('/seller/listings/7/edit', seller)).toBe(true);
    expect(canAccessRoute('/seller', bidder)).toBe(false);
    expect(canAccessRoute('/seller', reviewer)).toBe(false);
  });

  it('/review 只允许 REVIEWER', () => {
    expect(canAccessRoute('/review', reviewer)).toBe(true);
    expect(canAccessRoute('/review', bidder)).toBe(false);
    expect(canAccessRoute('/review', seller)).toBe(false);
  });

  it('尾部斜杠不改变判定', () => {
    expect(canAccessRoute('/seller/', seller)).toBe(true);
    expect(canAccessRoute('/login/', null)).toBe(true);
  });
});

describe('canSeeBidForm', () => {
  it('只有 BIDDER 可看到出价入口', () => {
    expect(canSeeBidForm(bidder)).toBe(true);
    expect(canSeeBidForm(seller)).toBe(false);
    expect(canSeeBidForm(reviewer)).toBe(false);
    expect(canSeeBidForm(null)).toBe(false);
  });
});

describe('canViewTradeTab', () => {
  it('SELLER 只能看 sold / listed', () => {
    expect(canViewTradeTab('sold', 'SELLER')).toBe(true);
    expect(canViewTradeTab('listed', 'SELLER')).toBe(true);
    expect(canViewTradeTab('bought', 'SELLER')).toBe(false);
  });

  it('BIDDER 只能看 bought', () => {
    expect(canViewTradeTab('bought', 'BIDDER')).toBe(true);
    expect(canViewTradeTab('sold', 'BIDDER')).toBe(false);
    expect(canViewTradeTab('listed', 'BIDDER')).toBe(false);
  });

  it('REVIEWER / 未登录没有交易 tab', () => {
    expect(canViewTradeTab('sold', 'REVIEWER')).toBe(false);
    expect(canViewTradeTab('listed', 'REVIEWER')).toBe(false);
    expect(canViewTradeTab('bought', 'REVIEWER')).toBe(false);
    expect(canViewTradeTab('sold', null)).toBe(false);
  });
});
