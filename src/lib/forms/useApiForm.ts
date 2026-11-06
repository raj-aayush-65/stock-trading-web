import { useCallback, useRef } from 'react';
import {
  useForm,
  type DefaultValues,
  type FieldValues,
  type Path,
  type UseFormReturn,
} from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { ZodType } from 'zod';
import { ApiError } from '@/lib/apiClient';
import { applyApiFieldErrors } from '@/lib/apiError';

interface UseApiFormOptions<TValues extends FieldValues> {
  schema: ZodType<TValues>;
  defaultValues: DefaultValues<TValues>;
  /** Called with validated values. Throw to surface an error on the form. */
  onSubmit: (values: TValues) => Promise<void>;
  /** Fallback message when a thrown error isn't the standard API envelope. */
  fallbackMessage?: string;
}

export interface ApiForm<TValues extends FieldValues> extends UseFormReturn<TValues> {
  /** Pass to `<form onSubmit={form.submit}>`. Validates + maps API errors. */
  submit: (e?: React.BaseSyntheticEvent) => Promise<void>;
  /** FormTextField calls this to register its DOM node for scroll-to-error. */
  registerFieldNode: (name: string, node: HTMLElement | null) => void;
}

/**
 * The single form hook: Zod validation (validate on blur, re-validate on change
 * after first error, and on submit) + a submit handler that maps the backend
 * error envelope onto fields, focuses AND scrolls to the first invalid field,
 * and routes form-level failures to `root`. Screens never wire this by hand.
 */
export function useApiForm<TValues extends FieldValues>({
  schema,
  defaultValues,
  onSubmit,
  fallbackMessage = 'Something went wrong. Try again.',
}: UseApiFormOptions<TValues>): ApiForm<TValues> {
  const form = useForm<TValues>({
    resolver: zodResolver(schema),
    defaultValues,
    mode: 'onTouched', // validate on blur (onFocus->onBlur), then onChange
    reValidateMode: 'onChange',
  });

  const fieldNodes = useRef(new Map<string, HTMLElement>());
  const registerFieldNode = useCallback((name: string, node: HTMLElement | null) => {
    if (node) fieldNodes.current.set(name, node);
    else fieldNodes.current.delete(name);
  }, []);

  const focusFirstError = useCallback(
    (fieldNames: string[]) => {
      const first = fieldNames.find((n) => n in (defaultValues as object));
      if (!first) return;
      const node = fieldNodes.current.get(first);
      node?.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
      form.setFocus(first as Path<TValues>);
    },
    [defaultValues, form],
  );

  const submit = form.handleSubmit(
    async (values) => {
      try {
        await onSubmit(values);
      } catch (err) {
        if (err instanceof ApiError && err.body) {
          const touched = applyApiFieldErrors(err.body, form.setError);
          if (touched.length === 0) {
            form.setError('root', { type: 'server', message: err.body.error.message });
          } else {
            focusFirstError(touched);
          }
        } else {
          form.setError('root', { type: 'server', message: fallbackMessage });
        }
      }
    },
    // Invalid (client-side) submit: scroll/focus the first invalid field too.
    (errors) => focusFirstError(Object.keys(errors)),
  );

  return { ...form, submit, registerFieldNode };
}
