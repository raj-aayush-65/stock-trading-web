import { z } from 'zod';
import { apiRequest } from '@/lib/apiClient';
import { noContentSchema } from '@/features/auth/contracts';

export const tokenSchema = z.object({ token: z.string().trim().min(1).max(4096) });
export const alpacaSchema = z.object({
  label: z.string().trim().min(1).max(60),
  key: z.string().trim().min(1).max(4096),
  secret: z.string().trim().min(1).max(4096),
});

const keySchema = z.object({
  id: z.string().uuid(),
  provider: z.enum(['alpaca', 'indstocks']),
  label: z.string(),
  status: z.enum(['saved', 'replace']),
});

const keysSchema = z.array(keySchema);
const path = '/api/v1/profile/market-data-keys';
export type ProviderKey = z.infer<typeof keySchema>;

export const profileApi = {
  list: () => apiRequest(path, keysSchema),
  replaceToken: (body: z.infer<typeof tokenSchema>) =>
    apiRequest(`${path}/indstocks`, keySchema, { method: 'PUT', body }),
  addAlpaca: (body: z.infer<typeof alpacaSchema>) =>
    apiRequest(`${path}/alpaca`, keySchema, { method: 'POST', body }),
  remove: (id: string) => apiRequest(`${path}/${id}`, noContentSchema, { method: 'DELETE' }),
  prioritize: (ids: string[]) =>
    apiRequest(`${path}/alpaca/priority`, noContentSchema, { method: 'PUT', body: { ids } }),
};
