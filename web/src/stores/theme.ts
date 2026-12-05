import { create } from 'zustand';

export type ThemeName = 'a' | 'b';

const THEME_KEY = 'lot.theme';

function storage(): Storage | null {
  try {
    if (typeof window === 'undefined') return null;
    return window.localStorage;
  } catch {
    return null;
  }
}

function readStoredTheme(): ThemeName {
  const value = storage()?.getItem(THEME_KEY);
  return value === 'b' ? 'b' : 'a';
}

function writeStoredTheme(theme: ThemeName): void {
  try {
    // 只存主题名字符串，不存任何会话/认证信息。
    storage()?.setItem(THEME_KEY, theme);
  } catch {
    // 存储不可用时仅影响下次启动的默认主题，不阻断使用。
  }
}

/** 把主题写到 <html data-theme="a|b">，组件不感知主题分支。 */
export function applyTheme(theme: ThemeName): void {
  if (typeof document === 'undefined') return;
  document.documentElement.dataset.theme = theme;
}

interface ThemeState {
  theme: ThemeName;
  setTheme: (theme: ThemeName) => void;
}

export const useThemeStore = create<ThemeState>()((set) => ({
  theme: readStoredTheme(),
  setTheme: (theme) => {
    writeStoredTheme(theme);
    applyTheme(theme);
    set({ theme });
  },
}));

/** 应用启动时调用一次，把持久化主题同步到 DOM。 */
export function initTheme(): void {
  applyTheme(useThemeStore.getState().theme);
}
