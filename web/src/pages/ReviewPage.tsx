import { useEffect, useMemo, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { AuctionSummary, PendingListing } from '../api/types';
import { ApiError, errorMessage } from '../api/errors';
import { endpoints } from '../api/endpoints';
import {
  queryKeys,
  usePendingReviews,
  useReview,
  useUnpublish,
} from '../api/hooks';
import { Button } from '../components/ui/Button';
import { Dialog } from '../components/ui/Dialog';
import { PhaseBadge } from '../components/ui/PhaseBadge';
import { StateView } from '../components/ui/StateView';
import { TabBar } from '../components/ui/TabBar';
import { Textarea } from '../components/ui/Textarea';
import { InlineError } from '../components/ui/InlineError';
import { ImageOff } from '../components/icons';
import { formatDateTime } from '../lib/datetime';
import { isEditableTarget } from '../lib/keymap';
import { formatYuan } from '../lib/money';
import { ROUTES } from '../lib/navigation';
import { safeImageSrc } from '../lib/safeUrl';
import { useSessionStore } from '../stores/session';
import { showToast } from '../stores/toast';
import '../styles/pages/review.css';

type ReviewTab = 'pending' | 'approved';

const TABS = [
  { key: 'pending', label: '待审核' },
  { key: 'approved', label: '已上架' },
];

export function validateRejectReason(reason: string): string | null {
  return reason.trim() === '' ? '请填写驳回原因' : null;
}

export function ReviewPage() {
  const viewer = useSessionStore((state) => state.viewer);
  const queryClient = useQueryClient();
  const pendingQuery = usePendingReviews();
  const auctionsQuery = useQuery({
    queryKey: queryKeys.auctions(),
    queryFn: () => endpoints.listAuctions(),
  });
  const review = useReview();
  const unpublish = useUnpublish();
  const [tab, setTab] = useState<ReviewTab>('pending');
  const [selectedPendingId, setSelectedPendingId] = useState<number | null>(null);
  const [selectedApprovedId, setSelectedApprovedId] = useState<number | null>(null);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectError, setRejectError] = useState<string | null>(null);
  const [unpublishOpen, setUnpublishOpen] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const pending = pendingQuery.data ?? [];
  const approved = useMemo(
    () => (auctionsQuery.data ?? []).filter((auction) => auction.status === 'APPROVED'),
    [auctionsQuery.data],
  );

  useEffect(() => {
    if (tab === 'pending') {
      if (!pending.some((item) => item.auctionId === selectedPendingId)) {
        setSelectedPendingId(pending[0]?.auctionId ?? null);
      }
    } else if (!approved.some((item) => item.auctionId === selectedApprovedId)) {
      setSelectedApprovedId(approved[0]?.auctionId ?? null);
    }
  }, [approved, pending, selectedApprovedId, selectedPendingId, tab]);

  const selectedPending =
    pending.find((item) => item.auctionId === selectedPendingId) ?? null;
  const selectedApproved =
    approved.find((item) => item.auctionId === selectedApprovedId) ?? null;
  const approvedDetailQuery = useQuery({
    queryKey: queryKeys.auction(selectedApprovedId ?? 0),
    queryFn: () => endpoints.getAuction(selectedApprovedId as number),
    enabled: tab === 'approved' && selectedApprovedId !== null,
  });
  const approvedDetail = approvedDetailQuery.data ?? null;

  const refreshQueues = () => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.pendingReviews() });
    void queryClient.invalidateQueries({ queryKey: queryKeys.auctions() });
  };

  const approve = () => {
    if (!selectedPending) return;
    setActionError(null);
    review.mutate(
      { auctionId: selectedPending.auctionId, input: { decision: 'APPROVE' } },
      {
        onSuccess: () => {
          showToast('已通过审核', 'success');
          refreshQueues();
        },
        onError: (error) => setActionError(errorMessage(error)),
      },
    );
  };

  const openReject = () => {
    if (!selectedPending) return;
    setRejectReason('');
    setRejectError(null);
    setRejectOpen(true);
  };

  const confirmReject = () => {
    if (!selectedPending) return;
    const validation = validateRejectReason(rejectReason);
    if (validation) {
      setRejectError(validation);
      return;
    }
    review.mutate(
      {
        auctionId: selectedPending.auctionId,
        input: { decision: 'REJECT', reason: rejectReason.trim() },
      },
      {
        onSuccess: () => {
          setRejectOpen(false);
          showToast('已驳回房源', 'success');
          refreshQueues();
        },
        onError: (error) => {
          if (error instanceof ApiError && error.field === 'reason') {
            setRejectError(errorMessage(error));
          } else {
            setRejectOpen(false);
            setActionError(errorMessage(error));
          }
        },
      },
    );
  };

  const openUnpublish = () => {
    if (!selectedApproved) return;
    setUnpublishOpen(true);
  };

  const confirmUnpublish = () => {
    if (!selectedApproved) return;
    unpublish.mutate(selectedApproved.auctionId, {
      onSuccess: () => {
        setUnpublishOpen(false);
        showToast('已撤销发布', 'success');
        refreshQueues();
      },
      onError: (error) => {
        setUnpublishOpen(false);
        setActionError(errorMessage(error));
      },
    });
  };

  const moveSelection = (delta: number) => {
    const list = tab === 'pending' ? pending : approved;
    if (list.length === 0) return;
    const currentId = tab === 'pending' ? selectedPendingId : selectedApprovedId;
    const index = list.findIndex((item) => item.auctionId === currentId);
    const nextIndex = Math.max(0, Math.min(list.length - 1, (index < 0 ? 0 : index) + delta));
    if (tab === 'pending') {
      setSelectedPendingId(list[nextIndex].auctionId);
    } else {
      setSelectedApprovedId(list[nextIndex].auctionId);
    }
  };

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
      if (isEditableTarget(event.target)) return;
      if (document.querySelector('[role="dialog"][aria-modal="true"]')) return;

      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        moveSelection(event.key === 'ArrowDown' ? 1 : -1);
      } else if (event.key === 'a' && tab === 'pending') {
        event.preventDefault();
        approve();
      } else if (event.key === 'r' && tab === 'pending') {
        event.preventDefault();
        openReject();
      } else if (event.key === 'u' && tab === 'approved') {
        event.preventDefault();
        openUnpublish();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  if (viewer?.role !== 'REVIEWER') {
    return <Navigate to={ROUTES.forbidden} replace />;
  }

  const activeQuery = tab === 'pending' ? pendingQuery : auctionsQuery;
  const listLoading = activeQuery.isPending;
  const listError = activeQuery.isError && !activeQuery.data;
  const listEmpty = (tab === 'pending' ? pending : approved).length === 0;

  return (
    <div className="page-shell review-page">
      <header className="page-heading">
        <div>
          <span className="eyebrow">Review · 审核台</span>
          <h1 className="section-title">房源审核</h1>
          <p className="page-sub">
            待审队列与已上架场次。↑↓ 切换，A 通过，R 驳回，U 撤销。
          </p>
        </div>
      </header>

      <div className="review-toolbar">
        <TabBar
          tabs={TABS}
          active={tab}
          onChange={(next) => setTab(next as ReviewTab)}
          ariaLabel="审核队列"
        />
        <div className="review-actions">
          {tab === 'pending' && selectedPending ? (
            <>
              <Button variant="secondary" onClick={openReject}>
                驳回
              </Button>
              <Button onClick={approve} loading={review.isPending}>
                通过
              </Button>
            </>
          ) : null}
          {tab === 'approved' && selectedApproved ? (
            <Button variant="danger" onClick={openUnpublish}>
              撤销发布
            </Button>
          ) : null}
        </div>
      </div>

      <InlineError message={actionError} />

      <div className="review-layout">
        <StateView
          status={listLoading ? 'loading' : listError ? 'error' : listEmpty ? 'empty' : 'ready'}
          emptyText={tab === 'pending' ? '暂无待审房源' : '暂无已上架场次'}
          error={activeQuery.error}
          onRetry={() => {
            void activeQuery.refetch();
          }}
        >
          <div className="review-queue surface" role="list">
            {(tab === 'pending' ? pending : approved).map((item) => {
              const selected =
                item.auctionId ===
                (tab === 'pending' ? selectedPendingId : selectedApprovedId);
              return (
                <div key={item.auctionId} role="listitem">
                  <Button
                    variant="ghost"
                    className={`review-queue-item${selected ? ' is-active' : ''}`}
                    onClick={() =>
                      tab === 'pending'
                        ? setSelectedPendingId(item.auctionId)
                        : setSelectedApprovedId(item.auctionId)
                    }
                  >
                    <span className="review-queue-title">{item.title}</span>
                    <span className="review-queue-meta">
                      {'sellerName' in item
                        ? item.sellerName
                        : item.community ?? '未标注小区'}
                    </span>
                  </Button>
                </div>
              );
            })}
          </div>
        </StateView>

        <section className="review-detail surface">
          {tab === 'pending' && selectedPending ? (
            <PendingDetail listing={selectedPending} />
          ) : null}
          {tab === 'approved' && selectedApproved ? (
            <ApprovedDetail
              summary={selectedApproved}
              detail={approvedDetail}
              loading={approvedDetailQuery.isPending}
            />
          ) : null}
          {!selectedPending && !selectedApproved ? (
            <StateView status="empty" emptyText="选择左侧场次查看资料" />
          ) : null}
        </section>
      </div>

      <Dialog
        open={rejectOpen}
        title="驳回房源"
        onClose={() => setRejectOpen(false)}
        footer={
          <>
            <Button variant="ghost" onClick={() => setRejectOpen(false)}>
              取消
            </Button>
            <Button onClick={confirmReject} loading={review.isPending}>
              确认驳回
            </Button>
          </>
        }
      >
        <Textarea
          label="驳回原因"
          value={rejectReason}
          onChange={(event) => {
            setRejectReason(event.target.value);
            setRejectError(null);
          }}
          error={rejectError}
          placeholder="请说明需要卖方修改的内容"
        />
      </Dialog>

      <Dialog
        open={unpublishOpen}
        title="撤销发布"
        danger
        onClose={() => setUnpublishOpen(false)}
        footer={
          <>
            <Button variant="ghost" onClick={() => setUnpublishOpen(false)}>
              取消
            </Button>
            <Button variant="danger" onClick={confirmUnpublish} loading={unpublish.isPending}>
              确认撤销
            </Button>
          </>
        }
      >
        <p>撤销后该场次将不再出现在目录中，确定继续吗？</p>
      </Dialog>
    </div>
  );
}

