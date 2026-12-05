/** 全站路径常量；app/router.tsx 从这里取表，避免页面反向 import router 形成环。 */
export const ROUTES = {
  home: '/',
  login: '/login',
  register: '/register',
  auction: (auctionId: number) => `/auctions/${auctionId}`,
  me: '/me',
  favorites: '/me/favorites',
  history: '/me/history',
  trades: '/me/trades',
  seller: '/seller',
  sellerNew: '/seller/listings/new',
  sellerEdit: (listingId: number) => `/seller/listings/${listingId}/edit`,
  review: '/review',
  forbidden: '/403',
  notFound: '/404',
} as const;

export const LOGIN_PATH = ROUTES.login;

export function auctionPath(auctionId: number): string {
  return ROUTES.auction(auctionId);
}

interface LocationLike {
  pathname: string;
  search: string;
  hash: string;
}

export function loginUrlFor(location: LocationLike): string {
  const returnUrl = `${location.pathname}${location.search}${location.hash}`;
  return `${LOGIN_PATH}?returnUrl=${encodeURIComponent(returnUrl)}`;
}

export function safeReturnUrl(raw: string | null | undefined): string {
  if (!raw) return '/';
  if (!raw.startsWith('/') || raw.startsWith('//')) return '/';
  if (raw === LOGIN_PATH || raw.startsWith(`${LOGIN_PATH}?`)) return '/';
  return raw;
}
