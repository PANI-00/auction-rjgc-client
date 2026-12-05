const yuanFormatter = new Intl.NumberFormat('zh-CN', {
  maximumFractionDigits: 2,
});

/**
 * 金额展示：数据层保持 number，只在 UI 层加 `¥`。
 * null / 非有限数显示 `—`（仅金额为空时允许使用）。
 */
export function formatYuan(n: number | null | undefined): string {
  if (n === null || n === undefined || !Number.isFinite(n)) return '—';
  return `¥${yuanFormatter.format(n)}`;
}
