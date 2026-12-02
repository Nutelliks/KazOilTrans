import { forwardRef, useId } from 'react';
import type { InputHTMLAttributes, ReactNode } from 'react';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  wrapperClassName?: string;
  /** `dark` renders the control for dark (navy) surfaces with accessible contrast. */
  tone?: 'light' | 'dark';
}

/**
 * The ref is forwarded to the native input so that React Hook Form's `register()`
 * can read the current value on submit — without it every field validates as empty.
 */
export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  {
    label,
    hint,
    error,
    id,
    className = '',
    wrapperClassName = '',
    required,
    tone = 'light',
    ...rest
  },
  ref,
) {
  const isDark = tone === 'dark';
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const describedBy = error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined;

  return (
    <div className={wrapperClassName}>
      {label ? (
        <label
          htmlFor={inputId}
          className={`mb-1.5 block text-sm font-medium ${isDark ? 'text-navy-200' : 'text-navy-700'}`}
        >
          {label}
          {required ? <span className="ml-0.5 text-danger">*</span> : null}
        </label>
      ) : null}
      <input
        id={inputId}
        ref={ref}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={[
          'block w-full rounded-md border px-3.5 py-2.5 text-sm transition-colors',
          'focus:border-amber focus:outline-none focus:ring-2 focus:ring-amber/40',
          error
            ? 'border-danger focus:border-danger focus:ring-danger/30'
            : isDark
              ? 'border-navy-600'
              : 'border-surface-300',
          isDark
            ? 'bg-navy-900 text-white placeholder:text-navy-400'
            : 'bg-white text-navy placeholder:text-navy-300',
          'disabled:cursor-not-allowed disabled:bg-surface-100 disabled:text-navy-400',
          className,
        ]
          .filter(Boolean)
          .join(' ')}
        {...rest}
      />
      {error ? (
        <p id={`${inputId}-error`} className="mt-1.5 text-xs font-medium text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={`${inputId}-hint`} className="mt-1.5 text-xs text-navy-400">
          {hint}
        </p>
      ) : null}
    </div>
  );
});
