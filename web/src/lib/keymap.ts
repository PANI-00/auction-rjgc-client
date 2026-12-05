export type KeymapGroup = 'navigation' | 'bid' | 'global';

export interface KeymapEntry {
  id: string;
  keys: string[];
  display: string;
  description: string;
  group: KeymapGroup;
}

export const KEYMAP_GROUP_LABELS: Record<KeymapGroup, string> = {
  navigation: '导航',
  bid: '出价',
  global: '全局',
};

/** 全站键位定义集中在这一处，界面 kbd 与快捷键面板共用。 */
export const KEYMAP_ENTRIES: readonly KeymapEntry[] = [
  { id: 'focus-search', keys: ['/'], display: '/', description: '聚焦搜索框', group: 'navigation' },
  { id: 'card-next', keys: ['j', 'k'], display: 'J / K', description: '上下移动卡片焦点', group: 'navigation' },
  { id: 'card-open', keys: ['Enter'], display: 'Enter', description: '打开焦点卡片', group: 'navigation' },
  { id: 'go-home', keys: ['g', 'h'], display: 'G H', description: '回到目录', group: 'navigation' },
  { id: 'go-me', keys: ['g', 'm'], display: 'G M', description: '我的中心', group: 'navigation' },
  { id: 'focus-bid', keys: ['b'], display: 'B', description: '聚焦出价输入框', group: 'bid' },
  { id: 'quick-bid', keys: ['1', '2', '3'], display: '1 / 2 / 3', description: '填入快捷加价', group: 'bid' },
  { id: 'submit-bid', keys: ['Enter'], display: 'Enter', description: '在出价框内提交出价', group: 'bid' },
  { id: 'escape', keys: ['Escape'], display: 'Esc', description: '关闭浮层 / 清空输入并失焦', group: 'global' },
  { id: 'shortcuts', keys: ['?'], display: '?', description: '打开快捷键面板', group: 'global' },
  { id: 'toggle-theme', keys: ['t'], display: 'T', description: '切换 A / B 主题', group: 'global' },
];

/** 输入框、文本域、下拉框、contenteditable 内除 Esc 外的快捷键全部失效。 */
export function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    target.isContentEditable
  );
}

export function entriesByGroup(): Array<{ group: KeymapGroup; label: string; entries: KeymapEntry[] }> {
  const order: KeymapGroup[] = ['navigation', 'bid', 'global'];
  return order.map((group) => ({
    group,
    label: KEYMAP_GROUP_LABELS[group],
    entries: KEYMAP_ENTRIES.filter((entry) => entry.group === group),
  }));
}
