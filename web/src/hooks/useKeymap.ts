import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { isEditableTarget } from '../lib/keymap';
import { ROUTES } from '../lib/navigation';
import { useThemeStore, type ThemeName } from '../stores/theme';

const NEXT_THEME: Record<ThemeName, ThemeName> = { a: 'b', b: 'a' };

export interface KeymapHandlers {
  onToggleShortcuts: () => void;
  onEscape?: () => void;
}

function focusElement(selector: string): HTMLElement | null {
  const element = document.querySelector<HTMLElement>(selector);
  if (!element) return null;
  element.focus();
  return element;
}

/**
 * 全站键盘监听。输入框内只保留 Esc，其余快捷键全部忽略。
 * 所有键位语义集中在 lib/keymap.ts。
 */
export function useKeymap({ onToggleShortcuts, onEscape }: KeymapHandlers): void {
  const navigate = useNavigate();
  const theme = useThemeStore((state) => state.theme);
  const setTheme = useThemeStore((state) => state.setTheme);

  useEffect(() => {
    let lastG = 0;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.repeat) return;

      const editable = isEditableTarget(event.target);
      if (editable) {
        if (event.key === 'Escape') onEscape?.();
        return;
      }

      if (
        event.target instanceof HTMLElement &&
        event.target.closest('[data-keymap-ignore]')
      ) {
        return;
      }

      const dialogOpen = document.querySelector('[role="dialog"][aria-modal="true"]');
      if (dialogOpen) {
        if (event.key === 'Escape') {
          event.preventDefault();
          onEscape?.();
        }
        return;
      }

      const key = event.key;
      if (key === 'Escape') {
        onEscape?.();
        return;
      }

      if (key === 'g') {
        lastG = Date.now();
        return;
      }

      if (lastG && Date.now() - lastG < 900) {
        if (key === 'h') {
          event.preventDefault();
          lastG = 0;
          navigate(ROUTES.home);
          return;
        }
        if (key === 'm') {
          event.preventDefault();
          lastG = 0;
          navigate(ROUTES.me);
          return;
        }
      }
      lastG = 0;

      if (key === '/') {
        const target = focusElement('[data-keymap-search]') as HTMLInputElement | null;
        if (target) {
          event.preventDefault();
          target.select?.();
        }
        return;
      }

      if (key === '?') {
        event.preventDefault();
        onToggleShortcuts();
        return;
      }

      if (key === 't') {
        event.preventDefault();
        setTheme(NEXT_THEME[theme]);
        return;
      }

      if (key === 'j' || key === 'k') {
        const cards = Array.from(
          document.querySelectorAll<HTMLElement>('[data-keymap-card]'),
        ).filter((card) => card.tabIndex >= 0);
        if (cards.length === 0) return;

        event.preventDefault();
        const active = document.activeElement as HTMLElement | null;
        const index = active ? cards.indexOf(active) : -1;
        const delta = key === 'j' ? 1 : -1;
        const next =
          index === -1
            ? delta > 0
              ? 0
              : cards.length - 1
            : Math.max(0, Math.min(cards.length - 1, index + delta));
        cards[next].focus();
        return;
      }

      if (key === 'Enter') {
        const active = document.activeElement as HTMLElement | null;
        if (active?.matches('[data-keymap-card]')) {
          event.preventDefault();
          active.click();
        }
        return;
      }

      if (key === 'b') {
        const input = focusElement('[data-keymap-bid-input]') as HTMLInputElement | null;
        if (input) {
          event.preventDefault();
          input.select();
        }
        return;
      }

      if (key === '1' || key === '2' || key === '3') {
        const active = document.activeElement as HTMLElement | null;
        const zone = active?.closest('[data-keymap-bid-zone]');
        if (!zone) return;
        event.preventDefault();
        zone.querySelector<HTMLButtonElement>(`[data-keymap-quick="${key}"]`)?.click();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [navigate, onEscape, onToggleShortcuts, setTheme, theme]);
}
