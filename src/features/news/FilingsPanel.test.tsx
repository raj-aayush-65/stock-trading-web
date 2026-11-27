import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ApiError } from '@/lib/apiClient';
import { renderWithApp } from '@/test/renderWithApp';
import { FilingsPanel } from './FilingsPanel';
import { newsApi } from './api';

vi.mock('./api', () => ({ newsApi: { filings: vi.fn(), news: vi.fn() } }));

const base = {
  symbol: 'AAPL',
  cik: '0000320193',
  retrievedAt: '2026-11-09T00:00:00Z',
  source: 'SEC EDGAR (EDGAR full-text search)',
  warnings: [] as string[],
};
const filing = (over: Partial<{ documentUrl: string; accessionNumber: string }> = {}) => ({
  accessionNumber: '0000320193-26-000001',
  filingDate: '2026-11-01T00:00:00Z',
  reportDate: null,
  form: '8-K',
  description: 'Current report',
  documentUrl: 'https://www.sec.gov/Archives/edgar/data/320193/1/a8k.htm',
  source: 'SEC EDGAR',
  ...over,
});
const failure = (code: string) =>
  new ApiError(503, 'x', { error: { code, message: 'x', fieldErrors: [] } });
const news = {
  symbol: 'AAPL',
  items: [],
  retrievedAt: '2026-11-09T00:00:00Z',
  provider: 'none',
  configured: false,
  warnings: [],
};

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(newsApi.news).mockResolvedValue(news);
});

it('lists filings with SEC links, retrieval time and source', async () => {
  vi.mocked(newsApi.filings).mockResolvedValue({ ...base, filings: [filing()] });
  renderWithApp(<FilingsPanel symbol="AAPL" />);
  expect(await screen.findByText('8-K · Current report')).toBeInTheDocument();
  const link = screen.getByRole('link', { name: 'Open document' });
  expect(link).toHaveAttribute('href', expect.stringContaining('sec.gov'));
  expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  expect(screen.getByText(/Source: SEC EDGAR/)).toBeInTheDocument();
});

it('never renders a link that does not point at sec.gov', async () => {
  vi.mocked(newsApi.filings).mockResolvedValue({
    ...base,
    filings: [filing({ documentUrl: 'https://evil.example.com/x' })],
  });
  renderWithApp(<FilingsPanel symbol="AAPL" />);
  expect(await screen.findByText('8-K · Current report')).toBeInTheDocument();
  expect(screen.queryByRole('link')).not.toBeInTheDocument();
});

it('shows distinct states for unconfigured, unknown ticker and empty results', async () => {
  vi.mocked(newsApi.filings).mockRejectedValueOnce(failure('sec_not_configured'));
  const first = renderWithApp(<FilingsPanel symbol="AAPL" />);
  expect(await screen.findByText(/not configured on the server/)).toBeInTheDocument();
  first.unmount();

  vi.mocked(newsApi.filings).mockRejectedValueOnce(failure('sec_symbol_not_found'));
  const second = renderWithApp(<FilingsPanel symbol="SPY" />);
  expect(await screen.findByText(/No SEC registrant was found/)).toBeInTheDocument();
  second.unmount();

  vi.mocked(newsApi.filings).mockResolvedValueOnce({ ...base, filings: [], warnings: ['None.'] });
  renderWithApp(<FilingsPanel symbol="AAPL" />);
  expect(await screen.findByText(/No recent filings/)).toBeInTheDocument();
});

it('offers retry after an outage', async () => {
  vi.mocked(newsApi.filings)
    .mockRejectedValueOnce(failure('sec_unavailable'))
    .mockResolvedValue({ ...base, filings: [filing()] });
  renderWithApp(<FilingsPanel symbol="AAPL" />);
  expect(await screen.findByText('Filings are unavailable right now.')).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
  expect(await screen.findByText('8-K · Current report')).toBeInTheDocument();
});

it('says news is unconfigured rather than showing an empty success', async () => {
  vi.mocked(newsApi.filings).mockResolvedValue({ ...base, filings: [filing()] });
  renderWithApp(<FilingsPanel symbol="AAPL" />);
  expect(await screen.findByText(/No news provider is configured/)).toBeInTheDocument();
});

it('shows headlines only when a news provider is configured', async () => {
  vi.mocked(newsApi.filings).mockResolvedValue({ ...base, filings: [] });
  vi.mocked(newsApi.news).mockResolvedValue({
    ...news,
    configured: true,
    provider: 'x',
    items: [
      {
        headline: 'Apple does a thing',
        source: 'Wire',
        publishedAt: null,
        url: 'https://example.invalid/apple',
      },
    ],
  });
  renderWithApp(<FilingsPanel symbol="AAPL" />);
  expect(await screen.findByRole('link', { name: 'Apple does a thing' })).toHaveAttribute(
    'href',
    'https://example.invalid/apple',
  );
  expect(screen.queryByText(/No news provider is configured/)).not.toBeInTheDocument();
});

it('labels a filed results announcement when the SEC item is present', async () => {
  vi.mocked(newsApi.filings).mockResolvedValue({
    ...base,
    filings: [{ ...filing(), reportsResults: true }],
  });
  renderWithApp(<FilingsPanel symbol="AAPL" />);
  expect(await screen.findByText(/8-K · Reported results/)).toBeInTheDocument();
});
