import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Input } from '.';
import { createRef } from 'react';
import userEvent from '@testing-library/user-event';

describe('Input', () => {
  it('forwards focus and native input attributes through the Material field', async () => {
    const ref = createRef<HTMLInputElement>();
    const change = vi.fn();
    render(
      <Input
        ref={ref}
        id="email-field"
        label="Email"
        type="email"
        name="email"
        onChange={change}
        error="Invalid address"
      />,
    );
    const input = screen.getByLabelText('Email');
    ref.current?.focus();
    expect(input).toHaveFocus();
    expect(input).toHaveAttribute('type', 'email');
    expect(input).toHaveAttribute('name', 'email');
    expect(input).toHaveAccessibleDescription('Invalid address');
    await userEvent.type(input, 'x');
    expect(change).toHaveBeenCalledOnce();
  });
  it('associates the label with the input', () => {
    render(<Input label="Email" />);
    expect(screen.getByLabelText('Email')).toBeInTheDocument();
  });

  it('shows the error message and marks the field invalid', () => {
    render(<Input label="Email" error="Required" />);
    const input = screen.getByLabelText('Email');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('alert')).toHaveTextContent('Required');
  });

  it('has no error state when error is absent', () => {
    render(<Input label="Email" />);
    expect(screen.getByLabelText('Email')).toHaveAttribute('aria-invalid', 'false');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
