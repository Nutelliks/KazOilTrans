import { AlertCircle, RefreshCw } from 'lucide-react';
import { Button } from './Button';

export interface ErrorStateProps {
  title: string;
  description?: string;
  onRetry?: () => void;
  retryLabel?: string;
  className?: string;
}

export function ErrorState({
  title,
  description,
  onRetry,
  retryLabel,
  className = '',
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={`flex flex-col items-center justify-center rounded-xl border border-danger-100 bg-danger-50/60 px-6 py-12 text-center ${className}`}
    >
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-danger-50 text-danger">
        <AlertCircle aria-hidden="true" className="h-6 w-6" />
      </span>
      <h3 className="mt-4 text-base font-semibold text-navy">{title}</h3>
      {description ? <p className="mt-1 max-w-md text-sm text-navy-600">{description}</p> : null}
      {onRetry && retryLabel ? (
        <Button variant="outline" className="mt-5" onClick={onRetry} leftIcon={<RefreshCw aria-hidden="true" className="h-4 w-4" />}>
          {retryLabel}
        </Button>
      ) : null}
    </div>
  );
}
