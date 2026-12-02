import { Building2, CalendarDays, Factory, Target, UserRound } from 'lucide-react';
import { useTranslation } from '@/i18n';
import { useSiteInfo } from '@/hooks/useContent';
import { PageHero } from '@/components/common/PageHero';
import { SectionHeading } from '@/components/common/SectionHeading';
import { Card } from '@/components/ui/Card';
import { AsyncBoundary } from '@/components/common/AsyncBoundary';
import { SkeletonText } from '@/components/ui/Skeleton';

export function AboutPage() {
  const { t } = useTranslation();
  const { data: siteInfo, isLoading, isError, refetch } = useSiteInfo();

  const infoRows = [
    { label: t('about.legalName'), value: siteInfo?.legal_name, icon: Building2 },
    { label: t('about.companyName'), value: siteInfo?.company_name, icon: Factory },
    { label: t('about.director'), value: siteInfo?.director, icon: UserRound },
    { label: t('about.registrationDate'), value: siteInfo?.registration_date, icon: CalendarDays },
  ].filter((row) => Boolean(row.value));

  return (
    <>
      <PageHero eyebrow={t('about.title')} title={t('about.subtitle')} />

      <section className="section-y bg-white">
        <div className="container-page grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <SectionHeading eyebrow={t('about.introTitle')} title={t('about.introTitle')} />
            <p className="mt-5 text-base leading-relaxed text-navy-600">{t('about.introText')}</p>
            {siteInfo?.main_activity ? (
              <div className="mt-6 rounded-xl border border-surface-300 bg-surface-50 p-5">
                <p className="text-xs font-semibold uppercase tracking-wide text-navy-400">
                  {t('about.mainActivity')}
                </p>
                <p className="mt-2 text-base font-medium text-navy">{siteInfo.main_activity}</p>
              </div>
            ) : null}
          </div>

          <div className="lg:col-span-5">
            <div className="card-surface p-6">
              <h2 className="text-base font-semibold text-navy">{t('about.infoTitle')}</h2>
              <AsyncBoundary
                isLoading={isLoading}
                isError={isError}
                isEmpty={infoRows.length === 0}
                onRetry={() => void refetch()}
                emptyTitle={t('common.emptyTitle')}
                skeleton={<SkeletonText lines={4} />}
              >
                <dl className="mt-4 divide-y divide-surface-200">
                  {infoRows.map((row) => {
                    const Icon = row.icon;
                    return (
                      <div key={row.label} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
                        <Icon aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-amber" />
                        <div>
                          <dt className="text-xs uppercase tracking-wide text-navy-400">{row.label}</dt>
                          <dd className="mt-0.5 text-sm font-medium text-navy-800">{row.value}</dd>
                        </div>
                      </div>
                    );
                  })}
                </dl>
              </AsyncBoundary>
            </div>
          </div>
        </div>
      </section>

      <section className="section-y">
        <div className="container-page grid gap-10 lg:grid-cols-2">
          <div>
            <SectionHeading eyebrow={t('about.activitiesTitle')} title={t('about.activitiesTitle')} />
            <ul className="mt-6 space-y-3">
              {(siteInfo?.activities ?? []).map((activity) => (
                <li key={activity} className="flex items-start gap-3">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-amber" />
                  <span className="text-base leading-relaxed text-navy-600">{activity}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-5">
            <Card>
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-md bg-amber-100 text-amber-700">
                  <Target aria-hidden="true" className="h-5 w-5" />
                </span>
                <h2 className="text-base font-semibold text-navy">{t('about.missionTitle')}</h2>
              </div>
              <p className="mt-4 text-base leading-relaxed text-navy-600">
                {siteInfo?.mission || '—'}
              </p>
            </Card>

            <Card>
              <h2 className="text-base font-semibold text-navy">{t('about.valuesTitle')}</h2>
              <ul className="mt-4 flex flex-wrap gap-2">
                {(siteInfo?.values ?? []).map((value) => (
                  <li
                    key={value}
                    className="rounded-full bg-surface-100 px-3 py-1 text-sm font-medium text-navy-700"
                  >
                    {value}
                  </li>
                ))}
              </ul>
            </Card>

            {siteInfo?.disclaimer ? (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-5">
                <p className="text-xs font-semibold uppercase tracking-wide text-amber-700">
                  {t('about.disclaimerTitle')}
                </p>
                <p className="mt-2 text-sm leading-relaxed text-navy-700">{siteInfo.disclaimer}</p>
              </div>
            ) : null}
          </div>
        </div>
      </section>
    </>
  );
}
