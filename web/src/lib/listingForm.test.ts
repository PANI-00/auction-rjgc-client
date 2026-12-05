import { describe, expect, it } from 'vitest';
import { fromBeijingLocalInput, toBeijingLocalInput } from './listingForm';

describe('listing time conversion', () => {
  it('datetime-local 北京时间补 +08:00', () => {
    expect(fromBeijingLocalInput('2026-12-10T10:30')).toBe(
      '2026-12-10T10:30:00+08:00',
    );
    expect(fromBeijingLocalInput('2026-12-10T10:30:45')).toBe(
      '2026-12-10T10:30:45+08:00',
    );
  });

  it('ISO 转为北京时间 input 值', () => {
    expect(toBeijingLocalInput('2026-12-10T10:30:00+08:00')).toBe(
      '2026-12-10T10:30',
    );
    expect(toBeijingLocalInput('2026-12-10T02:30:00Z')).toBe(
      '2026-12-10T10:30',
    );
    expect(toBeijingLocalInput(null)).toBe('');
  });
});
