import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { endpoints } from '../api/endpoints';
import { queryKeys } from '../api/hooks';
import type { AuctionSummary, Phase } from '../api/types';
import { AuctionCard } from '../components/auction/AuctionCard';
import { FeaturedCarousel } from '../components/auction/FeaturedCarousel';
import { FeaturedLot } from '../components/auction/FeaturedLot';
import { Button } from '../components/ui/Button';
import { Kbd } from '../components/ui/Kbd';
import { Select } from '../components/ui/Select';
import { StateView } from '../components/ui/StateView';
import { Search } from '../components/icons';
import { parseIsoToMs } from '../lib/datetime';
import { useEnterStagger } from '../motion/useEnterStagger';
import { usePageVisible } from '../lib/visibility';

type PhaseFilter = Phase | 'ALL';
type SortKey = 'startAtDesc' | 'startAtAsc' | 'priceAsc' | 'priceDesc';
type AreaKey = 'any' | '0-60' | '60-100' | '100-150' | '150-9999';

const LAYOUT_OPTIONS = ['全部户型', '一室', '两室', '三室', '四室'] as const;

const AREA_OPTIONS: Record<AreaKey, { label: string; min?: string; max?: string }> = {
  any: { label: '任意面积' },
  '0-60': { label: '60 ㎡以下', max: '60' },
  '60-100': { label: '60–100 ㎡', min: '60', max: '100' },
  '100-150': { label: '100–150 ㎡', min: '100', max: '150' },
  '150-9999': { label: '150 ㎡以上', min: '150' },
};

const PHASE_OPTIONS: ReadonlyArray<{ value: PhaseFilter; label: string }> = [
  { value: 'ALL', label: '全部状态' },
  { value: 'UPCOMING', label: '未开拍' },
  { value: 'OPEN', label: '竞拍中' },
  { value: 'CLOSING', label: '结算中' },
  { value: 'SOLD', label: '已成交' },
  { value: 'UNSOLD', label: '已流拍' },
];

const SORT_OPTIONS: ReadonlyArray<{ value: SortKey; label: string }> = [
  { value: 'startAtDesc', label: '开拍时间（新→旧）' },
  { value: 'startAtAsc', label: '开拍时间（旧→新）' },
  { value: 'priceAsc', label: '价格（低→高）' },
  { value: 'priceDesc', label: '价格（高→低）' },
];

const LAYOUT_SELECT_OPTIONS = LAYOUT_OPTIONS.map((label, index) => ({
  value: index === 0 ? '' : label,
  label,
}));

const AREA_SELECT_OPTIONS = (Object.keys(AREA_OPTIONS) as AreaKey[]).map((key) => ({
  value: key,
  label: AREA_OPTIONS[key].label,
}));

const PHASE_SELECT_OPTIONS = PHASE_OPTIONS.map((option) => ({
  value: option.value,
  label: option.label,
}));

const SORT_SELECT_OPTIONS = SORT_OPTIONS.map((option) => ({
  value: option.value,
  label: option.label,
}));

function currentValue(auction: AuctionSummary): number {
  return auction.currentPrice ?? auction.startPrice;
}

function compareAuctions(a: AuctionSummary, b: AuctionSummary, sort: SortKey): number {
  switch (sort) {
    case 'startAtDesc':
      return (parseIsoToMs(b.startAt) ?? 0) - (parseIsoToMs(a.startAt) ?? 0);
    case 'startAtAsc':
      return (parseIsoToMs(a.startAt) ?? 0) - (parseIsoToMs(b.startAt) ?? 0);
    case 'priceAsc':
      return currentValue(a) - currentValue(b);
    case 'priceDesc':
      return currentValue(b) - currentValue(a);
    default:
      return 0;
  }
}

