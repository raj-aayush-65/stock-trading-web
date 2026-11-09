import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { renderWithApp } from '@/test/renderWithApp';
import { marketApi } from '@/features/market/api';
import { scannerApi } from '@/features/scanner/api';
import { DashboardScreen } from './DashboardScreen';
import { MAX_QUOTES } from './WatchlistOverview';

const logout = vi.fn();
vi.mock('@/features/auth/AuthContext', () => ({
  useAuth: () => ({ user: { displayName: 'Test user' }, logout }),
}));
vi.mock('@/features/market/api', () => ({
  marketApi: { listWatchlists: vi.fn(), getWatchlist: vi.fn(), quote: vi.fn() },
}));
vi.mock('@/features/scanner/api', () => ({ scannerApi: { latest: vi.fn() } }));

const provenance = {
  source: 'alpaca',
  feed: 'iex',
  asOf: '2026-11-06T00:00:00Z',
  ingestedAt: '2026-11-07T00:00:00Z',
  delayStatus: 'delayed' as const,
  marketTimezone: 'America/New_York',
  warnings: [],
};
const summary = (itemCount: number) => ({
  watchlists: [
    {
      id: 'w1',
      name: 'Swings',
      itemCount,
      createdAt: '2026-11-01T00:00:00Z',
      updatedAt: '2026-11-01T00:00:00Z',
    },
  ],
});
const items = (n: number) =>
  Array.from({ length: n }, (_, i) => ({
    id: `i${i}`,
    symbol: `SYM${i}`,
    name: null,
    position: i,
  }));
const detail = (n: number) => ({
  id: 'w1',
  name: 'Swings',
  createdAt: '2026-11-01T00:00:00Z',
  updatedAt: '2026-11-01T00:00:00Z',
  items: items(n),
});
const quoteFor = (symbol: string, price: string | null) => ({
  quote: { symbol, priceKind: 'midpoint' as const, price },
  provenance,
});

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(scannerApi.latest).mockResolvedValue(null);
});

describe('Dashboard', () => {
  it('shows honest empty states and no fabricated prices or trade actions', async () => {
    vi.mocked(marketApi.listWatchlists).mockResolvedValue({ watchlists: [] });
    renderWithApp(<DashboardScreen />);
    expect(await screen.findByText('No watchlist yet')).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Your watchlist' })).toBeVisible();
    expect(screen.getByText(/Historical replay, paper trading/)).toBeVisible();
    expect(await screen.findByText(/No scan has been run/)).toBeVisible();
    expect(screen.queryByRole('button', { name: /buy|sell|trade/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/\$\d/)).not.toBeInTheDocument();
    expect(marketApi.quote).not.toHaveBeenCalled();
  });

  it('shows an empty watchlist without requesting quotes', async () => {
    vi.mocked(marketApi.listWatchlists).mockResolvedValue(summary(0));
    renderWithApp(<DashboardScreen />);
    expect(await screen.findByText('This watchlist is empty')).toBeVisible();
    expect(marketApi.getWatchlist).not.toHaveBeenCalled();
    expect(marketApi.quote).not.toHaveBeenCalled();
  });

  it('shows provider quotes with their freshness label and links to the instrument', async () => {
    vi.mocked(marketApi.listWatchlists).mockResolvedValue(summary(2));
    vi.mocked(marketApi.getWatchlist).mockResolvedValue(detail(2));
    vi.mocked(marketApi.quote).mockImplementation(async (symbol) => quoteFor(symbol, '254.25'));
    renderWithApp(<DashboardScreen />);
    expect(await screen.findAllByText('$254.25')).toHaveLength(2);
    expect(screen.getAllByText('Delayed')).toHaveLength(2); // never presented as live
    expect(screen.getByRole('link', { name: 'SYM0' })).toHaveAttribute('href', '/market/SYM0');
    expect(screen.getByRole('link', { name: 'Manage watchlists' })).toBeVisible();
  });

  it('never invents a price when a quote fails or has none', async () => {
    vi.mocked(marketApi.listWatchlists).mockResolvedValue(summary(2));
    vi.mocked(marketApi.getWatchlist).mockResolvedValue(detail(2));
    vi.mocked(marketApi.quote).mockImplementation(async (symbol) => {
      if (symbol === 'SYM0') throw new Error('down');
      return quoteFor(symbol, null);
    });
    renderWithApp(<DashboardScreen />);
    await waitFor(() => expect(screen.getAllByText('Quote unavailable')).toHaveLength(2));
    expect(screen.queryByText(/\$\d/)).not.toBeInTheDocument();
  });

  it('caps quote requests to protect shared request budgets', async () => {
    const total = MAX_QUOTES + 3;
    vi.mocked(marketApi.listWatchlists).mockResolvedValue(summary(total));
    vi.mocked(marketApi.getWatchlist).mockResolvedValue(detail(total));
    vi.mocked(marketApi.quote).mockImplementation(async (symbol) => quoteFor(symbol, '1.00'));
    renderWithApp(<DashboardScreen />);
    expect(await screen.findByText('3 more in this watchlist')).toBeVisible();
    await waitFor(() => expect(marketApi.quote).toHaveBeenCalledTimes(MAX_QUOTES));
  });

  it('reports watchlist loading failures and can retry', async () => {
    vi.mocked(marketApi.listWatchlists)
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValue({ watchlists: [] });
    renderWithApp(<DashboardScreen />);
    expect(await screen.findByText('Your watchlist could not be loaded.')).toBeVisible();
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('No watchlist yet')).toBeVisible();
  });

  it('summarises the latest scan without implying a recommendation', async () => {
    vi.mocked(marketApi.listWatchlists).mockResolvedValue({ watchlists: [] });
    vi.mocked(scannerApi.latest).mockResolvedValue({
      id: 'j1',
      status: 'completed',
      setups: [{}, {}],
      attempted: 4,
      total: 4,
    } as never);
    renderWithApp(<DashboardScreen />);
    expect(await screen.findByText('Completed: 2 setups met every rule.')).toBeVisible();
    expect(screen.getByRole('link', { name: 'Open scanner' })).toHaveAttribute('href', '/scanner');
  });

  it('says scan status is unavailable instead of failing the page', async () => {
    vi.mocked(marketApi.listWatchlists).mockResolvedValue({ watchlists: [] });
    vi.mocked(scannerApi.latest).mockRejectedValue(new Error('x'));
    renderWithApp(<DashboardScreen />);
    expect(await screen.findByText('Scan status is unavailable right now.')).toBeVisible();
  });

  it('retains the existing sign-out action', async () => {
    vi.mocked(marketApi.listWatchlists).mockResolvedValue({ watchlists: [] });
    renderWithApp(<DashboardScreen />);
    await userEvent.click(await screen.findByRole('button', { name: 'Sign out' }));
    expect(logout).toHaveBeenCalledOnce();
  });
});
