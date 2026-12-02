import { FlaskConical } from 'lucide-react';
import { useTranslation } from '@/i18n';
import { isDemoMode } from '@/lib/env';

export interface DemoNoticeProps {
  variant?: 'bar' | 'panel';
  className?: string;
}

/**
 * Persistent, clearly visible notice that the site is serving demonstration data.
 * Rendered on every public page and on the admin dashboard.
 */
export function DemoNotice({ variant = 'bar', className = '' }: DemoNoticeProps) {
  const { t } = useTranslation();

  if (!isDemoMode()) return null;

  if (variant === 'panel') {
    return (
      <div
        role="note"
        className={`flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50 p-5 sm:flex-row sm:items-center sm:justify-between ${className}`}
      >
        <div className="flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-700">
            <FlaskConical aria-hidden="true" className="h-5 w-5" />
          </span>
          <div>
            <p className="text-sm font-semibold text-navy">{t('common.demoNoticeTitle')}</p>
            <p className="mt-1 max-w-2xl text-sm leading-relaxed text-navy-600">
              {t('common.demoNoticeText')}
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      role="note"
      className={`border-b border-amber-200 bg-amber-50 ${className}`}
    >
      <div className="container-page flex flex-wrap items-center justify-center gap-x-2 gap-y-1 py-2 text-center text-xs text-navy-700 sm:text-sm">
        <FlaskConical aria-hidden="true" className="h-4 w-4 shrink-0 text-amber-600" />
        <span className="font-semibold">{t('common.demoNoticeTitle')}</span>
        <span className="hidden text-navy-500 sm:inline">·</span>
        <span className="text-navy-600">{t('common.demoNoticeText')}</span>
      </div>
    </div>
  );
}
