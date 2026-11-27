import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithApp } from '@/test/renderWithApp';
import type { ReplayResult } from './contracts';
import { ReplayCostPanel } from './ReplayCostPanel';
import { replayNetPerShare } from './replayCosts';

const replay: ReplayResult = {
  target: '110',
  outcome: 'target',
  entryAt: '2026-11-25T14:30:00Z',
  entryPrice: '100',
  outcomeAt: '2026-11-25T15:00:00Z',
  exitPrice: '110',
  grossPerShare: '10',
  reason: 'Target reached.',
};

it('estimates adverse slippage on both fills and deducts round-trip fees', async () => {
  renderWithApp(<ReplayCostPanel outcomes={[replay]} />);
  await userEvent.type(screen.getByLabelText(/Round-trip fees per share/), '0.05');
  await userEvent.type(screen.getByLabelText(/Adverse slippage per fill/), '10');
  expect(screen.getByText(/Estimated net per share 9\.7400 USD/)).toBeInTheDocument();
});

it('requires known exits and valid cost inputs', () => {
  expect(replayNetPerShare(replay, '-1', '10')).toBeNull();
  expect(replayNetPerShare({ ...replay, exitPrice: null }, '0', '10')).toBeNull();
});
