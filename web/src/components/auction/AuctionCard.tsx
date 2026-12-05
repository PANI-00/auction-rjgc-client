import { Link } from 'react-router-dom';
import type { AuctionSummary } from '../../api/types';
import { deriveAuctionView } from '../../lib/phase';
import { auctionPath } from '../../lib/navigation';
import { safeImageSrc } from '../../lib/safeUrl';
import { useSessionStore } from '../../stores/session';
import { ImageOff } from '../icons';
import { Countdown } from '../ui/Countdown';
import { PhaseBadge } from '../ui/PhaseBadge';
import { PriceBlock } from '../ui/PriceBlock';

export interface AuctionCardProps {
  auction: AuctionSummary;
  /** 发布页实时预览：不生成链接，不参与键盘卡片焦点。 */
  preview?: boolean;
}

/** 目录卡片：封面、标题、价格、阶段、倒计时；A/B 共用，只换 token。 */
export function AuctionCard({ auction, preview = false }: AuctionCardProps) {
  const viewer = useSessionStore((state) => state.viewer);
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
  const imageSrc = safeImageSrc(auction.imageUrl);
  const amount = auction.currentPrice ?? auction.startPrice;
  const lotNo = String(auction.auctionId).padStart(2, '0');

  const content = (
    <>
      <div className="card-media">
        {imageSrc ? (
          <img src={imageSrc} alt={auction.title} loading="lazy" />
        ) : (
          <div className="card-placeholder" aria-label="暂无房源图片">
            <ImageOff size={24} aria-hidden="true" />
            <span>暂无图片</span>
          </div>
        )}
        <div className="card-overlay">
          <span className="card-lot">LOT {lotNo}</span>
          <PhaseBadge phase={auction.phase} live={view.showLiveDot} />
        </div>
      </div>

      <div className="card-body">
        <div className="card-meta">
          <span>{auction.community ?? '未标注小区'}</span>
          <i aria-hidden="true">·</i>
          <span>{auction.area} ㎡</span>
          <i aria-hidden="true">·</i>
          <span>{auction.layout}</span>
        </div>
        <h3 className="card-title">{auction.title}</h3>
        <div className="card-foot">
          <PriceBlock
            label={view.priceLabel}
            amount={amount}
            size="sm"
            pulseKey={auction.phase}
          />
          <Countdown
            label={view.countdown.label}
            targetIso={view.countdown.targetIso}
            offsetMs={0}
            compact
          />
        </div>
      </div>
    </>
  );

  if (preview) {
    return <div className="auction-card is-preview">{content}</div>;
  }

  return (
    <Link
      className="auction-card"
      to={auctionPath(auction.auctionId)}
      data-stagger-item
      data-keymap-card
    >
      {content}
    </Link>
  );
}
