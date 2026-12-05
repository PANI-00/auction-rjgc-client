import { useEffect, useRef } from 'react';
import { entriesByGroup } from '../../lib/keymap';
import { X } from '../icons';
import { Kbd } from './Kbd';

export interface ShortcutsDialogProps {
  open: boolean;
  onClose: () => void;
}

const FOCUSABLE = 'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])';

/** `?` 打开的快捷键面板：分组展示 + Esc 关闭 + 焦点陷阱。 */
export function ShortcutsDialog({ open, onClose }: ShortcutsDialogProps) {
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    const dialog = dialogRef.current;
    if (!dialog) return;

    const focusables = Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE));
    (focusables[0] ?? dialog).focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        onClose();
        return;
      }
      if (event.key !== 'Tab') return;

      const items = Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      previous?.focus();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="shortcuts-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        className="shortcuts-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="shortcuts-title"
        tabIndex={-1}
      >
        <header className="shortcuts-head">
          <div>
            <span className="eyebrow">Keyboard</span>
            <h2 id="shortcuts-title">快捷键</h2>
          </div>
          <button
            type="button"
            className="icon-button"
            onClick={onClose}
            aria-label="关闭快捷键面板"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </header>

        <div className="shortcuts-groups">
          {entriesByGroup().map((group) => (
            <section key={group.group} className="shortcuts-group">
              <h3>{group.label}</h3>
              <dl>
                {group.entries.map((entry) => (
                  <div key={entry.id} className="shortcut-row">
                    <dt>
                      <Kbd>{entry.display}</Kbd>
                    </dt>
                    <dd>{entry.description}</dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>

        <footer className="shortcuts-foot">
          <span>
            <Kbd>Esc</Kbd> 关闭
          </span>
          <span>输入框内仅 Esc 生效</span>
        </footer>
      </div>
    </div>
  );
}