function PendingDetail({ listing }: { listing: PendingListing }) {
  const image = safeImageSrc(listing.imageUrl);
  return (
    <>
      <div className="review-detail-head">
        <div>
          <span className="eyebrow">Pending listing</span>
          <h2>{listing.title}</h2>
          <p>{listing.address}</p>
        </div>
        <PhaseBadge phase={listing.status === 'PENDING' ? 'PENDING' : 'UPCOMING'} />
      </div>
      <div className="review-media">
        {image ? (
          <img src={image} alt={listing.title} />
        ) : (
          <span>
            <ImageOff size={24} aria-hidden="true" /> 暂无图片
          </span>
        )}
      </div>
      <dl className="review-facts">
        <div>
          <dt>卖方</dt>
          <dd>{listing.sellerName}</dd>
        </div>
        <div>
          <dt>小区</dt>
          <dd>{listing.community ?? '未标注'}</dd>
        </div>
        <div>
          <dt>面积 / 户型</dt>
          <dd>
            {listing.area} ㎡ / {listing.layout}
          </dd>
        </div>
        <div>
          <dt>起拍价 / 阶梯</dt>
          <dd>
            {formatYuan(listing.startPrice)} / {formatYuan(listing.step)}
          </dd>
        </div>
        <div>
          <dt>开拍时间</dt>
          <dd>{formatDateTime(listing.startAt)}</dd>
        </div>
        <div>
          <dt>截止时间</dt>
          <dd>{formatDateTime(listing.endAt)}</dd>
        </div>
      </dl>
    </>
  );
}

