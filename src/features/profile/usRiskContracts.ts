import { z } from 'zod';
import { apiRequest } from '@/lib/apiClient';

const scopes = ['per_trade', 'all_open_trades', 'per_day'] as const;
const usd = z
  .string()
  .regex(
    /^(0|[1-9][0-9]{0,8})(\.[0-9]{1,2})?$/,
    'Enter a dollar amount with up to two decimal places.',
  )
  .refine((value) => Number(value) > 0, 'Enter an amount greater than zero.');

const amounts = { capitalUsd: usd, lossLimitUsd: usd };
const withinCapital = (values: { capitalUsd: string; lossLimitUsd: string }) =>
  Number(values.lossLimitUsd) <= Number(values.capitalUsd);
const lossLimitError = {
  path: ['lossLimitUsd'],
  message: 'The loss limit must be within your planned capital.',
};
const savedSettings = z
  .object({ ...amounts, lossScope: z.enum(scopes) })
  .refine(withinCapital, lossLimitError);
export const riskInputSchema = z
  .object({
    ...amounts,
    lossScope: z
      .enum(['', ...scopes])
      .refine((value): boolean => value !== '', 'Choose a loss limit scope.'),
  })
  .refine(withinCapital, lossLimitError);

export type SavedRiskSettings = z.infer<typeof savedSettings>;
export type RiskInput = z.infer<typeof riskInputSchema>;
const path = '/api/v1/profile/us-risk-settings';
export const usRiskApi = {
  read: (signal: AbortSignal) => apiRequest(path, savedSettings.nullable(), { signal }),
  save: (body: RiskInput) => apiRequest(path, savedSettings, { method: 'PUT', body }),
};
