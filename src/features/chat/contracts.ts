import { z } from 'zod';

/** Zod contracts mirroring the backend chat schemas (camelCase). */

export const messageRoleSchema = z.enum(['user', 'assistant', 'system']);

export const messagePublicSchema = z.object({
  id: z.string().min(1),
  role: messageRoleSchema,
  content: z.string(),
  provider: z.string().nullable().optional(),
  createdAt: z.string().datetime({ offset: true }),
});

export const conversationSummarySchema = z.object({
  id: z.string().min(1),
  title: z.string(),
  createdAt: z.string().datetime({ offset: true }),
  updatedAt: z.string().datetime({ offset: true }),
});

export const conversationDetailSchema = z.object({
  id: z.string().min(1),
  title: z.string(),
  createdAt: z.string().datetime({ offset: true }),
  updatedAt: z.string().datetime({ offset: true }),
  messages: z.array(messagePublicSchema),
});

export const conversationListSchema = z.object({
  conversations: z.array(conversationSummarySchema),
});

export const quoteSymbolSchema = z
  .string()
  .min(1)
  .max(20)
  .regex(/^[A-Z0-9.-]+$/);

/** SSE event payloads emitted by POST /chat/messages. */
export const chunkEventSchema = z.object({ text: z.string() });
export const contextEventSchema = z.object({ content: z.string().max(57000) });
export const doneEventSchema = z.object({
  conversationId: z.string().min(1),
  provider: z.string().nullable().optional(),
});
export const errorEventSchema = z.object({ code: z.string(), message: z.string() });
