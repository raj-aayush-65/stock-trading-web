import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithApp } from '@/test/renderWithApp';
import { paperApi } from './contracts';
import { PositionExitCheck } from './PositionExitCheck';

vi.mock('./contracts', () => ({ paperApi: { exitCheck: vi.fn() } }));

it('checks the planned stop only on demand and shows the observed bid', async () => {
  vi.mocked(paperApi.exitCheck).mockResolvedValue({
    status: 'stop',
    reason: 'The current bid is at or below the planned stop.',
    timeExitAt: '2026-12-02T21:00:00Z',
    observedAt: '2026-11-27T15:00:00Z',
    bid: '94',
    provenance: null,
  });
  renderWithApp(<PositionExitCheck id="paper-1" />);
  expect(paperApi.exitCheck).not.toHaveBeenCalled();
  await userEvent.click(screen.getByRole('button', { name: 'Check stop, target and time exit' }));
  expect(await screen.findByText(/current bid is at or below/)).toBeInTheDocument();
  expect(screen.getByText(/Bid \$94/)).toBeInTheDocument();
});
