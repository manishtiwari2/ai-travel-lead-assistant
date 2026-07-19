import { useEffect, useRef } from 'react';

/**
 * Renders the conversation and keeps the newest message in view. Auto-scroll
 * uses instant scrolling (no animation, per the requirements).
 */
export default function MessageList({ messages, loading }) {
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView();
  }, [messages, loading]);

  return (
    <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-6 py-4">
      {messages.length === 0 && (
        <p className="text-center text-sm text-slate-400">
          Start the conversation — ask about a destination or trip.
        </p>
      )}

      {messages.map((message, index) => (
        <Message key={index} role={message.role} content={message.content} />
      ))}

      {loading && <p className="text-sm text-slate-400">Assistant is typing…</p>}

      <div ref={bottomRef} />
    </div>
  );
}

function Message({ role, content }) {
  const isUser = role === 'user';
  return (
    <div className={isUser ? 'flex justify-end' : 'flex justify-start'}>
      <div
        className={`max-w-[80%] whitespace-pre-wrap rounded-lg px-3 py-2 text-sm ${
          isUser ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-800'
        }`}
      >
        {content}
      </div>
    </div>
  );
}
