import type { HTMLAttributes, ReactNode } from 'react';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  padded?: boolean;
  interactive?: boolean;
}

export function Card({ children, className = '', padded = true, interactive = false, ...rest }: CardProps) {
  return (
    <div
      className={[
        'rounded-xl border border-surface-300 bg-white shadow-card',
        padded ? 'p-5 sm:p-6' : '',
        interactive
          ? 'transition-shadow duration-200 hover:shadow-card-hover focus-within:shadow-card-hover'
          : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...rest}
    >
      {children}
    </div>
  );
}

export interface CardHeaderProps {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  className?: string;
}

export function CardHeader({ title, description, actions, className = '' }: CardHeaderProps) {
  return (
    <div className={`mb-4 flex flex-wrap items-start justify-between gap-3 ${className}`}>
      <div>
        <h3 className="text-base font-semibold text-navy">{title}</h3>
        {description ? <p className="mt-1 text-sm text-navy-500">{description}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
    </div>
  );
}
