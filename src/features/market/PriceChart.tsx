import { useEffect, useRef } from 'react';
import {
  CandlestickSeries,
  createChart,
  type IChartApi,
  type ISeriesApi,
} from 'lightweight-charts';
import { useTheme } from '@/ui';
import type { Bar } from './types';
import { toCandles } from './chartData';

/**
 * Candlestick chart (TradingView lightweight-charts, Apache-2.0). Canvas drawing
 * lives here behind a typed boundary; the pure bar→candle mapping is in
 * chartData.ts and unit-tested separately.
 */
export function PriceChart({ bars, height = 320 }: { bars: Bar[]; height?: number }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const seriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null);
  const { color } = useTheme();

  // Create the chart once.
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const chart = createChart(container, {
      height,
      layout: { background: { color: 'transparent' }, textColor: color.text },
      grid: {
        vertLines: { color: color.border },
        horzLines: { color: color.border },
      },
      timeScale: { timeVisible: true, borderColor: color.border },
      rightPriceScale: { borderColor: color.border },
    });
    const series = chart.addSeries(CandlestickSeries);
    chartRef.current = chart;
    seriesRef.current = series;

    const resize = () => chart.applyOptions({ width: container.clientWidth });
    resize();
    window.addEventListener('resize', resize);
    return () => {
      window.removeEventListener('resize', resize);
      chart.remove();
      chartRef.current = null;
      seriesRef.current = null;
    };
    // color.* drive styling; re-create on theme change for correct colors.
  }, [height, color.text, color.border]);

  // Push data whenever bars change.
  useEffect(() => {
    seriesRef.current?.setData(toCandles(bars));
    chartRef.current?.timeScale().fitContent();
  }, [bars]);

  return <div ref={containerRef} style={{ width: '100%' }} role="img" aria-label="Price chart" />;
}
