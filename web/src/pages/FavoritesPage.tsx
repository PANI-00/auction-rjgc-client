import { useMemo, useRef, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { endpoints } from '../api/endpoints';
import { queryKeys } from '../api/hooks';
import type { AuctionSummary } from '../api/types';
import { PhaseBadge } from '../components/ui/PhaseBadge';
import { PriceBlock } from '../components/ui/PriceBlock';
import { Button } from '../components/ui/Button';
import { StateView } from '../components/ui/StateView';
import { ImageOff, X } from '../components/icons';
import { deriveAuctionView } from '../lib/phase';
import { ROUTES } from '../lib/navigation';
import { safeImageSrc } from '../lib/safeUrl';
import { removeFavorite, readFavorites } from '../lib/userData';
import { usePageVisible } from '../lib/visibility';
import { useFlipList } from '../motion/useFlipList';
import { useReducedMotion } from '../motion/useReducedMotion';
import { useSessionStore } from '../stores/session';
import '../styles/pages/favorites.css';

export function FavoritesPage() {
  const viewer = useSessionStore((state) => state.viewer);
  const pageVisible = usePageVisible();
  const reducedMotion = useReducedMotion();
  const containerRef = useRef<HTMLDivElement>(null);
  const [favorites, setFavorites] = useState(() => readFavorites());
  const [removing, setRemoving] = useState<number | null>(null);
  const captureFlip = useFlipList(containerRef, favorites.length);

  const auctionsQuery = useQuery({
    queryKey: queryKeys.auctions(),
    queryFn: () => endpoints.listAuctions(),
    refetchInterval: pageVisible ? 15_000 : false,
    refetchIntervalInBackground: false,
  });

  const items = useMemo(() => {
    const source = auctionsQuery.data ?? [];
    const byId = new Map(source.map((auction) => [auction.auctionId, auction]));
    return favorites
      .map((favorite) => byId.get(favorite.auctionId))
      .filter((auction): auction is AuctionSummary => Boolean(auction));
  }, [auctionsQuery.data, favorites]);

  const handleRemove = (auctionId: number) => {
    if (reducedMotion) {
      setFavorites(removeFavorite(auctionId));
      return;
    }
    captureFlip('.favorite-card');
    setRemoving(auctionId);
    window.setTimeout(() => {
      setFavorites(removeFavorite(auctionId));
      setRemoving(null);
    }, 300);
  };

  if (!viewer) return <Navigate to={ROUTES.login} replace />;

  const status = auctionsQuery.isPending
    ? 'loading'
    : auctionsQuery.isError && !auctionsQuery.data
      ? 'error'
      : items.length === 0
        ? 'empty'
        : 'ready';

  return (
    <div className="page-shell favorites-page">
      <header className="page-heading">
        <div>
          <span className="eyebrow">Saved · 我的收藏</span>
          <h1 className="section-title">收藏的拍品</h1>
          <p className="page-sub">收藏会保存在本机，下次打开仍在。</p>
        </div>
        <span className="result-count">共 {items.length} 件</span>
      </header>

      <StateView
        status={status}
        emptyText="还没有收藏的场次"
        error={auctionsQuery.error}
        onRetry={() => {
          void auctionsQuery.refetch();
        }}
      >
        <div className="favorites-grid" ref={containerRef}>
          {items.map((auction) => {
            const view = deriveAuctionView(
              {
                phase: auction.phase,
                startAt: auction.startAt,
                endAt: auction.endAt,
                currentPrice: auction.currentPrice,
                leader: null,
                result: null,
              },
              Date.now(),
              viewer,
            );
            const image = safeImageSrc(auction.imageUrl);
            const amount = auction.currentPrice ?? auction.startPrice;

            return (
              <article
                key={auction.auctionId}
                className={`favorite-card surface${removing === auction.auctionId ? ' is-removing' : ''}`}
              >
                <Link
                  className="favorite-media"
                  to={ROUTES.auction(auction.auctionId)}
                  aria-label={`查看 ${auction.title}`}
                >
                  {image ? (
                    <img src={image} alt={auction.title} loading="lazy" />
                  ) : (
                    <span className="favorite-placeholder">
                      <ImageOff size={24} aria-hidden="true" />
                    </span>
                  )}
                </Link>
                <div className="favorite-body">
                  <div className="favorite-top">
                    <PhaseBadge phase={auction.phase} live={view.showLiveDot} />
                    <Button
                      variant="ghost"
                      className="favorite-remove"
                      aria-label={`取消收藏 ${auction.title}`}
                      onClick={() => handleRemove(auction.auctionId)}
                      icon={<X size={16} aria-hidden="true" />}
                    />
                  </div>
                  <Link className="favorite-title" to={ROUTES.auction(auction.auctionId)}>
                    {auction.title}
                  </Link>
                  <p className="favorite-meta">
                    {auction.community ?? '未标注小区'} · {auction.area} ㎡ · {auction.layout}
                  </p>
                  <PriceBlock
                    label={view.priceLabel}
                    amount={amount}
                    size="sm"
                    pulseKey={view.phase}
                  />
                </div>
              </article>
            );
          })}
        </div>
      </StateView>

      {status === 'empty' ? (
        <div className="favorites-empty-action">
          <Link className="btn btn-primary" to={ROUTES.home}>
            去目录看看
          </Link>
        </div>
      ) : null}
    </div>
  );
}
