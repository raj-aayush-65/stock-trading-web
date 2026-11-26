import type { CapabilityCheck, IndiaProvider, IndiaStorage } from './contracts';
import type { IndiaSession } from './sessions';

export type Tone = 'ok' | 'warn' | 'info';
/** An i18n key plus its interpolation values; text is generated from real state. */
export interface StatusLine {
  key: string;
  params?: Record<string, string | number>;
  tone: Tone;
}

const CAPABILITY_KEY: Record<CapabilityCheck['name'], string> = {
  instrument_master: 'contracts',
  option_chain: 'chain',
  quotes: 'quotes',
  history: 'history',
  streaming: 'stream',
};

export function capabilityLines(
  provider: IndiaProvider | undefined,
  format: (value: string | null | undefined) => string,
): StatusLine[] {
  if (!provider) return [{ key: 'india.access_checking', tone: 'info' }];
  if (!provider.configured) return [{ key: 'india.access_noToken', tone: 'warn' }];
  const checks = provider.checks ?? [];
  const shown = checks.filter(
    (check) => check.name === 'instrument_master' || check.name === 'option_chain',
  );
  const lines = shown.map((check): StatusLine => {
    const what = `india.capability_${CAPABILITY_KEY[check.name]}`;
    if (check.state === 'ok')
      return {
        key: 'india.access_ok',
        params: { what, time: format(check.checkedAt) },
        tone: 'ok',
      };
    if (check.state === 'failed')
      return {
        key: 'india.access_failed',
        params: { what, reason: check.message ?? '', time: format(check.checkedAt) },
        tone: 'warn',
      };
    return { key: 'india.access_notChecked', params: { what }, tone: 'info' };
  });
  return lines.length ? lines : [{ key: 'india.access_tokenOnly', tone: 'info' }];
}

export function storageLine(
  storage: IndiaStorage | null | undefined,
  format: (value: string | null | undefined) => string,
): StatusLine {
  switch (storage?.state) {
    case 'saved':
    case 'unchanged':
      return { key: 'india.storage_saved', params: { time: format(storage.savedAt) }, tone: 'ok' };
    case 'schema_unavailable':
      return { key: 'india.storage_schema', tone: 'warn' };
    case 'write_failed':
      return { key: 'india.storage_failed', tone: 'warn' };
    case 'budget_reached':
      return { key: 'india.storage_budget', tone: 'warn' };
    case 'disabled':
      return { key: 'india.storage_memory', tone: 'info' };
    default:
      return { key: 'india.storage_notYet', tone: 'info' };
  }
}

export function scheduleLine(
  session: IndiaSession | undefined,
  failed: boolean,
): StatusLine & { text?: string } {
  if (failed || !session) return { key: 'india.schedule_unknown', tone: 'warn' };
  const tone: Tone =
    session.state === 'open' ? 'ok' : session.state === 'unknown' ? 'warn' : 'info';
  return { key: 'india.schedule_message', tone, text: session.message ?? session.reason };
}
