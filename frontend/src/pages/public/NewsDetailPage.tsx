import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CalendarDays } from 'lucide-react';
import { useTranslation } from '@/i18n';
import { useNewsArticle } from '@/hooks/useContent';
import { localizeField, formatDate } from '@/lib/format';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/ErrorState';
import { Skeleton, SkeletonText } from '@/components/ui/Skeleton';

export function NewsDetailPage() {
  const { t, lang } = useTranslation();
  const { slug } = useParams<{ slug: string }>();
  const { data: article, isLoading, isError, refetch } = useNewsArticle(slug);

  if (isLoading) {
    return (
      <div className="container-page section-y">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="mt-6 h-10 w-3/4" />
        <Skeleton className="mt-4 h-4 w-48" />
        <SkeletonText className="mt-10" lines={8} />
      </div>
    );
  }

  if (isError || !article) {
    return (
      <div className="container-page section-y">
        <ErrorState
          title={t('common.notFoundTitle')}
          description={t('common.notFoundText')}
          onRetry={() => void refetch()}
          retryLabel={t('common.retry')}
        />
        <div className="mt-6">
          <Link to="/news">
            <Button variant="outline" leftIcon={<ArrowLeft aria-hidden="true" className="h-4 w-4" />}>
              {t('news.backToNews')}
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const title = localizeField(article, 'title', lang);
  const summary = localizeField(article, 'summary', lang);
  const content = localizeField(article, 'content', lang);
  const paragraphs = content.split(/\n{2,}/).filter(Boolean);

  return (
    <>
      <section className="bg-navy">
        <div className="container-page py-12 sm:py-14">
          <Link
            to="/news"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-navy-200 transition-colors hover:text-amber focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber"
          >
            <ArrowLeft aria-hidden="true" className="h-4 w-4" />
            {t('news.backToNews')}
          </Link>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5 text-sm text-navy-200">
              <CalendarDays aria-hidden="true" className="h-4 w-4" />
              {formatDate(article.published_at ?? article.created_at, lang)}
            </span>
            {article.is_demo ? <Badge tone="accent">{t('news.demoContent')}</Badge> : null}
          </div>
          <h1 className="mt-4 max-w-3xl text-3xl font-semibold leading-tight tracking-tight text-white sm:text-4xl">
            {title}
          </h1>
          {summary ? <p className="mt-4 max-w-2xl text-base leading-relaxed text-navy-200">{summary}</p> : null}
        </div>
      </section>

      <article className="section-y bg-white">
        <div className="container-page">
          <div className="prose-corporate mx-auto max-w-3xl">
            {paragraphs.map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}
          </div>
        </div>
      </article>
    </>
  );
}
