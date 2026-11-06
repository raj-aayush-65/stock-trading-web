import type { FieldValues, UseFormSetError, Path } from 'react-hook-form';

/**
 * Mirror of the backend error contract (see stock-trading-backend/app/core/errors.py).
 * Keep this in sync with the API — there is no shared package.
 */
export interface ApiFieldError {
  field: string;
  message: string;
}

export interface ApiErrorBody {
  code: string;
  message: string;
  fieldErrors: ApiFieldError[];
}

export interface ApiErrorResponse {
  error: ApiErrorBody;
}

export function isApiErrorResponse(value: unknown): value is ApiErrorResponse {
  if (typeof value !== 'object' || value === null) return false;
  const err = (value as { error?: unknown }).error;
  return (
    typeof err === 'object' &&
    err !== null &&
    typeof (err as ApiErrorBody).code === 'string' &&
    typeof (err as ApiErrorBody).message === 'string' &&
    Array.isArray((err as ApiErrorBody).fieldErrors) &&
    (err as ApiErrorBody).fieldErrors.every(
      (field: unknown) =>
        typeof field === 'object' &&
        field !== null &&
        typeof (field as ApiFieldError).field === 'string' &&
        typeof (field as ApiFieldError).message === 'string',
    )
  );
}

/**
 * Push backend field errors into a react-hook-form instance so each input
 * shows its server-side error. Returns the names of fields that got an error,
 * which the caller can use to focus/scroll to the first one.
 *
 * Field-less errors (empty `field`) are reported under `rootField` (default
 * 'root') so they can be shown as a form-level message.
 */
export function applyApiFieldErrors<TFieldValues extends FieldValues>(
  body: ApiErrorResponse,
  setError: UseFormSetError<TFieldValues>,
  rootField: string = 'root',
): string[] {
  const touched: string[] = [];
  for (const fe of body.error.fieldErrors) {
    const target = (fe.field || rootField) as Path<TFieldValues>;
    setError(target, { type: 'server', message: fe.message });
    touched.push(fe.field || rootField);
  }
  // If there were no field errors, surface the top-level message at the root.
  if (body.error.fieldErrors.length === 0) {
    setError(rootField as Path<TFieldValues>, { type: 'server', message: body.error.message });
  }
  return touched;
}
