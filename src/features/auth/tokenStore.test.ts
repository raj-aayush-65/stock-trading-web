import { afterEach, describe, expect, it } from 'vitest';
import { tokenStore } from './tokenStore';

afterEach(() => {
  localStorage.clear();
});

describe('tokenStore', () => {
  it('starts empty', () => {
    expect(tokenStore.access).toBeNull();
    expect(tokenStore.refresh).toBeNull();
  });

  it('saves and reads tokens', () => {
    tokenStore.save({ accessToken: 'a1', refreshToken: 'r1' });
    expect(tokenStore.access).toBe('a1');
    expect(tokenStore.refresh).toBe('r1');
  });

  it('clears tokens', () => {
    tokenStore.save({ accessToken: 'a1', refreshToken: 'r1' });
    tokenStore.clear();
    expect(tokenStore.access).toBeNull();
    expect(tokenStore.refresh).toBeNull();
  });
});
