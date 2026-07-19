import { useState } from 'react';

import MessageList from './MessageList.jsx';

/**
 * The chat column: the message list plus the input row. Holds only the local
 * text-field value; all conversation state lives up in App.
 */
export default function ChatArea({ messages, loading, error, onSend }) {
  const [text, setText] = useState('');

  function handleSubmit(event) {
    event.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || loading) return;
    onSend(trimmed);
    setText('');
  }

  return (
    <section className="flex min-h-0 flex-1 flex-col rounded-lg border border-slate-200 bg-white">
      <h2 className="border-b border-slate-200 px-6 py-3 text-sm font-medium uppercase tracking-wide text-slate-400">
        Chat
      </h2>

      <MessageList messages={messages} loading={loading} />

      {error && (
        <p className="mx-6 mb-2 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
      )}

      <form onSubmit={handleSubmit} className="flex gap-2 border-t border-slate-200 p-4">
        <input
          type="text"
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="Ask about your trip..."
          className="flex-1 rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-500"
        />
        <button
          type="submit"
          disabled={loading || !text.trim()}
          className="rounded-md bg-slate-800 px-4 py-2 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? 'Sending...' : 'Send'}
        </button>
      </form>
    </section>
  );
}
