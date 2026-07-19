/**
 * Lead information panel placeholder.
 *
 * Later this shows the fields captured so far (destination, dates, travellers,
 * budget, name, phone, lead score, and so on) as the conversation progresses.
 * For now it just reserves the layout space.
 */
export default function LeadPanel() {
  return (
    <aside className="flex w-80 flex-col rounded-lg border border-slate-200 bg-white p-6">
      <h2 className="mb-2 text-sm font-medium uppercase tracking-wide text-slate-400">
        Lead Information
      </h2>
      <div className="flex flex-1 items-center justify-center text-center text-slate-400">
        Captured lead details will appear here
      </div>
    </aside>
  );
}
