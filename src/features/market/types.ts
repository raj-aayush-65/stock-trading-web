import type { z } from 'zod';
import type {
  barSchema,
  barsResponseSchema,
  instrumentSchema,
  provenanceSchema,
  quoteResponseSchema,
  searchResponseSchema,
  watchlistListSchema,
  watchlistSchema,
  watchlistSummarySchema,
} from './contracts';

export type Provenance = z.infer<typeof provenanceSchema>;
export type Instrument = z.infer<typeof instrumentSchema>;
export type SearchResponse = z.infer<typeof searchResponseSchema>;
export type QuoteResponse = z.infer<typeof quoteResponseSchema>;
export type Bar = z.infer<typeof barSchema>;
export type BarsResponse = z.infer<typeof barsResponseSchema>;
export type Watchlist = z.infer<typeof watchlistSchema>;
export type WatchlistSummary = z.infer<typeof watchlistSummarySchema>;
export type WatchlistList = z.infer<typeof watchlistListSchema>;

export type Timeframe = '1min' | '5min' | '15min' | '1h' | '1day' | '1week';
