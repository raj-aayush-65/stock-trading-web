import { z } from 'zod';
import { apiRequest } from '@/lib/apiClient';

export const discoverySchema = z.object({
  source: z.enum(['equity', 'index']),
  exchange: z.enum(['NSE', 'BSE']),
  query: z.string(),
  items: z
    .array(
      z.object({
        exchange: z.enum(['NSE', 'BSE']),
        symbol: z.string(),
        name: z.string(),
        providerId: z.string(),
        instrumentType: z.string(),
        segment: z.string(),
      }),
    )
    .max(100),
  matches: z.number().int().nonnegative(),
  truncated: z.boolean(),
  rejectedRows: z.number().int().nonnegative(),
  retrievedAt: z.string().datetime({ offset: true }),
  sourceUrl: z.string().url(),
  warnings: z.array(z.string()),
});
export type DiscoveryView = z.infer<typeof discoverySchema>;
export type DiscoverySource = DiscoveryView['source'];
export type DiscoveryExchange = DiscoveryView['exchange'];

export function searchDiscovery(
  source: DiscoverySource,
  exchange: DiscoveryExchange,
  query: string,
) {
  const params = new URLSearchParams({ source, exchange, query });
  return apiRequest(`/api/v1/india/discovery?${params}`, discoverySchema, { timeoutMs: 30000 });
}
