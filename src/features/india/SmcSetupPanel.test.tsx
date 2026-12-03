/**
 * SmcSetupPanel component tests.
 *
 * Uses vitest + React Testing Library.  No real network calls are made;
 * the SMC API is mocked.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SmcSetupPanel } from './SmcSetupPanel';
import * as smcModule from './smc';
import type { SmcAnalysis } from './smc';
import type { HistoryView } from './history';

function wrapper({ children }: { children: React.ReactNode }) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
}

const minimalHistory: HistoryView = {
  schemaVersion: 'india-history-v1' as const,
  contract: {
    contractId: 'NSE:NIFTY:future:2026-11-27:FUT',
    tradingSymbol: 'NIFTYNOV26FUT',
    expiry: '2026-11-27',
    kind: 'future' as const,
    strike: null,
  },
  interval: '5minute' as const,
  requestedStart: '2026-11-01T00:00:00+05:30',
  requestedEnd: '2026-11-14T00:00:00+05:30',
  candles: Array.from({ length: 35 }, (_, i) => ({
    time: `2026-11-01T09:${String(i).padStart(2, '0')}:00+05:30`,
    open: String(25000 + i * 5),
    high: String(25010 + i * 5),
    low: String(24990 + i * 5),
    close: String(25005 + i * 5),
    volume: 1000,
  })),
  windows: [],
  status: 'returned' as const,
  duplicateRows: 0,
  rejectedRows: 0,
  conflictingTimestamps: 0,
  observedGaps: 0,
  completeness: 'unverified' as const,
  persisted: false as const,
  provider: 'indstocks' as const,
  timestampUnit: 'epoch_seconds_UTC' as const,
  priceUnit: 'INR per index point' as const,
  contentHash: 'abc123',
  warnings: [],
};

const noSetupResponse: SmcAnalysis = {
  schemaVersion: 'india-smc-v1',
  smcVersion: 'india-smc-v1',
  candleCount: 35,
  interval: '5minute',
  setups: [],
  noTradeReasons: ['no_clear_htf_structure'],
  gatesSummary: [
    { name: 'sufficient_candles', passed: true, detail: '35 candles available.' },
    { name: 'atr_available', passed: true, detail: 'ATR = 15.00 index points.' },
    {
      name: '[bullish] htf_structure',
      passed: false,
      detail: 'No higher-low structure found.',
    },
  ],
  atr: '15.00',
  warnings: [],
};

const withSetupResponse: SmcAnalysis = {
  schemaVersion: 'india-smc-v1',
  smcVersion: 'india-smc-v1',
  candleCount: 35,
  interval: '5minute',
  setups: [
    {
      setupType: 'bullish_continuation',
      smcVersion: 'india-smc-v1',
      htfBias: 'bullish',
      bosLevel: '25100.00',
      bosCandleIndex: 20,
      displacementAtr: '18.00',
      atr: '15.00',
      idmLevel: '24980.00',
      idmCandleIndex: 14,
      obZone: {
        candleIndex: 18,
        low: '25040.00',
        high: '25070.00',
        mid: '25055.00',
        kind: 'bullish',
      },
      entryNote: 'Enter near OB mid after trigger.',
      entryReference: '25055.00',
      stopLevel: '24976.25',
      stopNote: 'Below IDM with 0.25 ATR buffer.',
      targetLevel: '25280.00',
      targetNote: 'Next swing high.',
      riskPoints: '78.75',
      rewardPoints: '225.00',
      plannedR: '2.86',
      gates: [
        { name: '[bullish] htf_structure', passed: true, detail: 'Higher low intact.' },
        { name: '[bullish] bos', passed: true, detail: 'BOS confirmed at index 20.' },
        { name: '[bullish] displacement', passed: true, detail: 'Body >= ATR.' },
        { name: '[bullish] order_block', passed: true, detail: 'OB at 25040–25070.' },
        { name: '[bullish] idm', passed: true, detail: 'IDM at 24980.' },
        { name: '[bullish] retest_trigger', passed: true, detail: 'Trigger at index 25.' },
        { name: '[bullish] risk_reward', passed: true, detail: 'Planned R = 2.86.' },
      ],
      warnings: ['Planned R is indicative.'],
      confluenceScore: {
        candlestickPatterns: [
          {
            name: 'hammer',
            direction: 'bullish' as const,
            candleIndex: 25,
            detail: 'Long lower wick with small body; potential rejection of lower prices.',
          },
        ],
        chartPatterns: [
          {
            name: 'support_hold_at_ob',
            direction: 'bullish' as const,
            detail: 'The OB low held as support; sellers were absorbed.',
            level: '25040.00',
          },
        ],
        confirmingCount: 2,
        conflictingCount: 0,
        neutralCount: 0,
        scoreLabel: 'moderate' as const,
        summary: '2 confirming pattern(s), 0 conflicting, 0 neutral — confluence label: moderate.',
        confluenceNote:
          'Pattern confluence adds context, not certainty. Patterns are descriptive — they do not guarantee the move will follow the signal. Always use the structural stop and target from the SMC analysis.',
      },
      disclaimer:
        'This is a rule match, not a signal or recommendation. No win rate is claimed. paper-trade before any live use.',
      sebiNote: 'SEBI reported that 93% of individual F&O traders incurred losses in FY22-FY24.',
    },
  ],
  noTradeReasons: [],
  gatesSummary: [],
  atr: '15.00',
  warnings: [],
};

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('SmcSetupPanel', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('shows prompt to load history when no history is provided', () => {
    render(<SmcSetupPanel history={null} />, { wrapper });
    // Collapsible trigger should be present.
    expect(screen.getByText(/SMC setup analysis/i)).toBeInTheDocument();
  });

  it('shows candle count when history is loaded', async () => {
    render(<SmcSetupPanel history={minimalHistory} />, { wrapper });
    // Expand collapsible.
    fireEvent.click(screen.getByText(/SMC setup analysis/i));
    await waitFor(() => {
      expect(screen.getByText(/35/)).toBeInTheDocument();
    });
  });

  it('shows SEBI warning before analysis runs', async () => {
    render(<SmcSetupPanel history={minimalHistory} />, { wrapper });
    fireEvent.click(screen.getByText(/SMC setup analysis/i));
    await waitFor(() => {
      expect(screen.getByText(/93%/i)).toBeInTheDocument();
    });
  });

  it('calls runSmcAnalysis with correct candle count on button click', async () => {
    const spy = vi.spyOn(smcModule, 'runSmcAnalysis').mockResolvedValue(noSetupResponse);
    render(<SmcSetupPanel history={minimalHistory} />, { wrapper });
    fireEvent.click(screen.getByText(/SMC setup analysis/i));
    const btn = await screen.findByRole('button', { name: /run smc analysis/i });
    fireEvent.click(btn);
    await waitFor(() => expect(spy).toHaveBeenCalledOnce());
    const call = spy.mock.calls[0][0];
    expect(call.candles).toHaveLength(35);
    expect(call.candles[0].index).toBe(0);
    expect(call.candles[34].index).toBe(34);
  });

  it('shows no-trade reasons when no setup found', async () => {
    vi.spyOn(smcModule, 'runSmcAnalysis').mockResolvedValue({
      ...noSetupResponse,
      noTradeReasons: ['no_clear_htf_structure', 'new_condition'],
    });
    render(<SmcSetupPanel history={minimalHistory} />, { wrapper });
    fireEvent.click(screen.getByText(/SMC setup analysis/i));
    const btn = await screen.findByRole('button', { name: /run smc analysis/i });
    fireEvent.click(btn);
    await waitFor(() => {
      expect(screen.getByText(/no qualified setup/i)).toBeInTheDocument();
      expect(screen.getByText(/no clear htf structure/i)).toBeInTheDocument();
      expect(
        screen.getByText(/did not find the required recent price structure/i),
      ).toBeInTheDocument();
      expect(screen.getByText(/additional condition.*new condition/i)).toBeInTheDocument();
    });
  });

  it('renders setup card with key fields when setup is found', async () => {
    vi.spyOn(smcModule, 'runSmcAnalysis').mockResolvedValue(withSetupResponse);
    render(<SmcSetupPanel history={minimalHistory} />, { wrapper });
    fireEvent.click(screen.getByText(/SMC setup analysis/i));
    const btn = await screen.findByRole('button', { name: /run smc analysis/i });
    fireEvent.click(btn);
    await waitFor(() => {
      expect(screen.getByText(/Bullish Continuation/i)).toBeInTheDocument();
      expect(screen.getByText(/2.86/)).toBeInTheDocument();
      expect(screen.getByText(/rule match/i)).toBeInTheDocument();
      expect(screen.getByText('25040.00 – 25070.00')).toBeInTheDocument();
    });
  });

  it.each([
    { bias: 'bullish', direction: 'bullish', conflictingCount: 0 },
    { bias: 'bullish', direction: 'bearish', conflictingCount: 1 },
    { bias: 'bearish', direction: 'bearish', conflictingCount: 0 },
    { bias: 'bearish', direction: 'bullish', conflictingCount: 1 },
  ] as const)(
    'shows the backend conflict count for $bias setups and $direction patterns',
    async ({ bias, direction, conflictingCount }) => {
      const base = withSetupResponse.setups[0];
      vi.spyOn(smcModule, 'runSmcAnalysis').mockResolvedValue({
        ...withSetupResponse,
        setups: [
          {
            ...base,
            htfBias: bias,
            confluenceScore: {
              ...base.confluenceScore,
              candlestickPatterns: [{ ...base.confluenceScore.candlestickPatterns[0], direction }],
              chartPatterns: [],
              conflictingCount,
            },
          },
        ],
      });
      render(<SmcSetupPanel history={minimalHistory} />, { wrapper });
      fireEvent.click(screen.getByText(/SMC setup analysis/i));
      fireEvent.click(await screen.findByRole('button', { name: /run smc analysis/i }));
      await screen.findByText(/Bullish Continuation/i);
      if (conflictingCount) {
        expect(screen.getByText(/1 pattern points against the setup bias/i)).toBeInTheDocument();
      } else {
        expect(
          screen.queryByText(/pattern points against the setup bias/i),
        ).not.toBeInTheDocument();
      }
    },
  );

  it('shows SEBI note inside a found setup', async () => {
    vi.spyOn(smcModule, 'runSmcAnalysis').mockResolvedValue(withSetupResponse);
    render(<SmcSetupPanel history={minimalHistory} />, { wrapper });
    fireEvent.click(screen.getByText(/SMC setup analysis/i));
    const btn = await screen.findByRole('button', { name: /run smc analysis/i });
    fireEvent.click(btn);
    await waitFor(() => {
      const nodes = screen.getAllByText(/93%/i);
      expect(nodes.length).toBeGreaterThan(0);
    });
  });

  it('shows error state when API call fails', async () => {
    vi.spyOn(smcModule, 'runSmcAnalysis').mockRejectedValue(new Error('Network error'));
    render(<SmcSetupPanel history={minimalHistory} />, { wrapper });
    fireEvent.click(screen.getByText(/SMC setup analysis/i));
    const btn = await screen.findByRole('button', { name: /run smc analysis/i });
    fireEvent.click(btn);
    await waitFor(() => {
      expect(screen.getByText(/network error/i)).toBeInTheDocument();
    });
  });

  it('disables run button when no history is loaded', async () => {
    render(<SmcSetupPanel history={null} />, { wrapper });
    fireEvent.click(screen.getByText(/SMC setup analysis/i));
    const btn = await screen.findByRole('button', { name: /run smc analysis/i });
    expect(btn).toBeDisabled();
  });

  it.each(['call', 'put'] as const)(
    'blocks index-oriented analysis of %s premium candles',
    async (kind) => {
      const spy = vi.spyOn(smcModule, 'runSmcAnalysis');
      render(
        <SmcSetupPanel
          history={{
            ...minimalHistory,
            contract: { ...minimalHistory.contract, kind, tradingSymbol: 'SYNTHETIC_OPTION' },
          }}
        />,
        { wrapper },
      );
      fireEvent.click(screen.getByText(/SMC setup analysis/i));
      expect(screen.getByRole('button', { name: /run smc analysis/i })).toBeDisabled();
      expect(screen.getByText(/unavailable for option-premium candles/i)).toBeInTheDocument();
      expect(spy).not.toHaveBeenCalled();
    },
  );
});
