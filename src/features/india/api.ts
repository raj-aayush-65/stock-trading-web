import { apiRequest } from '@/lib/apiClient';
import { apiStream } from '@/lib/apiStream';
import { refreshStateSchema } from './refresh';
import { livePriceSchema } from './livePrices';
import { historySchema, historyContractsSchema, type HistoryRequest } from './history';
import { indiaCatalogueSchema, indiaProviderSchema } from './contracts';
import type { IndiaCatalogue, IndiaProvider } from './contracts';
import { indiaSessionsSchema, type IndiaSessions } from './sessions';
import { referenceMetadataSchema, type ReferenceMetadata } from './referenceMetadata';
import {
  chainSchema,
  expiriesSchema,
  quotesSchema,
  type ChainView,
  type ExpiriesView,
  type QuotesView,
} from './prices';

export interface CatalogueFilters {
  scope?: string;
  query?: string;
  exchange?: 'NSE' | 'BSE';
  kind?: 'future' | 'call' | 'put';
  underlying?: string;
  includeExpired?: boolean;
  page?: number;
  pageSize?: number;
}

function cataloguePath(filters: CatalogueFilters): string {
  const params = new URLSearchParams();
  if (filters.scope) params.set('scope', filters.scope);
  if (filters.query) params.set('query', filters.query);
  if (filters.exchange) params.set('exchange', filters.exchange);
  if (filters.kind) params.set('kind', filters.kind);
  if (filters.underlying) params.set('underlying', filters.underlying);
  if (filters.includeExpired) params.set('includeExpired', 'true');
  if (filters.page) params.set('page', String(filters.page));
  if (filters.pageSize) params.set('pageSize', String(filters.pageSize));
  const suffix = params.toString();
  return `/api/v1/india/fo/catalogue${suffix ? `?${suffix}` : ''}`;
}

function scopedPath(path: string, scope?: string): string {
  if (!scope) return path;
  return `${path}?${new URLSearchParams({ scope }).toString()}`;
}

export const indiaApi = {
  historyContracts(expiry: string, page: number) {
    const params = new URLSearchParams({ expiry, page: String(page) });
    return apiRequest(`/api/v1/india/fo/history/contracts?${params}`, historyContractsSchema);
  },
  history(request: HistoryRequest, signal: AbortSignal) {
    return apiRequest('/api/v1/india/fo/history', historySchema, {
      method: 'POST',
      body: request,
      signal,
    });
  },
  livePrices(ids: string[], signal: AbortSignal) {
    const params = new URLSearchParams({ contractIds: ids.join(',') });
    return apiStream(
      `/api/v1/india/fo/stream?${params.toString()}`,
      livePriceSchema,
      signal,
      false,
      'price',
    );
  },
  refreshStatus(scope?: string) {
    return apiRequest(scopedPath('/api/v1/india/fo/catalogue/status', scope), refreshStateSchema);
  },
  refreshEvents(signal: AbortSignal, scope?: string) {
    return apiStream(
      scopedPath('/api/v1/india/fo/catalogue/events', scope),
      refreshStateSchema,
      signal,
    );
  },
  expiries(): Promise<ExpiriesView> {
    return apiRequest('/api/v1/india/fo/expiries', expiriesSchema);
  },
  chain(expiry: string, strikes: number): Promise<ChainView> {
    const params = new URLSearchParams({ expiry, strikes: String(strikes) });
    return apiRequest(`/api/v1/india/fo/chain?${params.toString()}`, chainSchema);
  },
  quotes(contractIds: string[]): Promise<QuotesView> {
    const params = new URLSearchParams({ contractIds: contractIds.join(',') });
    return apiRequest(`/api/v1/india/fo/quotes?${params.toString()}`, quotesSchema);
  },
  referenceMetadata(): Promise<ReferenceMetadata> {
    return apiRequest('/api/v1/india/fo/reference-metadata', referenceMetadataSchema);
  },
  sessions(): Promise<IndiaSessions> {
    return apiRequest('/api/v1/india/fo/sessions', indiaSessionsSchema);
  },
  provider(): Promise<IndiaProvider> {
    return apiRequest('/api/v1/india/fo/provider', indiaProviderSchema);
  },
  catalogue(filters: CatalogueFilters): Promise<IndiaCatalogue> {
    return apiRequest(cataloguePath(filters), indiaCatalogueSchema);
  },
  refresh(scope?: string): Promise<IndiaCatalogue> {
    return apiRequest(
      scopedPath('/api/v1/india/fo/catalogue/refresh', scope),
      indiaCatalogueSchema,
      {
        method: 'POST',
      },
    );
  },
};
