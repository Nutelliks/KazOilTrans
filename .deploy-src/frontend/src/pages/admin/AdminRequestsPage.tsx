import { useEffect, useMemo, useState } from 'react';
import { Eye, Filter, Search } from 'lucide-react';
import { useTranslation } from '@/i18n';
import { useAdminRequest, useAdminRequests, useAddRequestNote, useUpdateRequestStatus } from '@/hooks/useAdmin';
import { formatDateTime } from '@/lib/format';
import { INQUIRY_STATUSES, INQUIRY_TYPES } from '@/types';
import type { Inquiry, InquiryStatus } from '@/types';
import { AdminPageHeader } from '@/components/common/AdminPageHeader';
import { InquiryStatusBadge, InquiryTypeBadge } from '@/components/common/StatusBadge';
import { AsyncBoundary } from '@/components/common/AsyncBoundary';
import { Button } from '@/components/ui/Button';
import { DataTable } from '@/components/ui/Table';
import type { Column } from '@/components/ui/Table';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Pagination } from '@/components/ui/Pagination';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { Spinner } from '@/components/ui/Spinner';
import { useToast } from '@/components/ui/Toast';
import { RequestTimeline } from '@/features/requests/RequestTimeline';

const PAGE_SIZE = 20;

interface DetailRowProps {
  label: string;
  value: string | number | null | undefined;
}

function DetailRow({ label, value }: DetailRowProps) {
  return (
    <div>
      <p className="text-xs uppercase tracking-wide text-navy-400">{label}</p>
      <p className="mt-0.5 text-sm text-navy-800">{value === null || value === undefined || value === '' ? '—' : value}</p>
    </div>
  );
}

