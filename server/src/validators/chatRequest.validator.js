import { z } from 'zod';

/**
 * Validates the body of POST /api/chat.
 *
 * `conversationHistory` is validated strictly because the service turns it into
 * the model input. `currentLead` is whatever leadData the client is tracking so
 * far; we only pass it through to the prompt, so it stays loosely typed.
 */
export const chatRequestSchema = z.object({
  conversationHistory: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().min(1),
      }),
    )
    .min(1, 'conversationHistory must contain at least one message'),
  currentLead: z.unknown().optional(),
});
