import { forwardRef, type ButtonHTMLAttributes } from 'react';

/**
 * 保留原生按钮语义与既有样式的轻量包装。
 * 用于版式组件中依赖精确 DOM 结构、不适合套用 `.btn` 外观的按钮。
 */
export const PlainButton = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement>>(
  function PlainButton({ type = 'button', ...rest }, ref) {
    return <button ref={ref} type={type} {...rest} />;
  },
);
