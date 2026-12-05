/* @vitest-environment jsdom */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Dialog } from './Dialog';

afterEach(() => cleanup());

describe('Dialog', () => {
  it('Esc 取消并关闭', () => {
    const onClose = vi.fn();
    render(
      <Dialog open title="确认操作" onClose={onClose}>
        <p>危险操作说明</p>
      </Dialog>,
    );

    expect(screen.getByRole('dialog')).toBeTruthy();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
