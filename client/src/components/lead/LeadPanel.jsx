/**
 * Shows what the assistant has captured so far. It reads the same `lead` and
 * `intent` state that App updates after every reply, so it stays in sync with
 * the conversation. Missing values render as "Not provided".
 */
export default function LeadPanel({ lead, intent, qualification, conversationId }) {
  const customer = lead?.customer ?? {};
  const travel = lead?.travel ?? {};

  return (
    <aside className="flex min-h-0 flex-col overflow-y-auto rounded-lg border border-slate-200 bg-white md:w-80 md:shrink-0">
      <h2 className="border-b border-slate-200 px-6 py-3 text-sm font-medium uppercase tracking-wide text-slate-400">
        Lead Information
      </h2>

      <div className="space-y-4 px-6 py-4">
        <Section title="Customer">
          <Field label="Name" value={customer.name} />
          <Field label="Phone" value={customer.phone} />
          <Field label="Email" value={customer.email} />
          <Field label="Conversation ID" value={conversationId} />
        </Section>

        <Section title="Travel">
          <Field label="Destination" value={travel.destination} />
          <Field label="Departure City" value={travel.departureCity} />
          <Field label="Travel Date" value={travel.travelDate} />
          <Field label="Travellers" value={travel.travellers} />
          <Field label="Budget" value={travel.budget} />
          <Field label="Duration" value={travel.duration} />
          <Field label="Trip Type" value={travel.tripType} />
          <Field label="Special Requirements" value={travel.specialRequirements} />
        </Section>

        <Section title="AI Qualification">
          <Field label="Lead Score" value={qualification?.leadScore} />
          <Field label="Confidence" value={qualification?.confidence} />
          <Field
            label="Qualified"
            value={qualification ? (qualification.qualified ? 'Yes' : 'No') : undefined}
          />
          <Field label="Reason for Qualification" value={qualification?.reason} />
          <Field label="Summary of Customer Requirements" value={qualification?.summary} />
        </Section>

        <Section title="Intent">
          <Field label="Intent Level" value={intent?.intentLevel} />
          <Field
            label="Should Ask Contact"
            value={intent ? (intent.shouldAskContact ? 'Yes' : 'No') : undefined}
          />
        </Section>
      </div>
    </aside>
  );
}

function Section({ title, children }) {
  return (
    <div>
      <h3 className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-400">{title}</h3>
      <div className="divide-y divide-slate-100">{children}</div>
    </div>
  );
}

function Field({ label, value }) {
  const isEmpty = value === null || value === undefined || value === '';
  return (
    <div className="flex justify-between gap-4 py-1 text-sm">
      <span className="shrink-0 text-slate-500">{label}</span>
      <span className={`text-right ${isEmpty ? 'text-slate-400' : 'text-slate-800'}`}>
        {isEmpty ? 'Not provided' : value}
      </span>
    </div>
  );
}
