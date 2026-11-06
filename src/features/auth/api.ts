import {
  authResultSchema,
  authTokensSchema,
  signupResultSchema,
  userPublicSchema,
  noContentSchema,
} from './contracts';
import { apiRequest } from '@/lib/apiClient';
import type {
  AuthResult,
  AuthTokens,
  LoginInput,
  SignupInput,
  SignupResult,
  UserPublic,
} from './types';

export const authApi = {
  signup(input: SignupInput): Promise<SignupResult> {
    return apiRequest<SignupResult>('/api/v1/auth/signup', signupResultSchema, {
      method: 'POST',
      body: input,
      auth: false,
    });
  },

  login(input: LoginInput): Promise<AuthResult> {
    return apiRequest<AuthResult>('/api/v1/auth/login', authResultSchema, {
      method: 'POST',
      body: input,
      auth: false,
    });
  },

  me(): Promise<UserPublic> {
    return apiRequest<UserPublic>('/api/v1/auth/me', userPublicSchema);
  },

  logout(refreshToken: string): Promise<void> {
    return apiRequest<void>('/api/v1/auth/logout', noContentSchema, {
      method: 'POST',
      body: { refreshToken },
      auth: false,
    });
  },

  refresh(refreshToken: string): Promise<AuthTokens> {
    return apiRequest<AuthTokens>('/api/v1/auth/refresh', authTokensSchema, {
      method: 'POST',
      body: { refreshToken },
      auth: false,
    });
  },
};
