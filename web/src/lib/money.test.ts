import { describe, expect, it } from 'vitest';
import { formatYuan } from './money';

describe('formatYuan', () => {
  it('使用 zh-CN 千分位并添加 ¥', () => {
    expect(formatYuan(1_090_000)).toBe('¥1,090,000');
    expect(formatYuan(100)).toBe('¥100');
  });

  it('最多两位小数', () => {
    expect(formatYuan(12.5)).toBe('¥12.5');
    expect(formatYuan(12.345)).toBe('¥12.35');
  });

  it('金额为空或非有限数时显示 —', () => {
    expect(formatYuan(null)).toBe('—');
    expect(formatYuan(undefined)).toBe('—');
    expect(formatYuan(Number.NaN)).toBe('—');
  });
});
