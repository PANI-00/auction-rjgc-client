import { useEffect, type ReactNode } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { endpoints } from '../api/endpoints';
import { queryKeys, useBoughtAuctions } from '../api/hooks';
import type { AuctionDetail, SellerListing } from '../api/types';
import { PhaseBadge } from '../components/ui/PhaseBadge';
import { StateView } from '../components/ui/StateView';
import { TabBar } from '../components/ui/TabBar';
import { ImageOff } from '../components/icons';
import {
  TRADE_TAB_EMPTY,
  TRADE_TAB_LABELS,
  resolveTradeTab,
  visibleTradeTabs,
} from '../lib/trades';
import { formatDateTime } from '../lib/datetime';
import { formatYuan } from '../lib/money';
import { ROUTES } from '../lib/navigation';
import { safeImageSrc } from '../lib/safeUrl';
import { useSessionStore } from '../stores/session';
import '../styles/pages/trades.css';

interface TradeCardProps {
  auctionId: number;
  title: string;
  imageUrl: string | null;
  phase: SellerListing['phase'] | AuctionDetail['phase'];
  priceLabel: string;
  price: number | null;
  endAt: string;
  sellerName?: string | null;
}

function TradeCard({
  auctionId,
  title,
  imageUrl,
  phase,
  priceLabel,
  price,
  endAt,
  sellerName,
}: TradeCardProps) {
  const image = safeImageSrc(imageUrl);
  return (
    <article className="trade-card surface">
      <div className="trade-cover">
        {image ? (
          <img src={image} alt={title} loading="lazy" />
        ) : (
          <span className="trade-cover-placeholder">
            <ImageOff size={24} aria-hidden="true" />
          </span>
        )}
      </div>
      <div className="trade-body">
        <div className="trade-title-row">
          <h2>{title}</h2>
          <PhaseBadge phase={phase} />
        </div>
        <div className="trade-price-row">
          <span>{priceLabel}</span>
          <strong data-numeric>{price === null ? '待确认' : formatYuan(price)}</strong>
        </div>
        <p className="trade-meta">
          {sellerName !== undefined ? (
            <span>卖方 {sellerName || '卖方信息不可用'}</span>
          ) : null}
          <span>结束时间 {formatDateTime(endAt)}</span>
        </p>
        <Link className="btn btn-secondary btn-sm" to={ROUTES.auction(auctionId)}>
          查看场次
        </Link>
      </div>
    </article>
  );
}

export function TradesPage() {
  const viewer = useSessionStore((state) => state.viewer);
  const [searchParams, setSearchParams] = useSearchParams();
  const requested = searchParams.get('tab');
  const resolved = resolveTradeTab(viewer?.role, requested);

  const sellerQuery = useQuery({
    queryKey: queryKeys.sellerListings(),
    queryFn: () => endpoints.listSellerListings(),
    enabled: viewer?.role === 'SELLER',
  });
  const bought = useBoughtAuctions(viewer?.userId ?? 0, viewer?.role === 'BIDDER');

  useEffect(() => {
    if (!resolved || requested === resolved) return;
    setSearchParams({ tab: resolved }, { replace: true });
  }, [requested, resolved, setSearchParams]);

  if (!viewer) return <Navigate to={ROUTES.login} replace />;
  if (viewer.role === 'REVIEWER') {
    return <Navigate to={ROUTES.forbidden} replace />;
  }

  const activeTab = resolved ?? 'sold';
  const tabs = visibleTradeTabs(viewer.role);
  const title = TRADE_TAB_LABELS[activeTab];

  let status: 'loading' | 'empty' | 'error' | 'ready' = 'ready';
  let content: ReactNode = null;

  if (activeTab === 'bought') {
    if (bought.auctionsQuery.isLoading || bought.detailsQuery.isLoading) {
      status = 'loading';
    } else if (bought.auctionsQuery.isError || bought.detailsQuery.isError) {
      status = 'error';
    } else if (bought.purchases.length === 0) {
      status = 'empty';
    } else {
      content = bought.purchases.map((detail) => (
        <TradeCard
          key={detail.auctionId}
          auctionId={detail.auctionId}
          title={detail.title}
          imageUrl={detail.imageUrl}
          phase={detail.phase}
          priceLabel="成交价"
          price={detail.result?.finalPrice ?? detail.currentPrice}
          endAt={detail.endAt}
          sellerName={detail.sellerName}
        />
      ));
    }
  } else if (sellerQuery.isPending) {
    status = 'loading';
  } else if (sellerQuery.isError && !sellerQuery.data) {
    status = 'error';
  } else {
    const listings = sellerQuery.data ?? [];
    const filtered =
      activeTab === 'sold'
        ? listings.filter(
            (listing) =>
              listing.phase === 'SOLD' || listing.phase === 'UNSOLD',
          )
        : listings.filter(
            (listing) =>
              listing.phase !== 'SOLD' &&
              listing.phase !== 'UNSOLD' &&
              listing.phase !== 'WITHDRAWN',
          );

    if (filtered.length === 0) {
      status = 'empty';
    } else {
      content = filtered.map((listing) => (
        <TradeCard
          key={listing.listingId}
          auctionId={listing.auctionId}
          title={listing.title}
          imageUrl={listing.imageUrl}
          phase={listing.phase}
          priceLabel={activeTab === 'sold' ? '成交价' : '起拍价'}
          price={
            activeTab === 'sold'
              ? listing.result?.finalPrice ?? listing.currentPrice
              : listing.startPrice
          }
          endAt={listing.endAt}
        />
      ));
    }
  }

  return (
    <div className="page-shell trades-page">
      <header className="page-heading">
        <div>
          <span className="eyebrow">Trades · 交易</span>
          <h1 className="section-title">{title}</h1>
          <p className="page-sub">标题、激活 tab 与 URL 保持同步。</p>
        </div>
      </header>

      <TabBar
        tabs={tabs}
        active={activeTab}
        onChange={(tab) => setSearchParams({ tab }, { replace: true })}
        ariaLabel="交易类型"
      />

      <StateView
        status={status}
        emptyText={TRADE_TAB_EMPTY[activeTab]}
        error={
          activeTab === 'bought'
            ? bought.detailsQuery.error ?? bought.auctionsQuery.error
            : sellerQuery.error
        }
        onRetry={() => {
          if (activeTab === 'bought') {
            void bought.auctionsQuery.refetch();
            void bought.detailsQuery.refetch();
          } else {
            void sellerQuery.refetch();
          }
        }}
      >
        <div className="trade-list">{content}</div>
      </StateView>
    </div>
  );
}
