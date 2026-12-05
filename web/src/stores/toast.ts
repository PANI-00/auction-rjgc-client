import { create } from 'zustand';

export type ToastKind = 'info' | 'success' | 'error';

export interface ToastItem {
  id: number;
  message: string;
  kind: ToastKind;
}

interface ToastState {
  items: ToastItem[];
  push: (message: string, kind?: ToastKind) => void;
  dismiss: (id: number) => void;
}

let nextId = 1;

export const useToastStore = create<ToastState>()((set) => ({
  items: [],
  push: (message, kind = 'info') => {
    const id = nextId++;
    set((state) => ({ items: [...state.items, { id, message, kind }] }));
    globalThis.setTimeout(() => {
      useToastStore.getState().dismiss(id);
    }, 3600);
  },
  dismiss: (id) => {
    set((state) => ({ items: state.items.filter((item) => item.id !== id) }));
  },
}));

export function showToast(message: string, kind: ToastKind = 'info'): void {
  useToastStore.getState().push(message, kind);
}
