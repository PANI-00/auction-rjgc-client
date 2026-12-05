import { useEffect } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import type { SellerListing } from '../api/types';
import { useSellerListings } from '../api/hooks';
import { PhaseBadge } from '../components/ui/PhaseBadge';
import { Button } from '../components/ui/Button';
import { StateView } from '../components/ui/StateView';
import { ImageOff } from '../components/icons';
import { formatDateTime } from '../lib/datetime';
import { isEditableTarget } from '../lib/keymap';
import { formatYuan } from '../lib/money';
import { ROUTES } from '../lib/navigation';
import { safeImageSrc } from '../lib/safeUrl';
import { useSessionStore } from '../stores/session';
import '../styles/pages/seller.css';

function isEnded(listing: SellerListing): boolean {
  return (
    listing.phase === 'SOLD' ||
    listing.phase === 'UNSOLD' ||
    listing.phase === 'WITHDRAWN'
  );
}

function isOnSale(listing: SellerListing): boolean {
  return (
    listing.phase === 'UPCOMING' ||
    listing.phase === 'OPEN' ||
    listing.phase === 'CLOSING'
  );
}

export function SellerListingCard({ listing }: { listing: SellerListing }) {
  const image = safeImageSrc(listing.imageUrl);

  return (
    <article className="seller-listing">
      <div className="seller-cover">
        {image ? (
          <img src={image} alt={listing.title} loading="lazy" />
        ) : (
          <div className="seller-cover-placeholder">
            <ImageOff size={24} aria-hidden="true" />
            <span>暂无封面</span>
          </div>
        )}
      </div>

      <div className="seller-listing-main">
        <div className="seller-listing-top">
          <h2>{listing.title}</h2>
          <PhaseBadge phase={listing.phase} />
        </div>
        <p className="seller-listing-meta">
          {listing.community ?? '未标注小区'} · {listing.area} ㎡ · {listing.layout}
        </p>
        <div className="seller-listing-specs">
          <span>起拍价 {formatYuan(listing.startPrice)}</span>
          <span>阶梯 {formatYuan(listing.step)}</span>
          <span>
            {formatDateTime(listing.startAt)} → {formatDateTime(listing.endAt)}
          </span>
        </div>
        {listing.phase === 'REJECTED' && listing.rejectReason ? (
          <p className="seller-reject-reason">
            <strong>驳回原因</strong>
            {listing.rejectReason}
          </p>
        ) : null}
      </div>

      <div className="seller-listing-actions">
        {listing.phase === 'REJECTED' ? (
          <Link
            className="btn btn-secondary btn-sm"
            to={ROUTES.sellerEdit(listing.listingId)}
          >
            修改重提
          </Link>
        ) : null}
        <Link
          className="btn btn-ghost btn-sm"
          to={ROUTES.auction(listing.auctionId)}
        >
          查看场次
        </Link>
      </div>
    </article>
  );
}

export function SellerPage() {
  const viewer = useSessionStore((state) => state.viewer);
  const navigate = useNavigate();
  const listingsQuery = useSellerListings();

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.key !== 'n' || isEditableTarget(event.target)) return;
      event.preventDefault();
      navigate(ROUTES.sellerNew);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [navigate]);

  if (viewer?.role !== 'SELLER') {
    return <Navigate to={ROUTES.forbidden} replace />;
  }

  const listings = listingsQuery.data ?? [];
  const stats = [
    { label: '在售', value: listings.filter(isOnSale).length },
    { label: '待审', value: listings.filter((listing) => listing.phase === 'PENDING').length },
    { label: '驳回', value: listings.filter((listing) => listing.phase === 'REJECTED').length },
    { label: '已结束', value: listings.filter(isEnded).length },
  ];
  const status = listingsQuery.isPending
    ? 'loading'
    : listingsQuery.isError && !listingsQuery.data
      ? 'error'
      : listings.length === 0
        ? 'empty'
        : 'ready';

  return (
    <div className="page-shell seller-page">
      <header className="page-heading seller-page-head">
        <div>
          <span className="eyebrow">Consign · 卖方中心</span>
          <h1 className="section-title">我的委托</h1>
          <p className="page-sub">发布、跟盯与重提你的房源。按 N 可快速新建房源。</p>
        </div>
        <Button onClick={() => navigate(ROUTES.sellerNew)}>发布房源</Button>
      </header>

      <section className="seller-stats" aria-label="委托统计">
        {stats.map((stat) => (
          <div key={stat.label} className="seller-stat surface">
            <span>{stat.label}</span>
            <strong data-numeric>{stat.value}</strong>
          </div>
        ))}
      </section>

      <StateView
        status={status}
        emptyText="还没有委托房源"
        error={listingsQuery.error}
        onRetry={() => {
          void listingsQuery.refetch();
        }}
      >
        <div className="seller-listings">
          {listings.map((listing) => (
            <SellerListingCard key={listing.listingId} listing={listing} />
          ))}
        </div>
      </StateView>

      {status === 'empty' ? (
        <div className="seller-empty-action">
          <Button onClick={() => navigate(ROUTES.sellerNew)}>发布第一套房源</Button>
        </div>
      ) : null}
    </div>
  );
}
