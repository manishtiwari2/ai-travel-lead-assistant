import { Children } from 'react';

/**
 * Shows what the assistant has captured so far. It reads the same `lead`,
 * `intent`, and `qualification` state that App updates after every reply, so it
 * stays in sync with the conversation.
 *
 * Each row shows a small status dot (filled = captured), the label, and the
 * value. Captured values are emphasised; missing ones read as a muted
 * "Not provided". Colours transition so a field updating mid-conversation
 * settles in smoothly rather than snapping.
 */
export default function LeadPanel({ lead, intent, qualification }) {
  const customer = lead?.customer ?? {};
  const travel = lead?.travel ?? {};

  return (
    <aside className="flex min-h-0 flex-col overflow-y-auto rounded-lg border border-slate-200 bg-white md:w-80 md:shrink-0">
      <h2 className="sticky top-0 z-10 border-b border-slate-200 bg-white px-6 py-3 text-sm font-medium uppercase tracking-wide text-slate-400">
        Lead Information
      </h2>

      <div className="space-y-6 px-6 py-5">
        <Section title="Customer" showCount>
          <Field label="Name" value={customer.name} />
          <Field label="Phone" value={customer.phone} />
          <Field label="Email" value={customer.email} />
        </Section>

        <Section title="Travel" showCount>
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
          <Field label="Lead Score" value={qualification?.leadScore} placeholder="—" />
          <Field
            label="Confidence"
            value={qualification?.confidence}
            placeholder="Pending"
            positive={qualification?.confidence === 'High'}
          />
          <Field
            label="Qualified"
            value={qualification ? (qualification.qualified ? 'Yes' : 'No') : undefined}
            placeholder="Not evaluated"
            positive={qualification?.qualified === true}
          />
          {qualification && (
            <details className="group pt-1">
              <summary className="flex cursor-pointer list-none items-center gap-1 text-xs font-medium text-slate-400 transition-colors hover:text-slate-600 [&::-webkit-details-marker]:hidden">
                <span className="leading-none transition-transform duration-200 group-open:rotate-90">
                  ›
                </span>
                Details
              </summary>
              <div className="mt-2 space-y-2">
                <Detail label="Reason for Qualification" value={qualification.reason} />
                <Detail label="Summary of Customer Requirements" value={qualification.summary} />
              </div>
            </details>
          )}
        </Section>

        <Section title="Intent">
          <Field
            label="Intent Level"
            value={intent?.intentLevel}
            placeholder="Analyzing..."
            positive={intent?.intentLevel === 'High'}
          />
          <Field
            label="Should Ask Contact"
            value={intent ? (intent.shouldAskContact ? 'Yes' : 'No') : undefined}
            placeholder="Evaluating..."
          />
        </Section>
      </div>
    </aside>
  );
}

/** True when a field holds a real value (0 and other real values count; '' / null / undefined do not). */
function isFilled(value) {
  return value !== null && value !== undefined && value !== '';
}

/**
 * A titled group of fields. When `showCount` is set, the header shows a subtle
 * "filled / total" count so a section's completeness reads at a glance.
 */
function Section({ title, showCount = false, children }) {
  const fields = Children.toArray(children);
  const filled = fields.filter((child) => isFilled(child.props?.value)).length;

  return (
    <section>
      <div className="mb-2 flex items-baseline justify-between border-b border-slate-100 pb-1.5">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">{title}</h3>
        {showCount && (
          <span className="text-[11px] font-medium tabular-nums text-slate-300">
            {filled}/{fields.length}
          </span>
        )}
      </div>
      <div className="space-y-0.5">{children}</div>
    </section>
  );
}

/**
 * One label/value row with a status dot.
 *
 * When empty, `placeholder` is shown: the default "Not provided" reads as muted
 * grey (a user field the customer hasn't given), while a custom placeholder
 * (e.g. "Pending", "Analyzing…") reads as amber — an AI field still being
 * evaluated, not missing input. It is replaced automatically once a real value
 * arrives. `positive` tints a strong status (High / Yes) in a subtle green.
 * Long values wrap cleanly under the value column.
 */
function Field({ label, value, placeholder = 'Not provided', positive = false }) {
  const filled = isFilled(value);
  const pending = !filled && placeholder !== 'Not provided'; // AI field awaiting a value

  const dotColor = filled ? 'bg-emerald-500' : pending ? 'bg-amber-400' : 'bg-slate-200';
  const valueColor = filled
    ? positive
      ? 'font-medium text-emerald-700'
      : 'font-medium text-slate-800'
    : pending
      ? 'text-amber-700'
      : 'text-slate-400';

  return (
    <div className="flex items-baseline justify-between gap-3 py-1 text-sm leading-snug">
      <span className="flex shrink-0 items-center gap-2">
        <span
          aria-hidden="true"
          className={`h-1.5 w-1.5 shrink-0 rounded-full transition-colors duration-300 ${dotColor}`}
        />
        <span className="text-slate-500">{label}</span>
      </span>
      <span
        className={`min-w-0 break-words text-right transition-colors duration-300 ${valueColor}`}
      >
        {filled ? value : placeholder}
      </span>
    </div>
  );
}

/** Secondary, stacked label/value used inside the collapsible qualification details. */
function Detail({ label, value }) {
  const filled = isFilled(value);
  return (
    <div className="text-sm leading-snug">
      <div className="text-xs font-medium uppercase tracking-wide text-slate-400">{label}</div>
      <div className={`mt-0.5 break-words ${filled ? 'text-slate-600' : 'text-slate-400'}`}>
        {filled ? value : 'Not provided'}
      </div>
    </div>
  );
}
