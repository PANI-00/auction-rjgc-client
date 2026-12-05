/* @vitest-environment jsdom */
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { SellerListing } from '../api/types';
import { SellerListingCard } from './SellerPage';

const rejected: SellerListing = {
  listingId: 70,
  auctionId: 7,
  title: '春和苑 · 12 号楼 301 室',
  address: '春和路 18 号',
  community: '春和苑',
  area: 89.5,
  layout: '三室两厅',
  imageUrl: null,
  startPrice: 1000000,
  step: 10000,
  startAt: '2026-12-10T10:00:00+08:00',
  endAt: '2026-12-12T10:00:00+08:00',
  status: 'REJECTED',
  phase: 'REJECTED',
  rejectReason: '地址缺少单元号，请补充后重新提交。',
  currentPrice: null,
  leader: null,
  result: null,
};

afterEach(() => cleanup());

describe('SellerListingCard', () => {
  it('展示驳回原因与修改重提入口', () => {
    render(
      <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <SellerListingCard listing={rejected} />
      </MemoryRouter>,
    );

    expect(screen.getByText('地址缺少单元号，请补充后重新提交。')).toBeTruthy();
    const edit = screen.getByRole('link', { name: '修改重提' });
    expect(edit.getAttribute('href')).toBe('/seller/listings/70/edit');
  });
});
