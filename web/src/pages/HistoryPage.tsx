import { useMemo, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useAuctions } from '../api/hooks';
import type { AuctionSummary } from '../api/types';
import { Button } from '../components/ui/Button';
import { Dialog } from '../components/ui/Dialog';
import { StateView } from '../components/ui/StateView';
import { ImageOff } from '../components/icons';
import { formatDateTime } from '../lib/datetime';
import { ROUTES } from '../lib/navigation';
import { safeImageSrc } from '../lib/safeUrl';
import { clearHistory, readHistory } from '../lib/userData';
import { useSessionStore } from '../stores/session';
import '../styles/pages/history.css';

export function HistoryPage() {
  const viewer = useSessionStore((state) => state.viewer);
  const auctionsQuery = useAuctions();
  const [history, setHistory] = useState(() => readHistory());
  const [confirmOpen, setConfirmOpen] = useState(false);

  const rows = useMemo(() => {
    const byId = new Map(
      (auctionsQuery.data ?? []).map((auction) => [auction.auctionId, auction]),
    );
    return history.map((record) => ({
      record,
      auction: byId.get(record.auctionId) ?? null,
    }));
  }, [auctionsQuery.data, history]);

  if (!viewer) return <Navigate to={ROUTES.login} replace />;

  const status = auctionsQuery.isPending
    ? 'loading'
    : auctionsQuery.isError && !auctionsQuery.data
      ? 'error'
      : rows.length === 0
        ? 'empty'
        : 'ready';

  const handleClear = () => {
    clearHistory();
    setHistory([]);
    setConfirmOpen(false);
  };

  return (
    <div className="page-shell history-page">
      <header className="page-heading">
        <div>
          <span className="eyebrow">History · 浏览足迹</span>
          <h1 className="section-title">最近浏览</h1>
          <p className="page-sub">按最后访问时间倒序，最多保留 200 条。</p>
        </div>
        {rows.length > 0 ? (
          <Button variant="ghost" onClick={() => setConfirmOpen(true)}>
            清除足迹
          </Button>
        ) : null}
      </header>

      <StateView
        status={status}
        emptyText="还没有浏览记录"
        error={auctionsQuery.error}
        onRetry={() => {
          void auctionsQuery.refetch();
        }}
      >
        <div className="history-list">
          {rows.map(({ record, auction }) => (
            <HistoryRow key={record.auctionId} record={record} auction={auction} />
          ))}
        </div>
      </StateView>

      <Dialog
        open={confirmOpen}
        title="清除全部足迹？"
        onClose={() => setConfirmOpen(false)}
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmOpen(false)}>
              取消
            </Button>
            <Button variant="danger" onClick={handleClear}>
              清除
            </Button>
          </>
        }
      >
        <p>清除后不可恢复，但收藏不会受影响。</p>
      </Dialog>
    </div>
  );
}

function HistoryRow({
  record,
  auction,
}: {
  record: { auctionId: number; viewedAt: number };
  auction: AuctionSummary | null;
}) {
  const image = safeImageSrc(auction?.imageUrl);
  return (
    <Link className="history-row surface" to={ROUTES.auction(record.auctionId)}>
      <span className="history-thumb">
        {image ? (
          <img src={image} alt={auction?.title ?? ''} loading="lazy" />
        ) : (
          <ImageOff size={24} aria-hidden="true" />
        )}
      </span>
      <span className="history-copy">
        <strong>{auction?.title ?? `场次 #${record.auctionId}`}</strong>
        <small>
          {auction?.community ?? '场次信息不可用'} · 最后访问{' '}
          {formatDateTime(new Date(record.viewedAt).toISOString())}
        </small>
      </span>
      <span className="history-arrow">查看</span>
    </Link>
  );
}