function CatalogSkeleton() {
  return (
    <div className="auction-grid" aria-hidden="true">
      {Array.from({ length: 6 }, (_, index) => (
        <div key={index} className="auction-card skeleton-card">
          <div className="skeleton skeleton-media" />
          <div className="card-body">
            <div className="skeleton skeleton-line is-short" />
            <div className="skeleton skeleton-line" />
            <div className="skeleton skeleton-line is-price" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function CatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const pageVisible = usePageVisible();
  const initialKeyword = searchParams.get('q') ?? '';
  const [keyword, setKeyword] = useState(initialKeyword);
  const [appliedKeyword, setAppliedKeyword] = useState(initialKeyword);
  const [layout, setLayout] = useState('');
  const [area, setArea] = useState<AreaKey>('any');
  const [phase, setPhase] = useState<PhaseFilter>('ALL');
  const [sort, setSort] = useState<SortKey>('startAtDesc');
  const gridRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const next = searchParams.get('q') ?? '';
    setKeyword(next);
    setAppliedKeyword(next);
  }, [searchParams]);

  const areaRange = AREA_OPTIONS[area];
  const filters = useMemo(
    () => ({
      keyword: appliedKeyword || undefined,
      layout: layout || undefined,
      minArea: areaRange.min,
      maxArea: areaRange.max,
    }),
    [appliedKeyword, layout, areaRange],
  );

  const auctionsQuery = useQuery({
    queryKey: queryKeys.auctions(filters),
    queryFn: () => endpoints.listAuctions(filters),
    refetchInterval: pageVisible ? 15_000 : false,
    refetchIntervalInBackground: false,
  });

  const items = useMemo(() => {
    const source = auctionsQuery.data ?? [];
    const byPhase = phase === 'ALL' ? source : source.filter((item) => item.phase === phase);
    return [...byPhase].sort((a, b) => compareAuctions(a, b, sort));
  }, [auctionsQuery.data, phase, sort]);

  const featuredItems = useMemo(
    () =>
      [...items]
        .sort((a, b) => currentValue(b) - currentValue(a))
        .slice(0, 3),
    [items],
  );

  useEnterStagger(gridRef, [items.length, sort, phase, appliedKeyword, layout, area]);

  const submitSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const next = keyword.trim();
    setAppliedKeyword(next);
    setSearchParams(next ? { q: next } : {});
  };

  const resetFilters = () => {
    setKeyword('');
    setAppliedKeyword('');
    setLayout('');
    setArea('any');
    setPhase('ALL');
    setSort('startAtDesc');
    setSearchParams({});
  };

  const status = auctionsQuery.isPending
    ? 'loading'
    : auctionsQuery.isError && !auctionsQuery.data
      ? 'error'
      : items.length === 0
        ? 'empty'
        : 'ready';

  return (
    <div className="page-shell catalog-page">
      {featuredItems.length > 0 ? (
        <>
          <div className="featured-lot-shell">
            <FeaturedLot auction={featuredItems[0]} />
          </div>
          <div className="featured-carousel-shell">
            <FeaturedCarousel items={featuredItems} />
          </div>
        </>
      ) : null}

      <div className="catalog-section-head">
        <div>
          <span className="eyebrow">Catalogue · 专场目录</span>
          <h1 className="section-title">本期拍品</h1>
        </div>
        <span className="result-count">
          共 {status === 'ready' ? items.length : '…'} 件
        </span>
      </div>

      <form className="catalog-toolbar" onSubmit={submitSearch} role="search">
        <div className="catalog-search">
          <Search size={20} aria-hidden="true" />
          <input
            type="search"
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
            placeholder="搜索标题、小区或地址"
            aria-label="搜索标题、小区或地址"
            data-keymap-search
          />
          <Kbd className="search-kbd">/</Kbd>
        </div>

        <Select
          className="filter-field"
          label="户型"
          value={layout}
          options={LAYOUT_SELECT_OPTIONS}
          onChange={setLayout}
        />
        <Select
          className="filter-field"
          label="面积"
          value={area}
          options={AREA_SELECT_OPTIONS}
          onChange={(next) => setArea(next as AreaKey)}
        />
        <Select
          className="filter-field"
          label="状态"
          value={phase}
          options={PHASE_SELECT_OPTIONS}
          onChange={(next) => setPhase(next as PhaseFilter)}
        />
        <Select
          className="filter-field"
          label="排序"
          value={sort}
          options={SORT_SELECT_OPTIONS}
          onChange={(next) => setSort(next as SortKey)}
        />

        <div className="catalog-actions">
          <Button type="submit" variant="primary">
            搜索
          </Button>
          <Button type="button" variant="ghost" onClick={resetFilters}>
            重置
          </Button>
        </div>
      </form>

      <StateView
        status={status}
        emptyText="暂无符合条件的场次"
        error={auctionsQuery.error}
        onRetry={() => {
          void auctionsQuery.refetch();
        }}
        skeleton={<CatalogSkeleton />}
      >
        <div className="auction-grid" ref={gridRef}>
          {items.map((auction) => (
            <AuctionCard key={auction.auctionId} auction={auction} />
          ))}
        </div>
      </StateView>
    </div>
  );
}
