import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  computeServerOffset,
  formatCountdown,
  formatDateTime,
  formatDateTimeSeconds,
  parseIsoToMs,
  remainingMs,
  serverNow,
} from './datetime';

const BEIJING_MIDNIGHT = Date.UTC(2025, 11, 31, 16, 0, 0); // 2026-01-01T00:00:00+08:00

afterEach(() => {
  vi.useRealTimers();
});

describe('parseIsoToMs', () => {
  it('无偏移字符串固定按 +08:00 解析，不依赖本机时区', () => {
    expect(parseIsoToMs('2026-01-01T00:00:00')).toBe(BEIJING_MIDNIGHT);
  });

  it('带 +08:00 / Z 的字符串按绝对时间解析', () => {
    expect(parseIsoToMs('2026-01-01T00:00:00+08:00')).toBe(BEIJING_MIDNIGHT);
    expect(parseIsoToMs('2025-12-31T16:00:00Z')).toBe(BEIJING_MIDNIGHT);
  });

  it('日期字符串按北京时间零点解析', () => {
    expect(parseIsoToMs('2026-01-01')).toBe(BEIJING_MIDNIGHT);
  });

  it('非法输入返回 null', () => {
    expect(parseIsoToMs('')).toBeNull();
    expect(parseIsoToMs('不是时间')).toBeNull();
  });
});

describe('computeServerOffset / serverNow', () => {
  it('offset = 服务器时间 - 本机时间', () => {
    expect(computeServerOffset('2026-01-01T00:00:00+08:00', BEIJING_MIDNIGHT - 5000)).toBe(5000);
    expect(computeServerOffset('2026-01-01T00:00:00+08:00', BEIJING_MIDNIGHT + 5000)).toBe(-5000);
  });

  it('serverNow 使用 Date.now() + offset', () => {
    vi.useFakeTimers();
    vi.setSystemTime(BEIJING_MIDNIGHT);
    expect(serverNow(2500)).toBe(BEIJING_MIDNIGHT + 2500);
  });

  it('服务器时间格式非法时抛 RangeError', () => {
    expect(() => computeServerOffset('bad', 0)).toThrow(RangeError);
  });
});

describe('remainingMs', () => {
  it('按服务器校准时间计算剩余量', () => {
    vi.useFakeTimers();
    vi.setSystemTime(BEIJING_MIDNIGHT);

    expect(remainingMs('2026-01-01T00:01:00+08:00', 0)).toBe(60_000);
    expect(remainingMs('2026-01-01T00:01:00+08:00', 10_000)).toBe(50_000);
  });

  it('目标已过 / null / 非法时钳制为 0', () => {
    vi.useFakeTimers();
    vi.setSystemTime(BEIJING_MIDNIGHT);

    expect(remainingMs('2025-12-31T23:59:00+08:00', 0)).toBe(0);
    expect(remainingMs(null, 0)).toBe(0);
    expect(remainingMs('bad', 0)).toBe(0);
  });
});

describe('formatDateTime', () => {
  it('固定按北京时间展示 YYYY-MM-DD HH:mm', () => {
    expect(formatDateTime('2026-01-01T00:00:00+08:00')).toBe('2026-01-01 00:00');
    expect(formatDateTime('2025-12-31T16:00:00Z')).toBe('2026-01-01 00:00');
  });

  it('空值与非法值显示待确认（“—”仅用于金额为空）', () => {
    expect(formatDateTime(null)).toBe('待确认');
    expect(formatDateTime('bad')).toBe('待确认');
  });
});

describe('formatDateTimeSeconds', () => {
  it('固定按北京时间展示 YYYY-MM-DD HH:mm:ss', () => {
    expect(formatDateTimeSeconds('2026-01-01T00:00:05+08:00')).toBe('2026-01-01 00:00:05');
    expect(formatDateTimeSeconds('2025-12-31T16:00:09Z')).toBe('2026-01-01 00:00:09');
  });

  it('空值与非法值显示待确认', () => {
    expect(formatDateTimeSeconds(null)).toBe('待确认');
    expect(formatDateTimeSeconds('bad')).toBe('待确认');
  });
});

describe('formatCountdown', () => {
  it('小于 24h 显示 HH:MM:SS', () => {
    expect(formatCountdown(0)).toBe('00:00:00');
    expect(formatCountdown(-1)).toBe('00:00:00');
    expect(formatCountdown(1000)).toBe('00:00:01');
    expect(formatCountdown(3_661_000)).toBe('01:01:01');
  });

  it('不小于 24h 显示 D天 HH:MM:SS', () => {
    expect(formatCountdown(24 * 60 * 60 * 1000)).toBe('1天 00:00:00');
    expect(formatCountdown(25 * 60 * 60 * 1000 + 61_000)).toBe('1天 01:01:01');
  });
});
