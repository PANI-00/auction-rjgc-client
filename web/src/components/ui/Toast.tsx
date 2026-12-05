import { AlertCircle, CheckCircle2, Info, X } from '../icons';
import { useToastStore, type ToastItem } from '../../stores/toast';

const ICONS = {
  info: Info,
  success: CheckCircle2,
  error: AlertCircle,
} as const;

export interface ToastProps {
  item: ToastItem;
  onDismiss: (id: number) => void;
}

/** 单条 toast；视口组件负责堆叠与 aria-live。 */
export function Toast({ item, onDismiss }: ToastProps) {
  const Icon = ICONS[item.kind];
  return (
    <div className={`toast toast-${item.kind}`} role="status">
      <Icon size={20} aria-hidden="true" />
      <span>{item.message}</span>
      <button
        type="button"
        className="toast-close"
        aria-label="关闭提示"
        onClick={() => onDismiss(item.id)}
      >
        <X size={16} aria-hidden="true" />
      </button>
    </div>
  );
}

export function ToastViewport() {
  const items = useToastStore((state) => state.items);
  const dismiss = useToastStore((state) => state.dismiss);

  if (items.length === 0) return null;

  return (
    <div className="toast-viewport" aria-live="polite" aria-atomic="false">
      {items.map((item) => (
        <Toast key={item.id} item={item} onDismiss={dismiss} />
      ))}
    </div>
  );
}
