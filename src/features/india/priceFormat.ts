import { formatStrike } from './format';

/** Missing values stay visibly missing; numbers are grouped without rounding. */
export function num(value: string | number | null | undefined): string {
  if (value === null || value === undefined || value === '') return '—';
  return formatStrike(String(value));
}

export function signed(value: number | null | undefined): string {
  if (value === null || value === undefined) return '—';
  return `${value > 0 ? '+' : ''}${formatStrike(String(value))}`;
}

/** Mirrors the backend contract id: EXCHANGE:UNDERLYING:kind:expiry:strike|FUT. */
export function futureContractId(underlying: string, expiry: string): string {
  return `${underlying}:future:${expiry}:FUT`;
}
