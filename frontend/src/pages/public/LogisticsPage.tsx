import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { z } from 'zod';
import { MapPin, Package, Truck } from 'lucide-react';
import { useTranslation } from '@/i18n';
import { useSubmitRequest } from '@/hooks/useForms';
import { buildLogisticsSchema } from '@/lib/validation';
import { PageHero } from '@/components/common/PageHero';
import { SectionHeading } from '@/components/common/SectionHeading';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { FormError, FormSuccess } from '@/components/forms/FormStatus';

type LogisticsValues = z.infer<ReturnType<typeof buildLogisticsSchema>>;

export function LogisticsPage() {
  const { t } = useTranslation();
  const [sent, setSent] = useState(false);
  const mutation = useSubmitRequest();

  const schema = buildLogisticsSchema(t);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<LogisticsValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      contact_name: '',
      company_name: '',
      phone: '',
      email: '',
      cargo_description: '',
      pickup_location: '',
      destination: '',
      extra_info: '',
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      await mutation.mutateAsync({
        type: 'LOGISTICS',
        contact_name: values.contact_name,
        company_name: values.company_name || undefined,
        phone: values.phone,
        email: values.email,
        cargo_description: values.cargo_description,
        pickup_location: values.pickup_location,
        destination: values.destination,
        extra_info: values.extra_info || undefined,
      });
      setSent(true);
      reset();
    } catch {
      setSent(false);
    }
  });

  return (
    <>
      <PageHero eyebrow={t('logistics.title')} title={t('logistics.subtitle')} />

      <section className="section-y">
        <div className="container-page grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <SectionHeading eyebrow={t('logistics.formTitle')} title={t('logistics.formText')} />

            <ul className="mt-8 space-y-4">
              <li className="flex items-start gap-3">
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-amber-100 text-amber-700">
                  <Truck aria-hidden="true" className="h-4 w-4" />
                </span>
                <p className="text-sm leading-relaxed text-navy-500">{t('home.logisticsText')}</p>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-amber-100 text-amber-700">
                  <Package aria-hidden="true" className="h-4 w-4" />
                </span>
                <p className="text-sm leading-relaxed text-navy-500">{t('forms.cargoDescription')}</p>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-amber-100 text-amber-700">
                  <MapPin aria-hidden="true" className="h-4 w-4" />
                </span>
                <p className="text-sm leading-relaxed text-navy-500">
                  {t('logistics.noDeliveryPriceNote')}
                </p>
              </li>
            </ul>

            <p className="mt-6 rounded-lg border border-surface-300 bg-white p-4 text-xs leading-relaxed text-navy-500">
              {t('logistics.noTrackingNote')}
            </p>
          </div>

          <div className="lg:col-span-7">
            <div className="card-surface p-6 sm:p-8">
              {sent ? (
                <div className="space-y-4">
                  <FormSuccess title={t('common.success')} description={t('logistics.formText')} />
                  <Button variant="outline" onClick={() => setSent(false)}>
                    {t('common.details')}
                  </Button>
                </div>
              ) : (
                <form onSubmit={onSubmit} noValidate className="space-y-5">
                  <div className="grid gap-5 sm:grid-cols-2">
                    <Input
                      label={t('forms.contactName')}
                      required
                      error={errors.contact_name?.message}
                      {...register('contact_name')}
                    />
                    <Input
                      label={t('forms.companyName')}
                      error={errors.company_name?.message}
                      {...register('company_name')}
                    />
                    <Input
                      label={t('forms.phone')}
                      required
                      type="tel"
                      placeholder="+7 700 000 00 00"
                      error={errors.phone?.message}
                      {...register('phone')}
                    />
                    <Input
                      label={t('forms.email')}
                      required
                      type="email"
                      placeholder="name@example.kz"
                      error={errors.email?.message}
                      {...register('email')}
                    />
                  </div>

                  <Textarea
                    label={t('forms.cargoDescription')}
                    required
                    rows={4}
                    placeholder={t('logistics.cargoPlaceholder')}
                    error={errors.cargo_description?.message}
                    {...register('cargo_description')}
                  />

                  <div className="grid gap-5 sm:grid-cols-2">
                    <Input
                      label={t('forms.pickupLocation')}
                      required
                      placeholder={t('logistics.pickupPlaceholder')}
                      error={errors.pickup_location?.message}
                      {...register('pickup_location')}
                    />
                    <Input
                      label={t('forms.destination')}
                      required
                      placeholder={t('logistics.destinationPlaceholder')}
                      error={errors.destination?.message}
                      {...register('destination')}
                    />
                  </div>

                  <Textarea
                    label={t('forms.extraInfo')}
                    rows={4}
                    error={errors.extra_info?.message}
                    {...register('extra_info')}
                  />

                  {mutation.isError ? (
                    <FormError
                      message={
                        mutation.error instanceof Error
                          ? mutation.error.message
                          : t('common.errorDescription')
                      }
                    />
                  ) : null}

                  <div className="flex flex-wrap items-center gap-3">
                    <Button type="submit" size="lg" loading={isSubmitting || mutation.isPending}>
                      {t('forms.sendInquiry')}
                    </Button>
                    <p className="text-xs text-navy-400">{t('common.required')}</p>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
