import { describe, expect, it } from 'vitest';
import { mapWithConcurrency } from './concurrency';

describe('mapWithConcurrency', () => {
  it('保持结果顺序且并发不超过上限', async () => {
    const items = Array.from({ length: 11 }, (_, index) => index);
    let active = 0;
    let maxActive = 0;

    const results = await mapWithConcurrency(items, 4, async (item) => {
      active += 1;
      maxActive = Math.max(maxActive, active);
      await new Promise((resolve) => setTimeout(resolve, 5));
      active -= 1;
      return item * 2;
    });

    expect(results).toEqual(items.map((item) => item * 2));
    expect(maxActive).toBeLessThanOrEqual(4);
    expect(maxActive).toBe(4);
  });
});
