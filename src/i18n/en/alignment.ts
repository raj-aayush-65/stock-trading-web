export const alignment = {
  title: 'Compare price trends',
  intro:
    'Compare daily, hourly and 15-minute closing prices. In each interval, the latest close must be above the average of the last 20 closes, and that average must be above the average of the last 50.',
  run: 'Compare trends',
  refresh: 'Check again',
  retry: 'Retry check',
  idle: 'Run a check to fetch three windows using your existing data provider. Nothing is fetched until you request it.',
  error: 'The trend check could not be loaded. Retry when the connection or provider recovers.',
  aligned: 'All three trends align with the research rule',
  mixed: 'The three trends do not all align',
  insufficient_data: 'We could not compare all three trends with the available prices',
  frame_aligned:
    'The price is above the short average, and the short average is above the long one',
  frame_not_aligned:
    'The close, 20-close average and 50-close average are out of the required order',
  frame_unavailable: 'History unavailable',
  frame_blocked: 'These prices could not be used',
  frame_warming_up: 'More history needed',
  '1day': 'Daily',
  '1h': 'Hourly',
  '15min': '15-minute',
  sample_one: '{{count}} closing price used',
  sample_other: '{{count}} closing prices used',
  asOf: 'Start of the last price period used: {{time}}',
  evaluated: 'Checked {{time}}',
  values:
    'Closing price {{close, number(maximumFractionDigits: 8)}} · Average of 20 closes {{sma20, number(maximumFractionDigits: 8)}} · Average of 50 closes {{sma50, number(maximumFractionDigits: 8)}}',
  unknown: 'unknown',
} as const;
