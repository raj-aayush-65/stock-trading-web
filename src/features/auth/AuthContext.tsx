import { ApiError } from '@/lib/apiClient';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { authApi } from './api';
import { tokenStore } from './tokenStore';
import type { AuthResult, LoginInput, SignupInput, UserPublic } from './types';

interface AuthContextValue {
  user: UserPublic | null;
  /** True until the initial session check completes. */
  loading: boolean;
  isAuthenticated: boolean;
  login: (input: LoginInput) => Promise<void>;
  signup: (input: SignupInput) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserPublic | null>(null);
  const [loading, setLoading] = useState(true);

  // On mount, if we have tokens, verify them by fetching the current user.
  useEffect(() => {
    let active = true;
    (async () => {
      if (!tokenStore.access) {
        setLoading(false);
        return;
      }
      try {
        const me = await authApi.me();
        if (active) setUser(me);
      } catch (error) {
        if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
          tokenStore.clear();
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const applyResult = useCallback((result: AuthResult) => {
    tokenStore.save(result.tokens);
    setUser(result.user);
  }, []);

  const login = useCallback(
    async (input: LoginInput) => applyResult(await authApi.login(input)),
    [applyResult],
  );

  // Signup does NOT log the user in: new accounts are inactive until an
  // operator activates them. The screen shows an "awaiting activation" state.
  const signup = useCallback(async (input: SignupInput) => {
    await authApi.signup(input);
  }, []);

  const logout = useCallback(async () => {
    const refresh = tokenStore.refresh;
    if (refresh) {
      try {
        await authApi.logout(refresh);
      } catch {
        // Best-effort; clear locally regardless.
      }
    }
    tokenStore.clear();
    setUser(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ user, loading, isAuthenticated: user !== null, login, signup, logout }),
    [user, loading, login, signup, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}
