import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Loader2 } from 'lucide-react';

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'outline'
  | 'outlineOnDark'
  | 'ghost'
  | 'danger'
  | 'link';

export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  fullWidth?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
}

const VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-navy text-white hover:bg-navy-700 active:bg-navy-800',
  secondary: 'bg-amber text-navy-900 hover:bg-amber-600 hover:text-white active:bg-amber-700',
  outline: 'border border-navy-200 bg-white text-navy hover:border-navy-400 hover:bg-navy-50',
  // For dark (navy) surfaces — a separate variant avoids fighting the `outline`
  // background/text utilities, which would otherwise render white on white.
  outlineOnDark:
    'border border-navy-600 bg-transparent text-white hover:border-amber hover:bg-navy-800 hover:text-white',
  ghost: 'text-navy hover:bg-navy-50 active:bg-navy-100',
  danger: 'bg-danger text-white hover:bg-danger-600 active:bg-danger-700',
  link: 'h-auto p-0 text-navy underline underline-offset-4 hover:text-navy-600',
};

const SIZES: Record<ButtonSize, string> = {
  sm: 'h-9 px-3 text-sm',
  md: 'h-11 px-4 text-sm',
  lg: 'h-12 px-6 text-base',
};

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  fullWidth = false,
  leftIcon,
  rightIcon,
  className = '',
  children,
  disabled,
  type = 'button',
  ...rest
}: ButtonProps) {
  const isLink = variant === 'link';
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={[
        'inline-flex items-center justify-center gap-2 rounded-md font-medium transition-colors',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-2',
        'disabled:cursor-not-allowed disabled:opacity-60',
        isLink ? '' : SIZES[size],
        VARIANTS[variant],
        fullWidth ? 'w-full' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...rest}
    >
      {loading ? <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" /> : leftIcon}
      {children}
      {!loading && rightIcon}
    </button>
  );
}
