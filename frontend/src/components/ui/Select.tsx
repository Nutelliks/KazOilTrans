import { forwardRef, useId } from 'react';
import type { ReactNode, SelectHTMLAttributes } from 'react';
import { ChevronDown } from 'lucide-react';

export interface SelectOption {
  value: string;
  label: string;
}

export interface SelectProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'children'> {
  label?: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  options: SelectOption[];
  placeholder?: string;
  wrapperClassName?: string;
  /** `dark` renders the control for dark (navy) surfaces with accessible contrast. */
  tone?: 'light' | 'dark';
}

/**
 * The ref is forwarded to the native select so that React Hook Form's `register()`
 * can read the current value on submit — without it every field validates as empty.
 */
export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  {
    label,
    hint,
    error,
    options,
    placeholder,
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
  const selectId = id ?? generatedId;
  const describedBy = error ? `${selectId}-error` : hint ? `${selectId}-hint` : undefined;

  return (
    <div className={wrapperClassName}>
      {label ? (
        <label
          htmlFor={selectId}
          className={`mb-1.5 block text-sm font-medium ${isDark ? 'text-navy-200' : 'text-navy-700'}`}
        >
          {label}
          {required ? <span className="ml-0.5 text-danger">*</span> : null}
        </label>
      ) : null}
      <div className="relative">
        <select
          id={selectId}
          ref={ref}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={[
            'block w-full appearance-none rounded-md border py-2.5 pl-3.5 pr-10 text-sm transition-colors',
            'focus:border-amber focus:outline-none focus:ring-2 focus:ring-amber/40',
            error
              ? 'border-danger focus:border-danger focus:ring-danger/30'
              : isDark
                ? 'border-navy-600'
                : 'border-surface-300',
            isDark
              ? 'bg-navy-900 text-white'
              : 'bg-white text-navy disabled:bg-surface-100',
            'disabled:cursor-not-allowed',
            className,
          ]
            .filter(Boolean)
            .join(' ')}
          {...rest}
        >
          {placeholder ? (
            <option value="" disabled>
              {placeholder}
            </option>
          ) : null}
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown
          aria-hidden="true"
          className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-400"
        />
      </div>
      {error ? (
        <p id={`${selectId}-error`} className="mt-1.5 text-xs font-medium text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={`${selectId}-hint`} className="mt-1.5 text-xs text-navy-400">
          {hint}
        </p>
      ) : null}
    </div>
  );
});
