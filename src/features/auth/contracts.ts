import { z } from 'zod';

export const userPublicSchema = z.object({
  id: z.string().min(1),
  email: z.string().email(),
  displayName: z.string(),
  isActive: z.boolean(),
  plan: z.string(),
});
export const authTokensSchema = z.object({
  accessToken: z.string().min(1),
  refreshToken: z.string().min(1),
  tokenType: z.literal('bearer'),
});
export const authResultSchema = z.object({ user: userPublicSchema, tokens: authTokensSchema });
export const signupResultSchema = z.object({ user: userPublicSchema });
export const noContentSchema = z.undefined();
export const heartbeatSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('connected'), userId: z.string().min(1) }),
  z.object({ type: z.literal('heartbeat'), ts: z.string().datetime({ offset: true }) }),
]);