function ApprovedDetail({
  summary,
  detail,
  loading,
}: {
  summary: AuctionSummary;
  detail: Awaited<ReturnType<typeof endpoints.getAuction>> | null;
  loading: boolean;
}) {
  const image = safeImageSrc(detail?.imageUrl ?? summary.imageUrl);
  return (
    <>
      <div className="review-detail-head">
        <div>
          <span className="eyebrow">Published listing</span>
          <h2>{summary.title}</h2>
          <p>{detail?.address ?? summary.community ?? '已上架场次'}</p>
        </div>
        <PhaseBadge phase={summary.phase} />
      </div>
      <div className="review-media">
        {image ? (
          <img src={image} alt={summary.title} />
        ) : (
          <span>
            <ImageOff size={24} aria-hidden="true" /> 暂无图片
          </span>
        )}
      </div>
      {loading ? (
        <p className="review-loading">正在加载场次资料…</p>
      ) : (
        <dl className="review-facts">
          <div>
            <dt>卖方</dt>
            <dd>{detail?.sellerName || '卖方信息不可用'}</dd>
          </div>
          <div>
            <dt>面积 / 户型</dt>
            <dd>
              {summary.area} ㎡ / {summary.layout}
            </dd>
          </div>
          <div>
            <dt>起拍价 / 阶梯</dt>
            <dd>
              {formatYuan(summary.startPrice)} / {formatYuan(summary.step)}
            </dd>
          </div>
          <div>
            <dt>开拍时间</dt>
            <dd>{formatDateTime(summary.startAt)}</dd>
          </div>
          <div>
            <dt>截止时间</dt>
            <dd>{formatDateTime(summary.endAt)}</dd>
          </div>
        </dl>
      )}
    </>
  );
}
