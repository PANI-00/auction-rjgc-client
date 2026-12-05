import { useEffect, useRef, useState } from 'react';
import { formatCountdown, remainingMs } from '../../lib/datetime';
import type { CountdownLabel } from '../../lib/phase';
import { useReducedMotion } from '../../motion/useReducedMotion';

export interface CountdownProps {
  label: CountdownLabel;
  targetIso: string | null;
  offsetMs: number;
  /** 归零时只触发一次；用于详情页立即 refetch。 */
  onExpire?: () => void;
  compact?: boolean;
}

/** 基于服务器时间偏移的倒计时；最后 60 秒变色，reduce-motion 时关闭脉冲。 */
export function Countdown({ label, targetIso, offsetMs, onExpire, compact = false }: CountdownProps) {
  const reducedMotion = useReducedMotion();
  const [remaining, setRemaining] = useState(() =>
    targetIso ? remainingMs(targetIso, offsetMs) : 0,
  );
  const fired = useRef(false);
  const onExpireRef = useRef(onExpire);
  onExpireRef.current = onExpire;

  useEffect(() => {
    fired.current = false;
  }, [targetIso]);

  useEffect(() => {
    if (!targetIso) {
      setRemaining(0);
      return;
    }
    const update = () => {
      const next = remainingMs(targetIso, offsetMs);
      setRemaining(next);
      if (next === 0 && !fired.current) {
        fired.current = true;
        onExpireRef.current?.();
      }
    };
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [offsetMs, targetIso]);

  if (!label) return null;

  if (!targetIso) {
    return (
      <div className={`countdown${compact ? ' is-compact' : ''}`} aria-label={label}>
        <span className="countdown-label">{label}</span>
      </div>
    );
  }

  const critical = remaining > 0 && remaining <= 60_000;

  return (
    <div
      className={`countdown${compact ? ' is-compact' : ''}${critical ? ' is-critical' : ''}${reducedMotion ? ' no-motion' : ''}`}
      aria-label={`${label} ${formatCountdown(remaining)}`}
    >
      <span className="countdown-label">{label}</span>
      <span className="countdown-value" data-numeric>
        {formatCountdown(remaining)}
      </span>
    </div>
  );
}
