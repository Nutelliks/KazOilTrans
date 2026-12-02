import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { z } from 'zod';
import { Eye, EyeOff, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useTranslation } from '@/i18n';
import { useAdminServices } from '@/hooks/useAdmin';
import { useCrudMutations } from '@/hooks/useCrud';
import { adminService } from '@/services/admin';
import { buildServiceSchema } from '@/lib/validation';
import type { Service, ServicePayload } from '@/types';
import { AdminPageHeader } from '@/components/common/AdminPageHeader';
import { PublishedBadge } from '@/components/common/StatusBadge';
import { AsyncBoundary } from '@/components/common/AsyncBoundary';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { DataTable } from '@/components/ui/Table';
import type { Column } from '@/components/ui/Table';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Pagination } from '@/components/ui/Pagination';
import { Textarea } from '@/components/ui/Textarea';
import { ImageUploadField } from '@/components/forms/ImageUploadField';
import { useToast } from '@/components/ui/Toast';

type ServiceFormValues = z.infer<ReturnType<typeof buildServiceSchema>>;

const PAGE_SIZE = 20;

export function AdminServicesPage() {
  const { t } = useTranslation();
  const toast = useToast();

  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Service | null>(null);
  const [deleting, setDeleting] = useState<Service | null>(null);

  const params = useMemo(
    () => ({ page, page_size: PAGE_SIZE, search: query || undefined }),
    [page, query],
  );
  const { data, isLoading, isError, refetch } = useAdminServices(params);

  const schema = buildServiceSchema(t);
  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<ServiceFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: '',
      slug: '',
      summary: '',
      description: '',
      cta_text: '',
      cta_url: '',
      image_url: '',
      sort_order: '',
      is_published: false,
    },
  });

  useEffect(() => {
    if (editing) {
      reset({
        title: editing.title,
        slug: editing.slug,
        summary: editing.summary,
        description: editing.description,
        cta_text: editing.cta_text ?? '',
        cta_url: editing.cta_url ?? '',
        image_url: editing.image_url ?? '',
        sort_order: String(editing.sort_order),
        is_published: editing.is_published,
      });
    } else {
      reset({
        title: '',
        slug: '',
        summary: '',
        description: '',
        cta_text: '',
        cta_url: '',
        image_url: '',
        sort_order: '',
        is_published: false,
      });
    }
  }, [editing, reset]);

  const crud = useCrudMutations<Service, ServicePayload, ServicePayload>({
    create: adminService.createService,
    update: ({ id, payload }) => adminService.updateService(id, payload),
    remove: adminService.deleteService,
    invalidationKeys: [
      ['admin', 'services'],
      ['services'],
      ['admin', 'dashboard'],
    ],
  });

  const onSubmit = handleSubmit(async (values) => {
    const payload: ServicePayload = {
      title: values.title,
      slug: values.slug || undefined,
      summary: values.summary,
      description: values.description,
      cta_text: values.cta_text || null,
      cta_url: values.cta_url || null,
      image_url: values.image_url || null,
      sort_order: values.sort_order ? Number(values.sort_order) : undefined,
      is_published: values.is_published,
    };
    try {
      if (editing) {
        await crud.update.mutateAsync({ id: editing.id, payload });
      } else {
        await crud.create.mutateAsync(payload);
      }
      toast.success(t('common.success'));
      setFormOpen(false);
      setEditing(null);
    } catch {
      toast.error(t('common.errorDescription'));
    }
  });

  const togglePublished = async (service: Service) => {
    try {
      await crud.update.mutateAsync({
        id: service.id,
        payload: { is_published: !service.is_published },
      });
      toast.success(t('common.success'));
    } catch {
      toast.error(t('common.errorDescription'));
    }
  };

  const items = data?.items ?? [];

  const columns: Column<Service>[] = [
    {
      key: 'title',
      header: t('admin.services.title'),
      render: (service) => (
        <div>
          <p className="font-medium text-navy">{service.title}</p>
          <p className="text-xs text-navy-400">{service.summary.slice(0, 60)}</p>
        </div>
      ),
    },
    {
      key: 'sort_order',
      header: t('common.sortOrder'),
      render: (service) => <span>{service.sort_order}</span>,
    },
    {
      key: 'published',
      header: t('common.status'),
      render: (service) => <PublishedBadge isPublished={service.is_published} />,
    },
    {
      key: 'actions',
      header: t('common.actions'),
      render: (service) => (
        <div className="flex items-center justify-end gap-1">
          <button
            type="button"
            onClick={() => void togglePublished(service)}
            aria-label={service.is_published ? t('common.unpublished') : t('common.published')}
            title={service.is_published ? t('common.unpublished') : t('common.published')}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-navy-500 transition-colors hover:bg-surface-100 hover:text-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber"
          >
            {service.is_published ? (
              <Eye aria-hidden="true" className="h-4 w-4" />
            ) : (
              <EyeOff aria-hidden="true" className="h-4 w-4" />
            )}
          </button>
          <button
            type="button"
            onClick={() => {
              setEditing(service);
              setFormOpen(true);
            }}
            aria-label={t('common.edit')}
            title={t('common.edit')}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-navy-500 transition-colors hover:bg-surface-100 hover:text-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber"
          >
            <Pencil aria-hidden="true" className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setDeleting(service)}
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
      <AdminPageHeader
        title={t('admin.services.title')}
        description={t('admin.services.subtitle')}
        actions={
          <Button
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
            leftIcon={<Plus aria-hidden="true" className="h-4 w-4" />}
          >
            {t('admin.services.add')}
          </Button>
        }
      />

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
        emptyTitle={t('admin.services.emptyTitle')}
        emptyDescription={t('common.emptyDescription')}
      >
        <DataTable columns={columns} rows={items} rowKey={(service) => service.id} />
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
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditing(null);
        }}
        title={editing ? t('admin.services.edit') : t('admin.services.add')}
        closeLabel={t('common.close')}
        size="lg"
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => {
                setFormOpen(false);
                setEditing(null);
              }}
            >
              {t('common.cancel')}
            </Button>
            <Button onClick={onSubmit} loading={isSubmitting || crud.create.isPending || crud.update.isPending}>
              {t('common.save')}
            </Button>
          </>
        }
      >
        <form onSubmit={onSubmit} noValidate className="space-y-5">
          <Input label={t('admin.services.fieldTitle')} required error={errors.title?.message} {...register('title')} />
          <Input label={t('common.slug')} error={errors.slug?.message} {...register('slug')} />
          <Textarea
            label={t('admin.services.summary')}
            required
            rows={2}
            error={errors.summary?.message}
            {...register('summary')}
          />
          <Textarea
            label={t('admin.services.description')}
            required
            rows={5}
            error={errors.description?.message}
            {...register('description')}
          />
          <div className="grid gap-5 sm:grid-cols-2">
            <Input label={t('admin.services.ctaText')} error={errors.cta_text?.message} {...register('cta_text')} />
            <Input label={t('admin.services.ctaUrl')} error={errors.cta_url?.message} {...register('cta_url')} />
          </div>
          <Input
            label={t('common.sortOrder')}
            type="number"
            error={errors.sort_order?.message}
            {...register('sort_order')}
          />

          <ImageUploadField
            label={t('admin.services.image')}
            value={watch('image_url')}
            onChange={(url) => setValue('image_url', url ?? '')}
          />

          <label className="flex items-center gap-2.5 text-sm font-medium text-navy-700">
            <input
              type="checkbox"
              className="h-4 w-4 rounded border-surface-300 text-amber focus:ring-amber"
              {...register('is_published')}
            />
            {t('admin.services.published')}
          </label>
        </form>
      </Modal>

      <ConfirmDialog
        open={deleting !== null}
        title={t('common.deleteConfirmTitle')}
        description={t('common.deleteConfirmText')}
        confirmLabel={t('common.delete')}
        cancelLabel={t('common.cancel')}
        loading={crud.remove.isPending}
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          if (!deleting) return;
          void crud.remove
            .mutateAsync(deleting.id)
            .then(() => {
              toast.success(t('common.success'));
              setDeleting(null);
            })
            .catch(() => toast.error(t('common.errorDescription')));
        }}
      />
    </>
  );
}
