import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithApp } from '@/test/renderWithApp';
import { journalApi } from './contracts';
import { TradeJournal } from './TradeJournal';

vi.mock('./contracts', () => ({ journalApi: { recent: vi.fn(), record: vi.fn() } }));

it('records the exited shares and shows the returned journal result', async () => {
  const trade = {
    id: 'trade-1',
    symbol: 'SPY',
    shares: '0.25',
    entryPrice: '100',
    exitPrice: '101.02',
    fees: '0.10',
    entryDate: '2025-11-25',
    exitDate: '2025-11-26',
    planStop: null,
    planTarget: null,
    recordedAt: '2025-11-27T00:00:00Z',
    netPnl: '0.16',
  };
  vi.mocked(journalApi.recent).mockResolvedValueOnce([]).mockResolvedValueOnce([trade]);
  vi.mocked(journalApi.record).mockResolvedValue(trade);
  const user = userEvent.setup();
  renderWithApp(<TradeJournal />);
  await user.click(screen.getByRole('button', { name: 'Open trade journal' }));
  await user.type(screen.getByLabelText('Symbol'), 'spy');
  await user.type(screen.getByLabelText('Shares', { exact: false }), '0.25');
  await user.type(screen.getByLabelText(/Entry price per share/), '100');
  await user.type(screen.getByLabelText(/Exit price per share/), '101.02');
  await user.type(screen.getByLabelText(/Total fees/), '0.10');
  await user.type(screen.getByLabelText(/Entry date/), '2025-11-25');
  await user.type(screen.getByLabelText(/Exit date/), '2025-11-26');
  await user.click(screen.getByRole('button', { name: 'Save closed trade' }));
  expect(await screen.findByText(/Net P&L 0.16 USD/)).toBeInTheDocument();
  expect(journalApi.record).toHaveBeenCalledWith(
    expect.objectContaining({
      symbol: 'SPY',
      shares: '0.25',
      requestId: expect.any(String),
    }),
  );
});

it('opens a source-linked trade form using the original scanner levels', async () => {
  vi.mocked(journalApi.recent).mockClear();
  renderWithApp(
    <TradeJournal
      source={{
        scanId: 'scan-one',
        rank: 1,
        symbol: 'SPY',
        entry: '100',
        stop: '95',
        targets: ['109'],
      }}
    />,
  );
  await userEvent.click(
    screen.getByRole('button', { name: 'Record actual trade from this setup' }),
  );
  expect(
    await screen.findByText(/SPY.*Original entry trigger.*100.*Planned stop.*95/),
  ).toBeInTheDocument();
  expect(screen.getByLabelText(/Target from the scanner plan/)).toHaveTextContent('109');
  expect(journalApi.recent).not.toHaveBeenCalled();
});
