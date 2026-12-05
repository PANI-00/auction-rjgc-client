/* @vitest-environment jsdom */
import { useRef } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { usePrefsStore } from '../stores/prefs';
import { useDetailEntrance } from './useDetailEntrance';
import { usePageTransition } from './usePageTransition';

const gsapMock = vi.hoisted(() => {
  const fromTo = vi.fn();
  const context = vi.fn((callback: () => void) => {
    callback();
    return { revert: vi.fn() };
  });
  return { fromTo, context };
});

vi.mock('gsap', () => ({ gsap: gsapMock }));

function PageDemo() {
  const ref = useRef<HTMLDivElement>(null);
  usePageTransition(ref, 'page');
  return <div ref={ref}>page</div>;
}

function DetailDemo() {
  const ref = useRef<HTMLDivElement>(null);
  useDetailEntrance(ref);
  return (
    <div ref={ref}>
      <div data-detail-media>media</div>
      <div data-detail-step>step</div>
    </div>
  );
}

beforeEach(() => {
  gsapMock.context.mockClear();
  gsapMock.fromTo.mockClear();
});

afterEach(() => {
  cleanup();
  usePrefsStore.setState({ reduceMotion: 'system' });
});

describe('页面与详情动效的 reduce-motion', () => {
  it('减少动效开启时页面切换与详情入场都不调用 gsap', () => {
    usePrefsStore.setState({ reduceMotion: 'on' });
    render(<PageDemo />);
    render(<DetailDemo />);

    expect(gsapMock.context).not.toHaveBeenCalled();
    expect(gsapMock.fromTo).not.toHaveBeenCalled();
  });

  it('关闭减少动效时详情入场通过 gsap.context 执行', () => {
    usePrefsStore.setState({ reduceMotion: 'off' });
    render(<DetailDemo />);

    expect(gsapMock.context).toHaveBeenCalledTimes(1);
    expect(gsapMock.fromTo).toHaveBeenCalled();
  });
});
