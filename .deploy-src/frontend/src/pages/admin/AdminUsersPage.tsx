import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { z } from 'zod';
import { KeyRound, Pencil, Plus, Search, Trash2, UserCheck, UserX } from 'lucide-react';
import { useTranslation } from '@/i18n';
import { useAdminUsers, useDeleteUser, useResetUserPassword } from '@/hooks/useAdmin';
import { useCrudMutations } from '@/hooks/useCrud';
import { adminService } from '@/services/admin';
import { buildUserSchema } from '@/lib/validation';
import { formatDate } from '@/lib/format';
import { USER_ROLES } from '@/types';
import type { User, UserCreatePayload, UserUpdatePayload, UserRole } from '@/types';
import { useAuth } from '@/store/auth';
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

type UserFormValues = z.infer<ReturnType<typeof buildUserSchema>>;

const PAGE_SIZE = 20;

export function AdminUsersPage() {
  const { t, lang } = useTranslation();
  const toast = useToast();
  const { user: currentUser, isAdmin } = useAuth();

  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<User | null>(null);
  const [deleting, setDeleting] = useState<User | null>(null);
  const [resetting, setResetting] = useState<User | null>(null);
  const [newPassword, setNewPassword] = useState('');

  const params = useMemo(
    () => ({ page, page_size: PAGE_SIZE, search: query || undefined }),
    [page, query],
  );
  const { data, isLoading, isError, refetch } = useAdminUsers(params);

  const schema = buildUserSchema(t);
  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<UserFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      email: '',
      full_name: '',
      password: '',
      role: 'EDITOR',
      is_active: true,
    },
  });

  useEffect(() => {
    if (editing) {
      reset({
        email: editing.email,
        full_name: editing.full_name,
        password: '',
        role: editing.role,
        is_active: editing.is_active,
      });
    } else {
      reset({ email: '', full_name: '', password: '', role: 'EDITOR', is_active: true });
    }
  }, [editing, reset]);

  const crud = useCrudMutations<User, UserCreatePayload, UserUpdatePayload>({
    create: adminService.createUser,
    update: ({ id, payload }) => adminService.updateUser(id, payload),
    remove: (id: number) => adminService.deleteUser(id, currentUser?.id ?? -1),
    invalidationKeys: [['admin', 'users']],
  });

  const deleteUser = useDeleteUser();
  const resetPassword = useResetUserPassword();

  const onSubmit = handleSubmit(async (values) => {
    try {
      if (editing) {
        const payload: UserUpdatePayload = {
          email: values.email,
          full_name: values.full_name,
          role: values.role,
          is_active: values.is_active,
        };
        if (values.password) payload.password = values.password;
        await crud.update.mutateAsync({ id: editing.id, payload });
      } else {
        await crud.create.mutateAsync({
          email: values.email,
          full_name: values.full_name,
          password: values.password,
          role: values.role,
          is_active: values.is_active,
        });
      }
      toast.success(t('common.success'));
      setFormOpen(false);
      setEditing(null);
    } catch {
      toast.error(t('common.errorDescription'));
    }
  });

  const toggleActive = async (target: User) => {
    try {
      await crud.update.mutateAsync({
        id: target.id,
        payload: { is_active: !target.is_active },
      });
      toast.success(t('common.success'));
    } catch {
      toast.error(t('common.errorDescription'));
    }
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    try {
      await deleteUser.mutateAsync(deleting.id);
      toast.success(t('common.success'));
      setDeleting(null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('common.errorDescription'));
    }
  };

  const confirmReset = async () => {
    if (!resetting) return;
    try {
      await resetPassword.mutateAsync({ id: resetting.id, newPassword });
      toast.success(t('common.success'));
      setResetting(null);
      setNewPassword('');
    } catch {
      toast.error(t('common.errorDescription'));
    }
  };

  const items = data?.items ?? [];

  const columns: Column<User>[] = [
    {
      key: 'full_name',
      header: t('admin.users.fullName'),
      render: (target) => (
        <div>
          <p className="font-medium text-navy">{target.full_name}</p>
          <p className="text-xs text-navy-400">{target.email}</p>
        </div>
      ),
    },
    {
      key: 'role',
      header: t('admin.users.role'),
      render: (target) => (
        <Badge tone={target.role === 'ADMIN' ? 'accent' : 'neutral'}>
          {t(`status.role.${target.role}`)}
        </Badge>
      ),
    },
    {
      key: 'is_active',
      header: t('admin.users.isActive'),
      render: (target) => (
        <Badge tone={target.is_active ? 'success' : 'neutral'}>
          {target.is_active ? t('common.yes') : t('common.no')}
        </Badge>
      ),
    },
    {
      key: 'created_at',
      header: t('common.createdAt'),
      hideOnMobile: true,
      render: (target) => <span className="text-navy-500">{formatDate(target.created_at, lang)}</span>,
    },
    {
      key: 'actions',
      header: t('common.actions'),
      render: (target) => (
        <div className="flex items-center justify-end gap-1">
          <button
            type="button"
            onClick={() => void toggleActive(target)}
            aria-label={target.is_active ? t('common.no') : t('common.yes')}
            title={target.is_active ? t('admin.users.isActive') : t('admin.users.isActive')}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-navy-500 transition-colors hover:bg-surface-100 hover:text-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber"
          >
            {target.is_active ? (
              <UserCheck aria-hidden="true" className="h-4 w-4" />
            ) : (
              <UserX aria-hidden="true" className="h-4 w-4" />
            )}
          </button>
          <button
            type="button"
            onClick={() => {
              setResetting(target);
              setNewPassword('');
            }}
            aria-label={t('admin.users.resetPassword')}
            title={t('admin.users.resetPassword')}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-navy-500 transition-colors hover:bg-surface-100 hover:text-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber"
          >
            <KeyRound aria-hidden="true" className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              setEditing(target);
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
            onClick={() => setDeleting(target)}
            disabled={target.id === currentUser?.id}
            aria-label={t('common.delete')}
            title={
              target.id === currentUser?.id ? t('admin.users.cannotDeleteSelf') : t('common.delete')
            }
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-navy-500 transition-colors hover:bg-danger-50 hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Trash2 aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>
      ),
      className: 'text-right',
    },
  ];

  if (!isAdmin) {
    return (
      <>
        <AdminPageHeader title={t('admin.users.title')} description={t('admin.users.subtitle')} />
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-6">
          <p className="text-sm font-semibold text-navy">{t('admin.users.adminOnly')}</p>
          <p className="mt-1 text-sm text-navy-600">{t('admin.users.adminOnlyText')}</p>
        </div>
      </>
    );
  }

  return (
    <>
      <AdminPageHeader
        title={t('admin.users.title')}
        description={t('admin.users.subtitle')}
        actions={
          <Button
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
            leftIcon={<Plus aria-hidden="true" className="h-4 w-4" />}
          >
            {t('admin.users.add')}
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
        emptyTitle={t('admin.users.emptyTitle')}
        emptyDescription={t('common.emptyDescription')}
      >
        <DataTable columns={columns} rows={items} rowKey={(target) => target.id} />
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
        title={editing ? t('admin.users.edit') : t('admin.users.add')}
        closeLabel={t('common.close')}
        size="md"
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
          <Input label={t('admin.users.email')} required type="email" error={errors.email?.message} {...register('email')} />
          <Input
            label={t('admin.users.fullName')}
            required
            error={errors.full_name?.message}
            {...register('full_name')}
          />
          <Input
            label={t('admin.users.password')}
            type="password"
            required={!editing}
            hint={editing ? t('validation.passwordMin') : undefined}
            error={errors.password?.message}
            {...register('password')}
          />
          <Select
            label={t('admin.users.role')}
            value={watch('role')}
            onChange={(event) => setValue('role', event.target.value as UserRole)}
            options={USER_ROLES.map((role) => ({ value: role, label: t(`status.role.${role}`) }))}
          />
          <label className="flex items-center gap-2.5 text-sm font-medium text-navy-700">
            <input
              type="checkbox"
              className="h-4 w-4 rounded border-surface-300 text-amber focus:ring-amber"
              {...register('is_active')}
            />
            {t('admin.users.isActive')}
          </label>
        </form>
      </Modal>

      <Modal
        open={resetting !== null}
        onClose={() => {
          setResetting(null);
          setNewPassword('');
        }}
        title={t('admin.users.resetTitle')}
        closeLabel={t('common.close')}
        size="sm"
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => {
                setResetting(null);
                setNewPassword('');
              }}
            >
              {t('common.cancel')}
            </Button>
            <Button
              onClick={() => void confirmReset()}
              loading={resetPassword.isPending}
              disabled={newPassword.length < 8}
            >
              {t('common.confirm')}
            </Button>
          </>
        }
      >
        <Input
          label={t('admin.users.resetNewPassword')}
          type="password"
          value={newPassword}
          onChange={(event) => setNewPassword(event.target.value)}
          hint={t('validation.passwordMin')}
        />
      </Modal>

      <ConfirmDialog
        open={deleting !== null}
        title={t('admin.users.deleteTitle')}
        description={t('common.deleteConfirmText')}
        confirmLabel={t('common.delete')}
        cancelLabel={t('common.cancel')}
        loading={deleteUser.isPending}
        onCancel={() => setDeleting(null)}
        onConfirm={() => void confirmDelete()}
      />
    </>
  );
}
