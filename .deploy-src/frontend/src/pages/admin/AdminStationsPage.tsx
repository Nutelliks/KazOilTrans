import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { z } from 'zod';
import { Eye, EyeOff, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useTranslation } from '@/i18n';
import { useAdminStations } from '@/hooks/useAdmin';
import { useCrudMutations } from '@/hooks/useCrud';
import { adminService } from '@/services/admin';
import { buildStationSchema } from '@/lib/validation';
import { formatDate } from '@/lib/format';
import { VERIFICATION_STATUSES } from '@/types';
import type { Station, StationPayload } from '@/types';
import { AdminPageHeader } from '@/components/common/AdminPageHeader';
import { PublishedBadge, VerificationBadge } from '@/components/common/StatusBadge';
import { AsyncBoundary } from '@/components/common/AsyncBoundary';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { DataTable } from '@/components/ui/Table';
import type { Column } from '@/components/ui/Table';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Pagination } from '@/components/ui/Pagination';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { ImageUploadField } from '@/components/forms/ImageUploadField';
import { useToast } from '@/components/ui/Toast';

type StationFormValues = z.infer<ReturnType<typeof buildStationSchema>>;

const EMPTY_FORM: StationFormValues = {
  name: '',
  address: '',
  city: '',
  region: '',
  latitude: '',
  longitude: '',
  description: '',
  image_url: '',
  verification_status: 'PENDING',
  is_published: false,
};

const PAGE_SIZE = 20;

