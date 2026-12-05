/* @vitest-environment jsdom */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { QueryClientProvider } from '@tanstack/react-query';
import { createQueryClient } from './providers';
import { SessionBootstrap } from './SessionBootstrap';
import { useSessionStore } from '../stores/session';

beforeEach(() => {
  useSessionStore.setState({ viewer: null, status: 'unknown' });
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      text: async () =>
        JSON.stringify({ code: 'UNAUTHENTICATED', message: '请先登录' }),
    } as Response),
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  useSessionStore.setState({ viewer: null, status: 'unknown' });
});

describe('SessionBootstrap', () => {
  it('session 401 后置为匿名并渲染登录路由内容', async () => {
    render(
      <QueryClientProvider client={createQueryClient()}>
        <SessionBootstrap>
          <div>login route</div>
        </SessionBootstrap>
      </QueryClientProvider>,
    );

    expect(await screen.findByText('login route')).toBeTruthy();
    expect(useSessionStore.getState().status).toBe('anon');
  });
});
