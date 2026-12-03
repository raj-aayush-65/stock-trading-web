import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithApp } from '@/test/renderWithApp';
import { CashDiscovery } from './CashDiscovery';
import { searchDiscovery } from './discovery';

vi.mock('./discovery', () => ({ searchDiscovery: vi.fn() }));
const result = {
  source: 'index' as const,
  exchange: 'BSE' as const,
  query: 'sensex',
  matches: 101,
  truncated: true,
  rejectedRows: 2,
  retrievedAt: '2026-12-01T04:00:00Z',
  sourceUrl: 'https://example.com/master',
  warnings: ['Unverified.'],
  items: [
    {
      exchange: 'BSE' as const,
      symbol: 'BSE SENSEX',
      name: 'BSE SENSEX',
      providerId: '5',
      instrumentType: 'index',
      segment: 'BSE SENSEX',
    },
  ],
};

beforeEach(() => vi.resetAllMocks());

it('searches on demand and displays bounded, source-linked results with warnings', async () => {
  vi.mocked(searchDiscovery).mockResolvedValue(result);
  renderWithApp(<CashDiscovery />);
  const user = userEvent.setup();
  expect(screen.getByRole('heading', { name: /find cash instruments/i })).toHaveAttribute(
    'id',
    'india-cash-title',
  );
  expect(screen.getByText(/not stock prices, buy signals/i)).toBeVisible();
  expect(searchDiscovery).not.toHaveBeenCalled();
  await user.click(screen.getByRole('combobox', { name: 'Market' }));
  await user.click(screen.getByRole('option', { name: 'Indices' }));
  await user.click(screen.getByRole('combobox', { name: 'Exchange' }));
  await user.click(screen.getByRole('option', { name: 'BSE' }));
  await user.type(screen.getByLabelText('Symbol or index name'), 'sensex');
  await user.click(screen.getByRole('button', { name: 'Search instruments' }));
  await waitFor(() => expect(searchDiscovery).toHaveBeenCalledWith('index', 'BSE', 'sensex'));
  expect(
    await screen.findByRole('table', { name: 'Instrument search results' }),
  ).toBeInTheDocument();
  expect(screen.getByText(/first 100 matches/i)).toBeInTheDocument();
  expect(screen.getByText(/2 provider rows/i)).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Data source' })).toHaveAttribute(
    'href',
    result.sourceUrl,
  );
  await user.clear(screen.getByLabelText('Symbol or index name'));
  expect(
    screen.queryByRole('table', { name: 'Instrument search results' }),
  ).not.toBeInTheDocument();
});

it('reports provider errors rather than an empty success', async () => {
  vi.mocked(searchDiscovery).mockRejectedValue(new Error('Provider unavailable.'));
  renderWithApp(<CashDiscovery />);
  const user = userEvent.setup();
  await user.type(screen.getByLabelText('Symbol or index name'), 'reliance');
  await user.click(screen.getByRole('button', { name: 'Search instruments' }));
  expect(await screen.findByText('Provider unavailable.')).toBeInTheDocument();
});
