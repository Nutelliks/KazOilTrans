import { Languages } from 'lucide-react';
import { LANGUAGES, useTranslation } from '@/i18n';

const LABELS: Record<string, string> = {
  kk: 'Қазақша',
  ru: 'Русский',
  en: 'English',
};

export function LanguageSwitcher({ className = '' }: { className?: string }) {
  const { lang, setLang, t } = useTranslation();

  return (
    <div className={className}>
      <span className="sr-only" id="language-switcher-label">
        {t('nav.language')}
      </span>
      <div
        role="group"
        aria-labelledby="language-switcher-label"
        className="inline-flex items-center gap-0.5 rounded-md border border-surface-300 bg-white p-0.5"
      >
        <Languages aria-hidden="true" className="ml-1.5 h-4 w-4 text-navy-400" />
        {LANGUAGES.map((option) => {
          const active = option === lang;
          return (
            <button
              key={option}
              type="button"
              onClick={() => setLang(option)}
              aria-pressed={active}
              className={[
                'rounded px-2 py-1 text-xs font-medium transition-colors',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber',
                active ? 'bg-navy text-white' : 'text-navy-500 hover:bg-surface-100 hover:text-navy',
              ].join(' ')}
            >
              {LABELS[option]}
            </button>
          );
        })}
      </div>
    </div>
  );
}
