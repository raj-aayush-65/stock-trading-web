import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithApp } from '@/test/renderWithApp';
import { paperApi } from './contracts';
import { ScanPaperEntry } from './ScanPaperEntry';

vi.mock('./contracts', () => ({ paperApi: { openFromScan: vi.fn() } }));

it('requires explicit confirmation with shares, fees and a price cap', async () => {
  vi.mocked(paperApi.openFromScan).mockResolvedValue({
    id: 'one',
    symbol: 'SPY',
    shares: 2,
    entryPrice: '100',
    stopPrice: '95',
    targetPrice: '110',
    stopRisk: '10.01',
    openedAt: '2026-11-27T15:00:00Z',
    exitPrice: null,
    netPnl: null,
    closedAt: null,
  });
  const user = userEvent.setup();
  renderWithApp(<ScanPaperEntry scanId="scan" rank={2} maximumPrice="101" />);
  await user.click(screen.getByRole('button', { name: 'Simulate this entry' }));
  expect(paperApi.openFromScan).not.toHaveBeenCalled();
  await user.type(screen.getByLabelText(/Simulated whole shares/), '2');
  await user.type(screen.getByLabelText(/Simulated entry fees/), '0.01');
  await user.click(screen.getByRole('button', { name: 'Confirm simulated buy' }));
  expect(await screen.findByText(/Opened 2 simulated shares/)).toBeInTheDocument();
  expect(paperApi.openFromScan).toHaveBeenCalledWith(
    'scan',
    2,
    expect.objectContaining({
      shares: 2,
      fees: '0.01',
      maximumPrice: '101',
    }),
  );
});
