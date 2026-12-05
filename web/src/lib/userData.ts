const FAVORITES_KEY = 'lot.favorites';
const HISTORY_KEY = 'lot.history';
export const MAX_HISTORY = 200;

export interface FavoriteRecord {
  auctionId: number;
  addedAt: number;
}

export interface HistoryRecord {
  auctionId: number;
  viewedAt: number;
}

function storage(): Storage | null {
  try {
    if (typeof window === 'undefined') return null;
    return window.localStorage;
  } catch {
    return null;
  }
}

function isPositiveInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
}

function isTimestamp(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0;
}

function readRecords<T>(
  key: string,
  isValid: (item: unknown) => item is T,
): T[] {
  const raw = storage()?.getItem(key);
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValid);
  } catch {
    return [];
  }
}

function writeRecords<T>(key: string, records: T[]): void {
  try {
    storage()?.setItem(key, JSON.stringify(records));
  } catch {
    // 存储不可用时不阻断页面。
  }
}

function isFavoriteRecord(value: unknown): value is FavoriteRecord {
  if (typeof value !== 'object' || value === null) return false;
  const record = value as Record<string, unknown>;
  return isPositiveInteger(record.auctionId) && isTimestamp(record.addedAt);
}

function isHistoryRecord(value: unknown): value is HistoryRecord {
  if (typeof value !== 'object' || value === null) return false;
  const record = value as Record<string, unknown>;
  return isPositiveInteger(record.auctionId) && isTimestamp(record.viewedAt);
}

export function readFavorites(): FavoriteRecord[] {
  return readRecords(FAVORITES_KEY, isFavoriteRecord).sort(
    (a, b) => b.addedAt - a.addedAt,
  );
}

export function isFavorite(auctionId: number): boolean {
  return readFavorites().some((record) => record.auctionId === auctionId);
}

export function addFavorite(auctionId: number, now = Date.now()): FavoriteRecord[] {
  const records = readFavorites().filter(
    (record) => record.auctionId !== auctionId,
  );
  const next = [{ auctionId, addedAt: now }, ...records];
  writeRecords(FAVORITES_KEY, next);
  return next;
}

export function removeFavorite(auctionId: number): FavoriteRecord[] {
  const next = readFavorites().filter(
    (record) => record.auctionId !== auctionId,
  );
  writeRecords(FAVORITES_KEY, next);
  return next;
}

export function readHistory(): HistoryRecord[] {
  return readRecords(HISTORY_KEY, isHistoryRecord).sort(
    (a, b) => b.viewedAt - a.viewedAt,
  );
}

export function recordHistory(
  auctionId: number,
  now = Date.now(),
): HistoryRecord[] {
  const records = readHistory().filter(
    (record) => record.auctionId !== auctionId,
  );
  const next = [{ auctionId, viewedAt: now }, ...records].slice(
    0,
    MAX_HISTORY,
  );
  writeRecords(HISTORY_KEY, next);
  return next;
}

export function clearHistory(): void {
  writeRecords(HISTORY_KEY, []);
}
