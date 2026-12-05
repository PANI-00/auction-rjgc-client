/* @vitest-environment jsdom */
import { useRef } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { usePrefsStore } from '../stores/prefs';
import { useEnterStagger } from './useEnterStagger';

const gsapMock = vi.hoisted(() => {
  const from = vi.fn();
  const context = vi.fn((callback: () => void) => {
    callback();
    return { revert: vi.fn() };
  });
  return { from, context };
});

vi.mock('gsap', () => ({ gsap: gsapMock }));

function StaggerDemo() {
  const ref = useRef<HTMLDivElement>(null);
  useEnterStagger(ref);
  return (
    <div ref={ref}>
      <span data-stagger-item>card</span>
    </div>
  );
}

beforeEach(() => {
  gsapMock.from.mockClear();
  gsapMock.context.mockClear();
});

afterEach(() => {
  cleanup();
  usePrefsStore.setState({ reduceMotion: 'system' });
});

describe('useEnterStagger', () => {
  it('减少动效开启时不调用任何 gsap API', () => {
    usePrefsStore.setState({ reduceMotion: 'on' });
    render(<StaggerDemo />);

    expect(gsapMock.context).not.toHaveBeenCalled();
    expect(gsapMock.from).not.toHaveBeenCalled();
  });

  it('减少动效关闭时通过 gsap.context 执行 stagger', () => {
    usePrefsStore.setState({ reduceMotion: 'off' });
    render(<StaggerDemo />);

    expect(gsapMock.context).toHaveBeenCalledTimes(1);
    expect(gsapMock.from).toHaveBeenCalledTimes(1);
  });
});
