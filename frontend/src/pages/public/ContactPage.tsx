import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { z } from 'zod';
import { Clock, Mail, MapPin, Phone } from 'lucide-react';
import { useTranslation } from '@/i18n';
import { useSubmitContact } from '@/hooks/useForms';
import { useSiteInfo } from '@/hooks/useContent';
import { buildContactSchema } from '@/lib/validation';
import { PageHero } from '@/components/common/PageHero';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { FormError, FormSuccess } from '@/components/forms/FormStatus';

type ContactValues = z.infer<ReturnType<typeof buildContactSchema>>;

export function ContactPage() {
  const { t } = useTranslation();
  const [sent, setSent] = useState(false);
  const mutation = useSubmitContact();
  const { data: siteInfo } = useSiteInfo();

  const schema = buildContactSchema(t);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ContactValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', email: '', phone: '', subject: '', message: '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      await mutation.mutateAsync({
        name: values.name,
        email: values.email,
        phone: values.phone || undefined,
        subject: values.subject || undefined,
        message: values.message,
      });
      setSent(true);
      reset();
    } catch {
      setSent(false);
    }
  });

  const contactRows = [
    { label: t('contact.phone'), value: siteInfo?.phone, icon: Phone, href: siteInfo?.phone ? `tel:${siteInfo.phone.replace(/\s/g, '')}` : undefined },
    { label: t('contact.email'), value: siteInfo?.email, icon: Mail, href: siteInfo?.email ? `mailto:${siteInfo.email}` : undefined },
    { label: t('contact.address'), value: siteInfo?.address, icon: MapPin },
    { label: t('contact.workingHours'), value: siteInfo?.working_hours, icon: Clock },
  ].filter((row) => Boolean(row.value));

  return (
    <>
      <PageHero eyebrow={t('contact.title')} title={t('contact.subtitle')} />

      <section className="section-y">
        <div className="container-page grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <h2 className="text-xl font-semibold tracking-tight text-navy">{t('contact.formTitle')}</h2>
            <p className="mt-2 text-base leading-relaxed text-navy-500">{t('contact.formText')}</p>

            {contactRows.length === 0 ? (
              <p className="mt-8 rounded-lg border border-surface-300 bg-white p-4 text-sm leading-relaxed text-navy-500">
                {t('contact.noContacts')}
              </p>
            ) : (
              <dl className="mt-8 space-y-4">
                {contactRows.map((row) => {
                  const Icon = row.icon;
                  return (
                    <div key={row.label} className="flex items-start gap-3">
                      <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-amber-100 text-amber-700">
                        <Icon aria-hidden="true" className="h-4 w-4" />
                      </span>
                      <div>
                        <dt className="text-xs uppercase tracking-wide text-navy-400">{row.label}</dt>
                        <dd className="mt-0.5 text-sm font-medium text-navy-800">
                          {row.href ? (
                            <a href={row.href} className="hover:text-navy-600">
                              {row.value}
                            </a>
                          ) : (
                            row.value
                          )}
                        </dd>
                      </div>
                    </div>
                  );
                })}
              </dl>
            )}
          </div>

          <div className="lg:col-span-7">
            <div className="card-surface p-6 sm:p-8">
              {sent ? (
                <div className="space-y-4">
                  <FormSuccess title={t('common.success')} description={t('contact.formText')} />
                  <Button variant="outline" onClick={() => setSent(false)}>
                    {t('common.details')}
                  </Button>
                </div>
              ) : (
                <form onSubmit={onSubmit} noValidate className="space-y-5">
                  <div className="grid gap-5 sm:grid-cols-2">
                    <Input
                      label={t('common.name')}
                      required
                      error={errors.name?.message}
                      {...register('name')}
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
                      label={t('forms.phone')}
                      type="tel"
                      placeholder="+7 700 000 00 00"
                      error={errors.phone?.message}
                      {...register('phone')}
                    />
                    <Input
                      label={t('forms.subject')}
                      error={errors.subject?.message}
                      {...register('subject')}
                    />
                  </div>

                  <Textarea
                    label={t('forms.message')}
                    required
                    rows={6}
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

                  <Button type="submit" size="lg" loading={isSubmitting || mutation.isPending}>
                    {t('forms.sendMessage')}
                  </Button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
