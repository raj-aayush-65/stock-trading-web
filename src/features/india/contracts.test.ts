import { indiaCatalogueSchema, indiaProviderSchema } from './contracts';

const provider = {
  schemaVersion: 'india-provider-v1',
  provider: 'indstocks',
  host: 'api.indstocks.com',
  readOnly: true,
  configured: true,
  status: 'configured_unverified',
  accountEntitlement: 'unverified',
  dataRights: 'unverified',
  tokenLifecycle: 'Dashboard token, documented 24-hour life.',
  capabilities: [
    {
      name: 'instrument_master',
      status: 'documented',
      detail: 'Sourced CSV master.',
      sourceUrl: 'https://api-docs.indstocks.com/instruments/',
    },
  ],
  requestsPerSecond: 5,
  requestsPerDay: 100000,
  notes: ['Dated snapshot.'],
  checkedAt: '2026-11-17T06:00:00Z',
  warnings: ['Documentation is not account entitlement.'],
};

const catalogue = {
  schemaVersion: 'india-catalogue-v1',
  status: 'complete',
  provider: 'indstocks',
  version: 'abc123',
  retrievedAt: '2026-11-17T06:00:00Z',
  sourceUrl: 'https://api.indstocks.com/market/instruments?source=fno',
  refreshAfter: '2026-11-17T06:05:00Z',
  nonDurable: true,
  isRefreshing: false,
  accountEntitlement: 'unverified',
  countsByExchange: { NSE: 1, BSE: 1 },
  countsByKind: { future: 1, call: 1 },
  missingSegments: [],
  page: 1,
  pageSize: 25,
  total: 1,
  includeExpired: false,
  items: [
    {
      contractId: 'NSE:NIFTY:call:2026-11-19:25000',
      exchange: 'NSE',
      underlyingId: 'NIFTY',
      underlyingKind: 'index',
      kind: 'call',
      expiryDate: '2026-11-19',
      strike: '25000',
      lotSize: 75,
      tickSize: '0.05',
      multiplier: '1',
      currency: 'INR',
      settlement: 'unknown',
      provider: 'indstocks',
      providerInstrumentId: '102',
      tradingSymbol: 'NIFTY26NOV25000CE',
      sourceUrl: 'https://api-docs.indstocks.com/instruments/',
      retrievedAt: '2026-11-17T06:00:00Z',
      lifecycle: 'active',
      tradability: 'unverified',
      notes: [],
    },
  ],
  underlyings: [
    {
      identifier: 'NIFTY',
      displayName: 'NIFTY',
      kind: 'index',
      mappedBy: 'index_alias',
      aliases: ['NIFTY 50'],
      exchanges: ['NSE'],
      activeContracts: 1,
      expiredContracts: 0,
    },
  ],
  quarantined: [],
  warnings: ['Contract metadata is not proof of tradability.'],
};

it('parses the provider contract with explicit unverified entitlement', () => {
  const parsed = indiaProviderSchema.parse(provider);
  expect(parsed.readOnly).toBe(true);
  expect(parsed.accountEntitlement).toBe('unverified');
});

it('parses catalogue decimal strings without converting them to floats', () => {
  const parsed = indiaCatalogueSchema.parse(catalogue);
  expect(parsed.items[0].tickSize).toBe('0.05');
  expect(parsed.items[0].lotSize).toBe(75);
  expect(parsed.items[0].tradability).toBe('unverified');
});

it('rejects a catalogue that omits the unverified tradability marker', () => {
  const invalid = structuredClone(catalogue);
  invalid.items[0].tradability = 'tradable';
  expect(() => indiaCatalogueSchema.parse(invalid)).toThrow();
});

it('rejects mixing currencies or invented exchanges', () => {
  const invalid = structuredClone(catalogue);
  invalid.items[0].currency = 'USD';
  expect(() => indiaCatalogueSchema.parse(invalid)).toThrow();
  const exchange = structuredClone(catalogue);
  exchange.items[0].exchange = 'MCX';
  expect(() => indiaCatalogueSchema.parse(exchange)).toThrow();
});
