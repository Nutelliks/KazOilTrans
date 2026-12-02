import { Link } from 'react-router-dom';
import {
  Building2,
  CheckCircle2,
  FileText,
  Inbox,
  Mail,
  Newspaper,
  Package,
  TrendingUp,
  XCircle,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from '@/i18n';
import { useDashboard } from '@/hooks/useAdmin';
import { formatDateTime, formatNumber } from '@/lib/format';
import { AdminPageHeader } from '@/components/common/AdminPageHeader';
import { DemoNotice } from '@/components/common/DemoNotice';
import { AsyncBoundary } from '@/components/common/AsyncBoundary';
import { InquiryStatusBadge, InquiryTypeBadge } from '@/components/common/StatusBadge';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';

interface MetricCardProps {
  label: string;
  value: number;
  icon: ReactNode;
  tone?: 'default' | 'accent';
}

function MetricCard({ label, value, icon, tone = 'default' }: MetricCardProps) {
  return (
    <div className="card-surface flex items-center gap-4 p-5">
      <span
        className={
          tone === 'accent'
            ? 'flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-700'
            : 'flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-surface-100 text-navy-500'
        }
      >
        {icon}
      </span>
      <div className="min-w-0">
        <p className="truncate text-xs uppercase tracking-wide text-navy-400">{label}</p>
        <p className="mt-0.5 text-2xl font-semibold tracking-tight text-navy">{formatNumber(value)}</p>
      </div>
    </div>
  );
}

interface BreakdownBarProps {
  label: string;
  value: number;
  max: number;
}

function BreakdownBar({ label, value, max }: BreakdownBarProps) {
  const width = max > 0 ? Math.round((value / max) * 100) : 0;
  return (
    <div>
      <div className="flex items-center justify-between text-sm">
        <span className="text-navy-600">{label}</span>
        <span className="font-medium text-navy">{formatNumber(value)}</span>
      </div>
      <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-surface-200">
        <div className="h-full rounded-full bg-amber" style={{ width: `${width}%` }} />
      </div>
    </div>
  );
}

export function AdminDashboardPage() {
  const { t, lang } = useTranslation();
  const { data, isLoading, isError, refetch } = useDashboard();

  const typeMax = Math.max(...Object.values(data?.inquiries_by_type ?? { WHOLESALE: 0 }), 1);
  const statusMax = Math.max(...Object.values(data?.inquiries_by_status ?? { NEW: 0 }), 1);
  const trendMax = Math.max(...(data?.monthly_trend ?? []).map((point) => point.total), 1);

  return (
    <>
      <AdminPageHeader title={t('admin.dashboard.title')} description={t('admin.dashboard.subtitle')} />

      <div className="mb-6">
        <DemoNotice variant="panel" />
      </div>

      <AsyncBoundary
        isLoading={isLoading}
        isError={isError}
        isEmpty={false}
        onRetry={() => void refetch()}
        skeleton={
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, index) => (
              <Skeleton key={index} className="h-24 w-full" />
            ))}
          </div>
        }
      >
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard
              label={t('admin.dashboard.totalInquiries')}
              value={data?.total_inquiries ?? 0}
              icon={<FileText aria-hidden="true" className="h-5 w-5" />}
              tone="accent"
            />
            <MetricCard
              label={t('admin.dashboard.newInquiries')}
              value={data?.new_inquiries ?? 0}
              icon={<Inbox aria-hidden="true" className="h-5 w-5" />}
            />
            <MetricCard
              label={t('admin.dashboard.inProgress')}
              value={data?.in_progress_inquiries ?? 0}
              icon={<TrendingUp aria-hidden="true" className="h-5 w-5" />}
            />
            <MetricCard
              label={t('admin.dashboard.completed')}
              value={data?.completed_inquiries ?? 0}
              icon={<CheckCircle2 aria-hidden="true" className="h-5 w-5" />}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard
              label={t('admin.dashboard.rejected')}
              value={data?.rejected_inquiries ?? 0}
              icon={<XCircle aria-hidden="true" className="h-5 w-5" />}
            />
            <MetricCard
              label={t('admin.dashboard.totalMessages')}
              value={data?.total_messages ?? 0}
              icon={<Mail aria-hidden="true" className="h-5 w-5" />}
            />
            <MetricCard
              label={t('admin.dashboard.unreadMessages')}
              value={data?.unread_messages ?? 0}
              icon={<Mail aria-hidden="true" className="h-5 w-5" />}
            />
            <MetricCard
              label={t('admin.dashboard.totalStations')}
              value={data?.total_stations ?? 0}
              icon={<Building2 aria-hidden="true" className="h-5 w-5" />}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <MetricCard
              label={t('admin.dashboard.totalProducts')}
              value={data?.total_products ?? 0}
              icon={<Package aria-hidden="true" className="h-5 w-5" />}
            />
            <MetricCard
              label={t('admin.dashboard.totalServices')}
              value={data?.total_services ?? 0}
              icon={<Package aria-hidden="true" className="h-5 w-5" />}
            />
            <MetricCard
              label={t('admin.dashboard.totalNews')}
              value={data?.total_news ?? 0}
              icon={<Newspaper aria-hidden="true" className="h-5 w-5" />}
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <h2 className="text-base font-semibold text-navy">{t('admin.dashboard.inquiriesByType')}</h2>
              <div className="mt-5 space-y-4">
                {(['WHOLESALE', 'LOGISTICS', 'GENERAL'] as const).map((type) => (
                  <BreakdownBar
                    key={type}
                    label={t(`status.inquiryType.${type}`)}
                    value={data?.inquiries_by_type?.[type] ?? 0}
                    max={typeMax}
                  />
                ))}
              </div>
            </Card>

            <Card>
              <h2 className="text-base font-semibold text-navy">{t('admin.dashboard.inquiriesByStatus')}</h2>
              <div className="mt-5 space-y-4">
                {(['NEW', 'IN_PROGRESS', 'COMPLETED', 'REJECTED'] as const).map((status) => (
                  <BreakdownBar
                    key={status}
                    label={t(`status.inquiryStatus.${status}`)}
                    value={data?.inquiries_by_status?.[status] ?? 0}
                    max={statusMax}
                  />
                ))}
              </div>
            </Card>
          </div>

          <Card padded={false}>
            <div className="border-b border-surface-200 px-5 py-4">
              <h2 className="text-base font-semibold text-navy">{t('admin.dashboard.monthlyTrend')}</h2>
            </div>
            {(data?.monthly_trend ?? []).length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-navy-400">{t('admin.dashboard.noData')}</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[560px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-surface-200 bg-surface-50">
                      <th scope="col" className="px-5 py-3 text-xs font-semibold uppercase tracking-wide text-navy-500">
                        {t('admin.dashboard.trendMonth')}
                      </th>
                      <th scope="col" className="px-5 py-3 text-xs font-semibold uppercase tracking-wide text-navy-500">
                        {t('status.inquiryType.WHOLESALE')}
                      </th>
                      <th scope="col" className="px-5 py-3 text-xs font-semibold uppercase tracking-wide text-navy-500">
                        {t('status.inquiryType.LOGISTICS')}
                      </th>
                      <th scope="col" className="px-5 py-3 text-xs font-semibold uppercase tracking-wide text-navy-500">
                        {t('status.inquiryType.GENERAL')}
                      </th>
                      <th scope="col" className="px-5 py-3 text-xs font-semibold uppercase tracking-wide text-navy-500">
                        {t('admin.dashboard.trendTotal')}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-surface-200">
                    {(data?.monthly_trend ?? []).map((point) => (
                      <tr key={point.month}>
                        <td className="px-5 py-3 font-medium text-navy">{point.month}</td>
                        <td className="px-5 py-3 text-navy-600">{formatNumber(point.wholesale)}</td>
                        <td className="px-5 py-3 text-navy-600">{formatNumber(point.logistics)}</td>
                        <td className="px-5 py-3 text-navy-600">{formatNumber(point.general)}</td>
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-3">
                            <span className="w-8 font-medium text-navy">{formatNumber(point.total)}</span>
                            <span className="h-2 w-24 overflow-hidden rounded-full bg-surface-200">
                              <span
                                className="block h-full rounded-full bg-amber"
                                style={{ width: `${Math.round((point.total / trendMax) * 100)}%` }}
                              />
                            </span>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card padded={false}>
              <div className="flex items-center justify-between border-b border-surface-200 px-5 py-4">
                <h2 className="text-base font-semibold text-navy">{t('admin.dashboard.recentInquiries')}</h2>
                <Link to="/admin/requests" className="text-sm font-medium text-navy-600 hover:text-navy">
                  {t('common.details')}
                </Link>
              </div>
              {(data?.recent_inquiries ?? []).length === 0 ? (
                <p className="px-5 py-8 text-center text-sm text-navy-400">{t('admin.dashboard.noData')}</p>
              ) : (
                <ul className="divide-y divide-surface-200">
                  {(data?.recent_inquiries ?? []).map((inquiry) => (
                    <li key={inquiry.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-navy">{inquiry.contact_name}</p>
                        <p className="truncate text-xs text-navy-400">
                          {inquiry.company_name ?? '—'} · {formatDateTime(inquiry.created_at, lang)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <InquiryTypeBadge type={inquiry.type} />
                        <InquiryStatusBadge status={inquiry.status} />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card padded={false}>
              <div className="flex items-center justify-between border-b border-surface-200 px-5 py-4">
                <h2 className="text-base font-semibold text-navy">{t('admin.dashboard.recentMessages')}</h2>
                <Link to="/admin/messages" className="text-sm font-medium text-navy-600 hover:text-navy">
                  {t('common.details')}
                </Link>
              </div>
              {(data?.recent_messages ?? []).length === 0 ? (
                <p className="px-5 py-8 text-center text-sm text-navy-400">{t('admin.dashboard.noData')}</p>
              ) : (
                <ul className="divide-y divide-surface-200">
                  {(data?.recent_messages ?? []).map((message) => (
                    <li key={message.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-navy">{message.name}</p>
                        <p className="truncate text-xs text-navy-400">
                          {message.subject ?? '—'} · {formatDateTime(message.created_at, lang)}
                        </p>
                      </div>
                      <span
                        className={
                          message.is_read
                            ? 'text-xs font-medium text-navy-400'
                            : 'text-xs font-semibold text-amber-700'
                        }
                      >
                        {message.is_read ? t('admin.messages.read') : t('admin.messages.unread')}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        </div>
      </AsyncBoundary>
    </>
  );
}
