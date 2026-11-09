import type { z } from 'zod';
import type {
  rankedSetupSchema,
  scanJobSchema,
  setupSchema,
  symbolEvaluationSchema,
  universeInfoSchema,
} from './contracts';

export type Setup = z.infer<typeof setupSchema>;
export type SymbolEvaluation = z.infer<typeof symbolEvaluationSchema>;
export type RankedSetup = z.infer<typeof rankedSetupSchema>;
export type UniverseInfo = z.infer<typeof universeInfoSchema>;
export type ScanJob = z.infer<typeof scanJobSchema>;
