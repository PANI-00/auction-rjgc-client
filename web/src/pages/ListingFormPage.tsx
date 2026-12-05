import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import type { AuctionSummary, ListingInput } from '../api/types';
import { ApiError, errorMessage } from '../api/errors';
import {
  queryKeys,
  useResubmitListing,
  useSellerListings,
  useSubmitListing,
} from '../api/hooks';
import { AuctionCard } from '../components/auction/AuctionCard';
import { ImageUploader, type UploadedImage } from '../components/ui/ImageUploader';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { InlineError } from '../components/ui/InlineError';
import { StateView } from '../components/ui/StateView';
import { Surface } from '../components/ui/Surface';
import {
  fromBeijingLocalInput,
  toBeijingLocalInput,
} from '../lib/listingForm';
import { readExtraImages, saveExtraImages } from '../lib/localImages';
import { ROUTES } from '../lib/navigation';
import { validateListing, type FieldErrors } from '../lib/validation';
import { useSessionStore } from '../stores/session';
import { showToast } from '../stores/toast';
import '../styles/pages/listing-form.css';

interface FormState {
  title: string;
  community: string;
  address: string;
  layout: string;
  area: string;
  startPrice: string;
  step: string;
  startAt: string;
  endAt: string;
}

const EMPTY_FORM: FormState = {
  title: '',
  community: '',
  address: '',
  layout: '',
  area: '',
  startPrice: '',
  step: '',
  startAt: '',
  endAt: '',
};

function imageItems(urls: string[]): UploadedImage[] {
  return urls.map((url, index) => ({
    id: `existing-${index}`,
    preview: url,
    url,
    status: 'done',
  }));
}

