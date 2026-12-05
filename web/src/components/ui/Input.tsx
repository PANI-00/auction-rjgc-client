import {
  forwardRef,
  useId,
  type InputHTMLAttributes,
  type ReactNode,
} from 'react';
import { InlineError } from './InlineError';

export interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size' | 'prefix'> {
  label?: string;
  hideLabel?: boolean;
  prefix?: ReactNode;
  error?: string | null;
  wrapperClassName?: string;
  inputClassName?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  {
    label,
    hideLabel = false,
    prefix,
    error,
    wrapperClassName = '',
    inputClassName = '',
    id,
    className,
    'aria-describedby': describedBy,
    ...rest
  },
  ref,
) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const errorId = `${inputId}-error`;

  return (
    <div className={`input-field${wrapperClassName ? ` ${wrapperClassName}` : ''}`}>
      {label ? (
        <label className={hideLabel ? 'visually-hidden' : 'input-label'} htmlFor={inputId}>
          {label}
        </label>
      ) : null}
      <div className={`input-shell${error ? ' has-error' : ''}`}>
        {prefix ? (
          <span className="input-prefix" aria-hidden="true">
            {prefix}
          </span>
        ) : null}
        <input
          ref={ref}
          id={inputId}
          className={`input-control${inputClassName ? ` ${inputClassName}` : ''}${className ? ` ${className}` : ''}`}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : describedBy}
          {...rest}
        />
      </div>
      {error ? (
        <div id={errorId}>
          <InlineError message={error} />
        </div>
      ) : null}
    </div>
  );
});
