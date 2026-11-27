import { render, screen } from '@testing-library/react';
import { QuotePrice } from './QuotePrice';
import { ProvenanceBadge } from './ProvenanceBadge';
import { barSchema, provenanceSchema, quoteSchema } from './contracts';

it.each([
  [
    'midpoint',
    'Halfway between the best buy and sell offers. Your order may get a different price.',
  ],
  ['close', 'Closing price from the data source'],
  ['unknown', 'We do not know how this price was measured'],
] as const)('labels %s prices explicitly', (priceKind, label) => {
  render(<QuotePrice quote={{ symbol: 'ABC', price: '10', priceKind }} />);
  expect(screen.getByText('$10')).toBeInTheDocument();
  expect(screen.getByText(label)).toBeInTheDocument();
});
it('shows missing prices without inventing zero', () => {
  render(<QuotePrice quote={{ symbol: 'ABC', price: null, priceKind: 'unknown' }} />);
  expect(screen.getByText('No price available')).toBeInTheDocument();
});
it('preserves unknown source time and shows retrieval separately', () => {
  const provenance = provenanceSchema.parse({
    source: 'alpaca',
    feed: 'iex',
    asOf: null,
    ingestedAt: '2026-07-06T13:30:00Z',
    delayStatus: 'realtime',
    marketTimezone: 'America/New_York',
    warnings: [],
  });
  render(<ProvenanceBadge provenance={provenance} />);
  expect(screen.getByText(/price time unknown/)).toBeInTheDocument();
  expect(screen.getByText(/We fetched this/)).toBeInTheDocument();
  expect(screen.getByText('Real-time feed')).toBeInTheDocument();
  expect(screen.queryByText('Live')).not.toBeInTheDocument();
});
it('validates missing volume and price basis in the runtime contract', () => {
  const bar = {
    timestamp: '2026-07-06T13:30:00Z',
    open: '10',
    high: '12',
    low: '9',
    close: '11',
    volume: null,
  };
  expect(barSchema.parse(bar).volume).toBeNull();
  expect(barSchema.safeParse({ ...bar, volume: -1 }).success).toBe(false);
  expect(barSchema.safeParse({ ...bar, volume: 0.5 }).success).toBe(false);
  expect(quoteSchema.parse({ symbol: 'ABC' }).priceKind).toBeUndefined();
  expect(quoteSchema.safeParse({ symbol: 'ABC', priceKind: 'fake' }).success).toBe(false);
});
