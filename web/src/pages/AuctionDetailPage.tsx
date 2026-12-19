import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useInRouterContext, useParams } from 'react-router-dom';
import type { AuctionDetail, BidHistoryEntry } from '../api/types';
import { ApiError } from '../api/errors';
import { endpoints } from '../api/endpoints';
import { queryKeys } from '../api/hooks';
import { useAuctionEvents } from '../api/useAuctionEvents';
import { BidPanel } from '../components/auction/BidPanel';
import { Countdown } from '../components/ui/Countdown';
import { LeadingNotice } from '../components/ui/LeadingNotice';
import { PhaseBadge } from '../components/ui/PhaseBadge';
import { PriceBlock } from '../components/ui/PriceBlock';
import { ResultPanel } from '../components/ui/ResultPanel';
import { StateView } from '../components/ui/StateView';
import { Surface } from '../components/ui/Surface';
import { Button } from '../components/ui/Button';
import { ArrowLeft, Heart, ImageOff, MapPin } from '../components/icons';
import { minimumNextPrice } from '../lib/bidding';
import { computeServerOffset, formatDateTime, formatDateTimeSeconds, serverNow } from '../lib/datetime';
import { deriveAuctionView, isTerminalPhase, type AuctionView } from '../lib/phase';
import { formatYuan } from '../lib/money';
import { safeImageSrc } from '../lib/safeUrl';
import {
  addFavorite,
  isFavorite,
  recordHistory,
  removeFavorite,
} from '../lib/userData';
import { usePageVisible } from '../lib/visibility';
import { useDetailEntrance } from '../motion/useDetailEntrance';
import { useReducedMotion } from '../motion/useReducedMotion';
import { useSessionStore } from '../stores/session';
import { ErrorPage } from './ErrorPage';
import '../styles/pages/auction-detail.css';

function FavoriteButton({ auctionId }: { auctionId: number }) {
  const [favorite, setFavorite] = useState(() => isFavorite(auctionId));
  return (
    <Button
      variant="ghost"
      className="detail-favorite"
      aria-label={favorite ? '取消收藏' : '收藏场次'}
      aria-pressed={favorite}
      icon={<Heart size={16} aria-hidden="true" />}
      onClick={() => {
        if (favorite) {
          removeFavorite(auctionId);
          setFavorite(false);
        } else {
          addFavorite(auctionId);
          setFavorite(true);
        }
      }}
    >
      {favorite ? '已收藏' : '收藏'}
    </Button>
  );
}

export interface AuctionDetailViewProps {
  detail: AuctionDetail;
  view: AuctionView;
  history: BidHistoryEntry[];
  offsetMs: number;
  onExpire: () => void;
  historyLoading?: boolean;
  historyError?: unknown;
  onRetryHistory?: () => void;
}

function DetailSkeleton() {
  return (
    <div className="detail-grid" aria-hidden="true">
      <div className="detail-gallery">
        <div className="skeleton skeleton-hero" />
      </div>
      <aside className="detail-side">
        <div className="skeleton skeleton-line is-short" />
        <div className="skeleton skeleton-title" />
        <div className="skeleton skeleton-line" />
        <div className="skeleton skeleton-price" />
        <div className="skeleton skeleton-line" />
      </aside>
    </div>
  );
}

