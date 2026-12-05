import type { AuctionDetail, Role } from '../api/types';
import { canViewTradeTab, type TradeTab } from './permissions';

export const TRADE_TAB_LABELS: Record<TradeTab, string> = {
  sold: '我卖出的',
  listed: '我发布的',
  bought: '我买到的',
};

export const TRADE_TAB_EMPTY: Record<TradeTab, string> = {
  sold: '还没有成交记录',
  listed: '还没有发布中的房源',
  bought: '还没有买到的房源',
};

export const TRADE_TABS: ReadonlyArray<{ key: TradeTab; label: string }> = [
  { key: 'sold', label: TRADE_TAB_LABELS.sold },
  { key: 'listed', label: TRADE_TAB_LABELS.listed },
  { key: 'bought', label: TRADE_TAB_LABELS.bought },
];

export function resolveTradeTab(
  role: Role | null | undefined,
  requested: string | null,
): TradeTab | null {
  if (role === 'REVIEWER' || !role) return null;
  if (requested && canViewTradeTab(requested as TradeTab, role)) {
    return requested as TradeTab;
  }
  return role === 'BIDDER' ? 'bought' : 'sold';
}

export function visibleTradeTabs(role: Role | null | undefined) {
  return TRADE_TABS.filter((tab) => canViewTradeTab(tab.key, role));
}

export function filterPurchasedDetails(
  details: readonly AuctionDetail[],
  userId: number,
): AuctionDetail[] {
  return details.filter(
    (detail) =>
      detail.phase === 'SOLD' &&
      detail.result?.outcome === 'SOLD' &&
      detail.result.winner?.userId === userId,
  );
}
