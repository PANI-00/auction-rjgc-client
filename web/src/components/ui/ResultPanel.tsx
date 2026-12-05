import type { Result } from '../../api/types';
import { formatDateTime } from '../../lib/datetime';
import { formatYuan } from '../../lib/money';
import type { ResultKind } from '../../lib/phase';
import { useReducedMotion } from '../../motion/useReducedMotion';
import { Surface } from './Surface';

export interface ResultPanelProps {
  kind: ResultKind;
  result: Result | null;
  endAt: string;
  currentPrice: number | null;
}

/** 终态与结算中的结果横幅；不包含任何可操作控件。 */
export function ResultPanel({ kind, result, endAt, currentPrice }: ResultPanelProps) {
  const reducedMotion = useReducedMotion();

  if (kind === 'none') return null;

  if (kind === 'waiting') {
    return (
      <Surface as="section" className="result-panel result-panel-waiting" role="status">
        <span className="result-kicker">Closing</span>
        <h3>结算中</h3>
        <p>正在确认本场结果，请稍候。</p>
        <span
          className={`closing-dots${reducedMotion ? ' no-motion' : ''}`}
          aria-hidden="true"
        >
          <i />
          <i />
          <i />
        </span>
      </Surface>
    );
  }

  if (kind === 'unsold') {
    return (
      <Surface as="section" className="result-panel result-panel-unsold" role="status">
        <span className="result-kicker">Unsold</span>
        <h3>已流拍</h3>
        <p className="result-main">无人出价，本场流拍</p>
        <p className="result-meta">结束时间：{formatDateTime(endAt)}</p>
      </Surface>
    );
  }

  const finalPrice = result?.finalPrice ?? currentPrice;
  const winnerName = result?.winner?.displayName ?? '待确认';

  return (
    <Surface as="section" className="result-panel result-panel-sold" role="status">
      <span className="result-kicker">Sold</span>
      <h3>已成交</h3>
      <dl className="result-grid">
        <div>
          <dt>成交人</dt>
          <dd>{winnerName}</dd>
        </div>
        <div>
          <dt>成交价</dt>
          <dd data-numeric>{finalPrice === null ? '待确认' : formatYuan(finalPrice)}</dd>
        </div>
        <div>
          <dt>成交时间</dt>
          <dd>{formatDateTime(endAt)}</dd>
        </div>
      </dl>
    </Surface>
  );
}
