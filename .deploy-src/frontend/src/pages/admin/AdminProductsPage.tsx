import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { z } from 'zod';
import { Eye, EyeOff, Pencil, Plus, Search, Tags, Trash2 } from 'lucide-react';
import { useTranslation } from '@/i18n';
import { useAdminCategories, useAdminProducts } from '@/hooks/useAdmin';
import { useCrudMutations } from '@/hooks/useCrud';
import { adminService } from '@/services/admin';
import { buildCategorySchema, buildProductSchema, parseSpecs, stringifySpecs } from '@/lib/validation';
import type { Product, ProductCategory, ProductCategoryPayload, ProductPayload } from '@/types';
import { AdminPageHeader } from '@/components/common/AdminPageHeader';
import { PublishedBadge } from '@/components/common/StatusBadge';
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
import { Textarea } from '@/components/ui/Textarea';
import { ImageUploadField } from '@/components/forms/ImageUploadField';
import { useToast } from '@/components/ui/Toast';

type ProductFormValues = z.infer<ReturnType<typeof buildProductSchema>>;
type CategoryFormValues = z.infer<ReturnType<typeof buildCategorySchema>>;

const PAGE_SIZE = 20;

export function AdminProductsPage() {
  const { t } = useTranslation();
  const toast = useToast();

  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState<Product | null>(null);
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<ProductCategory | null>(null);
  const [deletingCategory, setDeletingCategory] = useState<ProductCategory | null>(null);

  const params = useMemo(
    () => ({
      page,
      page_size: PAGE_SIZE,
      search: query || undefined,
      category_id: categoryId ? Number(categoryId) : undefined,
    }),
    [page, query, categoryId],
  );

  const { data, isLoading, isError, refetch } = useAdminProducts(params);
  const { data: categories } = useAdminCategories();

  const schema = buildProductSchema(t);
  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: '',
      slug: '',
      category_id: '',
      description: '',
      specs: '',
      image_url: '',
      is_published: false,
    },
  });

  const categorySchema = buildCategorySchema(t);
  const {
    register: registerCategory,
    handleSubmit: handleSubmitCategory,
    reset: resetCategory,
    formState: { errors: categoryErrors, isSubmitting: isSubmittingCategory },
  } = useForm<CategoryFormValues>({
    resolver: zodResolver(categorySchema),
    defaultValues: { name: '', slug: '', code: '', description: '', sort_order: '' },
  });

  useEffect(() => {
    if (editing) {
      reset({
        name: editing.name,
        slug: editing.slug,
        category_id: editing.category_id === null ? '' : String(editing.category_id),
        description: editing.description,
        specs: stringifySpecs(editing.specs),
        image_url: editing.image_url ?? '',
        is_published: editing.is_published,
      });
    } else {
      reset({
        name: '',
        slug: '',
        category_id: '',
        description: '',
        specs: '',
        image_url: '',
        is_published: false,
      });
    }
  }, [editing, reset]);

  useEffect(() => {
    resetCategory(
      editingCategory
        ? {
            name: editingCategory.name,
            slug: editingCategory.slug,
            code: editingCategory.code,
            description: editingCategory.description ?? '',
            sort_order: String(editingCategory.sort_order),
          }
        : { name: '', slug: '', code: '', description: '', sort_order: '' },
    );
  }, [editingCategory, resetCategory]);

  const crud = useCrudMutations<Product, ProductPayload, ProductPayload>({
    create: adminService.createProduct,
    update: ({ id, payload }) => adminService.updateProduct(id, payload),
    remove: adminService.deleteProduct,
    invalidationKeys: [
      ['admin', 'products'],
      ['products'],
      ['admin', 'dashboard'],
    ],
  });

  const categoryCrud = useCrudMutations<ProductCategory, ProductCategoryPayload, ProductCategoryPayload>({
    create: adminService.createCategory,
    update: ({ id, payload }) => adminService.updateCategory(id, payload),
    remove: adminService.deleteCategory,
    invalidationKeys: [
      ['admin', 'product-categories'],
      ['product-categories'],
      ['admin', 'products'],
    ],
  });

  const onSubmit = handleSubmit(async (values) => {
    const payload: ProductPayload = {
      name: values.name,
      slug: values.slug || undefined,
      category_id: values.category_id ? Number(values.category_id) : null,
      description: values.description,
      specs: parseSpecs(values.specs ?? ''),
      image_url: values.image_url || null,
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

  const onSubmitCategory = handleSubmitCategory(async (values) => {
    const payload: ProductCategoryPayload = {
      name: values.name,
      slug: values.slug || undefined,
      code: values.code,
      description: values.description || null,
      sort_order: values.sort_order ? Number(values.sort_order) : undefined,
    };
    try {
      if (editingCategory) {
        await categoryCrud.update.mutateAsync({ id: editingCategory.id, payload });
      } else {
        await categoryCrud.create.mutateAsync(payload);
      }
      toast.success(t('common.success'));
      setCategoryOpen(false);
      setEditingCategory(null);
    } catch {
      toast.error(t('common.errorDescription'));
    }
  });

  const togglePublished = async (product: Product) => {
    try {
      await crud.update.mutateAsync({
        id: product.id,
        payload: { is_published: !product.is_published },
      });
      toast.success(t('common.success'));
    } catch {
      toast.error(t('common.errorDescription'));
    }
  };

  const items = data?.items ?? [];

  const columns: Column<Product>[] = [
    {
      key: 'name',
      header: t('admin.products.name'),
      render: (product) => (
        <div>
          <p className="font-medium text-navy">{product.name}</p>
          <p className="text-xs text-navy-400">{product.description.slice(0, 60)}</p>
        </div>
      ),
    },
    {
      key: 'category',
      header: t('admin.products.category'),
      render: (product) =>
        product.category_name ? <Badge tone="accent">{product.category_name}</Badge> : '—',
    },
    {
      key: 'published',
      header: t('common.status'),
      render: (product) => <PublishedBadge isPublished={product.is_published} />,
    },
    {
      key: 'actions',
      header: t('common.actions'),
      render: (product) => (
        <div className="flex items-center justify-end gap-1">
          <button
            type="button"
            onClick={() => void togglePublished(product)}
            aria-label={product.is_published ? t('common.unpublished') : t('common.published')}
            title={product.is_published ? t('common.unpublished') : t('common.published')}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-navy-500 transition-colors hover:bg-surface-100 hover:text-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber"
          >
            {product.is_published ? (
              <Eye aria-hidden="true" className="h-4 w-4" />
            ) : (
              <EyeOff aria-hidden="true" className="h-4 w-4" />
            )}
          </button>
          <button
            type="button"
            onClick={() => {
              setEditing(product);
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
            onClick={() => setDeleting(product)}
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
        title={t('admin.products.title')}
        description={t('admin.products.subtitle')}
        actions={
          <>
            <Button
              variant="outline"
              onClick={() => {
                setEditingCategory(null);
                setCategoryOpen(true);
              }}
              leftIcon={<Tags aria-hidden="true" className="h-4 w-4" />}
            >
              {t('admin.products.addCategory')}
            </Button>
            <Button
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
              leftIcon={<Plus aria-hidden="true" className="h-4 w-4" />}
            >
              {t('admin.products.add')}
            </Button>
          </>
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
          label={t('admin.products.category')}
          value={categoryId}
          onChange={(event) => setCategoryId(event.target.value)}
          options={(categories ?? []).map((category) => ({ value: String(category.id), label: category.name }))}
          placeholder={t('products.allCategories')}
          wrapperClassName="lg:w-64"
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
              setCategoryId('');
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
        emptyTitle={t('admin.products.emptyTitle')}
        emptyDescription={t('common.emptyDescription')}
      >
        <DataTable columns={columns} rows={items} rowKey={(product) => product.id} />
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

      {/* Categories */}
      <div className="mt-10">
        <h2 className="text-base font-semibold text-navy">{t('admin.products.categoriesTitle')}</h2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {(categories ?? []).map((category) => (
            <li key={category.id} className="card-surface flex items-center justify-between gap-3 p-4">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-navy">{category.name}</p>
                <p className="text-xs text-navy-400">{category.code}</p>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setEditingCategory(category);
                    setCategoryOpen(true);
                  }}
                  aria-label={t('common.edit')}
                  title={t('common.edit')}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md text-navy-500 transition-colors hover:bg-surface-100 hover:text-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber"
                >
                  <Pencil aria-hidden="true" className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setDeletingCategory(category)}
                  aria-label={t('common.delete')}
                  title={t('common.delete')}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md text-navy-500 transition-colors hover:bg-danger-50 hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber"
                >
                  <Trash2 aria-hidden="true" className="h-4 w-4" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      </div>

      {/* Product form */}
      <Modal
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditing(null);
        }}
        title={editing ? t('admin.products.edit') : t('admin.products.add')}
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
            <Input label={t('admin.products.name')} required error={errors.name?.message} {...register('name')} />
            <Input label={t('common.slug')} error={errors.slug?.message} {...register('slug')} />
          </div>

          <Select
            label={t('admin.products.category')}
            value={watch('category_id')}
            onChange={(event) => setValue('category_id', event.target.value)}
            options={(categories ?? []).map((category) => ({ value: String(category.id), label: category.name }))}
            placeholder={t('forms.selectPlaceholder')}
          />

          <Textarea
            label={t('admin.products.description')}
            required
            rows={4}
            error={errors.description?.message}
            {...register('description')}
          />

          <Textarea
            label={t('admin.products.specs')}
            rows={4}
            hint={t('forms.specsHint')}
            error={errors.specs?.message}
            {...register('specs')}
          />

          <ImageUploadField
            label={t('admin.products.image')}
            value={watch('image_url')}
            onChange={(url) => setValue('image_url', url ?? '')}
          />

          <label className="flex items-center gap-2.5 text-sm font-medium text-navy-700">
            <input
              type="checkbox"
              className="h-4 w-4 rounded border-surface-300 text-amber focus:ring-amber"
              {...register('is_published')}
            />
            {t('admin.products.published')}
          </label>
        </form>
      </Modal>

      {/* Category form */}
      <Modal
        open={categoryOpen}
        onClose={() => {
          setCategoryOpen(false);
          setEditingCategory(null);
        }}
        title={editingCategory ? t('admin.products.editCategory') : t('admin.products.addCategory')}
        closeLabel={t('common.close')}
        size="sm"
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => {
                setCategoryOpen(false);
                setEditingCategory(null);
              }}
            >
              {t('common.cancel')}
            </Button>
            <Button
              onClick={onSubmitCategory}
              loading={isSubmittingCategory || categoryCrud.create.isPending || categoryCrud.update.isPending}
            >
              {t('common.save')}
            </Button>
          </>
        }
      >
        <form onSubmit={onSubmitCategory} noValidate className="space-y-5">
          <Input
            label={t('admin.products.categoryName')}
            required
            error={categoryErrors.name?.message}
            {...registerCategory('name')}
          />
          <Input
            label={t('admin.products.categoryCode')}
            required
            error={categoryErrors.code?.message}
            {...registerCategory('code')}
          />
          <Input label={t('common.slug')} error={categoryErrors.slug?.message} {...registerCategory('slug')} />
          <Input
            label={t('common.sortOrder')}
            type="number"
            error={categoryErrors.sort_order?.message}
            {...registerCategory('sort_order')}
          />
          <Textarea
            label={t('common.description')}
            rows={3}
            error={categoryErrors.description?.message}
            {...registerCategory('description')}
          />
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

      <ConfirmDialog
        open={deletingCategory !== null}
        title={t('common.deleteConfirmTitle')}
        description={t('common.deleteConfirmText')}
        confirmLabel={t('common.delete')}
        cancelLabel={t('common.cancel')}
        loading={categoryCrud.remove.isPending}
        onCancel={() => setDeletingCategory(null)}
        onConfirm={() => {
          if (!deletingCategory) return;
          void categoryCrud.remove
            .mutateAsync(deletingCategory.id)
            .then(() => {
              toast.success(t('common.success'));
              setDeletingCategory(null);
            })
            .catch(() => toast.error(t('common.errorDescription')));
        }}
      />
    </>
  );
}
