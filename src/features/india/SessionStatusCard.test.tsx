import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithApp } from '@/test/renderWithApp';
import { ApiError } from '@/lib/apiClient';
import { indiaApi } from './api';
import { IndiaFoCatalogueScreen } from './IndiaFoCatalogueScreen';
import { SessionStatusCard } from './SessionStatusCard';
import { indiaSessionsSchema, type IndiaSessions } from './sessions';

vi.mock('./api', () => ({ indiaApi: { sessions: vi.fn(), referenceMetadata: vi.fn() } }));
vi.mock('./CatalogueBrowser', () => ({ CatalogueBrowser: () => <div>Catalogue</div> }));

const response: IndiaSessions = {
  schemaVersion: 'india-sessions-v1',
  checkedAt: '2026-11-19T05:00:00Z',
  indiaTime: '2026-11-19T10:30:00+05:30',
  persistence: 'disabled',
  warnings: [],
  sessions: [
    {
      exchange: 'NSE',
      state: 'unknown',
      sessionDate: '2026-11-19',
      reason: 'No verified calendar.',
      version: null,
      sourceUrl: null,
      sourceAsOf: null,
      validUntil: null,
      calendarStatus: null,
      opens: null,
      closes: null,
    },
  ],
};

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(indiaApi.referenceMetadata).mockReturnValue(new Promise(() => {}));
});

it('explains a missing backend route without treating it as a market closure', async () => {
  vi.mocked(indiaApi.sessions).mockRejectedValue(new ApiError(404, 'Not Found'));
  renderWithApp(<SessionStatusCard />);
  expect(
    await screen.findByText(/deployment does not have the sessions endpoint/),
  ).toBeInTheDocument();
});

it('shows a skeleton while loading', () => {
  vi.mocked(indiaApi.sessions).mockReturnValue(new Promise(() => {}));
  renderWithApp(<SessionStatusCard />);
  expect(screen.getByLabelText('Loading exchange sessions')).toBeInTheDocument();
});

it('integrates sessions and shows unknown hours without invented data', async () => {
  vi.mocked(indiaApi.sessions).mockResolvedValue(response);
  renderWithApp(<IndiaFoCatalogueScreen />);
  expect(await screen.findByText('NSE: Hours not verified')).toBeInTheDocument();
  expect(screen.getByText('Catalogue')).toBeInTheDocument();
  expect(screen.getByText(/10:30/)).toHaveTextContent('IST');
});

it('shows sourced hours, warnings and stale status explanations', async () => {
  vi.mocked(indiaApi.sessions).mockResolvedValue({
    ...response,
    persistence: 'available',
    warnings: ['Saved source needs review.'],
    sessions: [
      {
        ...response.sessions[0]!,
        state: 'open',
        reason: 'Published session.',
        opens: '09:15',
        closes: '15:30',
        sourceUrl: 'https://example.com/calendar',
        version: 'synthetic-v1',
      },
    ],
  });
  renderWithApp(<SessionStatusCard />);
  expect(await screen.findByText('NSE: Within published trading hours')).toBeInTheDocument();
  expect(screen.getByText('09:15–15:30 IST')).toBeInTheDocument();
  expect(screen.getByRole('link')).toHaveAttribute('href', 'https://example.com/calendar');
  expect(screen.getByText('Saved source needs review.')).toBeInTheDocument();
});

it('retries failures and renders an empty calendar result', async () => {
  vi.mocked(indiaApi.sessions)
    .mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValue({ ...response, sessions: [] });
  renderWithApp(<SessionStatusCard />);
  const retry = await screen.findByRole('button');
  await userEvent.click(retry);
  expect(await screen.findByText('No exchange calendar is available.')).toBeInTheDocument();
});

it('validates session dates, timestamp offsets and states at the boundary', () => {
  expect(indiaSessionsSchema.parse(response)).toEqual(response);
  expect(
    indiaSessionsSchema.safeParse({ ...response, checkedAt: '2026-11-19T05:00:00' }).success,
  ).toBe(false);
  expect(
    indiaSessionsSchema.safeParse({
      ...response,
      sessions: [{ ...response.sessions[0], state: 'maybe' }],
    }).success,
  ).toBe(false);
});
