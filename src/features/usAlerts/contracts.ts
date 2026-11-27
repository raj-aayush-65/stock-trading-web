import { z } from 'zod';
import { apiRequest } from '@/lib/apiClient';

const direction = z.enum(['above', 'below', 'time']);
const alertRule = z.object({
  id: z.string(),
  symbol: z.string(),
  direction,
  threshold: z.string().nullable(),
  dueAt: z.string().datetime({ offset: true }).nullable(),
  background: z.boolean(),
  status: z.enum(['active', 'triggered', 'cancelled']),
  createdAt: z.string().datetime({ offset: true }),
  observedAt: z.string().datetime({ offset: true }).nullable(),
  observedPrice: z.string().nullable(),
});
const checkResult = z.object({
  marketOpen: z.boolean(),
  checked: z.number().int().nonnegative(),
  unavailable: z.number().int().nonnegative(),
  triggered: z.number().int().nonnegative(),
});
export type AlertDirection = z.infer<typeof direction>;
type AlertInput = {
  requestId: string;
  symbol: string;
  direction: AlertDirection;
  threshold: string | null;
  dueAt: string | null;
  background: boolean;
};
const endpoint = '/api/v1/us-alerts';

export const alertsApi = {
  list: (view: 'active' | 'triggered', offset: number, signal: AbortSignal) =>
    apiRequest(`${endpoint}?view=${view}&offset=${offset}`, z.array(alertRule), { signal }),
  create: (body: AlertInput) => apiRequest(endpoint, alertRule, { method: 'POST', body }),
  setBackground: (id: string, enabled: boolean) =>
    apiRequest(`${endpoint}/${encodeURIComponent(id)}/background`, z.undefined(), {
      method: 'PUT',
      body: { enabled },
    }),
  cancel: (id: string) =>
    apiRequest(`${endpoint}/${encodeURIComponent(id)}/cancel`, z.undefined(), { method: 'PUT' }),
  check: () => apiRequest(`${endpoint}/check`, checkResult, { method: 'POST' }),
};
