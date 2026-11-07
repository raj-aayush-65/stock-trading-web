import { apiRequest } from '@/lib/apiClient';
import { noContentSchema } from '@/features/auth/contracts';
import {
  barsResponseSchema,
  quoteResponseSchema,
  searchResponseSchema,
  watchlistListSchema,
  watchlistSchema,
} from './contracts';
import type {
  BarsResponse,
  QuoteResponse,
  SearchResponse,
  Timeframe,
  Watchlist,
  WatchlistList,
} from './types';

export const marketApi = {
  search(query: string): Promise<SearchResponse> {
    return apiRequest(`/api/v1/market/search?q=${encodeURIComponent(query)}`, searchResponseSchema);
  },

  quote(symbol: string): Promise<QuoteResponse> {
    return apiRequest(`/api/v1/market/quote/${encodeURIComponent(symbol)}`, quoteResponseSchema);
  },

  bars(symbol: string, timeframe: Timeframe, limit = 120): Promise<BarsResponse> {
    const qs = new URLSearchParams({ timeframe, limit: String(limit) });
    return apiRequest(
      `/api/v1/market/bars/${encodeURIComponent(symbol)}?${qs.toString()}`,
      barsResponseSchema,
    );
  },

  // --- Watchlists ---

  listWatchlists(): Promise<WatchlistList> {
    return apiRequest('/api/v1/market/watchlists', watchlistListSchema);
  },

  getWatchlist(id: string): Promise<Watchlist> {
    return apiRequest(`/api/v1/market/watchlists/${encodeURIComponent(id)}`, watchlistSchema);
  },

  createWatchlist(name: string): Promise<Watchlist> {
    return apiRequest('/api/v1/market/watchlists', watchlistSchema, {
      method: 'POST',
      body: { name },
    });
  },

  deleteWatchlist(id: string): Promise<void> {
    return apiRequest(`/api/v1/market/watchlists/${encodeURIComponent(id)}`, noContentSchema, {
      method: 'DELETE',
    });
  },

  addItem(watchlistId: string, symbol: string, name?: string | null): Promise<Watchlist> {
    return apiRequest(
      `/api/v1/market/watchlists/${encodeURIComponent(watchlistId)}/items`,
      watchlistSchema,
      { method: 'POST', body: { symbol, name: name ?? null } },
    );
  },

  removeItem(watchlistId: string, itemId: string): Promise<Watchlist> {
    return apiRequest(
      `/api/v1/market/watchlists/${encodeURIComponent(watchlistId)}/items/${encodeURIComponent(itemId)}`,
      watchlistSchema,
      { method: 'DELETE' },
    );
  },
};
