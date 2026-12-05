import { formatYuan } from '../../lib/money';
import { Surface } from './Surface';

export interface LeadingNoticeProps {
  /** 其他买家的最低可报；纯文本展示，不可操作。 */
  minNext: number | null;
}

export function LeadingNotice({ minNext }: LeadingNoticeProps) {
  return (
    <Surface className="leading-notice" role="status">
      <span className="leading-kicker">Leading</span>
      <h3>你已领先</h3>
      <p>等待其他买家出价。截止前若被超过，这里会恢复出价输入。</p>
      <span className="visually-hidden">你已领先，等待其他买家出价</span>
      {minNext !== null ? (
        <span className="leading-min-next">其他买家最低可报 {formatYuan(minNext)}</span>
      ) : null}
    </Surface>
  );
}
