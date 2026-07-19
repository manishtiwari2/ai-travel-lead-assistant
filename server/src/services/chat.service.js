import { genAI } from '../config/gemini.js';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { buildChatSystemInstruction } from '../prompts/chatPrompt.js';
import { chatResponseSchema } from '../validators/chatResponse.validator.js';

/**
 * Turns our conversation history into the format Gemini expects.
 * Our roles are "user" / "assistant"; Gemini uses "user" / "model".
 */
function toGeminiContents(conversationHistory) {
  return conversationHistory.map((message) => ({
    role: message.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: message.content }],
  }));
}

/**
 * Core chat logic: build the prompt, call Gemini, then parse and validate the
 * reply. Always returns a fully-shaped, trusted { reply, leadData, intent }
 * object — or throws an ApiError. It never returns raw or malformed AI output.
 */
export async function generateChatReply({ conversationHistory, currentLead }) {
  if (!env.geminiApiKey) {
    throw new ApiError(500, 'GEMINI_API_KEY is not configured.');
  }

  // 1. Ask Gemini.
  let response;
  try {
    response = await genAI.models.generateContent({
      model: env.geminiModel,
      contents: toGeminiContents(conversationHistory),
      config: {
        systemInstruction: buildChatSystemInstruction(currentLead),
        // Ask the API itself to return JSON, not prose or fenced code.
        responseMimeType: 'application/json',
      },
    });
  } catch (error) {
    console.error('Gemini request failed:', error.message);
    throw new ApiError(502, 'The AI service is currently unavailable.');
  }

  // 2. Parse the JSON text.
  let parsed;
  try {
    parsed = JSON.parse(response.text ?? '');
  } catch {
    console.error('Gemini returned non-JSON output:', response.text);
    throw new ApiError(500, 'Failed to process the AI response.');
  }

  // 3. Validate against our schema. Malformed output never reaches the client.
  const result = chatResponseSchema.safeParse(parsed);
  if (!result.success) {
    console.error(
      'Gemini response failed validation:',
      JSON.stringify(result.error.flatten(), null, 2),
      '\nRaw output:',
      parsed,
    );
    throw new ApiError(500, 'Failed to process the AI response.');
  }

  return result.data;
}
