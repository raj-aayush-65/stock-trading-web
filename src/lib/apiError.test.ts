import { describe, expect, it, vi } from 'vitest';
import { applyApiFieldErrors, isApiErrorResponse, type ApiErrorResponse } from './apiError';

describe('isApiErrorResponse', () => {
  it('accepts a well-formed error body', () => {
    const body: ApiErrorResponse = {
      error: { code: 'validation_error', message: 'bad', fieldErrors: [] },
    };
    expect(isApiErrorResponse(body)).toBe(true);
  });

  it('rejects non-objects and malformed shapes', () => {
    expect(isApiErrorResponse(null)).toBe(false);
    expect(isApiErrorResponse('nope')).toBe(false);
    expect(isApiErrorResponse({})).toBe(false);
    expect(isApiErrorResponse({ error: { code: 1 } })).toBe(false);
  });
});

describe('applyApiFieldErrors', () => {
  it('maps each field error into setError and returns the field names', () => {
    const setError = vi.fn();
    const body: ApiErrorResponse = {
      error: {
        code: 'validation_error',
        message: 'failed',
        fieldErrors: [
          { field: 'email', message: 'bad email' },
          { field: 'password', message: 'too short' },
        ],
      },
    };

    const touched = applyApiFieldErrors(body, setError);

    expect(touched).toEqual(['email', 'password']);
    expect(setError).toHaveBeenCalledWith('email', { type: 'server', message: 'bad email' });
    expect(setError).toHaveBeenCalledWith('password', { type: 'server', message: 'too short' });
  });

  it('routes field-less errors to the root field', () => {
    const setError = vi.fn();
    const body: ApiErrorResponse = {
      error: { code: 'conflict', message: 'form-level problem', fieldErrors: [] },
    };

    const touched = applyApiFieldErrors(body, setError);

    expect(touched).toEqual([]);
    expect(setError).toHaveBeenCalledWith('root', {
      type: 'server',
      message: 'form-level problem',
    });
  });

  it('maps an empty field name to the root field', () => {
    const setError = vi.fn();
    const body: ApiErrorResponse = {
      error: { code: 'x', message: 'm', fieldErrors: [{ field: '', message: 'root msg' }] },
    };

    const touched = applyApiFieldErrors(body, setError);

    expect(touched).toEqual(['root']);
    expect(setError).toHaveBeenCalledWith('root', { type: 'server', message: 'root msg' });
  });
});
