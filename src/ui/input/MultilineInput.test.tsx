import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MultilineInput } from './MultilineInput';
it('uses a labelled Material multiline field and forwards edits and disabled state', async () => {
  const change = vi.fn();
  const { rerender } = render(<MultilineInput label="Message" onChange={change} />);
  const input = screen.getByRole('textbox', { name: 'Message' });
  expect(input.tagName).toBe('TEXTAREA');
  await userEvent.type(input, 'hello{shift>}{enter}{/shift}world');
  expect(input).toHaveValue('hello\nworld');
  expect(change).toHaveBeenCalled();
  rerender(<MultilineInput label="Message" disabled />);
  expect(input).toBeDisabled();
});
