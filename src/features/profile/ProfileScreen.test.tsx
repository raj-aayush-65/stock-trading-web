import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import { ProfileScreen } from './ProfileScreen';
import { profileApi, type ProviderKey } from './contracts';
import { usRiskApi } from './usRiskContracts';

vi.mock('./usRiskContracts', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./usRiskContracts')>()),
  usRiskApi: { read: vi.fn() },
}));

vi.mock('./contracts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('./contracts')>();
  return {
    ...actual,
    profileApi: {
      list: vi.fn(),
      replaceToken: vi.fn(),
      addAlpaca: vi.fn(),
      prioritize: vi.fn(),
      remove: vi.fn(),
    },
  };
});

const token: ProviderKey = {
  id: 'token',
  provider: 'indstocks',
  label: 'INDstocks',
  status: 'replace',
};
const first: ProviderKey = { id: 'first', provider: 'alpaca', label: 'First', status: 'saved' };
const second: ProviderKey = { id: 'second', provider: 'alpaca', label: 'Second', status: 'saved' };

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(profileApi.list).mockResolvedValue([token, first, second]);
  vi.mocked(usRiskApi.read).mockResolvedValue(null);
});

it('replaces the token and clears the input after saving', async () => {
  vi.mocked(profileApi.replaceToken).mockResolvedValue(token);
  render(<ProfileScreen />);
  expect(screen.getByRole('heading', { name: 'US trade planning limits' })).toBeInTheDocument();
  const field = await screen.findByLabelText('Access token');
  fireEvent.change(field, { target: { value: 'synthetic-token' } });
  fireEvent.click(screen.getByRole('button', { name: 'Replace token' }));
  await waitFor(() => expect(field).toHaveValue(''));
  expect(profileApi.replaceToken).toHaveBeenCalledWith({ token: 'synthetic-token' });
});

it('adds, prioritizes, and deletes Alpaca pairs', async () => {
  vi.mocked(profileApi.addAlpaca).mockResolvedValue(first);
  render(<ProfileScreen />);
  fireEvent.change(await screen.findByLabelText('Label'), { target: { value: 'Backup' } });
  fireEvent.change(screen.getByLabelText('API key ID'), { target: { value: 'test-key' } });
  fireEvent.change(screen.getByLabelText('API secret'), { target: { value: 'test-secret' } });
  fireEvent.click(screen.getByRole('button', { name: 'Add key pair' }));
  await waitFor(() => expect(screen.getByLabelText('API secret')).toHaveValue(''));
  expect(profileApi.addAlpaca).toHaveBeenCalledWith({
    label: 'Backup',
    key: 'test-key',
    secret: 'test-secret',
  });
  fireEvent.click(screen.getByRole('button', { name: 'Move Second up' }));
  await waitFor(() => expect(screen.getByRole('button', { name: 'Delete First' })).toBeEnabled());
  expect(profileApi.prioritize).toHaveBeenCalledWith(['second', 'first']);
  fireEvent.click(screen.getByRole('button', { name: 'Delete First' }));
  await waitFor(() => expect(profileApi.remove).toHaveBeenCalledWith('first'));
});

it('handles a failed load and hides the add form at the cap', async () => {
  vi.mocked(profileApi.list)
    .mockRejectedValueOnce(new Error('unavailable'))
    .mockResolvedValue(
      Array.from({ length: 20 }, (_, i) => ({ ...first, id: String(i), label: String(i) })),
    );
  render(<ProfileScreen />);
  fireEvent.click(await screen.findByRole('button', { name: 'Reload keys' }));
  expect(await screen.findByText('20 of 20 key pairs saved')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Add key pair' })).not.toBeInTheDocument();
});
