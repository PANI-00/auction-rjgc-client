/**
 * 图片 URL 白名单：只允许后端/代理同源的 `/uploads/...` 相对路径，
 * 或显式的 `https://` 绝对地址。其余（http、data、javascript、协议相对 URL）一律丢弃。
 */
export function safeImageSrc(url: string | null | undefined): string | null {
  if (typeof url !== 'string') return null;
  const trimmed = url.trim();
  if (trimmed === '') return null;

  if (trimmed.startsWith('/uploads/')) return trimmed;
  if (trimmed.startsWith('/assets/')) return trimmed;

  if (/^https:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      return parsed.protocol === 'https:' ? trimmed : null;
    } catch {
      return null;
    }
  }

  return null;
}
