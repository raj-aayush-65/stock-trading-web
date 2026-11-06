import type { FieldValues, FormState } from 'react-hook-form';
import type { ReactNode } from 'react';
import { tokens, useTheme } from '../theme';

interface FormLike<TValues extends FieldValues> {
  submit: (e?: React.BaseSyntheticEvent) => Promise<void>;
  formState: FormState<TValues>;
}

interface FormProps<TValues extends FieldValues> {
  /** The useApiForm instance. The Form wires submit + shows the root error. */
  form: FormLike<TValues>;
  children: ReactNode;
  /** Gap between stacked fields. Defaults to the large token. */
  gap?: number;
}

/**
 * Consistent form wrapper: renders the native <form>, wires useApiForm's submit
 * handler, stacks its children in a column, and shows the form-level `root`
 * error in a `role="alert"` region so no screen forgets to surface it. Screens
 * just drop fields + a submit button inside.
 *
 *   <Form form={form}>
 *     <FormTextField ... />
 *     <Button type="submit">Save</Button>
 *   </Form>
 */
export function Form<TValues extends FieldValues>({
  form,
  children,
  gap = tokens.space.lg,
}: FormProps<TValues>) {
  const { color } = useTheme();
  const rootError = form.formState.errors.root?.message;

  return (
    <form
      onSubmit={form.submit}
      noValidate
      style={{ display: 'flex', flexDirection: 'column', gap }}
    >
      {rootError && (
        <span role="alert" style={{ color: color.danger, fontSize: tokens.font.sm }}>
          {rootError}
        </span>
      )}
      {children}
    </form>
  );
}
