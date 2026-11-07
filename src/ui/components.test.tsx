import { createRef } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent, { PointerEventsCheckLevel } from '@testing-library/user-event';
import { Card } from './card';
import { Badge } from './badge';
import { EmptyState } from './empty-state';
import { IconButton } from './icon-button';
import { MenuIcon } from './icons';
describe('Library-backed UI primitives', () => {
  it('preserves labelled section and aside landmarks', () => {
    render(
      <>
        <Card aria-label="Research">
          <Badge>Preview</Badge>
        </Card>
        <Card as="aside" aria-label="Account">
          Details
        </Card>
      </>,
    );
    expect(screen.getByRole('region', { name: 'Research' })).toHaveTextContent('Preview');
    expect(screen.getByRole('complementary', { name: 'Account' })).toHaveTextContent('Details');
  });
  it('renders empty-state copy without introducing actions', () => {
    render(<EmptyState title="No quotes" description="Connect a provider first." />);
    expect(screen.getByRole('heading', { level: 3, name: 'No quotes' })).toBeVisible();
    expect(screen.getByText('Connect a provider first.')).toBeVisible();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
  it('keeps icon controls labelled, focusable and disabled when requested', async () => {
    const ref = createRef<HTMLButtonElement>();
    const action = vi.fn();
    const { rerender } = render(
      <IconButton aria-label="Open menu" ref={ref} onClick={action}>
        <MenuIcon />
      </IconButton>,
    );
    ref.current?.focus();
    expect(screen.getByRole('button', { name: 'Open menu' })).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    expect(action).toHaveBeenCalledOnce();
    rerender(
      <IconButton aria-label="Open menu" disabled onClick={action}>
        <MenuIcon />
      </IconButton>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Open menu' }), {
      pointerEventsCheck: PointerEventsCheckLevel.Never,
    });
    expect(action).toHaveBeenCalledOnce();
  });
});
