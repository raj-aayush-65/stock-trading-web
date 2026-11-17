/**
 * English translations, split per feature (one file each) so no single file
 * grows unbounded. Add a feature file here and register it below.
 */
import { auth } from './auth';
import { alignment } from './alignment';
import { chat } from './chat';
import { common } from './common';
import { connection } from './connection';
import { dashboard } from './dashboard';
import { market } from './market';
import { india } from './india';
import { filings, scanner } from './scanner';

export const en = {
  alignment,
  common,
  connection,
  auth,
  dashboard,
  chat,
  market,
  india,
  scanner,
  filings,
} as const;

export type TranslationResources = typeof en;
