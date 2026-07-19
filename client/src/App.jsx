import { useState } from 'react';

import Header from './components/layout/Header.jsx';
import ChatArea from './components/chat/ChatArea.jsx';
import LeadPanel from './components/lead/LeadPanel.jsx';
import { sendChatMessage } from './services/chatApi.js';

/**
 * The chat page. Owns all shared state with plain React state and passes it
 * down: ChatArea renders the conversation, LeadPanel shows what's been
 * extracted. Both read from the same state, so the panel updates in step with
 * every assistant reply.
 */
export default function App() {
  const [messages, setMessages] = useState([]); // { role: 'user' | 'assistant', content }
  const [lead, setLead] = useState(null); // { customer, travel } from the latest reply
  const [intent, setIntent] = useState(null); // { shouldAskContact, intentLevel, reason }
  const [qualification, setQualification] = useState(null); // { leadScore, confidence, qualified, reason, summary }
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  // A stable id for this conversation, generated once. The backend uses it to
  // store a single lead per conversation.
  const [conversationId] = useState(() => crypto.randomUUID());

  async function handleSend(text) {
    // Show the user's message immediately, then send the full history.
    const nextMessages = [...messages, { role: 'user', content: text }];
    setMessages(nextMessages);
    setLoading(true);
    setError(null);

    try {
      const data = await sendChatMessage({
        conversationHistory: nextMessages,
        currentLead: lead,
        conversationId,
      });
      setMessages([...nextMessages, { role: 'assistant', content: data.reply }]);
      setLead(data.leadData);
      setIntent(data.intent);
      setQualification(data.qualification);
    } catch (err) {
      // Prefer the backend's message; fall back to a friendly generic one.
      const message =
        err.response?.data?.message || 'Sorry, something went wrong. Please try again.';
      setError(message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex h-screen flex-col bg-slate-100 text-slate-900">
      <Header />

      <main className="flex flex-1 flex-col gap-4 overflow-hidden p-4 md:flex-row">
        <ChatArea messages={messages} loading={loading} error={error} onSend={handleSend} />
        <LeadPanel
          lead={lead}
          intent={intent}
          qualification={qualification}
          conversationId={conversationId}
        />
      </main>
    </div>
  );
}
