import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AppShell } from './AppShell';

function renderShell() {
  render(
    <MemoryRouter>
      <AppShell title="Stock Trading" navItems={[{ to: '/', label: 'Overview' }]}>
        <h1>Workspace</h1>
      </AppShell>
    </MemoryRouter>,
  );
}
describe('AppShell navigation', () => {
  it('starts collapsed and exposes a keyboard-operable toggle', async () => {
    renderShell();
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
    const toggle = screen.getByRole('button', { name: 'Expand navigation' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(toggle);
    expect(screen.getByRole('navigation', { name: 'Main' })).toBeVisible();
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('link', { name: 'Overview' })).toHaveAttribute('aria-current', 'page');
    await userEvent.click(toggle);
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
  });
  it('closes on Escape and restores focus', async () => {
    renderShell();
    await userEvent.click(screen.getByRole('button', { name: 'Expand navigation' }));
    screen.getByRole('link', { name: 'Overview' }).focus();
    await userEvent.keyboard('{Escape}');
    expect(screen.getByRole('button', { name: 'Expand navigation' })).toHaveFocus();
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
  });
  it('closes after choosing a destination and preserves routed content', async () => {
    renderShell();
    await userEvent.click(screen.getByRole('button', { name: 'Expand navigation' }));
    await userEvent.click(screen.getByRole('link', { name: 'Overview' }));
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Workspace' })).toBeVisible();
    expect(screen.getByRole('link', { name: 'Skip to content' })).toHaveAttribute(
      'href',
      '#main-content',
    );
  });
});