export function AdminStationsPage() {
  const { t, lang } = useTranslation();
  const toast = useToast();

  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [city, setCity] = useState('');
  const [verification, setVerification] = useState('');
  const [page, setPage] = useState(1);

  const [editing, setEditing] = useState<Station | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [deleting, setDeleting] = useState<Station | null>(null);

  const params = useMemo(
    () => ({
      page,
      page_size: PAGE_SIZE,
      search: query || undefined,
      city: city || undefined,
      verification_status: (verification || undefined) as Station['verification_status'] | undefined,
    }),
    [page, query, city, verification],
  );

  const { data, isLoading, isError, refetch } = useAdminStations(params);

  const schema = buildStationSchema(t);
  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<StationFormValues>({
    resolver: zodResolver(schema),
    defaultValues: EMPTY_FORM,
  });

  useEffect(() => {
    if (editing) {
      reset({
        name: editing.name,
        address: editing.address,
        city: editing.city,
        region: editing.region,
        latitude: editing.latitude === null ? '' : String(editing.latitude),
        longitude: editing.longitude === null ? '' : String(editing.longitude),
        description: editing.description ?? '',
        image_url: editing.image_url ?? '',
        verification_status: editing.verification_status,
        is_published: editing.is_published,
      });
    } else {
      reset(EMPTY_FORM);
    }
  }, [editing, reset]);

  const crud = useCrudMutations<Station, StationPayload, StationPayload>({
    create: adminService.createStation,
    update: ({ id, payload }) => adminService.updateStation(id, payload),
    remove: adminService.deleteStation,
    invalidationKeys: [
      ['admin', 'stations'],
      ['stations'],
      ['admin', 'dashboard'],
    ],
  });

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const openEdit = (station: Station) => {
    setEditing(station);
    setFormOpen(true);
  };

  const onSubmit = handleSubmit(async (values) => {
    const payload: StationPayload = {
      name: values.name,
      address: values.address,
      city: values.city,
      region: values.region,
      latitude: values.latitude === '' || values.latitude === undefined ? null : Number(values.latitude),
      longitude:
        values.longitude === '' || values.longitude === undefined ? null : Number(values.longitude),
      description: values.description || null,
      image_url: values.image_url || null,
      verification_status: values.verification_status,
      is_published: values.is_published,
    };

    try {
      if (editing) {
        await crud.update.mutateAsync({ id: editing.id, payload });
        toast.success(t('common.success'));
      } else {
        await crud.create.mutateAsync(payload);
        toast.success(t('common.success'));
      }
      setFormOpen(false);
      setEditing(null);
    } catch {
      toast.error(t('common.errorDescription'));
    }
  });

  const confirmDelete = async () => {
    if (!deleting) return;
    try {
      await crud.remove.mutateAsync(deleting.id);
      toast.success(t('common.success'));
      setDeleting(null);
    } catch {
      toast.error(t('common.errorDescription'));
    }
  };

  const togglePublished = async (station: Station) => {
    try {
      await crud.update.mutateAsync({
        id: station.id,
        payload: { is_published: !station.is_published },
      });
      toast.success(t('common.success'));
    } catch {
      toast.error(t('common.errorDescription'));
    }
  };

  const items = data?.items ?? [];

  const columns: Column<Station>[] = [
    {
      key: 'name',
      header: t('admin.stations.name'),
      render: (station) => (
        <div>
          <p className="font-medium text-navy">{station.name}</p>
          <p className="text-xs text-navy-400">{station.address}</p>
        </div>
      ),
    },
    {
      key: 'city',
      header: t('common.city'),
      render: (station) => (
        <span>
          {station.city}, {station.region}
        </span>
      ),
    },
    {
      key: 'verification',
      header: t('admin.stations.verification'),
      render: (station) => <VerificationBadge status={station.verification_status} />,
    },
    {
      key: 'published',
      header: t('common.status'),
      render: (station) => <PublishedBadge isPublished={station.is_published} />,
    },
    {
      key: 'updated',
      header: t('common.updatedAt'),
      hideOnMobile: true,
      render: (station) => <span className="text-navy-500">{formatDate(station.updated_at, lang)}</span>,
    },
    {
      key: 'actions',
      header: t('common.actions'),
      render: (station) => (
        <div className="flex items-center justify-end gap-1">
          <button
            type="button"
            onClick={() => void togglePublished(station)}
            aria-label={
              station.is_published ? t('common.unpublished') : t('common.published')
            }
            title={station.is_published ? t('common.unpublished') : t('common.published')}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-navy-500 transition-colors hover:bg-surface-100 hover:text-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber"
          >
            {station.is_published ? (
              <Eye aria-hidden="true" className="h-4 w-4" />
            ) : (
              <EyeOff aria-hidden="true" className="h-4 w-4" />
            )}
          </button>
          <button
            type="button"
            onClick={() => openEdit(station)}
            aria-label={t('common.edit')}
            title={t('common.edit')}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-navy-500 transition-colors hover:bg-surface-100 hover:text-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber"
          >
            <Pencil aria-hidden="true" className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setDeleting(station)}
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
        title={t('admin.stations.title')}
        description={t('admin.stations.subtitle')}
        actions={
          <Button onClick={openCreate} leftIcon={<Plus aria-hidden="true" className="h-4 w-4" />}>
            {t('admin.stations.add')}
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
        <Select
          label={t('stations.filterCity')}
          value={city}
          onChange={(event) => setCity(event.target.value)}
          options={Array.from(new Set(items.map((station) => station.city)))
            .filter(Boolean)
            .map((value) => ({ value, label: value }))}
          placeholder={t('stations.allCities')}
          wrapperClassName="lg:w-56"
        />
        <Select
          label={t('stations.filterVerification')}
          value={verification}
          onChange={(event) => setVerification(event.target.value)}
          options={VERIFICATION_STATUSES.map((status) => ({
            value: status,
            label: t(`status.verification.${status}`),
          }))}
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
              setCity('');
              setVerification('');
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
        emptyTitle={t('admin.stations.emptyTitle')}
        emptyDescription={t('common.emptyDescription')}
      >
        <DataTable columns={columns} rows={items} rowKey={(station) => station.id} />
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
        title={editing ? t('admin.stations.edit') : t('admin.stations.add')}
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
          <div className="grid gap-5 sm:grid-cols-2">
            <Input
              label={t('admin.stations.name')}
              required
              error={errors.name?.message}
              {...register('name')}
            />
            <Input
              label={t('admin.stations.address')}
              required
              error={errors.address?.message}
              {...register('address')}
            />
            <Input
              label={t('admin.stations.city')}
              required
              error={errors.city?.message}
              {...register('city')}
            />
            <Input
              label={t('admin.stations.region')}
              required
              error={errors.region?.message}
              {...register('region')}
            />
            <Input
              label={t('admin.stations.latitude')}
              error={errors.latitude?.message}
              {...register('latitude')}
            />
            <Input
              label={t('admin.stations.longitude')}
              error={errors.longitude?.message}
              {...register('longitude')}
            />
          </div>

          <Select
            label={t('admin.stations.verification')}
            value={watch('verification_status')}
            onChange={(event) => setValue('verification_status', event.target.value as Station['verification_status'])}
            options={VERIFICATION_STATUSES.map((status) => ({
              value: status,
              label: t(`status.verification.${status}`),
            }))}
          />

          <Textarea
            label={t('admin.stations.description')}
            rows={3}
            error={errors.description?.message}
            {...register('description')}
          />

          <ImageUploadField
            label={t('admin.stations.image')}
            value={watch('image_url')}
            onChange={(url) => setValue('image_url', url ?? '')}
          />

          <label className="flex items-center gap-2.5 text-sm font-medium text-navy-700">
            <input
              type="checkbox"
              className="h-4 w-4 rounded border-surface-300 text-amber focus:ring-amber"
              {...register('is_published')}
            />
            {t('admin.stations.published')}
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
        onConfirm={() => void confirmDelete()}
      />
    </>
  );
}
