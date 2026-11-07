/**
 * English translations, split per feature (one file each) so no single file
 * grows unbounded. Add a feature file here and register it below.
 */
import { auth } from './auth';
import { chat } from './chat';
import { common } from './common';
import { connection } from './connection';
import { dashboard } from './dashboard';
import { market } from './market';

export const en = {
  common,
  connection,
  auth,
  dashboard,
  chat,
  market,
} as const;

export type TranslationResources = typeof en;
