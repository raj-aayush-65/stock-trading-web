import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useToastStore } from '@/lib/toast/toastStore';
import { ToastViewport } from './ToastViewport';
describe('ToastViewport', () => {
  it('announces notifications and supports keyboard dismissal', async () => {
    useToastStore.setState({
      toasts: [
        { id: 'first', variant: 'success', message: 'Saved' },
        { id: 'second', variant: 'error', message: 'Try again' },
      ],
    });
    render(<ToastViewport />);
    const notices = screen.getAllByRole('status');
    expect(screen.getByRole('region', { name: 'Notifications' })).toHaveAttribute(
      'aria-live',
      'polite',
    );
    within(notices[0]).getByRole('button', { name: 'Close' }).focus();
    await userEvent.keyboard('{Enter}');
    expect(screen.queryByText('Saved')).not.toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Try again');
    useToastStore.setState({ toasts: [] });
  });
});
