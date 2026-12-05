import type { ButtonHTMLAttributes } from 'react';

export interface ChipProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean;
}

/** 轻量可选标签/筛选 chip。 */
export function Chip({ active = false, className = '', children, type = 'button', ...rest }: ChipProps) {
  return (
    <button
      type={type}
      className={`chip${active ? ' is-active' : ''}${className ? ` ${className}` : ''}`}
      aria-pressed={active}
      {...rest}
    >
      {children}
    </button>
  );
}
