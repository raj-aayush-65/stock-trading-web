import type { ReactNode } from 'react';
import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import { ApiError } from '@/lib/apiClient';
import { AuthProvider, useAuth } from './AuthContext';
import { authApi } from './api';
import { tokenStore } from './tokenStore';

vi.mock('./api', () => ({ authApi: { me: vi.fn() } }));
const wrapper = ({ children }: { children: ReactNode }) => <AuthProvider>{children}</AuthProvider>;
beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  tokenStore.save({ accessToken: 'access', refreshToken: 'refresh' });
});

it('retains stored credentials after a temporary startup outage', async () => {
  vi.mocked(authApi.me).mockRejectedValueOnce(new TypeError('network unavailable'));
  const { result } = renderHook(() => useAuth(), { wrapper });
  await waitFor(() => expect(result.current.loading).toBe(false));
  expect(tokenStore.refresh).toBe('refresh');
});

it('clears credentials after the server rejects the session', async () => {
  vi.mocked(authApi.me).mockRejectedValueOnce(new ApiError(401, 'invalid session'));
  const { result } = renderHook(() => useAuth(), { wrapper });
  await waitFor(() => expect(result.current.loading).toBe(false));
  expect(tokenStore.refresh).toBeNull();
});
