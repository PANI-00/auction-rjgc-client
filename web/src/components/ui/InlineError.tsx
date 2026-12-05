import { AlertCircle } from '../icons';

export interface InlineErrorProps {
  message: string | null;
}

/** 表单错误就地展示，不弹 toast。 */
export function InlineError({ message }: InlineErrorProps) {
  if (!message) return null;
  return (
    <p className="inline-error" role="alert">
      <AlertCircle size={16} aria-hidden="true" />
      <span>{message}</span>
    </p>
  );
}
