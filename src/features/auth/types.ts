import type { z } from 'zod';
import type {
  userPublicSchema,
  authTokensSchema,
  authResultSchema,
  signupResultSchema,
} from './contracts';

export type UserPublic = z.infer<typeof userPublicSchema>;
export type AuthTokens = z.infer<typeof authTokensSchema>;
export type AuthResult = z.infer<typeof authResultSchema>;
export type SignupResult = z.infer<typeof signupResultSchema>;

export interface SignupInput {
  email: string;
  password: string;
  displayName: string;
}

export interface LoginInput {
  email: string;
  password: string;
}
