import axios from 'axios';

// One axios instance pointed at the backend. The base URL comes from an env
// var so a deployed frontend can talk to a deployed backend; it falls back to
// the local dev server.
const api = axios.create({
  baseURL: `${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api`,
});

/**
 * Sends the conversation to POST /api/chat and returns the parsed response:
 * { reply, leadData, intent }. Throws on network/HTTP errors; the caller
 * decides how to show them.
 */
export async function sendChatMessage({ conversationHistory, currentLead, conversationId }) {
  const { data } = await api.post('/chat', { conversationHistory, currentLead, conversationId });
  return data;
}
