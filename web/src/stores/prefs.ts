import { create } from 'zustand';

export type ReduceMotionPref = 'system' | 'on' | 'off';

const PREFS_KEY = 'lot.prefs';

interface StoredPrefs {
  reduceMotion?: ReduceMotionPref;
}

function storage(): Storage | null {
  try {
    if (typeof window === 'undefined') return null;
    return window.localStorage;
  } catch {
    return null;
  }
}

function isReduceMotionPref(value: unknown): value is ReduceMotionPref {
  return value === 'system' || value === 'on' || value === 'off';
}

function readStoredPrefs(): StoredPrefs {
  const raw = storage()?.getItem(PREFS_KEY);
  if (!raw) return {};

  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return {};
    const candidate = parsed as Record<string, unknown>;
    return isReduceMotionPref(candidate.reduceMotion)
      ? { reduceMotion: candidate.reduceMotion }
      : {};
  } catch {
    return {};
  }
}

function writeStoredPrefs(prefs: StoredPrefs): void {
  try {
    storage()?.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // 存储不可用时只影响持久化，不阻断当前会话。
  }
}

interface PrefsState {
  reduceMotion: ReduceMotionPref;
  setReduceMotion: (value: ReduceMotionPref) => void;
}

const initial = readStoredPrefs();

export const usePrefsStore = create<PrefsState>()((set) => ({
  reduceMotion: initial.reduceMotion ?? 'system',
  setReduceMotion: (value) => {
    writeStoredPrefs({ reduceMotion: value });
    set({ reduceMotion: value });
  },
}));
