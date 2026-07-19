# AI-Powered Travel Lead Assistant

An AI travel assistant that chats naturally with prospective travellers, extracts their trip
requirements, judges buying intent, and — when a conversation shows a genuine, well-specified
buyer — scores and stores it as a **qualified sales lead** for a human consultant to follow up.

---

## Project Overview

Travel companies field a mix of idle browsers and ready-to-book buyers. This app holds a
natural conversation, continuously extracts structured travel details, and judges buying
intent. When intent is strong **and** the customer has shared a name and phone number, the
backend scores the lead and persists it. Responsibility is split cleanly:

| Responsibility | Owner |
| --- | --- |
| Conversation, field extraction, intent, deciding *when* to ask for contact | **LLM (Gemini)** |
| Lead **scoring**, **confidence**, the **decision to store**, and **persistence** | **Backend (deterministic code)** |

---

## Live Demo

- **Frontend:** https://ai-travel-lead-assistant.vercel.app/
- **Backend API:** https://ai-travel-lead-assistant.onrender.com/
- **Health check:** https://ai-travel-lead-assistant.onrender.com/api/health

---

## Tech Stack

- **Frontend** — React + Vite, Tailwind CSS v4
- **Backend** — Node.js + Express 5
- **Database** — MongoDB + Mongoose
- **AI** — Google Gemini (`@google/genai`, `gemini-2.5-flash`) with native JSON output
- **Validation** — Zod (validates both the incoming request and the AI response)

---

## Setup Instructions

