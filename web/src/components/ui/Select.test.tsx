/* @vitest-environment jsdom */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Select } from './Select';

const options = [
  { value: '', label: '全部户型' },
  { value: 'one', label: '一室' },
  { value: 'two', label: '两室' },
];

afterEach(() => cleanup());

describe('Select', () => {
  it('↑↓ 移动、Enter 选择，Esc 关闭', () => {
    const onChange = vi.fn();
    render(<Select label="户型" value="" options={options} onChange={onChange} />);

    const trigger = screen.getByRole('combobox', { name: '户型' });
    trigger.focus();

    fireEvent.keyDown(trigger, { key: 'ArrowDown' });
    expect(screen.getByRole('listbox')).toBeTruthy();

    fireEvent.keyDown(trigger, { key: 'ArrowDown' });
    fireEvent.keyDown(trigger, { key: 'ArrowDown' });
    fireEvent.keyDown(trigger, { key: 'Enter' });
    expect(onChange).toHaveBeenCalledWith('two');
    expect(screen.queryByRole('listbox')).toBeNull();

    fireEvent.keyDown(trigger, { key: 'ArrowDown' });
    expect(screen.getByRole('listbox')).toBeTruthy();
    fireEvent.keyDown(trigger, { key: 'Escape' });
    expect(screen.queryByRole('listbox')).toBeNull();
  });
});
