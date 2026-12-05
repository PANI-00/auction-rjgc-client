import { Link, Navigate } from 'react-router-dom';
import type { Role } from '../api/types';
import { ArrowRight, Gavel, Heart, History, ShieldCheck, Wallet } from '../components/icons';
import { ROUTES } from '../lib/navigation';
import { useSessionStore } from '../stores/session';
import '../styles/pages/me.css';

interface MeCard {
  to: string;
  title: string;
  description: string;
  icon: typeof Heart;
}

function cardsForRole(role: Role): MeCard[] {
  if (role === 'BIDDER') {
    return [
      {
        to: ROUTES.favorites,
        title: '我的收藏',
        description: '关注中的拍品与实时报价',
        icon: Heart,
      },
      {
        to: ROUTES.history,
        title: '浏览足迹',
        description: '最近看过的场次',
        icon: History,
      },
      {
        to: ROUTES.trades,
        title: '我的交易',
        description: '我买到的场次与成交结果',
        icon: Wallet,
      },
    ];
  }
  if (role === 'SELLER') {
    return [
      {
        to: `${ROUTES.trades}?tab=sold`,
        title: '我的交易',
        description: '我卖出的与我发布的房源',
        icon: Wallet,
      },
      {
        to: ROUTES.seller,
        title: '卖方中心',
        description: '委托房源、发布与重提',
        icon: Gavel,
      },
    ];
  }
  return [
    {
      to: ROUTES.review,
      title: '审核台',
      description: '待审队列与已上架场次',
      icon: ShieldCheck,
    },
  ];
}

export function MePage() {
  const viewer = useSessionStore((state) => state.viewer);

  if (!viewer) return <Navigate to={ROUTES.login} replace />;

  return (
    <div className="page-shell me-page">
      <header className="page-heading">
        <div>
          <span className="eyebrow">Account · 用户中心</span>
          <h1 className="section-title">{viewer.username}</h1>
          <p className="page-sub">
            {viewer.role === 'BIDDER'
              ? '竞买人账号'
              : viewer.role === 'SELLER'
                ? '卖方账号'
                : '审核员账号'}
          </p>
        </div>
      </header>

      <div className="me-grid">
        {cardsForRole(viewer.role).map((card) => {
          const Icon = card.icon;
          return (
            <Link key={card.title} className="me-card surface" to={card.to}>
              <span className="me-card-icon">
                <Icon size={24} aria-hidden="true" />
              </span>
              <div className="me-card-copy">
                <h2>{card.title}</h2>
                <p>{card.description}</p>
              </div>
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          );
        })}
      </div>
    </div>
  );
}
