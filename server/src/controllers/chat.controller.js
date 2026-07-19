import { chatRequestSchema } from '../validators/chatRequest.validator.js';
import { generateChatReply } from '../services/chat.service.js';
import { qualifyAndPersist } from '../services/lead.service.js';
import { ApiError } from '../utils/ApiError.js';

/**
 * POST /api/chat
 * Thin coordinator: validate, get the AI reply, run scoring/persistence,
 * return both. Each service owns its own logic.
 * (Async errors propagate to the centralized error handler — Express 5.)
 */
export async function postChat(req, res) {
  const parsed = chatRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    const details = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
    throw new ApiError(400, `Invalid request body. ${details}`);
  }

  const { conversationHistory, currentLead, conversationId } = parsed.data;

  // 1. Conversation + extraction + intent (Gemini).
  const ai = await generateChatReply({ conversationHistory, currentLead });

  // 2. Scoring + qualification + persistence (backend).
  const qualification = await qualifyAndPersist({
    conversationId,
    leadData: ai.leadData,
    intent: ai.intent,
  });

  res.status(200).json({
    reply: ai.reply,
    leadData: ai.leadData,
    intent: ai.intent,
    qualification,
  });
}
