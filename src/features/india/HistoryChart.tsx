import { useEffect, useMemo, useRef, useState } from 'react';
import Alert from '@mui/material/Alert';
import Link from '@mui/material/Link';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { CandlestickSeries, createChart, type Time } from 'lightweight-charts';
import { useTheme } from '@/ui';
import { formatIndiaTimestamp } from './format';
import { historyCandles } from './historyChartData';
import type { HistoryView } from './history';
import type { SmcAnalysis } from './smc';

function indiaTime(time: Time): string {
  return typeof time === 'number' ? formatIndiaTimestamp(new Date(time * 1000).toISOString()) : '';
}

export function HistoryChart({
  history,
  analysis,
}: {
  history: HistoryView;
  analysis: SmcAnalysis | null;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const { color } = useTheme();
  const candles = useMemo(() => historyCandles(history), [history]);
  const [selected, setSelected] = useState('0');
  const selectedSetup = analysis?.setups[Number(selected)] ? selected : '0';
  const setup =
    history.contract.kind === 'future' ? analysis?.setups[Number(selectedSetup)] : undefined;
  const levels = setup
    ? [
        { name: 'Entry reference', value: setup.entryReference, color: color.primary },
        { name: 'Stop reference', value: setup.stopLevel, color: color.danger },
        { name: 'Target reference', value: setup.targetLevel, color: color.success },
      ]
    : [];
  const invalidLevels = levels.some(
    (level) =>
      !/^\d+(\.\d+)?$/.test(level.value) ||
      !Number.isFinite(Number(level.value)) ||
      Number(level.value) <= 0,
  );

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !candles?.length) return;
    const chart = createChart(container, {
      height: 320,
      layout: { background: { color: 'transparent' }, textColor: color.text },
      grid: { vertLines: { color: color.border }, horzLines: { color: color.border } },
      localization: { timeFormatter: indiaTime },
      timeScale: { timeVisible: true, borderColor: color.border, tickMarkFormatter: indiaTime },
      rightPriceScale: { borderColor: color.border },
    });
    const series = chart.addSeries(CandlestickSeries);
    series.setData(candles);
    if (setup && !invalidLevels) {
      for (const level of [
        { title: 'Entry reference', price: Number(setup.entryReference), color: color.primary },
        { title: 'Stop reference', price: Number(setup.stopLevel), color: color.danger },
        { title: 'Target reference', price: Number(setup.targetLevel), color: color.success },
      ]) {
        series.createPriceLine({ ...level, lineWidth: 1, axisLabelVisible: true });
      }
    }
    chart.timeScale().fitContent();
    const resize = () => chart.applyOptions({ width: container.clientWidth });
    resize();
    window.addEventListener('resize', resize);
    return () => {
      window.removeEventListener('resize', resize);
      chart.remove();
    };
  }, [candles, color, setup, invalidLevels]);

  return (
    <Stack spacing={1}>
      <Typography component="h3" variant="subtitle1">
        Historical candles: {history.contract.tradingSymbol}
      </Typography>
      <Typography variant="body2">
        {history.interval}; times in IST; prices are for this contract, not the underlying index.
        Provider: {history.provider}. The last historical trade is not an executable bid or ask.
      </Typography>
      {history.windows.map((window) => (
        <Typography variant="caption" key={`${window.start}:${window.end}`}>
          Received {formatIndiaTimestamp(window.receivedAt)}; source time and feed delay are not
          confirmed.{' '}
          <Link href={window.sourceUrl} target="_blank" rel="noopener noreferrer">
            Data source
          </Link>
        </Typography>
      ))}
      <Alert severity="warning">
        {history.status === 'partial'
          ? 'The returned history is partial. Missing periods are not filled.'
          : 'Complete history coverage is not verified. Missing periods are not filled.'}{' '}
        These are past observations, not live trade signals.
      </Alert>
      {analysis && analysis.setups.length > 0 && history.contract.kind === 'future' && (
        <TextField
          select
          label="Historical setup overlay"
          value={selectedSetup}
          onChange={(event) => setSelected(event.target.value)}
        >
          {analysis.setups.map((item, index) => (
            <MenuItem key={`${item.setupType}-${item.bosCandleIndex}`} value={String(index)}>
              {item.setupType.replace(/_/g, ' ')} — candle {item.bosCandleIndex}
            </MenuItem>
          ))}
        </TextField>
      )}
      {invalidLevels && (
        <Alert severity="error">Setup levels are invalid and cannot be charted.</Alert>
      )}
      {!candles ? (
        <Alert severity="error">The returned candles cannot be displayed safely.</Alert>
      ) : candles.length === 0 ? (
        <Typography>No historical candles were returned.</Typography>
      ) : (
        <div
          ref={containerRef}
          style={{ width: '100%' }}
          role="img"
          aria-label={`Historical candlestick chart for ${history.contract.tradingSymbol}`}
        />
      )}
      {setup && !invalidLevels && (
        <Typography variant="body2">
          Overlay lines extend across the chart for reference; they do not mark a trade time or
          fill. Entry, stop and target are historical rule references, not instructions.
        </Typography>
      )}
      <Typography variant="caption">
        TradingView Lightweight Charts™. Copyright 2025 TradingView, Inc.{' '}
        <Link href="https://www.tradingview.com/" target="_blank" rel="noopener noreferrer">
          TradingView
        </Link>
      </Typography>
    </Stack>
  );
}
