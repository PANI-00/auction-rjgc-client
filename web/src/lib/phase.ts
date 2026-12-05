import type { AuctionDetail, Phase } from '../api/types';
import type { Viewer } from './permissions';

/**
 * 场次状态机输出。页面只读这里的结果，不再自行推断“能不能出价”。
 * 对应任务书 §4 / FRONTEND_REFACTOR_BRIEF §6.1、§6.2。
 */
export type BidState = 'hidden' | 'form' | 'leading' | 'closed';
export type CountdownLabel = '距离开拍' | '距离结束' | '结算中' | null;
export type PriceLabel = '起拍价' | '当前价' | '成交价';
export type ResultKind = 'none' | 'sold' | 'unsold' | 'waiting';

/** 状态机只需要 AuctionDetail 的子集，便于测试与阶段 2 复用。 */
export type AuctionViewInput = Pick<
  AuctionDetail,
  'phase' | 'startAt' | 'endAt' | 'currentPrice' | 'leader' | 'result'
>;

/** 终态不再轮询；CLOSING 仍需轮询等待落槌结果。 */
export function isTerminalPhase(phase: Phase): boolean {
  return (
    phase === 'SOLD' ||
    phase === 'UNSOLD' ||
    phase === 'PENDING' ||
    phase === 'REJECTED' ||
    phase === 'WITHDRAWN'
  );
}

export interface AuctionView {
  phase: Phase;
  countdown: { label: CountdownLabel; targetIso: string | null };
  showPriceBlock: boolean;
  priceLabel: PriceLabel;
  /** 唯一出价开关：仅当 bidState === 'form' 时为 true。 */
  canBid: boolean;
  bidState: BidState;
  /** 仅 form 态为 true。 */
  showMinNext: boolean;
  /** 仅 OPEN 且有人出价时 true；UNSOLD 永远 false。 */
  showLiveDot: boolean;
  resultKind: ResultKind;
}

function countdownFor(
  phase: Phase,
  startAt: string,
  endAt: string,
): AuctionView['countdown'] {
  switch (phase) {
    case 'UPCOMING':
      return { label: '距离开拍', targetIso: startAt };
    case 'OPEN':
      return { label: '距离结束', targetIso: endAt };
    case 'CLOSING':
      return { label: '结算中', targetIso: null };
    default:
      return { label: null, targetIso: null };
  }
}

function priceLabelFor(phase: Phase, currentPrice: number | null): PriceLabel {
  switch (phase) {
    case 'UPCOMING':
      return '起拍价';
    case 'OPEN':
    case 'CLOSING':
      return currentPrice === null ? '起拍价' : '当前价';
    case 'SOLD':
      return '成交价';
    case 'UNSOLD':
      return '起拍价';
    default:
      return '起拍价';
  }
}

function resultKindFor(phase: Phase): ResultKind {
  switch (phase) {
    case 'CLOSING':
      return 'waiting';
    case 'SOLD':
      return 'sold';
    case 'UNSOLD':
      return 'unsold';
    default:
      return 'none';
  }
}

function bidStateFor(phase: Phase, detail: AuctionViewInput, viewer: Viewer | null): BidState {
  switch (phase) {
    case 'UPCOMING':
      return 'hidden';
    case 'OPEN':
      if (viewer?.role !== 'BIDDER') return 'hidden';
      return detail.leader?.userId === viewer.userId ? 'leading' : 'form';
    case 'CLOSING':
    case 'SOLD':
    case 'UNSOLD':
      return 'closed';
    // 公开页不应出现；原样返回 phase，不抛错（任务书 §4 规则 6）。
    case 'PENDING':
    case 'REJECTED':
    case 'WITHDRAWN':
    default:
      return 'hidden';
  }
}

/**
 * 由后端 `phase` 派生页面展示状态。
 *
 * @param detail 场次详情（或其子集）
 * @param _now 服务器校准后的毫秒时间；phase 已由后端判定，此处保留统一入参，
 *             倒计时剩余量交给 datetime.ts 计算
 * @param viewer 当前用户；null 表示未登录
 */
export function deriveAuctionView(
  detail: AuctionViewInput,
  _now: number,
  viewer: Viewer | null,
): AuctionView {
  const phase = detail.phase;
  const bidState = bidStateFor(phase, detail, viewer);
  const isOpen = phase === 'OPEN';

  return {
    phase,
    countdown: countdownFor(phase, detail.startAt, detail.endAt),
    showPriceBlock: true,
    priceLabel: priceLabelFor(phase, detail.currentPrice),
    canBid: bidState === 'form',
    bidState,
    showMinNext: bidState === 'form',
    // 直播点只属于“正在竞拍且有人出价”；流拍与终态一律关闭。
    // 用 currentPrice 判断“有人出价”，列表摘要也能复用同一规则。
    showLiveDot: isOpen && detail.currentPrice !== null,
    resultKind: resultKindFor(phase),
  };
}
