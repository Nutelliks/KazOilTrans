import { useMemo, useState } from 'react';
import { Eye, Mail, MailOpen, Search, Trash2 } from 'lucide-react';
import { useTranslation } from '@/i18n';
import { useAdminMessages, useDeleteMessage, useUpdateMessage } from '@/hooks/useAdmin';
import { formatDateTime } from '@/lib/format';
import { AdminPageHeader } from '@/components/common/AdminPageHeader';
import { AsyncBoundary } from '@/components/common/AsyncBoundary';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { DataTable } from '@/components/ui/Table';
import type { Column } from '@/components/ui/Table';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Pagination } from '@/components/ui/Pagination';
import { Select } from '@/components/ui/Select';
import { useToast } from '@/components/ui/Toast';
import type { ContactMessage } from '@/types';

const PAGE_SIZE = 20;

export function AdminMessagesPage() {
  const { t, lang } = useTranslation();
  const toast = useToast();

  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [readFilter, setReadFilter] = useState('');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<ContactMessage | null>(null);
  const [deleting, setDeleting] = useState<ContactMessage | null>(null);

  const params = useMemo(
    () => ({
      page,
      page_size: PAGE_SIZE,
      search: query || undefined,
      is_read: readFilter === '' ? undefined : readFilter === 'true',
    }),
    [page, query, readFilter],
  );

  const { data, isLoading, isError, refetch } = useAdminMessages(params);
  const updateMessage = useUpdateMessage();
  const deleteMessage = useDeleteMessage();

  const items = data?.items ?? [];

  const toggleRead = async (message: ContactMessage) => {
    try {
      await updateMessage.mutateAsync({ id: message.id, isRead: !message.is_read });
      toast.success(t('common.success'));
      setSelected((current) =>
        current && current.id === message.id ? { ...current, is_read: !current.is_read } : current,
      );
    } catch {
      toast.error(t('common.errorDescription'));
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    try {
      await deleteMessage.mutateAsync(deleting.id);
      toast.success(t('common.success'));
      setDeleting(null);
      setSelected(null);
    } catch {
      toast.error(t('common.errorDescription'));
    }
  };

  const columns: Column<ContactMessage>[] = [
    {
      key: 'name',
      header: t('common.name'),
      render: (message) => (
        <div>
          <p className="font-medium text-navy">{message.name}</p>
          <p className="text-xs text-navy-400">{message.email}</p>
        </div>
      ),
    },
    {
      key: 'subject',
      header: t('forms.subject'),
      render: (message) => (
        <span className="text-navy-600">{message.subject ?? '—'}</span>
      ),
    },
    {
      key: 'is_read',
      header: t('common.status'),
      render: (message) => (
        <Badge tone={message.is_read ? 'neutral' : 'accent'}>
          {message.is_read ? t('admin.messages.read') : t('admin.messages.unread')}
        </Badge>
      ),
    },
    {
      key: 'created',
      header: t('common.createdAt'),
      hideOnMobile: true,
      render: (message) => (
        <span className="text-navy-500">{formatDateTime(message.created_at, lang)}</span>
      ),
    },
    {
      key: 'actions',
      header: t('common.actions'),
      render: (message) => (
        <div className="flex items-center justify-end gap-1">
          <button
            type="button"
            onClick={() => setSelected(message)}
            aria-label={t('common.view')}
            title={t('common.view')}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-navy-500 transition-colors hover:bg-surface-100 hover:text-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber"
          >
            <Eye aria-hidden="true" className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => void toggleRead(message)}
            aria-label={message.is_read ? t('admin.messages.markUnread') : t('admin.messages.markRead')}
            title={message.is_read ? t('admin.messages.markUnread') : t('admin.messages.markRead')}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-navy-500 transition-colors hover:bg-surface-100 hover:text-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber"
          >
            {message.is_read ? (
              <Mail aria-hidden="true" className="h-4 w-4" />
            ) : (
              <MailOpen aria-hidden="true" className="h-4 w-4" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setDeleting(message)}
            aria-label={t('common.delete')}
            title={t('common.delete')}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-navy-500 transition-colors hover:bg-danger-50 hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber"
          >
            <Trash2 aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>
      ),
      className: 'text-right',
    },
  ];

  return (
    <>
      <AdminPageHeader title={t('admin.messages.title')} description={t('admin.messages.subtitle')} />

      <form
        className="card-surface mb-6 flex flex-col gap-4 p-5 lg:flex-row lg:items-end"
        onSubmit={(event) => {
          event.preventDefault();
          setPage(1);
          setQuery(search.trim());
        }}
      >
        <Input
          label={t('common.search')}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          wrapperClassName="flex-1"
        />
        <Select
          label={t('common.status')}
          value={readFilter}
          onChange={(event) => setReadFilter(event.target.value)}
          options={[
            { value: 'false', label: t('admin.messages.unread') },
            { value: 'true', label: t('admin.messages.read') },
          ]}
          placeholder={t('common.all')}
          wrapperClassName="lg:w-56"
        />
        <div className="flex gap-2">
          <Button type="submit" leftIcon={<Search aria-hidden="true" className="h-4 w-4" />}>
            {t('common.search')}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setSearch('');
              setQuery('');
              setReadFilter('');
              setPage(1);
            }}
          >
            {t('common.reset')}
          </Button>
        </div>
      </form>

      <AsyncBoundary
        isLoading={isLoading}
        isError={isError}
        isEmpty={items.length === 0}
        onRetry={() => void refetch()}
        emptyTitle={t('admin.messages.emptyTitle')}
        emptyDescription={t('admin.messages.emptyText')}
      >
        <DataTable
          columns={columns}
          rows={items}
          rowKey={(message) => message.id}
          onRowClick={(message) => setSelected(message)}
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
        open={selected !== null}
        onClose={() => setSelected(null)}
        title={t('admin.messages.detailTitle')}
        description={selected?.subject ?? undefined}
        closeLabel={t('common.close')}
        size="md"
        footer={
          selected ? (
            <>
              <Button
                variant="outline"
                onClick={() => void toggleRead(selected)}
                loading={updateMessage.isPending}
              >
                {selected.is_read ? t('admin.messages.markUnread') : t('admin.messages.markRead')}
              </Button>
              <Button variant="danger" onClick={() => setDeleting(selected)}>
                {t('common.delete')}
              </Button>
            </>
          ) : null
        }
      >
        {selected ? (
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="text-xs uppercase tracking-wide text-navy-400">{t('common.name')}</p>
                <p className="mt-0.5 text-sm text-navy-800">{selected.name}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-navy-400">{t('forms.email')}</p>
                <p className="mt-0.5 text-sm text-navy-800">
                  <a href={`mailto:${selected.email}`} className="hover:text-navy-600">
                    {selected.email}
                  </a>
                </p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-navy-400">{t('forms.phone')}</p>
                <p className="mt-0.5 text-sm text-navy-800">{selected.phone ?? '—'}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-wide text-navy-400">{t('common.createdAt')}</p>
                <p className="mt-0.5 text-sm text-navy-800">{formatDateTime(selected.created_at, lang)}</p>
              </div>
            </div>
            <div className="rounded-lg bg-surface-50 p-4">
              <p className="whitespace-pre-line text-sm leading-relaxed text-navy-700">
                {selected.message}
              </p>
            </div>
          </div>
        ) : null}
      </Modal>

      <ConfirmDialog
        open={deleting !== null}
        title={t('common.deleteConfirmTitle')}
        description={t('common.deleteConfirmText')}
        confirmLabel={t('common.delete')}
        cancelLabel={t('common.cancel')}
        loading={deleteMessage.isPending}
        onCancel={() => setDeleting(null)}
        onConfirm={() => void confirmDelete()}
      />
    </>
  );
}
