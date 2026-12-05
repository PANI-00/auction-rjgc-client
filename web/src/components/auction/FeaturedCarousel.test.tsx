/* @vitest-environment jsdom */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { AuctionSummary } from '../../api/types';
import { usePrefsStore } from '../../stores/prefs';
import { FeaturedCarousel } from './FeaturedCarousel';

const items: AuctionSummary[] = [
  {
    auctionId: 1,
    listingId: 10,
    title: '春和苑 · 12 号楼 301 室',
    community: '春和苑',
    area: 89.5,
    layout: '三室两厅',
    imageUrl: null,
    startAt: '2026-12-10T10:00:00+08:00',
    endAt: '2026-12-12T10:00:00+08:00',
    status: 'APPROVED',
    phase: 'OPEN',
    startPrice: 1_000_000,
    step: 10_000,
    currentPrice: 1_240_000,
  },
  {
    auctionId: 2,
    listingId: 20,
    title: '云栖里 · 3 号楼 1802 室',
    community: '云栖里',
    area: 126,
    layout: '四室两厅',
    imageUrl: null,
    startAt: '2026-12-10T10:00:00+08:00',
    endAt: '2026-12-12T10:00:00+08:00',
    status: 'APPROVED',
    phase: 'OPEN',
    startPrice: 1_860_000,
    step: 20_000,
    currentPrice: 1_980_000,
  },
  {
    auctionId: 3,
    listingId: 30,
    title: '临江序 · 2 号楼 902 室',
    community: '临江序',
    area: 143.2,
    layout: '四室两厅',
    imageUrl: null,
    startAt: '2026-12-10T10:00:00+08:00',
    endAt: '2026-12-12T10:00:00+08:00',
    status: 'APPROVED',
    phase: 'UPCOMING',
    startPrice: 2_400_000,
    step: 50_000,
    currentPrice: null,
  },
];

function renderCarousel() {
  return render(
    <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <FeaturedCarousel items={items} />
    </MemoryRouter>,
  );
}

function activeTitle(container: HTMLElement): string {
  return container.querySelector('.feature-slide.is-active h2')?.textContent ?? '';
}

beforeEach(() => {
  usePrefsStore.setState({ reduceMotion: 'system' });
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  usePrefsStore.setState({ reduceMotion: 'system' });
});

describe('FeaturedCarousel', () => {
  it('reduce-motion 下不自动切换，但 ← → 仍可切换', () => {
    vi.useFakeTimers();
    usePrefsStore.setState({ reduceMotion: 'on' });
    const { container } = renderCarousel();

    expect(activeTitle(container)).toBe(items[0].title);

    act(() => {
      vi.advanceTimersByTime(6_500);
    });
    expect(activeTitle(container)).toBe(items[0].title);

    const carousel = screen.getByTestId('featured-carousel');
    fireEvent.keyDown(carousel, { key: 'ArrowRight' });
    expect(activeTitle(container)).toBe(items[1].title);

    fireEvent.keyDown(carousel, { key: 'ArrowLeft' });
    expect(activeTitle(container)).toBe(items[0].title);
  });

  it('正常模式下 6 秒自动切换，悬停暂停', () => {
    vi.useFakeTimers();
    usePrefsStore.setState({ reduceMotion: 'off' });
    const { container } = renderCarousel();
    const carousel = screen.getByTestId('featured-carousel');

    act(() => {
      vi.advanceTimersByTime(6_000);
    });
    expect(activeTitle(container)).toBe(items[1].title);

    fireEvent.mouseEnter(carousel);
    act(() => {
      vi.advanceTimersByTime(6_000);
    });
    expect(activeTitle(container)).toBe(items[1].title);
  });
});
