export function formatIndiaTimestamp(value: string | null | undefined): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return `${date.toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })} IST`;
}

export function pageCount(total: number, pageSize: number): number {
  if (pageSize <= 0) return 1;
  return Math.max(1, Math.ceil(total / pageSize));
}

/** Remove needless trailing zeroes from a decimal string without using floats. */
export function trimDecimal(value: string): string {
  if (!/^-?\d+(\.\d+)?$/.test(value)) return value;
  return value.includes('.') ? value.replace(/\.?0+$/, '') : value;
}

/** Strike as Indian-grouped digits, e.g. "24500.00" -> "24,500". Never rounds. */
export function formatStrike(value: string | null | undefined): string {
  if (!value) return '—';
  const trimmed = trimDecimal(value);
  const match = /^(-?)(\d+)(\.\d+)?$/.exec(trimmed);
  if (!match) return trimmed;
  const grouped = new Intl.NumberFormat('en-IN').format(BigInt(match[2]));
  return `${match[1]}${grouped}${match[3] ?? ''}`;
}

export function kindLabel(kind: 'future' | 'call' | 'put'): string {
  return kind === 'future' ? 'Future' : kind === 'call' ? 'Call' : 'Put';
}
