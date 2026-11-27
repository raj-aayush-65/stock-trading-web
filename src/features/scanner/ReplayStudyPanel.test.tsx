import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderWithApp } from '@/test/renderWithApp';
import { scannerApi } from './api';
import { ReplayStudyPanel } from './ReplayStudyPanel';

vi.mock('./api', () => ({ scannerApi: { replayStudy: vi.fn() } }));

it('runs on demand and reports unresolved observations separately', async () => {
  vi.mocked(scannerApi.replayStudy).mockResolvedValue({
    scannedSnapshots: 2,
    matches: [
      {
        symbol: 'SPY',
        scanId: 's1',
        scanAt: '2026-11-27T16:00:00Z',
        replay: null,
        status: 'ambiguous',
        reason: 'Both levels were touched.',
      },
    ],
  });
  renderWithApp(<ReplayStudyPanel />);
  expect(scannerApi.replayStudy).not.toHaveBeenCalled();
  await userEvent.click(screen.getByRole('button', { name: 'Run saved scan replay study' }));
  expect(await screen.findByText(/1 ambiguous/)).toBeInTheDocument();
  expect(screen.queryByText(/Gross result/)).toBeNull();
});
