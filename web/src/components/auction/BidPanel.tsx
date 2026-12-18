import { useEffect, useState, type FormEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { AuctionDetail } from '../../api/types';
import { ApiError, errorMessage } from '../../api/errors';
import { usePlaceBid, queryKeys } from '../../api/hooks';
import {
  maximumNextPrice,
  minimumNextPrice,
  quickBidOptions,
  validateBidAmount,
  type BidDetail,
  type BidValidation,
} from '../../lib/bidding';
import { formatYuan } from '../../lib/money';
import type { AuctionView } from '../../lib/phase';
import { showToast } from '../../stores/toast';
import { CheckCircle2 } from '../icons';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';

export interface BidPanelProps {
  auctionId: number;
  detail: AuctionDetail;
  view: AuctionView;
}

function validationMessage(result: Extract<BidValidation, { ok: false }>): string {
  switch (result.code) {
    case 'EMPTY':
      return '请输入出价金额';
    case 'NOT_INTEGER':
      return '出价必须为正整数元';
    case 'TOO_LOW':
      return `报价过低，最低可报 ${formatYuan(result.minNext ?? 0)}`;
    case 'INVALID_STEP':
      return '报价与起拍价的差额必须为加价步长的整数倍';
    case 'TOO_HIGH':
      return `报价过高，最高可报 ${formatYuan(result.maxNext ?? 0)}`;
    default:
      return '出价不合法';
  }
}

function BidPanelActive({ auctionId, detail, view }: BidPanelProps) {
  const queryClient = useQueryClient();
  const mutation = usePlaceBid(auctionId);
  const [amount, setAmount] = useState('');
  const [clientError, setClientError] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [serverMinNext, setServerMinNext] = useState<number | null>(null);
  const [serverMaxNext, setServerMaxNext] = useState<number | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (!success) return;
    const timer = window.setTimeout(() => setSuccess(false), 600);
    return () => window.clearTimeout(timer);
  }, [success]);

  // 服务端 409 返回的 minNextPrice / maxNextPrice 优先于详情缓存；换算回等价 detail 供纯函数复用。
  const effectiveDetail: BidDetail = {
    startPrice: detail.startPrice,
    step: detail.step,
    currentPrice:
      serverMinNext !== null ? serverMinNext - detail.step : detail.currentPrice,
    maxNextPrice: serverMaxNext ?? detail.maxNextPrice ?? null,
  };
  const minNext = serverMinNext ?? minimumNextPrice(detail);
  const maxNext = maximumNextPrice(effectiveDetail);
  const quickOptions = quickBidOptions(effectiveDetail);
  const error = clientError ?? serverError;
  const liveAmount = amount.trim() ? formatYuan(Number(amount)) : '';

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: queryKeys.auction(auctionId) });
    void queryClient.invalidateQueries({ queryKey: queryKeys.bidHistory(auctionId) });
  };

  const handleChange = (value: string) => {
    setAmount(value);
    setClientError(null);
    setServerError(null);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setServerError(null);

    const validation = validateBidAmount(amount, effectiveDetail);
    if (!validation.ok) {
      setClientError(validationMessage(validation));
      return;
    }

    setClientError(null);
    const parsed = Number(amount);

    mutation.mutate(
      { amount: parsed },
      {
        onSuccess: () => {
          setAmount('');
          setSuccess(true);
          setServerMinNext(null);
          setServerMaxNext(null);
          showToast('出价成功', 'success');
          invalidate();
        },
        onError: (mutationError) => {
          if (!(mutationError instanceof ApiError)) {
            setServerError('请求失败，请重试');
            return;
          }

          switch (mutationError.code) {
            case 'PRICE_TOO_LOW': {
              const next = mutationError.minNextPrice ?? minNext;
              setServerMinNext(next);
              if (typeof mutationError.maxNextPrice === 'number') {
                setServerMaxNext(mutationError.maxNextPrice);
              }
              setServerError(`报价过低，最低可报 ${formatYuan(next)}`);
              invalidate();
              break;
            }
            case 'PRICE_TOO_HIGH': {
              const cap = mutationError.maxNextPrice ?? maxNext;
              if (typeof cap === 'number') setServerMaxNext(cap);
              setServerError(
                cap !== null
                  ? `报价过高，最高可报 ${formatYuan(cap)}`
                  : errorMessage(mutationError)
              );
              invalidate();
              break;
            }
            case 'ALREADY_LEADING':
              setServerError('当前账号已是领先者');
              invalidate();
              break;
            case 'ENDED':
            case 'NOT_STARTED':
              showToast(errorMessage(mutationError), 'error');
              invalidate();
              break;
            case 'FORBIDDEN':
              setServerError('当前账号无权限');
              break;
            case 'INVALID_STEP':
              setServerError(errorMessage(mutationError));
              break;
            default:
              setServerError(errorMessage(mutationError));
              break;
          }
        },
      },
    );
  };

  if (!view.canBid) return null;

  return (
    <form className="bid-panel" onSubmit={handleSubmit} noValidate data-keymap-bid-zone>
      <div className="bid-panel-head">
        <span className="bid-panel-title">参与竞拍</span>
        {view.showMinNext ? (
          <span className="bid-min-next">
            {maxNext !== null
              ? `可报 ${formatYuan(minNext)} – ${formatYuan(maxNext)}`
              : `最低可报 ${formatYuan(minNext)}`}
          </span>
        ) : null}
      </div>

      <Input
        label="出价金额"
        hideLabel
        prefix="¥"
        inputMode="numeric"
        autoComplete="off"
        value={amount}
        onChange={(event) => handleChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key !== 'Escape') return;
          event.preventDefault();
          handleChange('');
          event.currentTarget.blur();
        }}
        placeholder={formatYuan(minNext).replace('¥', '')}
        error={error}
        inputClassName="bid-amount-input"
        wrapperClassName="bid-input-wrap"
        data-keymap-bid-input
      />

      <div className="quick-bids">
        {quickOptions.map((option, index) => (
          <Button
            key={option}
            variant="secondary"
            className="quick-bid"
            onClick={() => handleChange(String(option))}
            aria-label={`快捷出价 ${formatYuan(option)}`}
            kbd={String(index + 1)}
            data-keymap-quick={String(index + 1)}
          >
            {formatYuan(option)}
          </Button>
        ))}
      </div>

      <Button
        type="submit"
        block
        loading={mutation.isPending}
        aria-label="提交出价"
        kbd="Enter"
        icon={success ? <CheckCircle2 size={16} aria-hidden="true" /> : undefined}
        className={success ? 'is-success' : ''}
      >
        {success ? '出价成功' : mutation.isPending ? '提交中…' : `出价${liveAmount ? ` ${liveAmount}` : ''}`}
      </Button>
      <p className="bid-hint">出价为绝对总价；截止瞬间停止接单。</p>
    </form>
  );
}

/** canBid=false 时直接不挂载表单，避免留下可聚焦的隐藏控件。 */
export function BidPanel(props: BidPanelProps) {
  if (!props.view.canBid) return null;
  return <BidPanelActive {...props} />;
}
