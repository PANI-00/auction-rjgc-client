/* @vitest-environment jsdom */
import { act, renderHook } from '@testing-library/react';
import { QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createQueryClient } from '../app/providers';
import { useAuctionEvents } from './useAuctionEvents';

class FakeEventSource {
  static instances: FakeEventSource[] = [];
  readonly url: string;
  closed = false;
  onerror: ((event: Event) => void) | null = null;
  private listeners = new Map<string, Set<(event: Event) => void>>();

  constructor(url: string) {
    this.url = url;
    FakeEventSource.instances.push(this);
  }

  addEventListener(type: string, callback: (event: Event) => void) {
    const set = this.listeners.get(type) ?? new Set();
    set.add(callback);
    this.listeners.set(type, set);
  }

  emit(type: string) {
    for (const callback of this.listeners.get(type) ?? []) {
      callback(new Event(type));
    }
  }

  close() {
    this.closed = true;
  }
}

function createWrapper() {
  const client = createQueryClient();
  const invalidate = vi.spyOn(client, 'invalidateQueries');
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { client, invalidate, wrapper };
}

beforeEach(() => {
  FakeEventSource.instances = [];
  vi.stubGlobal('EventSource', FakeEventSource);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('useAuctionEvents', () => {
  it('收到 ready 后标记 live，bid 事件触发详情与历史重新拉取', () => {
    const { invalidate, wrapper } = createWrapper();
    const { result, unmount } = renderHook(() => useAuctionEvents(5, true), { wrapper });
    const source = FakeEventSource.instances[0];

    expect(source.url).toBe('/api/auctions/5/events');
    expect(result.current).toBe(false);

    act(() => source.emit('ready'));
    expect(result.current).toBe(true);

    act(() => source.emit('bid'));
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['auction', 5] });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['auction', 5, 'bids'] });

    unmount();
    expect(source.closed).toBe(true);
  });

  it('首次连接就失败时主动关闭连接，退回轮询', () => {
    const { wrapper } = createWrapper();
    const { result } = renderHook(() => useAuctionEvents(7, true), { wrapper });
    const source = FakeEventSource.instances[0];

    act(() => {
      source.onerror?.(new Event('error'));
    });

    expect(source.closed).toBe(true);
    expect(result.current).toBe(false);
  });

  it('禁用时不创建 EventSource', () => {
    const { wrapper } = createWrapper();
    const { result } = renderHook(() => useAuctionEvents(9, false), { wrapper });
    expect(FakeEventSource.instances).toHaveLength(0);
    expect(result.current).toBe(false);
  });
});
