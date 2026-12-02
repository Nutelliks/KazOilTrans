import { Link } from 'react-router-dom';
import { useTranslation } from '@/i18n';
import { Button } from '@/components/ui/Button';

export function NotFoundPage() {
  const { t } = useTranslation();

  return (
    <section className="bg-white">
      <div className="container-page flex min-h-[60vh] flex-col items-center justify-center py-20 text-center">
        <p className="text-6xl font-bold tracking-tight text-surface-300">404</p>
        <h1 className="mt-4 text-2xl font-semibold tracking-tight text-navy sm:text-3xl">
          {t('common.notFoundTitle')}
        </h1>
        <p className="mt-3 max-w-md text-base leading-relaxed text-navy-500">{t('common.notFoundText')}</p>
        <Link to="/" className="mt-8">
          <Button size="lg">{t('common.goHome')}</Button>
        </Link>
      </div>
    </section>
  );
}
