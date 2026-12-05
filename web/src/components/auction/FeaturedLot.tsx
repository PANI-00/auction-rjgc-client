import { Link } from 'react-router-dom';
import type { AuctionSummary } from '../../api/types';
import { auctionPath } from '../../lib/navigation';
import { deriveAuctionView } from '../../lib/phase';
import { safeImageSrc } from '../../lib/safeUrl';
import { useSessionStore } from '../../stores/session';
import { ImageOff } from '../icons';
import { Countdown } from '../ui/Countdown';
import { PhaseBadge } from '../ui/PhaseBadge';
import { PriceBlock } from '../ui/PriceBlock';

export interface FeaturedLotProps {
  auction: AuctionSummary;
}

/** A 拍卖行首屏：全幅 Featured Lot，文字压在渐变遮罩上。 */
export function FeaturedLot({ auction }: FeaturedLotProps) {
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
  const lotNo = String(auction.auctionId).padStart(2, '0');
  const amount = auction.currentPrice ?? auction.startPrice;

  return (
    <Link className="featured-lot" to={auctionPath(auction.auctionId)}>
      <div className="featured-lot-media">
        {imageSrc ? (
          <img src={imageSrc} alt={auction.title} />
        ) : (
          <div className="featured-lot-placeholder">
            <ImageOff size={24} aria-hidden="true" />
            <span>暂无拍品图片</span>
          </div>
        )}
      </div>
      <div className="featured-lot-scrim" aria-hidden="true" />

      <div className="featured-lot-content">
        <div className="featured-lot-top">
          <span className="featured-kicker">Featured · 本期封面拍品</span>
          <PhaseBadge phase={auction.phase} live={view.showLiveDot} />
        </div>
        <span className="featured-lot-number">LOT {lotNo}</span>
        <h2 className="featured-lot-title">{auction.title}</h2>
        <p className="featured-lot-meta">
          {auction.community ?? '未标注小区'} · {auction.area} ㎡ · {auction.layout}
        </p>
        <div className="featured-lot-bottom">
          <PriceBlock
            label={view.priceLabel}
            amount={amount}
            pulseKey={view.phase}
          />
          <Countdown
            label={view.countdown.label}
            targetIso={view.countdown.targetIso}
            offsetMs={0}
          />
        </div>
      </div>
    </Link>
  );
}
