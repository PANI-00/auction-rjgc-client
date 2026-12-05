/* @vitest-environment jsdom */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { CatalogPage } from './CatalogPage';
import { createQueryClient } from '../app/providers';
import { usePrefsStore } from '../stores/prefs';

const fetchMock = vi.fn();

beforeEach(() => {
  usePrefsStore.setState({ reduceMotion: 'on' });
  fetchMock.mockResolvedValue({
    ok: true,
    status: 200,
    text: async () => '[]',
  } as Response);
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  cleanup();
  usePrefsStore.setState({ reduceMotion: 'system' });
  vi.unstubAllGlobals();
  fetchMock.mockReset();
});

describe('CatalogPage', () => {
  it('列表只请求 /api/auctions，不产生 /bids N+1 请求', async () => {
    const client = createQueryClient();

    render(
      <QueryClientProvider client={client}>
        <MemoryRouter
          initialEntries={['/']}
          future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
        >
          <CatalogPage />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    expect(await screen.findByText('暂无符合条件的场次')).toBeTruthy();

    const urls = fetchMock.mock.calls.map((call) => String(call[0]));
    expect(urls.length).toBeGreaterThan(0);
    expect(urls.every((url) => !url.includes('/bids'))).toBe(true);
    expect(urls.some((url) => url.includes('/api/auctions'))).toBe(true);

    client.clear();
  });
});
