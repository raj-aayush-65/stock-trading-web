import type { z } from 'zod';
import type {
  conversationDetailSchema,
  conversationSummarySchema,
  messagePublicSchema,
  messageRoleSchema,
} from './contracts';

export type MessageRole = z.infer<typeof messageRoleSchema>;
export type MessagePublic = z.infer<typeof messagePublicSchema>;
export type ConversationSummary = z.infer<typeof conversationSummarySchema>;
export type ConversationDetail = z.infer<typeof conversationDetailSchema>;

/** The three terminal/chunk outcomes a streamed send can surface to the UI. */
export type StreamEvent =
  | { kind: 'context'; content: string }
  | { kind: 'chunk'; text: string }
  | { kind: 'done'; conversationId: string; provider: string | null }
  | { kind: 'error'; code: string; message: string };
