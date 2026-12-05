import type { ReactNode } from 'react';
import type { Role } from '../api/types';
import { AppShell } from '../components/layout/AppShell';
import { loginUrlFor, ROUTES } from '../lib/navigation';
import { useSessionStore } from '../stores/session';
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { AuthExpiryListener } from './AuthExpiryListener';
import { SessionBootstrap } from './SessionBootstrap';
import { AuctionDetailPage } from '../pages/AuctionDetailPage';
import { CatalogPage } from '../pages/CatalogPage';
import { ErrorPage } from '../pages/ErrorPage';
import { FavoritesPage } from '../pages/FavoritesPage';
import { HistoryPage } from '../pages/HistoryPage';
import { ListingFormPage } from '../pages/ListingFormPage';
import { LoginPage } from '../pages/LoginPage';
import { MePage } from '../pages/MePage';
import { RegisterPage } from '../pages/RegisterPage';
import { ReviewPage } from '../pages/ReviewPage';
import { SellerPage } from '../pages/SellerPage';
import { TradesPage } from '../pages/TradesPage';

export { ROUTES };

export type RouteAccess = 'public' | 'authenticated' | Role;

export interface RouteDefinition {
  key: keyof typeof ROUTES;
  path: string;
  access: RouteAccess;
}

/** 与 FRONTEND_REFACTOR_BRIEF §5 对齐的访问矩阵。 */
export const ROUTE_TABLE: readonly RouteDefinition[] = [
  { key: 'home', path: ROUTES.home, access: 'authenticated' },
  { key: 'auction', path: '/auctions/:auctionId', access: 'authenticated' },
  { key: 'login', path: ROUTES.login, access: 'public' },
  { key: 'register', path: ROUTES.register, access: 'public' },
  { key: 'me', path: ROUTES.me, access: 'authenticated' },
  { key: 'favorites', path: ROUTES.favorites, access: 'authenticated' },
  { key: 'history', path: ROUTES.history, access: 'authenticated' },
  { key: 'trades', path: ROUTES.trades, access: 'authenticated' },
  { key: 'seller', path: ROUTES.seller, access: 'SELLER' },
  { key: 'sellerNew', path: ROUTES.sellerNew, access: 'SELLER' },
  { key: 'sellerEdit', path: '/seller/listings/:id/edit', access: 'SELLER' },
  { key: 'review', path: ROUTES.review, access: 'REVIEWER' },
  { key: 'forbidden', path: ROUTES.forbidden, access: 'authenticated' },
  { key: 'notFound', path: ROUTES.notFound, access: 'authenticated' },
];

/** 受保护路由守卫：会话未知时先不渲染，未登录跳登录并保留 returnUrl。 */
export function RequireAuth() {
  const status = useSessionStore((state) => state.status);
  const viewer = useSessionStore((state) => state.viewer);
  const location = useLocation();

  if (status === 'unknown') return null;
  if (!viewer) return <Navigate to={loginUrlFor(location)} replace />;
  return <Outlet />;
}

/** 角色路由守卫：未登录跳登录，角色不匹配跳 /403。 */
export function RequireRole({ role }: { role: Role | readonly Role[] }) {
  const status = useSessionStore((state) => state.status);
  const viewer = useSessionStore((state) => state.viewer);
  const location = useLocation();
  const allowed: readonly Role[] = typeof role === 'string' ? [role] : role;

  if (status === 'unknown') return null;
  if (!viewer) return <Navigate to={loginUrlFor(location)} replace />;
  if (!allowed.includes(viewer.role)) {
    return <Navigate to={ROUTES.forbidden} replace />;
  }
  return <Outlet />;
}

function RootLayout() {
  return (
    <SessionBootstrap>
      <AuthExpiryListener />
      <AppShell>
        <Outlet />
      </AppShell>
    </SessionBootstrap>
  );
}

const PUBLIC_PAGES: Partial<Record<keyof typeof ROUTES, ReactNode>> = {
  login: <LoginPage />,
  register: <RegisterPage />,
};

const AUTH_PAGES: Partial<Record<keyof typeof ROUTES, ReactNode>> = {
  home: <CatalogPage />,
  auction: <AuctionDetailPage />,
  me: <MePage />,
  favorites: <FavoritesPage />,
  history: <HistoryPage />,
  trades: <TradesPage />,
  forbidden: <ErrorPage code={403} />,
  notFound: <ErrorPage code={404} />,
};

const SELLER_PAGES: Partial<Record<keyof typeof ROUTES, ReactNode>> = {
  seller: <SellerPage />,
  sellerNew: <ListingFormPage />,
  sellerEdit: <ListingFormPage />,
};

const REVIEW_PAGES: Partial<Record<keyof typeof ROUTES, ReactNode>> = {
  review: <ReviewPage />,
};

function routesForAccess(
  access: RouteAccess,
  pages: Partial<Record<keyof typeof ROUTES, ReactNode>>,
) {
  return ROUTE_TABLE.filter((route) => route.access === access).map((route) =>
    pages[route.key] ? (
      <Route key={route.key} path={route.path} element={pages[route.key]} />
    ) : null,
  );
}

/** 阶段 2a：应用壳 + 认证 + 目录 + 详情；其余模块先挂占位页并保留守卫。 */
export function AppRouter() {
  return (
    <Routes>
      <Route element={<RootLayout />}>
        {routesForAccess('public', PUBLIC_PAGES)}

        <Route element={<RequireAuth />}>
          {routesForAccess('authenticated', AUTH_PAGES)}
          <Route path={`${ROUTES.me}/*`} element={<ErrorPage code={404} />} />
          <Route path="*" element={<ErrorPage code={404} />} />
        </Route>

        <Route element={<RequireRole role="SELLER" />}>
          {routesForAccess('SELLER', SELLER_PAGES)}
          <Route path={`${ROUTES.seller}/*`} element={<ErrorPage code={404} />} />
        </Route>

        <Route element={<RequireRole role="REVIEWER" />}>
          {routesForAccess('REVIEWER', REVIEW_PAGES)}
          <Route path={`${ROUTES.review}/*`} element={<ErrorPage code={404} />} />
        </Route>
      </Route>
    </Routes>
  );
}
