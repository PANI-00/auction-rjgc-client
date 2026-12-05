/* @vitest-environment jsdom */
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { useKeymap } from '../../hooks/useKeymap';
import { Kbd } from './Kbd';
import { ShortcutsDialog } from './ShortcutsDialog';

afterEach(() => cleanup());

function ShortcutHarness() {
  const [open, setOpen] = useState(false);
  useKeymap({
    onToggleShortcuts: () => setOpen((value) => !value),
    onEscape: () => setOpen(false),
  });
  return <ShortcutsDialog open={open} onClose={() => setOpen(false)} />;
}

describe('Kbd', () => {
  it('渲染语义 kbd 元素', () => {
    render(<Kbd>Enter</Kbd>);
    const element = screen.getByText('Enter');
    expect(element.tagName).toBe('KBD');
  });
});

describe('ShortcutsDialog', () => {
  it('? 打开时渲染分组面板，Esc 关闭', () => {
    const onClose = vi.fn();
    render(<ShortcutsDialog open onClose={onClose} />);

    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(screen.getByText('导航')).toBeTruthy();
    expect(screen.getByText('出价')).toBeTruthy();
    expect(screen.getByText('全局')).toBeTruthy();

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('关闭状态不渲染对话框', () => {
    render(<ShortcutsDialog open={false} onClose={() => undefined} />);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('? 打开、Esc 关闭', () => {
    render(
      <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <ShortcutHarness />
      </MemoryRouter>,
    );

    fireEvent.keyDown(window, { key: '?' });
    expect(screen.getByRole('dialog')).toBeTruthy();

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
