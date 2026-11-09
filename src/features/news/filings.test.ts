import { ApiError } from '@/lib/apiClient';
import { classifyFilingsError, isSecUrl } from './filings';

const failure = (code: string) =>
  new ApiError(503, 'x', { error: { code, message: 'x', fieldErrors: [] } });

describe('isSecUrl', () => {
  it('accepts HTTPS SEC hosts only', () => {
    expect(isSecUrl('https://www.sec.gov/Archives/edgar/data/1/2/a.htm')).toBe(true);
    expect(isSecUrl('https://sec.gov/x')).toBe(true);
    expect(isSecUrl('https://data.sec.gov/x')).toBe(true);
  });

  it('rejects look-alike hosts, plain HTTP, other schemes and garbage', () => {
    for (const url of [
      'http://www.sec.gov/x',
      'https://evilsec.gov/x',
      'https://sec.gov.evil.com/x',
      'javascript:alert(1)',
      'not a url',
      '',
    ]) {
      expect(isSecUrl(url)).toBe(false);
    }
  });
});

describe('classifyFilingsError', () => {
  it('maps backend codes to distinct states', () => {
    expect(classifyFilingsError(failure('sec_not_configured'))).toBe('not_configured');
    expect(classifyFilingsError(failure('sec_symbol_not_found'))).toBe('not_found');
    expect(classifyFilingsError(failure('sec_unavailable'))).toBe('unavailable');
  });

  it('treats unknown or non-API errors as unavailable', () => {
    expect(classifyFilingsError(new Error('network'))).toBe('unavailable');
    expect(classifyFilingsError(new ApiError(500, 'no body'))).toBe('unavailable');
    expect(classifyFilingsError(undefined)).toBe('unavailable');
  });
});
