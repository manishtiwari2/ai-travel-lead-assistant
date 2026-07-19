import { chatRequestSchema } from '../validators/chatRequest.validator.js';
import { generateChatReply } from '../services/chat.service.js';
import { ApiError } from '../utils/ApiError.js';

/**
 * POST /api/chat
 * Validate the request, hand off to the chat service, return its result.
 * (Async errors propagate to the centralized error handler — Express 5.)
 */
export async function postChat(req, res) {
  const parsed = chatRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    const details = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
    throw new ApiError(400, `Invalid request body. ${details}`);
  }

  const result = await generateChatReply(parsed.data);
  res.status(200).json(result);
}
