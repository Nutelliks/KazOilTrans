import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { z } from 'zod';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Fuel, Lock } from 'lucide-react';
import { useTranslation } from '@/i18n';
import { useAuth } from '@/store/auth';
import { buildLoginSchema } from '@/lib/validation';
import { isDemoMode } from '@/lib/env';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { FormError } from '@/components/forms/FormStatus';
import { Spinner } from '@/components/ui/Spinner';

type LoginValues = z.infer<ReturnType<typeof buildLoginSchema>>;

export function AdminLoginPage() {
  const { t } = useTranslation();
  const { login, isAuthenticated, isLoading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [serverError, setServerError] = useState<string | null>(null);

  const schema = buildLoginSchema(t);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '' },
  });

  if (!isLoading && isAuthenticated) {
    return <Navigate to="/admin" replace />;
  }

  const onSubmit = handleSubmit(async (values) => {
    setServerError(null);
    try {
      await login(values.email, values.password);
      const from = (location.state as { from?: string } | null)?.from;
      navigate(from && from.startsWith('/admin') ? from : '/admin', { replace: true });
    } catch (error) {
      setServerError(error instanceof Error ? error.message : t('forms.loginError'));
    }
  });

  return (
    <div className="flex min-h-screen flex-col bg-navy">
      <div className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="w-full max-w-md">
          <div className="mb-6 flex items-center justify-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-md bg-amber text-navy-900">
              <Fuel aria-hidden="true" className="h-5 w-5" />
            </span>
            <span className="text-lg font-bold tracking-tight text-white">КАЗОЙЛТРАНС</span>
          </div>

          <div className="rounded-xl border border-navy-700 bg-navy-800/70 p-6 shadow-card sm:p-8">
            <h1 className="text-xl font-semibold tracking-tight text-white">{t('forms.loginTitle')}</h1>
            <p className="mt-1.5 text-sm text-navy-300">{t('forms.loginSubtitle')}</p>

            <form onSubmit={onSubmit} noValidate className="mt-7 space-y-4">
              <Input
                label={t('admin.users.email')}
                type="email"
                required
                autoComplete="username"
                tone="dark"
                error={errors.email?.message}
                {...register('email')}
              />
              <Input
                label={t('admin.users.password')}
                type="password"
                required
                autoComplete="current-password"
                tone="dark"
                error={errors.password?.message}
                {...register('password')}
              />

              {serverError ? <FormError message={serverError} /> : null}

              <Button
                type="submit"
                variant="secondary"
                size="lg"
                fullWidth
                loading={isSubmitting}
                leftIcon={<Lock aria-hidden="true" className="h-4 w-4" />}
              >
                {t('forms.login')}
              </Button>
            </form>

            {isDemoMode() ? (
              <div className="mt-6 rounded-lg border border-amber-500/40 bg-amber-500/10 p-4">
                <p className="text-sm font-semibold text-amber">{t('forms.demoCredentialsTitle')}</p>
                <p className="mt-1 break-all text-xs leading-relaxed text-navy-200">
                  {t('forms.demoCredentialsText')}
                </p>
              </div>
            ) : null}
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="flex justify-center pb-8">
          <Spinner className="h-5 w-5" label={t('common.loading')} />
        </div>
      ) : null}
    </div>
  );
}
