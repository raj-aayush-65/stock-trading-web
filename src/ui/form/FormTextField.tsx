import { useCallback } from 'react';
import { Controller, type Control, type FieldPath, type FieldValues } from 'react-hook-form';
import { Input, type InputProps } from '../input';

interface FormTextFieldProps<TValues extends FieldValues> extends Omit<
  InputProps,
  'name' | 'error' | 'value' | 'onChange' | 'defaultValue'
> {
  control: Control<TValues>;
  name: FieldPath<TValues>;
  /** From useApiForm — lets the form scroll to this field on error. Optional. */
  registerFieldNode?: (name: string, node: HTMLElement | null) => void;
}

/**
 * RHF-bound text field. Wraps the base Input in a Controller so the form owns
 * value + validation — no manual `register`, no per-screen error wiring. When
 * given `registerFieldNode`, the form can scroll/focus this field on error.
 */
export function FormTextField<TValues extends FieldValues>({
  control,
  name,
  registerFieldNode,
  ...inputProps
}: FormTextFieldProps<TValues>) {
  const setNode = useCallback(
    (node: HTMLInputElement | null) => registerFieldNode?.(name, node),
    [registerFieldNode, name],
  );

  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <Input
          {...inputProps}
          name={field.name}
          value={field.value ?? ''}
          onChange={(e) => field.onChange(e.target.value)}
          onBlur={field.onBlur}
          ref={(node) => {
            field.ref(node);
            setNode(node);
          }}
          error={fieldState.error?.message}
        />
      )}
    />
  );
}
