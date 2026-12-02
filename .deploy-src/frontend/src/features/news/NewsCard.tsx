import { Link } from 'react-router-dom';
import { CalendarDays } from 'lucide-react';
import { useTranslation } from '@/i18n';
import { localizeField } from '@/lib/format';
import { formatDate } from '@/lib/format';
import { Badge } from '@/components/ui/Badge';
import type { NewsArticle } from '@/types';

export interface NewsCardProps {
  article: NewsArticle;
  readMoreLabel: string;
}

export function NewsCard({ article, readMoreLabel }: NewsCardProps) {
  const { t, lang } = useTranslation();
  const title = localizeField(article, 'title', lang);
  const summary = localizeField(article, 'summary', lang);

  return (
    <article className="card-surface flex h-full flex-col p-6 transition-shadow duration-200 hover:shadow-card-hover">
      <div className="flex flex-wrap items-center gap-3">
        <span className="inline-flex items-center gap-1.5 text-xs text-navy-400">
          <CalendarDays aria-hidden="true" className="h-3.5 w-3.5" />
          {formatDate(article.published_at ?? article.created_at, lang)}
        </span>
        {article.is_demo ? <Badge tone="accent">{t('news.demoContent')}</Badge> : null}
      </div>

      <h3 className="mt-3 text-lg font-semibold leading-snug text-navy">
        <Link
          to={`/news/${article.slug}`}
          className="rounded transition-colors hover:text-navy-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber"
        >
          {title}
        </Link>
      </h3>

      {summary ? <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-navy-500">{summary}</p> : null}

      <div className="mt-auto pt-5">
        <Link
          to={`/news/${article.slug}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-navy transition-colors hover:text-navy-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber"
        >
          {readMoreLabel}
          <span aria-hidden="true">→</span>
        </Link>
      </div>
    </article>
  );
}
