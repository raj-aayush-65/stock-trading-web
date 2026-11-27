import { screen } from '@testing-library/react';
import { usRiskApi, type SavedRiskSettings } from '@/features/profile/usRiskContracts';
import { renderWithApp } from '@/test/renderWithApp';
import { estimatePosition } from './estimatePosition';
import { PositionSizePreview } from './PositionSizePreview';

vi.mock('@/features/profile/usRiskContracts', () => ({
  usRiskApi: { read: vi.fn() },
}));

const settings: SavedRiskSettings = {
  capitalUsd: '600.00',
  lossLimitUsd: '20.00',
  lossScope: 'per_trade',
};

it.each([
  ['100', '96', 5, 500, 20],
  ['200', '197', 3, 600, 9],
  ['100', '79', 0, 0, 0],
  ['0.30', '0.20', 200, 60, 20],
])(
  'uses both limits at an entry of %s and a stop of %s',
  (entry, stop, shares, costUsd, stopLossUsd) => {
    expect(estimatePosition(settings, entry, stop)).toEqual({ shares, costUsd, stopLossUsd });
  },
);

it('withholds the estimate when the stop is at or above the entry', () => {
  expect(estimatePosition(settings, '100', '100')).toBeNull();
});

it('shows the share estimate and planned loss using saved limits', async () => {
  vi.mocked(usRiskApi.read).mockResolvedValueOnce(settings);
  renderWithApp(<PositionSizePreview entry="100" stop="96" />);
  expect(await screen.findByText(/Up to 5 whole shares/)).toHaveTextContent(
    'Estimated cost $500.00. Planned loss at the stop $20.00.',
  );
});

it.each(['per_day', 'all_open_trades'] as const)('withholds sizing for %s', async (lossScope) => {
  vi.mocked(usRiskApi.read).mockResolvedValueOnce({ ...settings, lossScope });
  renderWithApp(<PositionSizePreview entry="100" stop="96" />);
  expect(await screen.findByText(/requires tracking the risk already used/)).toBeInTheDocument();
  expect(screen.queryByText(/whole shares/)).toBeNull();
});

it('prompts for missing settings', async () => {
  vi.mocked(usRiskApi.read).mockResolvedValueOnce(null);
  renderWithApp(<PositionSizePreview entry="100" stop="96" />);
  expect(
    await screen.findByText(/Save a capital budget and loss limit in Profile/),
  ).toBeInTheDocument();
});

it('explains when saved settings cannot load', async () => {
  vi.mocked(usRiskApi.read).mockRejectedValueOnce(new Error('offline'));
  renderWithApp(<PositionSizePreview entry="100" stop="96" />);
  expect(await screen.findByText(/Could not load your saved limits/)).toBeInTheDocument();
});

it('explains when the full entry cap is too expensive for one share', async () => {
  vi.mocked(usRiskApi.read).mockResolvedValueOnce(settings);
  renderWithApp(<PositionSizePreview entry="625" stop="620" />);
  expect(await screen.findByText(/do not cover one whole share/)).toBeInTheDocument();
});
