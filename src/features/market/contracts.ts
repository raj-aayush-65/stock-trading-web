import { z } from 'zod';

/** Zod contracts mirroring the backend market-data + watchlist schemas. */

export const provenanceSchema = z.object({
  source: z.string(),
  asOf: z.string().datetime({ offset: true }).nullable(),
  ingestedAt: z.string().datetime({ offset: true }),
  feed: z.string(),
  delayStatus: z.enum(['realtime', 'delayed', 'eod', 'unknown']),
  marketTimezone: z.string(),
  coverage: z.string().nullable().optional(),
  // Backend always includes this (defaults to [] server-side).
  warnings: z.array(z.string()),
});

export const instrumentSchema = z.object({
  symbol: z.string(),
  name: z.string(),
  exchange: z.string().nullable().optional(),
  assetClass: z.string(),
  currency: z.string(),
});

export const searchResponseSchema = z.object({
  query: z.string(),
  instruments: z.array(instrumentSchema),
  provenance: provenanceSchema,
});

export const quoteSchema = z.object({
  symbol: z.string(),
  priceKind: z.enum(['midpoint', 'close', 'unknown']).optional(),
  price: z.string().nullable().optional(),
  bid: z.string().nullable().optional(),
  ask: z.string().nullable().optional(),
  timestamp: z.string().datetime({ offset: true }).nullable().optional(),
});

export const quoteResponseSchema = z.object({
  quote: quoteSchema,
  provenance: provenanceSchema,
});

export const barSchema = z.object({
  timestamp: z.string().datetime({ offset: true }),
  open: z.string(),
  high: z.string(),
  low: z.string(),
  close: z.string(),
  volume: z.number().int().nonnegative().nullable(),
});

export const barsResponseSchema = z.object({
  symbol: z.string(),
  timeframe: z.string(),
  bars: z.array(barSchema),
  provenance: provenanceSchema,
});

// --- Watchlists ---

export const watchlistItemSchema = z.object({
  id: z.string(),
  symbol: z.string(),
  name: z.string().nullable().optional(),
  position: z.number(),
});

export const watchlistSchema = z.object({
  id: z.string(),
  name: z.string(),
  createdAt: z.string().datetime({ offset: true }),
  updatedAt: z.string().datetime({ offset: true }),
  items: z.array(watchlistItemSchema),
});

export const watchlistSummarySchema = z.object({
  id: z.string(),
  name: z.string(),
  itemCount: z.number(),
  createdAt: z.string().datetime({ offset: true }),
  updatedAt: z.string().datetime({ offset: true }),
});

export const watchlistListSchema = z.object({
  watchlists: z.array(watchlistSummarySchema),
});
