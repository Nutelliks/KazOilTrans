import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { z } from 'zod';
import { Save } from 'lucide-react';
import { useTranslation } from '@/i18n';
import { useAdminSettings, useUpdateSettings } from '@/hooks/useAdmin';
import { buildSettingsSchema } from '@/lib/validation';
import { AsyncBoundary } from '@/components/common/AsyncBoundary';
import { AdminPageHeader } from '@/components/common/AdminPageHeader';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';

type SettingsFormValues = z.infer<ReturnType<typeof buildSettingsSchema>>;

const toLines = (values: string[] | undefined): string => (values ?? []).join('\n');
const toList = (text: string): string[] =>
  text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

export function AdminSettingsPage() {
  const { t } = useTranslation();
  const toast = useToast();
  const { data, isLoading, isError, refetch } = useAdminSettings();
  const updateSettings = useUpdateSettings();
  const [saved, setSaved] = useState(false);

  const schema = buildSettingsSchema(t);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<SettingsFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      company_name: '',
      legal_name: '',
      director: '',
      registration_date: '',
      main_activity: '',
      activities: '',
      mission: '',
      values: '',
      phone: '',
      email: '',
      address: '',
      working_hours: '',
      map_latitude: '',
      map_longitude: '',
      disclaimer: '',
    },
  });

  useEffect(() => {
    if (!data) return;
    reset({
      company_name: data.company_name,
      legal_name: data.legal_name,
      director: data.director,
      registration_date: data.registration_date,
      main_activity: data.main_activity,
      activities: toLines(data.activities),
      mission: data.mission,
      values: toLines(data.values),
      phone: data.phone,
      email: data.email,
      address: data.address,
      working_hours: data.working_hours,
      map_latitude: data.map_latitude === null ? '' : String(data.map_latitude),
      map_longitude: data.map_longitude === null ? '' : String(data.map_longitude),
      disclaimer: data.disclaimer,
    });
  }, [data, reset]);

  const onSubmit = handleSubmit(async (values) => {
    try {
      await updateSettings.mutateAsync({
        company_name: values.company_name,
        legal_name: values.legal_name,
        director: values.director,
        registration_date: values.registration_date,
        main_activity: values.main_activity,
        activities: toList(values.activities),
        mission: values.mission,
        values: toList(values.values),
        phone: values.phone,
        email: values.email,
        address: values.address,
        working_hours: values.working_hours,
        map_latitude:
          values.map_latitude === '' || values.map_latitude === undefined
            ? null
            : Number(values.map_latitude),
        map_longitude:
          values.map_longitude === '' || values.map_longitude === undefined
            ? null
            : Number(values.map_longitude),
        disclaimer: values.disclaimer,
      });
      setSaved(true);
      toast.success(t('admin.settings.saved'));
    } catch {
      toast.error(t('common.errorDescription'));
    }
  });

  return (
    <>
      <AdminPageHeader title={t('admin.settings.title')} description={t('admin.settings.subtitle')} />

      <AsyncBoundary
        isLoading={isLoading}
        isError={isError}
        isEmpty={false}
        onRetry={() => void refetch()}
        skeleton={
          <div className="card-surface space-y-5 p-6">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-24 w-full" />
          </div>
        }
      >
        <form onSubmit={onSubmit} noValidate className="card-surface space-y-6 p-6">
          <div className="grid gap-5 sm:grid-cols-2">
            <Input
              label={t('admin.settings.companyName')}
              required
              error={errors.company_name?.message}
              {...register('company_name')}
            />
            <Input
              label={t('admin.settings.legalName')}
              required
              error={errors.legal_name?.message}
              {...register('legal_name')}
            />
            <Input
              label={t('admin.settings.director')}
              error={errors.director?.message}
              {...register('director')}
            />
            <Input
              label={t('admin.settings.registrationDate')}
              placeholder="YYYY-MM-DD"
              error={errors.registration_date?.message}
              {...register('registration_date')}
            />
          </div>

          <Textarea
            label={t('admin.settings.mainActivity')}
            rows={2}
            error={errors.main_activity?.message}
            {...register('main_activity')}
          />

          <div className="grid gap-5 sm:grid-cols-2">
            <Textarea
              label={t('admin.settings.activities')}
              rows={5}
              hint={t('forms.activitiesHint')}
              error={errors.activities?.message}
              {...register('activities')}
            />
            <Textarea
              label={t('admin.settings.values')}
              rows={5}
              hint={t('forms.valuesHint')}
              error={errors.values?.message}
              {...register('values')}
            />
          </div>

          <Textarea
            label={t('admin.settings.mission')}
            rows={4}
            error={errors.mission?.message}
            {...register('mission')}
          />

          <div className="grid gap-5 sm:grid-cols-2">
            <Input
              label={t('admin.settings.phone')}
              type="tel"
              error={errors.phone?.message}
              {...register('phone')}
            />
            <Input
              label={t('admin.settings.email')}
              type="email"
              error={errors.email?.message}
              {...register('email')}
            />
            <Input
              label={t('admin.settings.address')}
              error={errors.address?.message}
              {...register('address')}
            />
            <Input
              label={t('admin.settings.workingHours')}
              error={errors.working_hours?.message}
              {...register('working_hours')}
            />
            <Input
              label={t('admin.settings.latitude')}
              error={errors.map_latitude?.message}
              {...register('map_latitude')}
            />
            <Input
              label={t('admin.settings.longitude')}
              error={errors.map_longitude?.message}
              {...register('map_longitude')}
            />
          </div>

          <Textarea
            label={t('admin.settings.disclaimer')}
            rows={3}
            error={errors.disclaimer?.message}
            {...register('disclaimer')}
          />

          <div className="flex flex-wrap items-center gap-3 border-t border-surface-200 pt-5">
            <Button type="submit" loading={isSubmitting || updateSettings.isPending} leftIcon={<Save aria-hidden="true" className="h-4 w-4" />}>
              {t('common.save')}
            </Button>
            {saved ? <p className="text-sm text-success-700">{t('admin.settings.saved')}</p> : null}
          </div>
        </form>
      </AsyncBoundary>
    </>
  );
}
