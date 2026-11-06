import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { Button, Form, FormTextField, tokens, useTheme } from '@/ui';
import { useApiForm } from '@/lib/forms/useApiForm';
import { useAuth } from './AuthContext';
import { AuthShell } from './AuthShell';
import { signupSchema, type SignupValues } from './schemas';

export function SignupScreen() {
  const { signup } = useAuth();
  const { t } = useTranslation();
  const { color } = useTheme();
  const [done, setDone] = useState(false);

  const form = useApiForm<SignupValues>({
    schema: signupSchema,
    defaultValues: { displayName: '', email: '', password: '' },
    fallbackMessage: t('auth.somethingWrong'),
    onSubmit: async (values) => {
      await signup(values);
      setDone(true);
    },
  });

  if (done) {
    return (
      <AuthShell title={t('auth.awaitingActivationTitle')}>
        <p style={{ color: color.text }}>{t('auth.awaitingActivation')}</p>
        <p style={{ fontSize: tokens.font.sm, color: color.textMuted, marginTop: tokens.space.lg }}>
          <Link to="/login">{t('auth.backToSignIn')}</Link>
        </p>
      </AuthShell>
    );
  }

  return (
    <AuthShell title={t('common.createAccount')}>
      <Form form={form}>
        <FormTextField
          control={form.control}
          registerFieldNode={form.registerFieldNode}
          name="displayName"
          label={t('common.displayName')}
        />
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
          {t('common.createAccount')}
        </Button>
        <p style={{ fontSize: tokens.font.sm, color: color.textMuted }}>
          <Link to="/login">{t('auth.haveAccount')}</Link>
        </p>
      </Form>
    </AuthShell>
  );
}
