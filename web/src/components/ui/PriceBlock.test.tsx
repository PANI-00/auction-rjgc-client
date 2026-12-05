/* @vitest-environment jsdom */
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { PriceBlock } from './PriceBlock';
import { usePrefsStore } from '../../stores/prefs';

afterEach(() => {
  cleanup();
  usePrefsStore.setState({ reduceMotion: 'system' });
});

describe('PriceBlock 价格滚动', () => {
  it('金额变化时渲染旧数字层；reduce-motion 下直接替换', () => {
    usePrefsStore.setState({ reduceMotion: 'off' });
    const { container, rerender } = render(<PriceBlock label="当前价" amount={100} />);

    rerender(<PriceBlock label="当前价" amount={200} />);
    expect(container.querySelector('.price-value-previous')?.textContent).toBe('¥100');

    cleanup();
    usePrefsStore.setState({ reduceMotion: 'on' });
    const reduced = render(<PriceBlock label="当前价" amount={100} />);
    reduced.rerender(<PriceBlock label="当前价" amount={200} />);
    expect(reduced.container.querySelector('.price-value-previous')).toBeNull();
  });
});
