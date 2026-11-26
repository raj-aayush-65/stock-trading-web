import { apiRequest } from '@/lib/apiClient';
import { apiStream } from '@/lib/apiStream';
import { refreshStateSchema } from './refresh';
import { indiaCatalogueSchema, indiaProviderSchema } from './contracts';
import type { IndiaCatalogue, IndiaProvider } from './contracts';
import { indiaSessionsSchema, type IndiaSessions } from './sessions';
import { referenceMetadataSchema, type ReferenceMetadata } from './referenceMetadata';

export interface CatalogueFilters {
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

export const indiaApi = {
  refreshStatus() {
    return apiRequest('/api/v1/india/fo/catalogue/status', refreshStateSchema);
  },
  refreshEvents(signal: AbortSignal) {
    return apiStream('/api/v1/india/fo/catalogue/events', refreshStateSchema, signal);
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
  refresh(): Promise<IndiaCatalogue> {
    return apiRequest('/api/v1/india/fo/catalogue/refresh', indiaCatalogueSchema, {
      method: 'POST',
    });
  },
};
