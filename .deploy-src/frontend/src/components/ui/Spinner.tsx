import { Loader2 } from 'lucide-react';

export interface SpinnerProps {
  className?: string;
  label: string;
}

export function Spinner({ className = 'h-5 w-5', label }: SpinnerProps) {
  return (
    <span role="status" aria-live="polite" className="inline-flex items-center gap-2">
      <Loader2 aria-hidden="true" className={`${className} animate-spin text-amber`} />
      {label ? <span className="text-sm text-navy-500">{label}</span> : null}
      <span className="sr-only">{label}</span>
    </span>
  );
}