/** 详情页的纯展示层，便于对终态/领先态做无网络组件测试。 */
export function AuctionDetailView({
  detail,
  view,
  history,
  offsetMs,
  onExpire,
  historyLoading = false,
  historyError,
  onRetryHistory,
}: AuctionDetailViewProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();
  const inRouter = useInRouterContext();
  useDetailEntrance(rootRef);
  const imageSrc = safeImageSrc(detail.imageUrl);
  const amount = detail.currentPrice ?? detail.startPrice;
  const otherMinNext = detail.minNextPrice ?? minimumNextPrice(detail);
  const lotNo = String(detail.auctionId).padStart(2, '0');
  // 后端按 acceptedAt/id 升序返回历史，最新一条（最高价）在最后；按最高金额定位高亮行。
  const topBidId = history.length
    ? history.reduce((best, bid) => (bid.amount >= best.amount ? bid : best)).bidId
    : null;

  return (
    <div
      className={`page-shell detail-page${reducedMotion ? ' is-reduced-motion' : ''}`}
      ref={rootRef}
    >
      <div className="detail-breadcrumb">
        {inRouter ? (
          <Link className="detail-back" to="/">
            <ArrowLeft size={16} aria-hidden="true" />
            目录
          </Link>
        ) : (
          <a className="detail-back" href="/">
            <ArrowLeft size={16} aria-hidden="true" />
            目录
          </a>
        )}
        <span className="detail-crumb-lot">
          LOT {lotNo}
          {detail.community ? ` · ${detail.community}` : ''}
        </span>
        <div className="detail-crumb-actions">
          <PhaseBadge key={detail.phase} phase={detail.phase} live={view.showLiveDot} />
          <FavoriteButton auctionId={detail.auctionId} />
        </div>
      </div>

      <div className="detail-grid">
        <section className="detail-gallery" aria-label="房源图片">
          <div className="gallery-main" data-detail-media>
            {imageSrc ? (
              <img src={imageSrc} alt={detail.title} />
            ) : (
              <div className="gallery-placeholder">
                <ImageOff size={24} aria-hidden="true" />
                <span>暂无房源图片</span>
              </div>
            )}
            <span className="media-lot">LOT {lotNo}</span>
          </div>
          <div className="media-thumbs" role="group" aria-label="房源缩略图">
            <div className="media-thumb is-active">
              {imageSrc ? (
                <img src={imageSrc} alt={`${detail.title} 主图`} />
              ) : (
                <ImageOff size={20} aria-hidden="true" />
              )}
            </div>
          </div>

          <dl className="spec-grid">
            <div>
              <dt>建筑面积</dt>
              <dd>{detail.area} ㎡</dd>
            </div>
            <div>
              <dt>户型</dt>
              <dd>{detail.layout}</dd>
            </div>
            <div>
              <dt>起拍价</dt>
              <dd data-numeric>{formatYuan(detail.startPrice)}</dd>
            </div>
            <div>
              <dt>加价阶梯</dt>
              <dd data-numeric>{formatYuan(detail.step)}</dd>
            </div>
            {detail.sellerName ? (
              <div>
                <dt>卖方</dt>
                <dd>{detail.sellerName}</dd>
              </div>
            ) : null}
          </dl>
        </section>

        <Surface as="aside" className="detail-side">
          <div className="detail-heading" data-detail-step>
            <h1 className="detail-title">{detail.title}</h1>
            <p className="detail-address">
              <MapPin size={16} aria-hidden="true" />
              <span>
                {detail.address}
                {detail.community ? ` · ${detail.community}` : ''}
              </span>
            </p>
          </div>

          <div className="detail-price" data-detail-step>
            <PriceBlock
              label={view.priceLabel}
              amount={amount}
              pulseKey={view.phase}
            />
          </div>
          <div className="detail-count" data-detail-step>
            <Countdown
              label={view.countdown.label}
              targetIso={view.countdown.targetIso}
              offsetMs={offsetMs}
              onExpire={onExpire}
            />
            <p className="detail-times">
              开拍 {formatDateTime(detail.startAt)} · 截止 {formatDateTime(detail.endAt)}
            </p>
          </div>

          <div className="bid-zone" data-detail-step>
            <BidPanel auctionId={detail.auctionId} detail={detail} view={view} />
            {view.bidState === 'leading' ? <LeadingNotice minNext={otherMinNext} /> : null}
            <ResultPanel
              kind={view.resultKind}
              result={detail.result}
              endAt={detail.endAt}
              currentPrice={detail.currentPrice}
            />
            {view.bidState === 'hidden' && view.countdown.label === '距离开拍' ? (
              <div className="auction-notice">即将开拍，请等待倒计时结束。</div>
            ) : null}
            {view.bidState === 'hidden' && view.countdown.label === '距离结束' ? (
              <div className="auction-notice">当前账号不可出价，仅可查看竞拍信息。</div>
            ) : null}
          </div>

          <div className="detail-divider" aria-hidden="true">
            <span />
          </div>

          <section
            className="history-block"
            aria-labelledby="bid-history-title"
            data-detail-step
          >
            <div className="history-head">
              <h2 id="bid-history-title">有效出价</h2>
              <span className="history-count">{history.length} 笔</span>
            </div>

            {historyError ? (
              <StateView status="error" error={historyError} onRetry={onRetryHistory} />
            ) : historyLoading ? (
              <p className="history-loading" role="status">
                正在加载出价记录…
              </p>
            ) : history.length === 0 ? (
              <p className="history-empty">暂无有效出价</p>
            ) : (
              <ol className="history-list">
                {history.map((bid) => (
                  <li key={bid.bidId} className={`history-row${bid.bidId === topBidId ? ' is-top' : ''}`}>
                    <span className="history-dot" aria-hidden="true" />
                    <span className="history-who">
                      {bid.bidder.displayName}
                      <small>{formatDateTimeSeconds(bid.acceptedAt)}</small>
                    </span>
                    <span className="history-amount" data-numeric>
                      {formatYuan(bid.amount)}
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </Surface>
      </div>
    </div>
  );
}

export function AuctionDetailPage() {
  const { auctionId: rawId } = useParams();
  const auctionId = Number(rawId);
  const validId = Number.isSafeInteger(auctionId) && auctionId > 0;
  const viewer = useSessionStore((state) => state.viewer);
  const pageVisible = usePageVisible();
  const liveRef = useRef(false);

  const detailQuery = useQuery({
    queryKey: queryKeys.auction(auctionId),
    queryFn: () => endpoints.getAuction(auctionId),
    enabled: validId,
    refetchInterval: (query) => {
      if (!pageVisible) return false;
      const phase = query.state.data?.phase;
      if (phase && isTerminalPhase(phase)) return false;
      return liveRef.current ? 15_000 : 3_000;
    },
    refetchIntervalInBackground: false,
  });

  const detail = detailQuery.data;
  const terminal = detail ? isTerminalPhase(detail.phase) : false;
  const live = useAuctionEvents(auctionId, validId && Boolean(detail) && !terminal && !detailQuery.isError);
  useEffect(() => {
    liveRef.current = live;
  }, [live]);

  useEffect(() => {
    if (detail) recordHistory(detail.auctionId);
  }, [detail?.auctionId]);

  const historyQuery = useQuery({
    queryKey: queryKeys.bidHistory(auctionId),
    queryFn: () => endpoints.getBidHistory(auctionId),
    enabled: validId && Boolean(detail),
    refetchInterval: pageVisible && !terminal ? (live ? 15_000 : 3_000) : false,
    refetchIntervalInBackground: false,
  });

  const offsetMs = useMemo(
    () => (detail ? computeServerOffset(detail.serverTime, Date.now()) : 0),
    [detail?.serverTime],
  );

  const view = useMemo(
    () => (detail ? deriveAuctionView(detail, serverNow(offsetMs), viewer) : null),
    [detail, offsetMs, viewer],
  );

  const refetchAll = useCallback(() => {
    void detailQuery.refetch();
    void historyQuery.refetch();
  }, [detailQuery.refetch, historyQuery.refetch]);

  const handleExpire = useCallback(() => {
    // 页面隐藏时暂停轮询，避免后台标签页继续打接口。
    if (pageVisible) refetchAll();
  }, [pageVisible, refetchAll]);

  if (!validId) return <ErrorPage code={404} />;

  if (detailQuery.isPending) {
    return (
      <div className="page-shell detail-page">
        <StateView status="loading" skeleton={<DetailSkeleton />} />
      </div>
    );
  }

  if (detailQuery.isError) {
    if (detailQuery.error instanceof ApiError && detailQuery.error.status === 404) {
      return <ErrorPage code={404} />;
    }
    if (!detailQuery.data) {
      return (
        <div className="page-shell">
          <StateView
            status="error"
            error={detailQuery.error}
            onRetry={() => {
              void detailQuery.refetch();
            }}
          />
        </div>
      );
    }
  }

  if (!detail || !view) return null;

  return (
    <AuctionDetailView
      detail={detail}
      view={view}
      history={historyQuery.data ?? []}
      offsetMs={offsetMs}
      onExpire={handleExpire}
      historyLoading={historyQuery.isPending}
      historyError={historyQuery.data ? undefined : historyQuery.error}
      onRetryHistory={() => {
        void historyQuery.refetch();
      }}
    />
  );
}
