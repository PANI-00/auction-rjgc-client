import { useEffect, useRef, useState } from 'react';
import { formatYuan } from '../../lib/money';
import { useReducedMotion } from '../../motion/useReducedMotion';

export interface PriceBlockProps {
  label: string;
  amount: number;
  size?: 'sm' | 'md' | 'lg';
  /** 阶段变化时触发一次价格高亮。 */
  pulseKey?: string;
}

/** 价格区只按 view.priceLabel 与金额展示，不做业务判断。 */
export function PriceBlock({ label, amount, size = 'lg', pulseKey }: PriceBlockProps) {
  const reducedMotion = useReducedMotion();
  const previousAmount = useRef(amount);
  const previousPulse = useRef(pulseKey);
  const [rollingFrom, setRollingFrom] = useState<number | null>(null);
  const [phaseFlash, setPhaseFlash] = useState(false);

  useEffect(() => {
    if (previousAmount.current === amount) return;
    const oldAmount = previousAmount.current;
    previousAmount.current = amount;

    if (reducedMotion) {
      setRollingFrom(null);
      return;
    }

    setRollingFrom(oldAmount);
    const timer = window.setTimeout(() => setRollingFrom(null), 350);
    return () => window.clearTimeout(timer);
  }, [amount, reducedMotion]);

  useEffect(() => {
    if (previousPulse.current === pulseKey) return;
    previousPulse.current = pulseKey;
    if (reducedMotion || !pulseKey) return;

    setPhaseFlash(true);
    const timer = window.setTimeout(() => setPhaseFlash(false), 400);
    return () => window.clearTimeout(timer);
  }, [pulseKey, reducedMotion]);

  return (
    <div className={`price-block price-block-${size}`}>
      <span className="price-label">{label}</span>
      <strong
        className={`price-value${rollingFrom !== null ? ' is-rolling' : ''}${phaseFlash ? ' is-flash' : ''}`}
        data-numeric
      >
        <span className="price-value-current">{formatYuan(amount)}</span>
        {rollingFrom !== null ? (
          <span className="price-value-previous" aria-hidden="true">
            {formatYuan(rollingFrom)}
          </span>
        ) : null}
      </strong>
    </div>
  );
}