export function AdminRequestsPage() {
  const { t, lang } = useTranslation();
  const toast = useToast();

  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [type, setType] = useState('');
  const [status, setStatus] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const [statusDraft, setStatusDraft] = useState<InquiryStatus>('NEW');
  const [statusNote, setStatusNote] = useState('');
  const [noteDraft, setNoteDraft] = useState('');

  const params = useMemo(
    () => ({
      page,
      page_size: PAGE_SIZE,
      search: query || undefined,
      type: (type || undefined) as Inquiry['type'] | undefined,
      status: (status || undefined) as InquiryStatus | undefined,
      date_from: dateFrom || undefined,
      date_to: dateTo || undefined,
    }),
    [page, query, type, status, dateFrom, dateTo],
  );

  const { data, isLoading, isError, refetch } = useAdminRequests(params);
  const { data: detail, isLoading: detailLoading } = useAdminRequest(selectedId);
  const updateStatus = useUpdateRequestStatus();
  const addNote = useAddRequestNote();

  useEffect(() => {
    if (detail) {
      setStatusDraft(detail.status);
      setStatusNote('');
    }
  }, [detail]);

  const resetFilters = () => {
    setSearch('');
    setQuery('');
    setType('');
    setStatus('');
    setDateFrom('');
    setDateTo('');
    setPage(1);
  };

  const submitStatus = async () => {
    if (!selectedId) return;
    try {
      await updateStatus.mutateAsync({
        id: selectedId,
        status: statusDraft,
        note: statusNote.trim() || undefined,
      });
      toast.success(t('common.success'));
      setStatusNote('');
    } catch {
      toast.error(t('common.errorDescription'));
    }
  };

  const submitNote = async () => {
    if (!selectedId || !noteDraft.trim()) return;
    try {
      await addNote.mutateAsync({ id: selectedId, note: noteDraft.trim() });
      toast.success(t('common.success'));
      setNoteDraft('');
    } catch {
      toast.error(t('common.errorDescription'));
    }
  };

  const items = data?.items ?? [];

  const columns: Column<Inquiry>[] = [
    {
      key: 'id',
      header: 'ID',
      render: (inquiry) => <span className="font-mono text-xs text-navy-500">#{inquiry.id}</span>,
    },
    {
      key: 'type',
      header: t('common.type'),
      render: (inquiry) => <InquiryTypeBadge type={inquiry.type} />,
    },
    {
      key: 'contact',
      header: t('admin.requests.contact'),
      render: (inquiry) => (
        <div>
          <p className="font-medium text-navy">{inquiry.contact_name}</p>
          <p className="text-xs text-navy-400">{inquiry.company_name ?? inquiry.phone}</p>
        </div>
      ),
    },
    {
      key: 'status',
      header: t('common.status'),
      render: (inquiry) => <InquiryStatusBadge status={inquiry.status} />,
    },
    {
      key: 'created',
      header: t('common.createdAt'),
      hideOnMobile: true,
      render: (inquiry) => (
        <span className="text-navy-500">{formatDateTime(inquiry.created_at, lang)}</span>
      ),
    },
    {
      key: 'actions',
      header: t('common.actions'),
      render: (inquiry) => (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => setSelectedId(inquiry.id)}
            aria-label={t('common.view')}
            title={t('common.view')}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-navy-500 transition-colors hover:bg-surface-100 hover:text-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber"
          >
            <Eye aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>
      ),
      className: 'text-right',
    },
  ];

  return (
    <>
      <AdminPageHeader title={t('admin.requests.title')} description={t('admin.requests.subtitle')} />

      <form
        className="card-surface mb-6 grid gap-4 p-5 sm:grid-cols-2 xl:grid-cols-6"
        onSubmit={(event) => {
          event.preventDefault();
          setPage(1);
          setQuery(search.trim());
        }}
      >
        <Input
          label={t('common.search')}
          placeholder={t('admin.requests.searchPlaceholder')}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          wrapperClassName="sm:col-span-2"
        />
        <Select
          label={t('admin.requests.filterType')}
          value={type}
          onChange={(event) => setType(event.target.value)}
          options={INQUIRY_TYPES.map((value) => ({ value, label: t(`status.inquiryType.${value}`) }))}
          placeholder={t('common.all')}
        />
        <Select
          label={t('admin.requests.filterStatus')}
          value={status}
          onChange={(event) => setStatus(event.target.value)}
          options={INQUIRY_STATUSES.map((value) => ({ value, label: t(`status.inquiryStatus.${value}`) }))}
          placeholder={t('common.all')}
        />
        <Input
          label={t('admin.requests.filterDateFrom')}
          type="date"
          value={dateFrom}
          onChange={(event) => setDateFrom(event.target.value)}
        />
        <Input
          label={t('admin.requests.filterDateTo')}
          type="date"
          value={dateTo}
          onChange={(event) => setDateTo(event.target.value)}
        />
        <div className="flex gap-2 sm:col-span-2 xl:col-span-6">
          <Button type="submit" leftIcon={<Search aria-hidden="true" className="h-4 w-4" />}>
            {t('common.apply')}
          </Button>
          <Button type="button" variant="outline" leftIcon={<Filter aria-hidden="true" className="h-4 w-4" />} onClick={resetFilters}>
            {t('common.reset')}
          </Button>
        </div>
      </form>

      <AsyncBoundary
        isLoading={isLoading}
        isError={isError}
        isEmpty={items.length === 0}
        onRetry={() => void refetch()}
        emptyTitle={t('admin.requests.emptyTitle')}
        emptyDescription={t('admin.requests.emptyText')}
      >
        <DataTable
          columns={columns}
          rows={items}
          rowKey={(inquiry) => inquiry.id}
          onRowClick={(inquiry) => setSelectedId(inquiry.id)}
        />
      </AsyncBoundary>

      {data && data.total > 0 ? (
        <div className="mt-6">
          <Pagination
            page={data.page}
            pages={data.pages}
            total={data.total}
            pageSize={data.page_size}
            onPageChange={setPage}
            itemLabel={t('common.total').toLowerCase()}
            pageLabel={t('common.page')}
            ofLabel={t('common.of')}
            prevLabel={t('common.prev')}
            nextLabel={t('common.next')}
          />
        </div>
      ) : null}

      <Modal
        open={selectedId !== null}
        onClose={() => setSelectedId(null)}
        title={t('admin.requests.detailTitle')}
        closeLabel={t('common.close')}
        size="lg"
      >
        {detailLoading || !detail ? (
          <div className="flex justify-center py-10">
            <Spinner label={t('common.loading')} />
          </div>
        ) : (
          <div className="space-y-7">
            <div className="flex flex-wrap items-center gap-2">
              <InquiryTypeBadge type={detail.type} />
              <InquiryStatusBadge status={detail.status} />
              <span className="font-mono text-xs text-navy-400">#{detail.id}</span>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <DetailRow label={t('forms.contactName')} value={detail.contact_name} />
              <DetailRow label={t('admin.requests.company')} value={detail.company_name} />
              <DetailRow label={t('forms.phone')} value={detail.phone} />
              <DetailRow label={t('forms.email')} value={detail.email} />
              <DetailRow label={t('common.createdAt')} value={formatDateTime(detail.created_at, lang)} />
              <DetailRow label={t('common.updatedAt')} value={formatDateTime(detail.updated_at, lang)} />
            </div>

            {detail.type === 'WHOLESALE' ? (
              <div className="grid gap-4 rounded-lg bg-surface-50 p-4 sm:grid-cols-2">
                <DetailRow label={t('admin.requests.product')} value={detail.product_type} />
                <DetailRow label={t('admin.requests.quantity')} value={detail.quantity} />
              </div>
            ) : null}

            {detail.type === 'LOGISTICS' ? (
              <div className="grid gap-4 rounded-lg bg-surface-50 p-4 sm:grid-cols-2">
                <DetailRow label={t('admin.requests.pickup')} value={detail.pickup_location} />
                <DetailRow label={t('admin.requests.destination')} value={detail.destination} />
                <div className="sm:col-span-2">
                  <DetailRow label={t('admin.requests.cargo')} value={detail.cargo_description} />
                </div>
              </div>
            ) : null}

            {detail.message ? (
              <div>
                <h3 className="text-sm font-semibold text-navy">{t('admin.requests.message')}</h3>
                <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-navy-600">
                  {detail.message}
                </p>
              </div>
            ) : null}

            {detail.extra_info ? (
              <div>
                <h3 className="text-sm font-semibold text-navy">{t('admin.requests.extra')}</h3>
                <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-navy-600">
                  {detail.extra_info}
                </p>
              </div>
            ) : null}

            {/* Status change */}
            <div className="rounded-lg border border-surface-300 p-4">
              <h3 className="text-sm font-semibold text-navy">{t('admin.requests.changeStatus')}</h3>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <Select
                  label={t('common.status')}
                  value={statusDraft}
                  onChange={(event) => setStatusDraft(event.target.value as InquiryStatus)}
                  options={INQUIRY_STATUSES.map((value) => ({
                    value,
                    label: t(`status.inquiryStatus.${value}`),
                  }))}
                />
                <Input
                  label={t('admin.requests.statusNote')}
                  value={statusNote}
                  onChange={(event) => setStatusNote(event.target.value)}
                />
              </div>
              <Button
                className="mt-3"
                onClick={() => void submitStatus()}
                loading={updateStatus.isPending}
              >
                {t('common.save')}
              </Button>
            </div>

            {/* Internal notes */}
            <div className="rounded-lg border border-surface-300 p-4">
              <h3 className="text-sm font-semibold text-navy">{t('admin.requests.notes')}</h3>
              {detail.notes ? (
                <p className="mt-2 whitespace-pre-line rounded-md bg-surface-50 p-3 text-sm leading-relaxed text-navy-600">
                  {detail.notes}
                </p>
              ) : null}
              <Textarea
                className="mt-3"
                rows={3}
                placeholder={t('admin.requests.notesPlaceholder')}
                value={noteDraft}
                onChange={(event) => setNoteDraft(event.target.value)}
              />
              <Button
                className="mt-3"
                variant="outline"
                onClick={() => void submitNote()}
                loading={addNote.isPending}
                disabled={!noteDraft.trim()}
              >
                {t('admin.requests.addNote')}
              </Button>
            </div>

            {/* History */}
            <div>
              <h3 className="text-sm font-semibold text-navy">{t('admin.requests.statusHistory')}</h3>
              <div className="mt-3">
                <RequestTimeline history={detail.history} />
              </div>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
