import { safeImageSrc } from './safeUrl';

const keyFor = (listingId: number): string => `lot.images.${listingId}`;

function storage(): Storage | null {
  try {
    if (typeof window === 'undefined') return null;
    return window.localStorage;
  } catch {
    return null;
  }
}

/** 第 2–6 张图仅本机可见；后端只保存封面 imageUrl。 */
export function readExtraImages(listingId: number): string[] {
  const raw = storage()?.getItem(keyFor(listingId));
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is string => typeof item === 'string')
      .map((item) => safeImageSrc(item))
      .filter((item): item is string => item !== null)
      .slice(0, 5);
  } catch {
    return [];
  }
}

export function saveExtraImages(listingId: number, urls: string[]): void {
  try {
    const safe = urls
      .map((url) => safeImageSrc(url))
      .filter((url): url is string => url !== null)
      .slice(0, 5);
    storage()?.setItem(keyFor(listingId), JSON.stringify(safe));
  } catch {
    // 本机存储失败只影响额外图片，不阻断发布。
  }
}
