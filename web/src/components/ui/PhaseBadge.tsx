import type { Phase } from '../../api/types';

const PHASE_LABEL: Record<Phase, string> = {
  PENDING: '待审核',
  REJECTED: '已驳回',
  UPCOMING: '未开拍',
  OPEN: '竞拍中',
  CLOSING: '结算中',
  SOLD: '已成交',
  UNSOLD: '已流拍',
  WITHDRAWN: '已结束',
};

export interface PhaseBadgeProps {
  phase: Phase;
  /** 仅“竞拍中且有人出价”时为 true；状态文字始终存在。 */
  live?: boolean;
}

/** 阶段徽标只读 phase，不自行推断业务状态。 */
export function PhaseBadge({ phase, live = false }: PhaseBadgeProps) {
  return (
    <span className="phase-badge" data-phase={phase}>
      {live ? <i className="phase-live-dot" aria-hidden="true" /> : null}
      <span>{PHASE_LABEL[phase]}</span>
    </span>
  );
}
