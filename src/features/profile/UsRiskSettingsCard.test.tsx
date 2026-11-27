import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { UsRiskSettingsCard } from './UsRiskSettingsCard';
import { usRiskApi } from './usRiskContracts';

vi.mock('./usRiskContracts', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./usRiskContracts')>()),
  usRiskApi: { read: vi.fn(), save: vi.fn() },
}));

beforeEach(() => vi.resetAllMocks());

it('requires a loss scope and validates it alongside capital before saving', async () => {
  vi.mocked(usRiskApi.read).mockResolvedValue(null);
  vi.mocked(usRiskApi.save).mockResolvedValue({
    capitalUsd: '400.00',
    lossLimitUsd: '25.50',
    lossScope: 'all_open_trades',
  });
  const user = userEvent.setup();
  render(<UsRiskSettingsCard />);
  const capital = await screen.findByLabelText('Planned capital (USD)');
  const limit = screen.getByLabelText('Planned loss limit (USD)');
  const save = screen.getByRole('button', { name: 'Save US limits' });
  expect(capital).toHaveValue('');
  await user.type(capital, '400');
  await user.type(limit, '401');
  await user.click(save);
  expect(screen.getByText('Choose a loss limit scope.')).toBeInTheDocument();
  expect(
    screen.getByText('The loss limit must be within your planned capital.'),
  ).toBeInTheDocument();
  expect(usRiskApi.save).not.toHaveBeenCalled();
  await user.clear(limit);
  await user.type(limit, '25.50');
  await user.click(screen.getByRole('radio', { name: 'Across all open trades' }));
  await user.click(save);
  expect(await screen.findByText('US limits saved.')).toBeInTheDocument();
  expect(usRiskApi.save).toHaveBeenCalledWith({
    capitalUsd: '400',
    lossLimitUsd: '25.50',
    lossScope: 'all_open_trades',
  });
  expect(capital).toHaveValue('400.00');
});

it('retries a failed load, restores saved settings and preserves edits on save failure', async () => {
  vi.mocked(usRiskApi.read).mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce({
    capitalUsd: '300.00',
    lossLimitUsd: '20.00',
    lossScope: 'per_day',
  });
  vi.mocked(usRiskApi.save).mockRejectedValueOnce(new Error('offline'));
  const user = userEvent.setup();
  render(<UsRiskSettingsCard />);
  await user.click(await screen.findByRole('button', { name: 'Retry limits' }));
  const limit = await screen.findByLabelText('Planned loss limit (USD)');
  expect(limit).toHaveValue('20.00');
  expect(screen.getByRole('radio', { name: 'For the whole trading day' })).toBeChecked();
  await user.clear(limit);
  await user.type(limit, '20.01');
  await user.click(screen.getByRole('button', { name: 'Save US limits' }));
  expect(
    await screen.findByText('Could not save your US trade planning limits.'),
  ).toBeInTheDocument();
  expect(limit).toHaveValue('20.01');
});
