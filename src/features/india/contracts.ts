import { z } from 'zod';
import { refreshStateSchema } from './refresh';

const capabilitySchema = z.object({
  name: z.string(),
  status: z.enum(['documented', 'connected', 'unavailable', 'unverified']),
  detail: z.string(),
  sourceUrl: z.string().nullable().optional(),
});

const capabilityCheckSchema = z.object({
  name: z.enum(['instrument_master', 'option_chain', 'quotes', 'history', 'streaming']),
  state: z.enum(['not_checked', 'ok', 'failed']),
  checkedAt: z.string().datetime({ offset: true }).nullable().optional(),
  code: z.string().nullable().optional(),
  message: z.string().nullable().optional(),
});

export const indiaProviderSchema = z.object({
  schemaVersion: z.literal('india-provider-v1'),
  provider: z.string(),
  host: z.string(),
  readOnly: z.literal(true),
  configured: z.boolean(),
  status: z.enum(['not_configured', 'configured_unverified']),
  accountEntitlement: z.literal('unverified'),
  dataRights: z.literal('unverified'),
  tokenLifecycle: z.string(),
  capabilities: z.array(capabilitySchema),
  requestsPerSecond: z.number(),
  requestsPerDay: z.number(),
  notes: z.array(z.string()),
  checkedAt: z.string().datetime({ offset: true }),
  warnings: z.array(z.string()),
  checks: z.array(capabilityCheckSchema).optional(),
});

const contractSchema = z.object({
  contractId: z.string(),
  exchange: z.enum(['NSE', 'BSE']),
  underlyingId: z.string(),
  underlyingKind: z.enum(['index', 'stock']),
  kind: z.enum(['future', 'call', 'put']),
  expiryDate: z.string(),
  expiryAt: z.string().datetime({ offset: true }).nullable().optional(),
  strike: z.string().nullable().optional(),
  lotSize: z.number(),
  tickSize: z.string(),
  tickSizeUnit: z.literal('unverified').optional(),
  multiplier: z.string(),
  currency: z.literal('INR'),
  settlement: z.enum(['cash', 'physical', 'unknown']),
  provider: z.string(),
  providerInstrumentId: z.string(),
  tradingSymbol: z.string(),
  sourceUrl: z.string(),
  sourceAsOf: z.string().datetime({ offset: true }).nullable().optional(),
  retrievedAt: z.string().datetime({ offset: true }),
  lifecycle: z.enum(['active', 'expired', 'unknown']),
  tradability: z.literal('unverified'),
  notes: z.array(z.string()),
});

const underlyingSchema = z.object({
  identifier: z.string(),
  displayName: z.string(),
  kind: z.enum(['index', 'stock']),
  mappedBy: z.string(),
  aliases: z.array(z.string()),
  exchanges: z.array(z.string()),
  activeContracts: z.number(),
  expiredContracts: z.number(),
});

const quarantinedSchema = z.object({
  rowNumber: z.number(),
  reason: z.string(),
  detail: z.string(),
  tradingSymbol: z.string().nullable().optional(),
});

const coverageSchema = z.object({
  schemaVersion: z.literal('india-coverage-v1'),
  state: z.enum(['complete', 'partial', 'unknown']),
  loadedContracts: z.number(),
  rejectedRows: z.number(),
  truncated: z.boolean(),
  scopeMissing: z.array(z.string()),
  reasons: z.array(
    z.object({ code: z.string(), count: z.number(), meaning: z.string(), action: z.string() }),
  ),
  summary: z.string(),
  acceptedByKind: z.record(z.number()).optional(),
  rejectedByKind: z.record(z.number()).optional(),
  missingKinds: z.array(z.string()).optional(),
  excludedExpiredRows: z.number().optional(),
  futureFieldValues: z
    .array(
      z.object({
        column: z.string(),
        rawValue: z.string(),
        rows: z.number(),
        treatment: z.string(),
      }),
    )
    .optional(),
});

const storageSchema = z.object({
  state: z.enum([
    'disabled',
    'not_attempted',
    'schema_unavailable',
    'write_failed',
    'budget_reached',
    'saved',
    'unchanged',
  ]),
  message: z.string().nullable().optional(),
  savedAt: z.string().datetime({ offset: true }).nullable().optional(),
});

export const indiaCatalogueSchema = z.object({
  schemaVersion: z.literal('india-catalogue-v1'),
  status: z.enum(['complete', 'partial', 'stale', 'unavailable', 'loading']),
  scope: z.array(z.string()).optional(),
  refreshState: refreshStateSchema.nullable().optional(),
  provider: z.string(),
  version: z.string(),
  retrievedAt: z.string().datetime({ offset: true }),
  sourceUrl: z.string(),
  refreshAfter: z.string().datetime({ offset: true }).nullable().optional(),
  nonDurable: z.boolean(),
  isRefreshing: z.boolean(),
  accountEntitlement: z.literal('unverified'),
  countsByExchange: z.record(z.number()),
  countsByKind: z.record(z.number()),
  missingSegments: z.array(z.string()),
  page: z.number(),
  pageSize: z.number(),
  total: z.number(),
  includeExpired: z.boolean(),
  items: z.array(contractSchema),
  underlyings: z.array(underlyingSchema),
  quarantined: z.array(quarantinedSchema),
  warnings: z.array(z.string()),
  unavailableReason: z.string().nullable().optional(),
  staleReason: z.string().nullable().optional(),
  coverage: coverageSchema.nullable().optional(),
  storage: storageSchema.nullable().optional(),
});

export type IndiaProvider = z.infer<typeof indiaProviderSchema>;
export type IndiaCatalogue = z.infer<typeof indiaCatalogueSchema>;
export type IndiaContract = z.infer<typeof contractSchema>;
export type IndiaCoverage = z.infer<typeof coverageSchema>;
export type IndiaStorage = z.infer<typeof storageSchema>;
export type CapabilityCheck = z.infer<typeof capabilityCheckSchema>;
