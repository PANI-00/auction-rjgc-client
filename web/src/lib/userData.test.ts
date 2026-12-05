/* @vitest-environment jsdom */
import { beforeEach, describe, expect, it } from 'vitest';
import {
  MAX_HISTORY,
  addFavorite,
  clearHistory,
  isFavorite,
  readFavorites,
  readHistory,
  recordHistory,
  removeFavorite,
} from './userData';

beforeEach(() => {
  window.localStorage.clear();
});

describe('favorites persistence', () => {
  it('新增、读取与取消收藏都会持久化', () => {
    addFavorite(7, 1000);
    addFavorite(8, 2000);
    expect(readFavorites().map((item) => item.auctionId)).toEqual([8, 7]);
    expect(isFavorite(7)).toBe(true);

    removeFavorite(8);
    expect(readFavorites().map((item) => item.auctionId)).toEqual([7]);
    expect(readFavorites()[0].addedAt).toBe(1000);
    expect(isFavorite(8)).toBe(false);
  });
});

describe('history', () => {
  it('同一 auctionId 去重并移到最前', () => {
    recordHistory(1, 1000);
    recordHistory(2, 2000);
    recordHistory(1, 3000);
    expect(readHistory()).toEqual([
      { auctionId: 1, viewedAt: 3000 },
      { auctionId: 2, viewedAt: 2000 },
    ]);
  });

  it('最多保留 200 条', () => {
    for (let i = 1; i <= 205; i += 1) {
      recordHistory(i, i);
    }
    const history = readHistory();
    expect(history).toHaveLength(MAX_HISTORY);
    expect(history[0].auctionId).toBe(205);
  });

  it('清除足迹后为空，收藏不受影响', () => {
    addFavorite(1, 1000);
    recordHistory(1, 1000);
    clearHistory();
    expect(readHistory()).toEqual([]);
    expect(readFavorites()).toHaveLength(1);
  });
});
