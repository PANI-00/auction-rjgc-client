import type { ElementType, HTMLAttributes, ReactNode } from 'react';

export type SurfaceTag = 'div' | 'section' | 'aside' | 'article';

export interface SurfaceProps extends HTMLAttributes<HTMLElement> {
  as?: SurfaceTag;
  children?: ReactNode;
}

/** A 金线卡 / B 阴影卡；具体层级交给 elevation.css + 主题 token。 */
export function Surface({ as = 'div', className = '', children, ...rest }: SurfaceProps) {
  const Tag = as as ElementType;
  return (
    <Tag className={`surface${className ? ` ${className}` : ''}`} {...rest}>
      {children}
    </Tag>
  );
}
