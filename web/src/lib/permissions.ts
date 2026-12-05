import type { Role } from '../api/types';

/** 状态机、权限判定共用的最小用户视图（token 永不进入这里）。 */
export interface Viewer {
  userId: number;
  role: Role;
}

/** 交易页 tab；与任务书 §5 `/me/trades?tab=sold|listed|bought` 对齐。 */
export type TradeTab = 'sold' | 'listed' | 'bought';

/** 公开路由：未登录也可访问。 */
const PUBLIC_ROUTES = new Set(['/login', '/register']);

function normalizePath(route: string): string {
  const [pathOnly] = route.split('?');
  const path = pathOnly || '/';
  return path.length > 1 && path.endsWith('/') ? path.slice(0, -1) : path;
}

/**
 * 纯函数：判断当前 viewer 是否有权进入某条前端路由。
 *
 * 说明：前端守卫只负责体验与导航，真正的权限边界仍由后端
 * SessionRoleConfiguration / SessionAuthorization 强制。
 */
export function canAccessRoute(route: string, viewer: Viewer | null): boolean {
  const path = normalizePath(route);

  if (PUBLIC_ROUTES.has(path)) return true;
  if (!viewer) return false;

  if (path === '/seller' || path.startsWith('/seller/')) {
    return viewer.role === 'SELLER';
  }
  if (path === '/review' || path.startsWith('/review/')) {
    return viewer.role === 'REVIEWER';
  }

  // 其余已知业务路由（/、/auctions/:id、/me/**、/403、/404）只要求登录。
  return true;
}

/** 角色层是否能“看到出价表单”的入口；具体是否可出价由 phase.ts 状态机决定。 */
export function canSeeBidForm(viewer: Viewer | null): boolean {
  return viewer?.role === 'BIDDER';
}

/**
 * 交易页 tab 可见性：
 * - SELLER：我卖出的 / 我发布的
 * - BIDDER：我买到的
 * - REVIEWER：没有交易 tab
 */
export function canViewTradeTab(tab: TradeTab, role: Role | null | undefined): boolean {
  switch (role) {
    case 'SELLER':
      return tab === 'sold' || tab === 'listed';
    case 'BIDDER':
      return tab === 'bought';
    default:
      return false;
  }
}
