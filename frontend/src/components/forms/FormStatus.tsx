import { CheckCircle2, XCircle } from 'lucide-react';

export interface FormSuccessProps {
  title: string;
  description?: string;
}

export function FormSuccess({ title, description }: FormSuccessProps) {
  return (
    <div
      role="status"
      className="flex flex-col items-center justify-center rounded-xl border border-success-100 bg-success-50 px-6 py-10 text-center"
    >
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-success-100 text-success-700">
        <CheckCircle2 aria-hidden="true" className="h-6 w-6" />
      </span>
      <h3 className="mt-4 text-base font-semibold text-navy">{title}</h3>
      {description ? <p className="mt-1 max-w-md text-sm text-navy-600">{description}</p> : null}
    </div>
  );
}

export interface FormErrorProps {
  message: string;
}

export function FormError({ message }: FormErrorProps) {
  return (
    <div
      role="alert"
      className="flex items-start gap-3 rounded-lg border border-danger-100 bg-danger-50 px-4 py-3 text-sm text-danger-700"
    >
      <XCircle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
      <span>{message}</span>
    </div>
  );
}
