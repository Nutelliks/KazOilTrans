import { I18nProvider, useTranslation } from '@/i18n';
import { AuthProvider } from '@/store/auth';
import { ToastProvider } from '@/components/ui/Toast';
import { AppRouter } from '@/routes';

function AppContent() {
  const { t } = useTranslation();
  return (
    <ToastProvider closeLabel={t('common.close')}>
      <AppRouter />
    </ToastProvider>
  );
}

export function App() {
  return (
    <I18nProvider>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </I18nProvider>
  );
}
