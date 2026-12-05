import { create } from 'zustand';
import type { Role } from '../api/types';

/** 当前登录用户（无 token；会话由 JSESSIONID Cookie 维持）。 */
export interface SessionViewer {
  userId: number;
  username: string;
  role: Role;
}

export type SessionStatus = 'unknown' | 'authed' | 'anon';

interface SessionState {
  viewer: SessionViewer | null;
  status: SessionStatus;
  setViewer: (viewer: SessionViewer) => void;
  clear: () => void;
  setStatus: (status: SessionStatus) => void;
}

export const useSessionStore = create<SessionState>()((set) => ({
  viewer: null,
  status: 'unknown',
  setViewer: (viewer) => set({ viewer, status: 'authed' }),
  clear: () => set({ viewer: null, status: 'anon' }),
  setStatus: (status) => set({ status }),
}));
