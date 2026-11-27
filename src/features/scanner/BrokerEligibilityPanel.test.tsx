import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithApp } from '@/test/renderWithApp';
import { scannerApi } from './api';
import { BrokerEligibilityPanel } from './BrokerEligibilityPanel';

vi.mock('./api', () => ({ scannerApi: { brokerEligibility: vi.fn() } }));

it('shows sourced instrument capabilities after a requested eligibility check', async () => {
  vi.mocked(scannerApi.brokerEligibility).mockResolvedValue({
    status: 'ready',
    retrievedAt: '2026-11-27T15:00:00Z',
    rows: [
      {
        symbol: 'SPY',
        scanRank: 1,
        status: 'tradable',
        instrument: {
          tradeStatus: 'TRADABLE',
          tradable: true,
          fractional: true,
          extendedHours: false,
          extendedFractional: false,
        },
      },
    ],
  });
  renderWithApp(<BrokerEligibilityPanel scanId="scan" />);
  expect(scannerApi.brokerEligibility).not.toHaveBeenCalled();
  await userEvent.click(screen.getByRole('button', { name: 'Check INDmoney eligibility' }));
  expect(await screen.findByText(/SPY.*Marked tradable/)).toBeInTheDocument();
  expect(
    screen.getByText(/Fractional shares available.*Extended hours unavailable/),
  ).toBeInTheDocument();
});
