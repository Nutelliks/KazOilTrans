import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { z } from 'zod';
import { Building2, Package, ShieldCheck } from 'lucide-react';
import { useTranslation } from '@/i18n';
import { useSubmitRequest } from '@/hooks/useForms';
import { buildWholesaleSchema } from '@/lib/validation';
import { PageHero } from '@/components/common/PageHero';
import { SectionHeading } from '@/components/common/SectionHeading';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { FormError, FormSuccess } from '@/components/forms/FormStatus';

type WholesaleValues = z.infer<ReturnType<typeof buildWholesaleSchema>>;

export function WholesalePage() {
  const { t } = useTranslation();
  const [sent, setSent] = useState(false);
  const mutation = useSubmitRequest();

  const schema = buildWholesaleSchema(t);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<WholesaleValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      contact_name: '',
      company_name: '',
      phone: '',
      email: '',
      product_type: '',
      quantity: '',
      message: '',
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      await mutation.mutateAsync({
        type: 'WHOLESALE',
        contact_name: values.contact_name,
        company_name: values.company_name || undefined,
        phone: values.phone,
        email: values.email,
        product_type: values.product_type,
        quantity: Number(values.quantity),
        message: values.message || undefined,
      });
      setSent(true);
      reset();
    } catch {
      setSent(false);
    }
  });

  return (
    <>
      <PageHero eyebrow={t('wholesale.title')} title={t('wholesale.subtitle')} />

      <section className="section-y">
        <div className="container-page grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <SectionHeading eyebrow={t('wholesale.formTitle')} title={t('wholesale.formText')} />

            <ul className="mt-8 space-y-4">
              <li className="flex items-start gap-3">
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-amber-100 text-amber-700">
                  <Package aria-hidden="true" className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-medium text-navy">{t('home.wholesaleTitle')}</p>
                  <p className="mt-0.5 text-sm leading-relaxed text-navy-500">
                    {t('home.wholesaleText')}
                  </p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-amber-100 text-amber-700">
                  <Building2 aria-hidden="true" className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-medium text-navy">{t('admin.requests.company')}</p>
                  <p className="mt-0.5 text-sm leading-relaxed text-navy-500">
                    {t('admin.requests.filterType')}
                  </p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-amber-100 text-amber-700">
                  <ShieldCheck aria-hidden="true" className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-medium text-navy">{t('wholesale.noPricesNote')}</p>
                </div>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-7">
            <div className="card-surface p-6 sm:p-8">
              {sent ? (
                <div className="space-y-4">
                  <FormSuccess
                    title={t('common.success')}
                    description={t('wholesale.formText')}
                  />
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
                      placeholder={t('forms.contactName')}
                      error={errors.contact_name?.message}
                      {...register('contact_name')}
                    />
                    <Input
                      label={t('forms.companyName')}
                      placeholder={t('forms.companyName')}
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
                    <Input
                      label={t('forms.productType')}
                      required
                      placeholder={t('wholesale.productTypePlaceholder')}
                      error={errors.product_type?.message}
                      {...register('product_type')}
                    />
                    <Input
                      label={t('forms.quantity')}
                      hint={t('forms.quantityHint')}
                      required
                      type="number"
                      step="any"
                      min="0"
                      error={errors.quantity?.message}
                      {...register('quantity')}
                    />
                  </div>

                  <Textarea
                    label={t('forms.message')}
                    rows={5}
                    placeholder={t('forms.message')}
                    error={errors.message?.message}
                    {...register('message')}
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
