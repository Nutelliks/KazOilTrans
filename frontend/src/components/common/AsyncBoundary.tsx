import type { ReactNode } from 'react';
import { Skeleton } from '@/components/ui/Skeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { EmptyState } from '@/components/ui/EmptyState';
import { useTranslation } from '@/i18n';

export interface AsyncBoundaryProps {
  isLoading: boolean;
  isError: boolean;
  isEmpty: boolean;
  onRetry?: () => void;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: ReactNode;
  skeleton?: ReactNode;
  children: ReactNode;
}

/**
 * Standard loading / error / empty handling shared by every data-driven block.
 */
export function AsyncBoundary({
  isLoading,
  isError,
  isEmpty,
  onRetry,
  emptyTitle,
  emptyDescription,
  emptyAction,
  skeleton,
  children,
}: AsyncBoundaryProps) {
  const { t } = useTranslation();

  if (isLoading) {
    return <>{skeleton ?? <Skeleton className="h-40 w-full" />}</>;
  }

  if (isError) {
    return (
      <ErrorState
        title={t('common.errorTitle')}
        description={t('common.errorDescription')}
        onRetry={onRetry}
        retryLabel={t('common.retry')}
      />
    );
  }

  if (isEmpty) {
    return (
      <EmptyState
        title={emptyTitle ?? t('common.emptyTitle')}
        description={emptyDescription ?? t('common.emptyDescription')}
        action={emptyAction}
      />
    );
  }

  return <>{children}</>;
}
