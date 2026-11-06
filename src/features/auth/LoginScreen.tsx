import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { Button, Form, FormTextField, tokens, useTheme } from '@/ui';
import { useApiForm } from '@/lib/forms/useApiForm';
import { AuthShell } from './AuthShell';
import { useAuth } from './AuthContext';
import { loginSchema, type LoginValues } from './schemas';

export function LoginScreen() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { color } = useTheme();

  const form = useApiForm<LoginValues>({
    schema: loginSchema,
    defaultValues: { email: '', password: '' },
    fallbackMessage: t('auth.somethingWrong'),
    onSubmit: async (values) => {
      await login(values);
      navigate('/', { replace: true });
    },
  });

  return (
    <AuthShell title={t('common.signIn')}>
      <Form form={form}>
        <FormTextField
          control={form.control}
          registerFieldNode={form.registerFieldNode}
          name="email"
          label={t('common.email')}
          type="email"
        />
        <FormTextField
          control={form.control}
          registerFieldNode={form.registerFieldNode}
          name="password"
          label={t('common.password')}
          type="password"
        />
        <Button type="submit" loading={form.formState.isSubmitting}>
          {t('common.signIn')}
        </Button>
        <p style={{ fontSize: tokens.font.sm, color: color.textMuted }}>
          <Link to="/signup">{t('auth.noAccount')}</Link>
        </p>
      </Form>
    </AuthShell>
  );
}
