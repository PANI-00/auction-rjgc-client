/* @vitest-environment jsdom */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { useKeymap } from './useKeymap';

function KeymapHarness({ onToggle, onEscape }: { onToggle: () => void; onEscape: () => void }) {
  useKeymap({ onToggleShortcuts: onToggle, onEscape });
  return (
    <div>
      <input aria-label="测试输入框" />
      <button type="button">按钮</button>
    </div>
  );
}

afterEach(() => cleanup());

describe('useKeymap', () => {
  it('输入框聚焦时 ? 被忽略，Esc 仍然生效', () => {
    const onToggle = vi.fn();
    const onEscape = vi.fn();
    render(
      <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <KeymapHarness onToggle={onToggle} onEscape={onEscape} />
      </MemoryRouter>,
    );

    const input = screen.getByLabelText('测试输入框');
    input.focus();
    fireEvent.keyDown(input, { key: '?' });
    expect(onToggle).not.toHaveBeenCalled();

    fireEvent.keyDown(input, { key: 'Escape' });
    expect(onEscape).toHaveBeenCalledTimes(1);
  });

  it('非输入状态下 ? 打开快捷键面板', () => {
    const onToggle = vi.fn();
    render(
      <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <KeymapHarness onToggle={onToggle} onEscape={() => undefined} />
      </MemoryRouter>,
    );

    fireEvent.keyDown(window, { key: '?' });
    expect(onToggle).toHaveBeenCalledTimes(1);
  });
});