export function ListingFormPage() {
  const { id } = useParams();
  const listingId = id ? Number(id) : null;
  const isEdit = listingId !== null && Number.isSafeInteger(listingId) && listingId > 0;
  const viewer = useSessionStore((state) => state.viewer);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const listingsQuery = useSellerListings();
  const submit = useSubmitListing();
  const resubmit = useResubmitListing();
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [images, setImages] = useState<UploadedImage[]>([]);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [initialized, setInitialized] = useState(!isEdit);

  const listing = useMemo(
    () =>
      isEdit
        ? listingsQuery.data?.find((item) => item.listingId === listingId) ?? null
        : null,
    [isEdit, listingId, listingsQuery.data],
  );
  const invalidEditId = id !== undefined && !isEdit;

  useEffect(() => {
    if (!isEdit || !listing || initialized) return;
    setForm({
      title: listing.title,
      community: listing.community ?? '',
      address: listing.address,
      layout: listing.layout,
      area: String(listing.area),
      startPrice: String(listing.startPrice),
      step: String(listing.step),
      startAt: toBeijingLocalInput(listing.startAt),
      endAt: toBeijingLocalInput(listing.endAt),
    });
    const extras = readExtraImages(listing.listingId);
    const urls = [listing.imageUrl, ...extras].filter(
      (url): url is string => typeof url === 'string' && url !== '',
    );
    setImages(imageItems(urls));
    setInitialized(true);
  }, [initialized, isEdit, listing]);

  if (viewer?.role !== 'SELLER') {
    return <Navigate to={ROUTES.forbidden} replace />;
  }

  if (invalidEditId) {
    return (
      <div className="page-shell">
        <StateView status="empty" emptyText="房源不存在或已被删除" />
      </div>
    );
  }

  if (isEdit && listingsQuery.isPending) {
    return (
      <div className="page-shell">
        <StateView status="loading" />
      </div>
    );
  }

  if (isEdit && listingsQuery.isError && !listingsQuery.data) {
    return (
      <div className="page-shell">
        <StateView
          status="error"
          error={listingsQuery.error}
          onRetry={() => {
            void listingsQuery.refetch();
          }}
        />
      </div>
    );
  }

  if (isEdit && !listing) {
    return (
      <div className="page-shell">
        <StateView status="empty" emptyText="房源不存在或已被删除" />
        <div className="listing-form-back">
          <Link className="btn btn-ghost" to={ROUTES.seller}>
            返回卖方中心
          </Link>
        </div>
      </div>
    );
  }

  const setField = (field: keyof FormState, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  };

  const previewAuction: AuctionSummary = {
    auctionId: listing?.auctionId ?? 0,
    listingId: listing?.listingId ?? 0,
    title: form.title || '房源标题预览',
    community: form.community || null,
    area: Number(form.area) || 0,
    layout: form.layout || '户型',
    imageUrl: images[0]?.status === 'done' ? images[0].url : null,
    startAt: fromBeijingLocalInput(form.startAt),
    endAt: fromBeijingLocalInput(form.endAt),
    status: 'PENDING',
    phase: 'PENDING',
    startPrice: Number(form.startPrice) || 0,
    step: Number(form.step) || 0,
    currentPrice: null,
  };

  const pending = submit.isPending || resubmit.isPending;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    if (images.some((image) => image.status === 'uploading')) {
      setErrors({ images: '请等待图片上传完成' });
      return;
    }
    if (images.some((image) => image.status === 'error')) {
      setErrors({ images: '有图片上传失败，请重试或删除' });
      return;
    }

    const uploadedUrls = images
      .filter((image) => image.status === 'done' && image.url)
      .map((image) => image.url as string);
    const validation = validateListing({
      title: form.title,
      community: form.community,
      address: form.address,
      area: form.area,
      layout: form.layout,
      startPrice: form.startPrice,
      step: form.step,
      startAt: form.startAt,
      endAt: form.endAt,
      images: uploadedUrls,
    });
    if (!validation.ok) {
      setErrors(validation.errors);
      return;
    }

    setErrors({});
    const input: ListingInput = {
      title: form.title.trim(),
      community: form.community.trim() || null,
      address: form.address.trim(),
      area: Number(form.area),
      layout: form.layout.trim(),
      imageUrl: uploadedUrls[0] ?? null,
      startPrice: Number(form.startPrice),
      step: Number(form.step),
      startAt: fromBeijingLocalInput(form.startAt),
      endAt: fromBeijingLocalInput(form.endAt),
    };

    const onError = (mutationError: unknown) => {
      if (mutationError instanceof ApiError && mutationError.field) {
        const field = mutationError.field === 'imageUrl' ? 'images' : mutationError.field;
        setErrors({ [field]: errorMessage(mutationError) });
      } else {
        setFormError(errorMessage(mutationError));
      }
    };

    if (isEdit && listingId !== null) {
      resubmit.mutate(
        { listingId, input },
        {
          onSuccess: (result) => {
            saveExtraImages(
              result.listingId,
              images.slice(1).map((image) => image.url).filter((url): url is string => Boolean(url)),
            );
            void queryClient.invalidateQueries({ queryKey: queryKeys.sellerListings() });
            showToast('已重新提交，等待审核', 'success');
            navigate(ROUTES.seller);
          },
          onError,
        },
      );
      return;
    }

    submit.mutate(input, {
      onSuccess: (result) => {
        saveExtraImages(
          result.listingId,
          images.slice(1).map((image) => image.url).filter((url): url is string => Boolean(url)),
        );
        void queryClient.invalidateQueries({ queryKey: queryKeys.sellerListings() });
        showToast('房源已提交，等待审核', 'success');
        navigate(ROUTES.seller);
      },
      onError,
    });
  };

  return (
    <div className="page-shell listing-form-page">
      <header className="page-heading">
        <div>
          <span className="eyebrow">Consign · {isEdit ? 'Resubmit' : 'New listing'}</span>
          <h1 className="section-title">{isEdit ? '修改并重新送审' : '提交一套房源'}</h1>
          <p className="page-sub">开拍时间须晚于当前时间；审核通过后参数不可修改。</p>
        </div>
      </header>

      {isEdit && listing?.rejectReason ? (
        <Surface className="listing-reject">
          <strong>驳回原因</strong>
          <p>{listing.rejectReason}</p>
        </Surface>
      ) : null}

      <div className="listing-layout">
        <form className="listing-form surface" onSubmit={handleSubmit} noValidate>
          <div className="listing-form-grid">
            <Input
              label="房源标题"
              value={form.title}
              onChange={(event) => setField('title', event.target.value)}
              error={errors.title ?? null}
              wrapperClassName="is-full"
              placeholder="例如：春和苑 · 12 号楼 301 室"
            />
            <Input
              label="小区"
              value={form.community}
              onChange={(event) => setField('community', event.target.value)}
              error={errors.community ?? null}
              placeholder="选填"
            />
            <Input
              label="户型"
              value={form.layout}
              onChange={(event) => setField('layout', event.target.value)}
              error={errors.layout ?? null}
              placeholder="例如：三室两厅"
            />
            <Input
              label="详细地址"
              value={form.address}
              onChange={(event) => setField('address', event.target.value)}
              error={errors.address ?? null}
              wrapperClassName="is-full"
              placeholder="街道、楼栋、单元、房号"
            />
            <Input
              label="建筑面积（㎡）"
              type="number"
              min="0"
              step="0.01"
              inputMode="decimal"
              value={form.area}
              onChange={(event) => setField('area', event.target.value)}
              error={errors.area ?? null}
            />
            <Input
              label="起拍价（元）"
              type="number"
              min="1"
              step="1"
              inputMode="numeric"
              value={form.startPrice}
              onChange={(event) => setField('startPrice', event.target.value)}
              error={errors.startPrice ?? null}
            />
            <Input
              label="加价阶梯（元）"
              type="number"
              min="1"
              step="1"
              inputMode="numeric"
              value={form.step}
              onChange={(event) => setField('step', event.target.value)}
              error={errors.step ?? null}
            />
            <Input
              label="开拍时间（北京时间 UTC+8）"
              type="datetime-local"
              value={form.startAt}
              onChange={(event) => setField('startAt', event.target.value)}
              error={errors.startAt ?? null}
            />
            <Input
              label="截止时间（北京时间 UTC+8）"
              type="datetime-local"
              value={form.endAt}
              onChange={(event) => setField('endAt', event.target.value)}
              error={errors.endAt ?? null}
            />
          </div>

          <div className="listing-upload">
            <span className="listing-label">房源图片</span>
            <ImageUploader images={images} onChange={setImages} />
            <InlineError message={errors.images ?? null} />
          </div>

          <InlineError message={formError} />

          <div className="listing-form-actions">
            <Link className="btn btn-ghost" to={ROUTES.seller}>
              取消
            </Link>
            <Button type="submit" loading={pending}>
              {isEdit ? '重新提交' : '提交审核'}
            </Button>
          </div>
        </form>

        <aside className="listing-preview">
          <div className="listing-preview-head">
            <span className="eyebrow">Live preview</span>
            <span>实时预览</span>
          </div>
          <AuctionCard auction={previewAuction} preview />
          <p className="listing-preview-note">
            这是审核前的卡片预览；审核通过后会出现在目录页。
          </p>
        </aside>
      </div>
    </div>
  );
}
