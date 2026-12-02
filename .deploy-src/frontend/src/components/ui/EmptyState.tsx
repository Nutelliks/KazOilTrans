import type { ReactNode } from 'react';
import { Inbox } from 'lucide-react';

export interface EmptyStateProps {
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  icon?: ReactNode;
  className?: string;
}

export function EmptyState({ title, description, action, icon, className = '' }: EmptyStateProps) {
  return (
    <div
      className={`flex flex-col items-center justify-center rounded-xl border border-dashed border-surface-300 bg-white px-6 py-12 text-center ${className}`}
    >
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-surface-100 text-navy-300">
        {icon ?? <Inbox aria-hidden="true" className="h-6 w-6" />}
      </span>
      <h3 className="mt-4 text-base font-semibold text-navy">{title}</h3>
      {description ? <p className="mt-1 max-w-md text-sm text-navy-500">{description}</p> : null}
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}
