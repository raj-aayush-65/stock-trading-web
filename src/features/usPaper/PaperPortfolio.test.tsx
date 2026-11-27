import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithApp } from '@/test/renderWithApp';
import { paperApi } from './contracts';
import { PaperPortfolio } from './PaperPortfolio';

vi.mock('./contracts', () => ({ paperApi: { read: vi.fn(), open: vi.fn(), close: vi.fn() } }));

it('loads the simulated cash and risk on demand', async () => {
  vi.mocked(paperApi.read).mockResolvedValueOnce({
    availableCash: '500',
    openRisk: '25',
    realizedPnl: '0',
    positions: [],
  });
  renderWithApp(<PaperPortfolio />);
  expect(paperApi.read).not.toHaveBeenCalled();
  await userEvent.click(screen.getByRole('button', { name: 'Open paper portfolio' }));
  expect(await screen.findByText(/Paper cash \$500\.00/)).toHaveTextContent(
    'Planned open risk $25.00',
  );
  expect(screen.getByRole('button', { name: 'Open simulated position' })).toBeInTheDocument();
});

it('uses Profile limits before showing paper entry controls', async () => {
  vi.mocked(paperApi.read).mockResolvedValueOnce({
    availableCash: null,
    openRisk: '0',
    realizedPnl: '0',
    positions: [],
  });
  renderWithApp(<PaperPortfolio />);
  await userEvent.click(screen.getByRole('button', { name: 'Open paper portfolio' }));
  expect(await screen.findByText(/Save US capital and loss limits/)).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Open simulated position' })).toBeNull();
});
