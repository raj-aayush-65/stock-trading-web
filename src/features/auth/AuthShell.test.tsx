import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AuthShell } from './AuthShell';
import { useUiStore } from '@/stores/uiStore';
describe('AuthShell', () => {
  it('preserves form content and exposes a labelled theme toggle', async () => {
    useUiStore.setState({ themeMode: 'light' });
    render(
      <AuthShell title="Sign in">
        <label>
          Email
          <input type="email" />
        </label>
      </AuthShell>,
    );
    expect(screen.getByRole('heading', { name: 'Sign in' })).toBeVisible();
    expect(screen.getByRole('textbox', { name: 'Email' })).toBeVisible();
    expect(screen.getByRole('main').style.colorScheme).toBe('light');
    await userEvent.click(screen.getByRole('button', { name: 'Switch to dark theme' }));
    expect(screen.getByRole('main').style.colorScheme).toBe('dark');
    expect(screen.getByRole('button', { name: 'Switch to light theme' })).toBeVisible();
  });
});
