/**
 * Chat area placeholder.
 *
 * Later this holds the message list and the input box. For now it just
 * reserves the layout space so the overall structure is visible.
 */
export default function ChatArea() {
  return (
    <section className="flex flex-1 flex-col rounded-lg border border-slate-200 bg-white p-6">
      <h2 className="mb-2 text-sm font-medium uppercase tracking-wide text-slate-400">
        Chat
      </h2>
      <div className="flex flex-1 items-center justify-center text-slate-400">
        Chat area coming soon
      </div>
    </section>
  );
}
