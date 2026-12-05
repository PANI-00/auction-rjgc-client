export interface KbdProps {
  children: string;
  className?: string;
}

/** 全站统一键位标签；A 细金线 / B 浅灰底由主题 token 控制。 */
export function Kbd({ children, className = '' }: KbdProps) {
  return <kbd className={`kbd${className ? ` ${className}` : ''}`}>{children}</kbd>;
}
