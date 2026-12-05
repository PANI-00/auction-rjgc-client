import {
  forwardRef,
  useId,
  type TextareaHTMLAttributes,
} from 'react';
import { InlineError } from './InlineError';

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  hideLabel?: boolean;
  error?: string | null;
  wrapperClassName?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  function Textarea(
    {
      label,
      hideLabel = false,
      error,
      wrapperClassName = '',
      id,
      className = '',
      rows = 4,
      ...rest
    },
    ref,
  ) {
    const generatedId = useId();
    const textareaId = id ?? generatedId;
    const errorId = `${textareaId}-error`;

    return (
      <div className={`input-field${wrapperClassName ? ` ${wrapperClassName}` : ''}`}>
        {label ? (
          <label className={hideLabel ? 'visually-hidden' : 'input-label'} htmlFor={textareaId}>
            {label}
          </label>
        ) : null}
        <div className={`input-shell textarea-shell${error ? ' has-error' : ''}`}>
          <textarea
            ref={ref}
            id={textareaId}
            className={`input-control${className ? ` ${className}` : ''}`}
            rows={rows}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errorId : undefined}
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
  },
);
