import { z } from 'zod';

export const refreshStateSchema = z.object({
  phase: z.enum([
    'idle',
    'downloading',
    'validating',
    'saving',
    'complete',
    'failed',
    'interrupted',
  ]),
  jobId: z.string().nullable(),
  startedAt: z.string().datetime({ offset: true }).nullable(),
  finishedAt: z.string().datetime({ offset: true }).nullable(),
  message: z.string().nullable(),
});
export type RefreshState = z.infer<typeof refreshStateSchema>;
export function refreshRunning(state: RefreshState) {
  return ['downloading', 'validating', 'saving'].includes(state.phase);
}
