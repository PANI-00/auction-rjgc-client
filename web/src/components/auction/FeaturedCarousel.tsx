import { useEffect, useRef, type KeyboardEvent } from 'react';
import { Link } from 'react-router-dom';
import type { AuctionSummary } from '../../api/types';
import { auctionPath } from '../../lib/navigation';
import { deriveAuctionView } from '../../lib/phase';
import { safeImageSrc } from '../../lib/safeUrl';
import { useFeaturedCarousel } from '../../motion/useFeaturedCarousel';
import { useSessionStore } from '../../stores/session';
import { ImageOff } from '../icons';
import { Countdown } from '../ui/Countdown';
import { PhaseBadge } from '../ui/PhaseBadge';
import { PlainButton } from '../ui/PlainButton';
import { PriceBlock } from '../ui/PriceBlock';

export interface FeaturedCarouselProps {
  items: AuctionSummary[];
}

/** B 市集首屏：横向摄影轮播，6 秒自动切换，悬停暂停，← → 切换。 */
export function FeaturedCarousel({ items }: FeaturedCarouselProps) {
  const viewer = useSessionStore((state) => state.viewer);
  const trackRef = useRef<HTMLDivElement>(null);
  const {
    activeIndex,
    setActiveIndex,
    next,
    previous,
    setPaused,
    reducedMotion,
  } = useFeaturedCarousel(items.length);

  useEffect(() => {
    const track = trackRef.current;
    const slide = track?.children[activeIndex] as HTMLElement | undefined;
    if (!track || !slide || typeof track.scrollTo !== 'function') return;
    track.scrollTo({
      left: slide.offsetLeft - track.offsetLeft,
      behavior: reducedMotion ? 'auto' : 'smooth',
    });
  }, [activeIndex, reducedMotion]);

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      next();
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      previous();
    }
  };

  if (items.length === 0) return null;

  return (
    <section
      className="feature-carousel"
      aria-roledescription="carousel"
      aria-label="精选拍品轮播"
      tabIndex={0}
      data-testid="featured-carousel"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onKeyDown={handleKeyDown}
    >
      <div className="feature-carousel-head">
        <span className="eyebrow">Featured · 本期精选</span>
        <span className="feature-carousel-count" aria-live="polite">
          {activeIndex + 1} / {items.length}
        </span>
      </div>

      <div className="feature-carousel-track" ref={trackRef}>
        {items.map((auction, index) => {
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
            <Link
              key={auction.auctionId}
              className={`feature-slide${index === activeIndex ? ' is-active' : ''}`}
              to={auctionPath(auction.auctionId)}
              data-active={index === activeIndex}
              aria-current={index === activeIndex ? 'true' : undefined}
            >
              <div className="feature-slide-media">
                {imageSrc ? (
                  <img src={imageSrc} alt={auction.title} loading="lazy" />
                ) : (
                  <div className="feature-slide-placeholder">
                    <ImageOff size={24} aria-hidden="true" />
                    <span>暂无图片</span>
                  </div>
                )}
              </div>
              <div className="feature-slide-scrim" aria-hidden="true" />
              <div className="feature-slide-content">
                <div className="feature-slide-top">
                  <span className="feature-slide-lot">LOT {lotNo}</span>
                  <PhaseBadge phase={auction.phase} live={view.showLiveDot} />
                </div>
                <h2>{auction.title}</h2>
                <p>
                  {auction.community ?? '未标注小区'} · {auction.area} ㎡ · {auction.layout}
                </p>
                <div className="feature-slide-bottom">
                  <PriceBlock
                    label={view.priceLabel}
                    amount={amount}
                    size="sm"
                    pulseKey={view.phase}
                  />
                  <Countdown
                    label={view.countdown.label}
                    targetIso={view.countdown.targetIso}
                    offsetMs={0}
                    compact
                  />
                </div>
              </div>
            </Link>
          );
        })}
      </div>

      <div className="feature-carousel-dots" role="group" aria-label="选择精选拍品">
        {items.map((auction, index) => (
          <PlainButton
            key={auction.auctionId}
            type="button"
            aria-pressed={index === activeIndex}
            aria-label={`第 ${index + 1} 张：${auction.title}`}
            className={index === activeIndex ? 'is-active' : ''}
            onClick={() => setActiveIndex(index)}
          />
        ))}
      </div>
    </section>
  );
}
