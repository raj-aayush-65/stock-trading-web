import { useMemo, useRef, useState } from 'react';
import Alert from '@mui/material/Alert';
import Slider from '@mui/material/Slider';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { HistoryChart } from './HistoryChart';
import { HistoricalResearchBrief } from './HistoricalResearchBrief';
import { SmcSetupPanel } from './SmcSetupPanel';
import { formatIndiaTimestamp } from './format';
import { historyCandles } from './historyChartData';
import type { HistoryView } from './history';
import type { SmcAnalysis } from './smc';

export function HistoryResearch({ history }: { history: HistoryView | null }) {
  const [analysis, setAnalysis] = useState<SmcAnalysis | null>(null);
  const [cutoff, setCutoff] = useState(history?.candles.length ?? 0);
  const revision = useRef(0);
  const currentRevision = revision.current;
  const preview = useMemo(() => {
    if (!history || history.contract.kind !== 'future') return history;
    return { ...history, candles: history.candles.slice(Math.max(0, cutoff - 500), cutoff) };
  }, [history, cutoff]);
  const safe = !preview || historyCandles(preview) !== null;
  const last = preview?.candles.at(-1);
  return (
    <>
      {history?.contract.kind === 'future' && history.candles.length > 0 && last && (
        <Stack spacing={1}>
          <Typography id="smc-preview-label">Historical preview point</Typography>
          {history.candles.length > 1 && (
            <Slider
              aria-labelledby="smc-preview-label"
              min={1}
              max={history.candles.length}
              value={cutoff}
              onChange={(_, value) => {
                if (typeof value !== 'number' || value === cutoff) return;
                revision.current += 1;
                setAnalysis(null);
                setCutoff(value);
              }}
            />
          )}
          <Typography variant="body2">
            Candle {cutoff} of {history.candles.length}; last shown candle starts{' '}
            {formatIndiaTimestamp(last.time)} (IST). Showing {preview?.candles.length} candles, up
            to 500; later candles are not analysed.
          </Typography>
          <Alert severity="warning">
            Historical research only. Candle closure, completeness, freshness and accuracy are not
            verified. Levels use all shown candles, including any after the historical trigger; they
            were not necessarily known at the trigger and may already have been crossed. A stop does
            not guarantee a fill. Higher- and lower-timeframe labels are single-interval heuristics,
            not multi-timeframe confirmation. Not live or position-specific guidance.
          </Alert>
        </Stack>
      )}
      {preview?.contract.kind === 'future' && safe && (
        <HistoricalResearchBrief history={preview} analysis={analysis} />
      )}
      {preview && <HistoryChart history={preview} analysis={analysis} />}
      {safe ? (
        <SmcSetupPanel
          key={currentRevision}
          history={preview}
          defaultExpanded
          onAnalysis={(data) => {
            if (revision.current === currentRevision) setAnalysis(data);
          }}
        />
      ) : (
        <Alert severity="error">
          SMC analysis is unavailable for invalid or unordered candles.
        </Alert>
      )}
    </>
  );
}
