import { Link } from 'react-router-dom';
import { Gavel } from '../components/icons';
import { ROUTES } from '../lib/navigation';

export interface PlaceholderPageProps {
  title: string;
  description?: string;
}

/** 阶段 2a 只挂路由与守卫；卖方/审核/用户中心页面留到阶段 2b。 */
export function PlaceholderPage({ title, description }: PlaceholderPageProps) {
  return (
    <div className="page-shell placeholder-page">
      <div className="placeholder-card">
        <Gavel size={24} aria-hidden="true" />
        <span className="eyebrow">Coming in phase 2b</span>
        <h1>{title}</h1>
        <p>{description ?? '该模块将在阶段 2b 交付，当前阶段先完成应用壳、认证、目录与详情。'}</p>
        <Link className="btn btn-primary" to={ROUTES.home}>
          返回场次目录
        </Link>
      </div>
    </div>
  );
}
