import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { z } from 'zod';
import { ApiError } from '@/lib/apiClient';
import { FormTextField } from '@/ui';
import { useApiForm } from './useApiForm';

const schema = z.object({
  email: z.string().email('bad email'),
  password: z.string().min(1, 'required'),
});

/** A minimal real form so we test useApiForm the way screens use it. */
function TestForm({
  onSubmit,
  fallbackMessage,
}: {
  onSubmit: (v: { email: string; password: string }) => Promise<void>;
  fallbackMessage?: string;
}) {
  const form = useApiForm({
    schema,
    defaultValues: { email: '', password: '' },
    onSubmit,
    fallbackMessage,
  });
  return (
    <form onSubmit={form.submit}>
      <FormTextField control={form.control} name="email" label="Email" />
      <FormTextField control={form.control} name="password" label="Password" />
      {form.formState.errors.root?.message && (
        <span role="alert">{form.formState.errors.root.message}</span>
      )}
      <button type="submit">Submit</button>
    </form>
  );
}

describe('useApiForm', () => {
  it('runs onSubmit with valid values', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<TestForm onSubmit={onSubmit} />);
    await userEvent.type(screen.getByLabelText('Email'), 'a@b.com');
    await userEvent.type(screen.getByLabelText('Password'), 'pw');
    await userEvent.click(screen.getByRole('button', { name: 'Submit' }));
    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith({ email: 'a@b.com', password: 'pw' }),
    );
  });

  it('blocks submit and shows field errors on invalid input', async () => {
    const onSubmit = vi.fn();
    render(<TestForm onSubmit={onSubmit} />);
    await userEvent.click(screen.getByRole('button', { name: 'Submit' }));
    expect(await screen.findByText('bad email')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('maps a server field error onto the field', async () => {
    const onSubmit = vi.fn().mockRejectedValue(
      new ApiError(409, 'taken', {
        error: {
          code: 'email_taken',
          message: 'taken',
          fieldErrors: [{ field: 'email', message: 'in use' }],
        },
      }),
    );
    render(<TestForm onSubmit={onSubmit} />);
    await userEvent.type(screen.getByLabelText('Email'), 'a@b.com');
    await userEvent.type(screen.getByLabelText('Password'), 'pw');
    await userEvent.click(screen.getByRole('button', { name: 'Submit' }));
    expect(await screen.findByText('in use')).toBeInTheDocument();
  });

  it('routes a non-API failure to a root error with the fallback message', async () => {
    const onSubmit = vi.fn().mockRejectedValue(new Error('network'));
    render(<TestForm onSubmit={onSubmit} fallbackMessage="boom" />);
    await userEvent.type(screen.getByLabelText('Email'), 'a@b.com');
    await userEvent.type(screen.getByLabelText('Password'), 'pw');
    await userEvent.click(screen.getByRole('button', { name: 'Submit' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('boom');
  });
});
