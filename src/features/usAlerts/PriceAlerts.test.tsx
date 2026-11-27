import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithApp } from '@/test/renderWithApp';
import { alertsApi } from './contracts';
import { PriceAlerts } from './PriceAlerts';

vi.mock('./contracts', () => ({
  alertsApi: { list: vi.fn(), create: vi.fn(), cancel: vi.fn(), check: vi.fn() },
}));

it('loads account alerts and evaluates prices on demand', async () => {
  vi.mocked(alertsApi.list).mockResolvedValue([]);
  vi.mocked(alertsApi.check).mockResolvedValue({
    marketOpen: true,
    checked: 1,
    triggered: 1,
    unavailable: 0,
  });
  renderWithApp(<PriceAlerts />);
  expect(alertsApi.list).not.toHaveBeenCalled();
  await userEvent.click(screen.getByRole('button', { name: 'Open alerts' }));
  expect(await screen.findByText(/No active alerts/)).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Check alerts now' }));
  expect(await screen.findByText(/1 checked, 1 triggered/)).toBeInTheDocument();
});

it('switches to a date and time when creating a time alert', async () => {
  vi.mocked(alertsApi.list).mockResolvedValue([]);
  const user = userEvent.setup();
  renderWithApp(<PriceAlerts />);
  await user.click(screen.getByRole('button', { name: 'Open alerts' }));
  await user.click(screen.getByRole('combobox', { name: 'Alert condition' }));
  await user.click(screen.getByRole('option', { name: 'At a planned time' }));
  expect(screen.getByLabelText(/Planned time/)).toBeInTheDocument();
  expect(screen.queryByLabelText(/Alert price/)).toBeNull();
});