**Prerequisites:** Node.js 18+, a running MongoDB (local or Atlas), and a Gemini API key
(free from [Google AI Studio](https://aistudio.google.com/)).

**Backend**
```bash
cd server
npm install
cp .env.example .env        # set MONGODB_URI and GEMINI_API_KEY
npm run dev                 # http://localhost:5000
```

**Frontend**
```bash
cd client
npm install
npm run dev                 # http://localhost:5173
```

Open **http://localhost:5173** and start chatting. The only required env vars are
`MONGODB_URI` and `GEMINI_API_KEY`; `GEMINI_MODEL` defaults to `gemini-2.5-flash`.

---

## Approach

**End to end.** The React client POSTs the conversation history to `POST /api/chat`. The
request flows through **Route → Controller → Service → Model**: `chat.service` builds the
system prompt, calls Gemini, and validates the JSON reply against a Zod schema; `lead.service`
then scores the extracted data, derives a confidence band, decides whether the lead qualifies,
and persists it only if so. The response `{ reply, leadData, intent, qualification }` returns
to the client, which renders the reply and a live lead panel.

**Gemini's responsibility** is language and judgement: hold the conversation, extract travel
fields into a fixed JSON shape (never inventing values — unknowns are `null`, fuzzy wording is
kept verbatim), classify intent as `Low` / `Medium` / `High`, and decide *when* asking for
contact feels natural. The prompt lives in `server/src/prompts/chatPrompt.js` and is injected
with the lead captured so far, so the model refines existing data instead of re-asking.

**The backend's responsibility** is the numbers and the decision to persist: scoring,
confidence, qualification, and MongoDB storage.

**Why scoring is deterministic, not AI-generated.** A rule-based score is explainable,
testable, and consistent — the same conversation always yields the same score, and any result
traces back to the exact signals that produced it. An LLM-generated score would be opaque and
could drift between identical inputs. Gemini is never asked for a score; even if it returned
one, the Zod schema has no score field and would drop it.

---

## Lead Scoring Logic

Scoring is **deterministic and rule-based**, computed entirely in
`server/src/services/lead.service.js`.

### Score (0–100)

The score estimates **how valuable the lead is to the agency** — not how many fields are
filled. Signals are weighted by what they say about buying value, and several captured fields
carry no weight at all. Buying intent is graded; every other signal adds a fixed weight when
present. The maximum possible total is exactly 100:

| Signal | Points | Why it signals lead value |
| --- | --- | --- |
| Buying intent | **0 / 10 / 20** (Low / Medium / High) | The strongest predictor of whether the trip will actually be booked — the same destination is mentioned by idle browsers and committed planners alike, so *how* the customer engages is the largest single signal, and it is graded rather than a one-off bonus. |
| Budget | 15 | A stated budget marks a serious buyer and sets the revenue the trip is worth. |
| Destination | 15 | A concrete destination means a real trip exists to sell, not an idle question. |
| Travel Date | 15 | A timeframe makes the trip bookable and adds urgency. |
| Trip Type | 10 | Honeymoon, family, adventure… shapes the itinerary and confirms a specific trip in mind. |
| Name | 10 | Contact detail — needed to reach and convert the lead (also a qualification gate). |
| Phone | 10 | Contact detail — the channel a consultant follows up on. |
| Travellers | 5 | Useful for sizing the itinerary, but a weak buying signal on its own. |
| **Maximum** | **100** | |

A field counts as present when it is not `null`, `undefined`, or an empty string.
`email`, `departureCity`, `duration`, and `specialRequirements` are captured but score
**zero** — they help *service* a trip, not predict conversion — so filling them never inflates
the score.

Because the core signals dominate, a lead can be *strong* before it is *complete*: destination
+ budget + date + high intent scores **65** with no other detail. Adding contact (name + phone)
turns strong-but-unreachable interest into an actionable lead (**85**). Conversely, contact
with no trip behind it stays low — name + phone alone = **20**.

### Confidence

Confidence is a human-friendly banding of the **same** score (no separate calculation), so a
consultant can triage by state without reading the number:

| Score | Confidence | Typical lead state |
| --- | --- | --- |
| 0 – 40 | Low | Browsing — little or no concrete trip or intent yet. |
| 41 – 75 | Medium | Planning — a real trip is taking shape and/or intent is building. |
| 76 – 100 | High | Ready — strong intent plus enough trip detail (and usually contact) to act on. |

### Qualification (decision to store)

A lead is **stored** only when **all three** conditions hold:

1. `name` is present, **and**
2. `phone` is present, **and**
3. `leadScore >= 70`.

Otherwise nothing is written to the database. Persistence is keyed on `conversationId` — one
lead per conversation, so continued chatting updates the same document rather than creating
duplicates. Each stored lead also gets a deterministic `reason` (which signals drove the score)
and a short `summary` of the customer's requirements, alongside `createdAt` / `updatedAt`.

---

## Assumptions

Reasonable assumptions made where the brief left room:

- **`conversationId` is supplied by the client.** Deduplication needs a stable id across a
  conversation's messages, which only the client knows; the frontend generates one per session
  (`crypto.randomUUID()`). It is optional on the API — a qualifying lead with no `conversationId`
  is scored but not persisted.
- **A stored lead is create-or-update.** "No duplicates" is implemented as one lead per
  conversation that stays current, rather than a write-once record.
- **Fuzzy values are stored as text.** `travelDate`, `budget`, and `duration` keep the
  customer's own wording (e.g. "sometime next year", "around 2 lakh"); normalising them to
  typed values was not needed to qualify a lead.
- **Trip type is free-form** (no fixed enum) — trip types are open-ended, and an enum would
  reject valid inputs.
- **`leadScore` and `confidence` are required on a stored lead** — a persisted lead is, by
  definition, one that has been scored.
- **Conversation state is in-memory** on the client for the session; only qualified leads are
  persisted, as the assignment allows.

---

## Sample Conversations

Three representative conversations, with the extracted lead data, intent judgement, and backend
qualification. Scores are computed with the weights above.

### 1. Low-intent customer (browsing)

> **User:** Hi, can you tell me a bit about Bali?
>
> **Assistant:** Of course! Bali is a wonderful mix of beaches, rice terraces, temples and
> vibrant culture. Areas like Seminyak and Canggu are great for beaches and nightlife,
> while Ubud is the place for nature and wellness. Are you thinking of visiting sometime?
>
> **User:** Not really, just reading up for now. No concrete plans yet.
>
> **Assistant:** Totally understandable — happy to be your guide whenever you start planning.
> If you'd like, I can share the best months to visit or a few sample itineraries. Just ask!

**Extracted lead data**
```json
{
  "customer": { "name": null, "phone": null, "email": null },
  "travel": {
    "destination": "Bali", "departureCity": null, "travelDate": null, "travellers": null,
    "budget": null, "duration": null, "tripType": null, "specialRequirements": null
  }
}
```

**Intent**
```json
{ "shouldAskContact": false, "intentLevel": "Low", "reason": "Customer is only researching, with no concrete plans." }
```

**Qualification** — Score = 15 (destination) → **Low**
```json
{ "leadScore": 15, "confidence": "Low", "qualified": false }
```
_Not stored._ No name/phone and a low score — the assistant correctly does not ask for contact details.

---

### 2. Medium-intent customer (planning, undecided)

> **User:** I'm thinking about a family trip to Europe next year.
>
> **Assistant:** Lovely! Europe is fantastic for families. Do you have a country or city in
> mind, and roughly when you'd like to travel?
>
> **User:** Probably Switzerland, sometime next summer. There'd be four of us.
>
> **Assistant:** Great choice — Switzerland in summer is beautiful for families, with lakes,
> mountain trains and easy day trips. Do you have a rough budget in mind so I can tailor
> suggestions?
>
> **User:** Not sure yet, still figuring that part out.
>
> **Assistant:** No problem at all. I can put together a few options across different price
> points for four travellers in Switzerland next summer, so you can see what fits.

**Extracted lead data**
```json
{
  "customer": { "name": null, "phone": null, "email": null },
  "travel": {
    "destination": "Switzerland", "departureCity": null, "travelDate": "next summer",
    "travellers": 4, "budget": null, "duration": null,
    "tripType": "Family", "specialRequirements": null
  }
}
```

**Intent**
```json
{ "shouldAskContact": false, "intentLevel": "Medium", "reason": "A specific destination, timeframe and party size, but no budget and still undecided." }
```

**Qualification** — Score = 15 (destination) + 15 (travel date) + 10 (trip type) + 5 (travellers) + 10 (medium intent) = **55 → Medium**
```json
{ "leadScore": 55, "confidence": "Medium", "qualified": false }
```
_Not stored._ Genuine interest, but no contact details and a score below 70 — the assistant keeps helping rather than pushing for contact.

---

### 3. Qualified high-intent customer (ready to act)

> **User:** I'm planning a honeymoon in Bali this December.
>
> **Assistant:** Congratulations! Bali is a dream honeymoon destination. Approximately how
> many people will be travelling?
>
> **User:** Two adults.
>
> **Assistant:** Perfect. Do you already have a budget in mind for the trip?
>
> **User:** Around Rs 2 lakh.
>
> **Assistant:** Wonderful — that's a great budget for a memorable Bali honeymoon. If you'd
> like a travel consultant to put together personalised packages for you, may I have your
> name and contact number?
>
> **User:** Rahul Verma, +91 9999999999
>
> **Assistant:** Thank you, Rahul! I've noted your details. A travel consultant will reach
> out shortly with tailored honeymoon packages for Bali this December.

**Extracted lead data**
```json
{
  "customer": { "name": "Rahul Verma", "phone": "+91 9999999999", "email": null },
  "travel": {
    "destination": "Bali", "departureCity": null, "travelDate": "December", "travellers": 2,
    "budget": "Rs 2,00,000", "duration": null, "tripType": "Honeymoon", "specialRequirements": null
  }
}
```

**Intent**
```json
{ "shouldAskContact": false, "intentLevel": "High", "reason": "Specific destination, dates, travellers and budget, and contact details now provided." }
```

**Qualification** — Score = 15 + 15 (dest, date) + 15 (budget) + 10 (trip type) + 5 (travellers) + 10 + 10 (name, phone) + 20 (high intent) = **100 → High**
```json
{ "leadScore": 100, "confidence": "High", "qualified": true }
```

**Stored lead document (MongoDB)**
```json
{
  "conversationId": "3f2a9c14-8b7e-4d2a-9f11-6c1d2e5a7b90",
  "customer": { "name": "Rahul Verma", "phone": "+91 9999999999", "email": null },
  "travel": {
    "destination": "Bali", "departureCity": null, "travelDate": "December", "travellers": 2,
    "budget": "Rs 2,00,000", "duration": null, "tripType": "Honeymoon", "specialRequirements": null
  },
  "qualification": {
    "leadScore": 100,
    "confidence": "High",
    "reason": "Scored 100/100 from: destination, travel date, traveller count, budget, trip type, name, phone, with high buying intent.",
    "summary": "Rahul Verma: Honeymoon, to Bali, (December), for 2, budget Rs 2,00,000."
  },
  "createdAt": "2026-07-19T10:32:00.000Z",
  "updatedAt": "2026-07-19T10:32:00.000Z"
}
```
_Stored._ Name + phone present and score ≥ 70 → the lead qualifies and is written to MongoDB. Continuing the conversation updates this same document (no duplicates).
