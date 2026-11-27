import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithApp } from '@/test/renderWithApp';
import { scannerApi } from './api';
import { SpreadPanel } from './SpreadPanel';

vi.mock('./api', () => ({ scannerApi: { spreads: vi.fn() } }));

it('compares fresh spreads and keeps unavailable quotes visible', async () => {
  vi.mocked(scannerApi.spreads).mockResolvedValue({
    marketOpen: true,
    rows: [
      {
        symbol: 'QQQ',
        scanRank: 2,
        spreadBps: '2.00',
        observedAt: '2026-11-27T16:00:00Z',
        averageTradedValue: '1000000',
      },
      { symbol: 'SPY', scanRank: 1, spreadBps: null, observedAt: null, averageTradedValue: null },
    ],
  });
  renderWithApp(<SpreadPanel scanId="saved" />);
  expect(scannerApi.spreads).not.toHaveBeenCalled();
  await userEvent.click(screen.getByRole('button', { name: 'Compare quoted spreads' }));
  expect(await screen.findByText(/QQQ.*2.00 bps/)).toBeInTheDocument();
  expect(screen.getByText(/SPY.*Fresh spread unavailable/)).toBeInTheDocument();
});
