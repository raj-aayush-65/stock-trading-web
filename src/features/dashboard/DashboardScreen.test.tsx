import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { DashboardScreen } from './DashboardScreen';
const logout = vi.fn();
vi.mock('@/features/auth/AuthContext', () => ({
  useAuth: () => ({ user: { displayName: 'Test user' }, logout }),
}));
describe('Dashboard presentation', () => {
  it('shows an honest unconnected state without fabricated prices or trade actions', () => {
    render(<DashboardScreen />);
    expect(screen.getByText('Design preview')).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Your watchlist' })).toBeVisible();
    expect(screen.getByText(/No prices are being displayed yet/)).toBeVisible();
    expect(screen.getByText(/They are not active yet/)).toBeVisible();
    expect(screen.queryByRole('button', { name: /buy|trade|scan/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/182.34|SNDG|Sample Nologic/)).not.toBeInTheDocument();
  });
  it('retains the existing sign-out action', async () => {
    render(<DashboardScreen />);
    await userEvent.click(screen.getByRole('button', { name: 'Sign out' }));
    expect(logout).toHaveBeenCalledOnce();
  });
});
