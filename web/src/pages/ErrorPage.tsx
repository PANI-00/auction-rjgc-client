import { Link } from 'react-router-dom';
import { AlertCircle, House, ShieldCheck } from '../components/icons';
import { ROUTES } from '../lib/navigation';

export interface ErrorPageProps {
  code: 403 | 404;
}

export function ErrorPage({ code }: ErrorPageProps) {
  const forbidden = code === 403;
  const Icon = forbidden ? ShieldCheck : AlertCircle;

  return (
    <div className="page-shell error-page">
      <div className="error-card">
        <Icon size={24} aria-hidden="true" />
        <span className="error-code">{code}</span>
        <h1>{forbidden ? '当前账号没有访问此页面的权限' : '这个场次不存在或已下架'}</h1>
        <p>
          {forbidden
            ? '当前角色无法访问该页面，请切换账号或返回场次目录。'
            : '请检查链接是否正确，或返回目录浏览其他场次。'}
        </p>
        <div className="error-actions">
          <Link className="btn btn-primary" to={ROUTES.home}>
            <House size={16} aria-hidden="true" />
            返回场次目录
          </Link>
        </div>
      </div>
    </div>
  );
}
