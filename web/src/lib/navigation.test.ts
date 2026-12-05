import { describe, expect, it } from 'vitest';
import { loginUrlFor, safeReturnUrl } from './navigation';

describe('safeReturnUrl', () => {
  it('允许站内绝对路径', () => {
    expect(safeReturnUrl('/auctions/7')).toBe('/auctions/7');
    expect(safeReturnUrl('/me/trades?tab=bought')).toBe('/me/trades?tab=bought');
  });

  it('拒绝外链、协议相对与登录页自身', () => {
    expect(safeReturnUrl('https://evil.example')).toBe('/');
    expect(safeReturnUrl('//evil.example')).toBe('/');
    expect(safeReturnUrl('/login')).toBe('/');
    expect(safeReturnUrl('/login?returnUrl=%2F')).toBe('/');
    expect(safeReturnUrl(null)).toBe('/');
  });
});

describe('loginUrlFor', () => {
  it('保留 pathname + search + hash', () => {
    expect(
      loginUrlFor({ pathname: '/auctions/7', search: '?tab=1', hash: '#bid' }),
    ).toBe('/login?returnUrl=%2Fauctions%2F7%3Ftab%3D1%23bid');
  });
});
