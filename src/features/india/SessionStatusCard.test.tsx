import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithApp } from '@/test/renderWithApp';
import { ApiError } from '@/lib/apiClient';
import { indiaApi } from './api';
import { IndiaFoCatalogueScreen } from './IndiaFoCatalogueScreen';
import { SessionStatusCard } from './SessionStatusCard';
import { indiaSessionsSchema } from './sessions';
import { sessionsBody } from './testFixtures';

vi.mock('./api', () => ({ indiaApi: { sessions: vi.fn(), referenceMetadata: vi.fn() } }));
vi.mock('./CatalogueBrowser', () => ({ CatalogueBrowser: () => <div>Catalogue</div> }));

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(indiaApi.referenceMetadata).mockReturnValue(new Promise(() => {}));
});

it('explains a missing backend route without treating it as a market closure', async () => {
  vi.mocked(indiaApi.sessions).mockRejectedValue(new ApiError(404, 'Not Found'));
  renderWithApp(<SessionStatusCard />);
  expect(await screen.findByText(/does not have the market-hours feature/)).toBeInTheDocument();
});

it('shows a skeleton while loading', () => {
  vi.mocked(indiaApi.sessions).mockReturnValue(new Promise(() => {}));
  renderWithApp(<SessionStatusCard />);
  expect(screen.getByLabelText('Loading market hours')).toBeInTheDocument();
});

it('leads with the plain-language schedule message and keeps sources in details', async () => {
  vi.mocked(indiaApi.sessions).mockResolvedValue(sessionsBody());
  renderWithApp(<IndiaFoCatalogueScreen />);
  expect(await screen.findByText('NSE: Scheduled open')).toBeInTheDocument();
  expect(
    screen.getByText('Trading is scheduled to be open. It closes at 15:40 IST.'),
  ).toBeInTheDocument();
  expect(screen.getByText('Catalogue')).toBeInTheDocument();
  expect(screen.queryByText(/Published hours today/)).not.toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Technical details' }));
  expect(await screen.findByText('Published hours today: 09:15–15:40 IST')).toBeVisible();
  expect(screen.getByText(/Last checked: 01 Dec 2026/)).toBeVisible();
  expect(screen.getByText('The calendar covers dates up to 2026-12-31.')).toBeVisible();
  expect(
    screen.getByRole('link', { name: /Synthetic primary source \(exchange source\)/ }),
  ).toHaveAttribute('href', 'https://example.com/holidays');
});

it('shows unknown hours and the legacy single-source link without inventing a schedule', async () => {
  vi.mocked(indiaApi.sessions).mockResolvedValue(
    sessionsBody({
      state: 'unknown',
      message: null,
      reason: 'No sourced exchange calendar is available for this date.',
      sources: [],
      opens: null,
      closes: null,
      effectiveTo: null,
      validUntil: null,
      version: 'old-v1',
    }),
  );
  renderWithApp(<SessionStatusCard />);
  expect(await screen.findByText('NSE: Hours not confirmed')).toBeInTheDocument();
  expect(screen.getAllByText(/No sourced exchange calendar/)).not.toHaveLength(0);
  await userEvent.click(screen.getByRole('button', { name: 'Technical details' }));
  expect(await screen.findByRole('link', { name: 'Calendar source (old-v1)' })).toBeVisible();
});

it('shows warnings and holiday status', async () => {
  vi.mocked(indiaApi.sessions).mockResolvedValue({
    ...sessionsBody({ state: 'holiday', message: 'Today is a market holiday.' }),
    warnings: ['Saved source needs review.'],
  });
  renderWithApp(<SessionStatusCard />);
  expect(await screen.findByText('Today is a market holiday.')).toBeInTheDocument();
  expect(screen.getByText('Saved source needs review.')).toBeInTheDocument();
});

it('retries failures and renders an empty calendar result', async () => {
  vi.mocked(indiaApi.sessions)
    .mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValue({ ...sessionsBody(), sessions: [] });
  renderWithApp(<SessionStatusCard />);
  expect(await screen.findByText(/Do not assume the market is open/)).toBeInTheDocument();
  await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
  expect(await screen.findByText('No exchange calendar is available.')).toBeInTheDocument();
});

it('validates session dates, timestamp offsets and states at the boundary', () => {
  const body = sessionsBody();
  expect(indiaSessionsSchema.parse(body)).toEqual(body);
  expect(indiaSessionsSchema.safeParse({ ...body, checkedAt: '2026-11-19T05:00:00' }).success).toBe(
    false,
  );
  expect(
    indiaSessionsSchema.safeParse({ ...body, sessions: [{ ...body.sessions[0], state: 'maybe' }] })
      .success,
  ).toBe(false);
});
