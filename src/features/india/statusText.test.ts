import { indiaProviderSchema } from './contracts';
import { capabilityLines, scheduleLine, storageLine } from './statusText';
import { sessionsBody } from './testFixtures';

const fmt = (value: string | null | undefined) => (value ? `T(${value})` : '—');
const base = {
  schemaVersion: 'india-provider-v1',
  provider: 'indstocks',
  host: 'h',
  readOnly: true,
  configured: true,
  status: 'configured_unverified',
  accountEntitlement: 'unverified',
  dataRights: 'unverified',
  tokenLifecycle: 'x',
  capabilities: [],
  requestsPerSecond: 1,
  requestsPerDay: 1,
  notes: [],
  checkedAt: '2026-11-17T06:00:00Z',
  warnings: [],
};

it('derives provider access lines only from real outcomes', () => {
  expect(capabilityLines(undefined, fmt)).toEqual([{ key: 'india.access_checking', tone: 'info' }]);
  expect(
    capabilityLines(indiaProviderSchema.parse({ ...base, configured: false }), fmt)[0]?.key,
  ).toBe('india.access_noToken');
  expect(capabilityLines(indiaProviderSchema.parse(base), fmt)[0]?.key).toBe(
    'india.access_tokenOnly',
  );
  const lines = capabilityLines(
    indiaProviderSchema.parse({
      ...base,
      checks: [
        { name: 'instrument_master', state: 'ok', checkedAt: '2026-11-17T06:00:00Z' },
        { name: 'option_chain', state: 'failed', checkedAt: null, message: null },
        { name: 'history', state: 'ok', checkedAt: '2026-11-17T06:00:00Z' },
      ],
    }),
    fmt,
  );
  expect(lines).toEqual([
    {
      key: 'india.access_ok',
      params: { what: 'india.capability_contracts', time: 'T(2026-11-17T06:00:00Z)' },
      tone: 'ok',
    },
    {
      key: 'india.access_failed',
      params: { what: 'india.capability_chain', reason: '', time: '—' },
      tone: 'warn',
    },
  ]);
});

it('maps each storage state to one line', () => {
  expect(storageLine({ state: 'saved', savedAt: 'x' }, fmt)).toEqual({
    key: 'india.storage_saved',
    params: { time: 'T(x)' },
    tone: 'ok',
  });
  expect(storageLine({ state: 'unchanged' }, fmt).key).toBe('india.storage_saved');
  expect(storageLine({ state: 'schema_unavailable' }, fmt).key).toBe('india.storage_schema');
  expect(storageLine({ state: 'write_failed' }, fmt).key).toBe('india.storage_failed');
  expect(storageLine({ state: 'budget_reached' }, fmt).key).toBe('india.storage_budget');
  expect(storageLine({ state: 'disabled' }, fmt).key).toBe('india.storage_memory');
  expect(storageLine({ state: 'not_attempted' }, fmt).key).toBe('india.storage_notYet');
  expect(storageLine(null, fmt).key).toBe('india.storage_notYet');
});

it('uses the server schedule message and falls back to unknown', () => {
  const session = sessionsBody().sessions[0];
  expect(scheduleLine(session, false)).toMatchObject({ tone: 'ok', text: session?.message });
  expect(scheduleLine(undefined, false).key).toBe('india.schedule_unknown');
  expect(scheduleLine(session, true).key).toBe('india.schedule_unknown');
  const unknown = sessionsBody({ state: 'unknown', message: null }).sessions[0];
  expect(scheduleLine(unknown, false)).toMatchObject({ tone: 'warn', text: unknown?.reason });
  const closed = sessionsBody({ state: 'closed' }).sessions[0];
  expect(scheduleLine(closed, false).tone).toBe('info');
});
