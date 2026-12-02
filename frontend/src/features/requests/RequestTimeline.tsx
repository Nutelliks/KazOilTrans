import { History } from 'lucide-react';
import { useTranslation } from '@/i18n';
import { formatDateTime } from '@/lib/format';
import { InquiryStatusBadge } from '@/components/common/StatusBadge';
import type { InquiryHistoryEntry } from '@/types';

export interface RequestTimelineProps {
  history: InquiryHistoryEntry[];
}

export function RequestTimeline({ history }: RequestTimelineProps) {
  const { t, lang } = useTranslation();

  if (history.length === 0) {
    return (
      <p className="rounded-lg border border-dashed border-surface-300 bg-surface-50 px-4 py-6 text-center text-sm text-navy-400">
        {t('admin.requests.noHistory')}
      </p>
    );
  }

  return (
    <ol className="relative space-y-4 border-l border-surface-300 pl-6">
      {history.map((entry) => (
        <li key={entry.id} className="relative">
          <span className="absolute -left-[31px] flex h-5 w-5 items-center justify-center rounded-full bg-navy text-white">
            <History aria-hidden="true" className="h-3 w-3" />
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {entry.from_status ? (
              <>
                <InquiryStatusBadge status={entry.from_status} />
                <span aria-hidden="true" className="text-navy-300">
                  →
                </span>
              </>
            ) : null}
            <InquiryStatusBadge status={entry.to_status} />
          </div>
          {entry.note ? (
            <p className="mt-1.5 text-sm leading-relaxed text-navy-600">{entry.note}</p>
          ) : null}
          <p className="mt-1 text-xs text-navy-400">
            {formatDateTime(entry.created_at, lang)}
            {entry.changed_by_name ? ` · ${entry.changed_by_name}` : ''}
          </p>
        </li>
      ))}
    </ol>
  );
}
