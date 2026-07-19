# AI-Powered Travel Lead Assistant

An AI travel assistant that chats naturally with prospective travellers, understands
their trip requirements, remembers context across the conversation, and detects when a
conversation shows enough buying intent to become a **qualified sales lead** — capturing
complete contact and trip details for follow-up by a human travel consultant.

---

## Table of Contents

- [Project Overview](#project-overview)
- [Features](#features)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Folder Structure](#folder-structure)
- [Setup Instructions](#setup-instructions)
- [Environment Variables](#environment-variables)
- [API Documentation](#api-documentation)
- [Lead Scoring Logic](#lead-scoring-logic)
- [AI Prompt Strategy](#ai-prompt-strategy)
- [Sample Conversations](#sample-conversations)
- [Assumptions](#assumptions)
- [Future Improvements](#future-improvements)

---

## Project Overview

Travel companies receive thousands of enquiries a day. Some people are just browsing;
others are ready to book. This assistant holds a natural conversation, continuously
extracts structured travel details, and judges buying intent. When a conversation
reaches a genuine buying signal **and** the customer has shared a name and phone number,
the backend scores the lead and stores it for a consultant to follow up.

A clear division of responsibility sits at the heart of the design:

| Responsibility | Owner |
| --- | --- |
| Natural conversation, extracting fields, estimating intent, deciding *when to ask for contact* | **The LLM (Gemini)** |
| Lead **scoring**, **confidence**, the **decision to store**, and **persistence** | **The backend (deterministic code)** |

Scoring is deliberately kept **out** of the prompt so it is explainable, testable, and
consistent — the LLM never invents a score.

---

## Features

- **Natural, context-aware chat** — a travel-consultant persona that remembers the whole
  conversation.
- **Structured extraction** — destination, dates, travellers, budget, trip type, and more,
  pulled from free-form messages (`null` for anything not yet known; never invented).
- **Intent detection** — the assistant classifies buying intent as `Low` / `Medium` / `High`
  and decides whether it's the right moment to ask for contact details.
- **Deterministic lead scoring** — a transparent, rule-based 0–100 score computed in the
  backend, mapped to a `Low` / `Medium` / `High` confidence band.
- **Automatic lead qualification & creation** — a lead is stored only when it has a name,
  a phone number, and a score of at least 70. One lead per conversation (no duplicates).
- **Live lead panel** — a side panel shows the captured customer/travel fields plus the
  backend qualification result (score, confidence, qualified, reason, summary) in real time.
- **Robust error handling** — malformed AI output is never returned; the UI shows friendly
  errors and never crashes.

---

## Architecture

A small, layered backend with one clear responsibility per layer, and a frontend that
uses plain React state.

```
Browser (React)
   │  POST /api/chat  { conversationHistory, currentLead, conversationId }
   ▼
Route ──► Controller ──► chat.service  ──► Gemini (conversation, extraction, intent)
              │                └────────► Zod validation of the AI response
              │
              └────────────► lead.service ──► score → confidence → qualify
                                          └──► persist (only if qualified) ──► MongoDB
   ▲
   │  { reply, leadData, intent, qualification }
```

**Design principles**

- **Thin controllers.** Controllers validate input and coordinate services — no business
  logic.
- **Separation of services.** `chat.service.js` owns everything Gemini (prompt, call,
  response validation). `lead.service.js` owns everything lead (scoring, qualification,
  persistence). Neither reaches into the other's job.
- **Services talk to models directly.** There is no repository layer — Mongoose models
  *are* the data-access layer. Adding one would be indirection without value at this size.
- **Config isolates external resources.** `config/` holds the env reader, the DB
  connection, and the Gemini client — the same pattern for every external dependency.
- **Centralized error handling.** A single Express error handler produces one consistent
  `{ success, message }` shape; an `ApiError` class carries HTTP status codes.
- **Validation at both edges.** Zod validates the incoming request *and* the outgoing AI
  response, so neither a bad client nor a bad model response can corrupt the flow.
- **Frontend uses React state only** — no Redux/Zustand/Context. All conversation state
  lives in the chat page and flows down as props.

---

## Tech Stack

| Area | Choice | Why |
| --- | --- | --- |
| Frontend | **React + Vite** | Fast dev server and build; minimal config. |
| Styling | **Tailwind CSS v4** | Utility-first, config-light (single Vite plugin). |
| Backend | **Node.js + Express 5** | Standard, well-understood web framework; Express 5 auto-forwards async errors. |
| Database | **MongoDB + Mongoose** | Flexible document shape fits a gradually-filled lead; schema validation via Mongoose. |
| AI | **Google Gemini** (`@google/genai`, `gemini-2.5-flash`) | Free-tier friendly; native JSON output mode. |
| Validation | **Zod** | Runtime validation of requests and AI responses. |
| HTTP client | **Axios** | Simple, consistent frontend API calls. |

---

## Folder Structure

```
ai-travel-lead-assistant/
├── client/                         # React + Vite + Tailwind frontend
│   ├── index.html
│   ├── vite.config.js
│   ├── .env.example
│   └── src/
│       ├── main.jsx                # React entry point
│       ├── App.jsx                 # Chat page — owns all shared state
│       ├── index.css               # Tailwind import
│       ├── components/
│       │   ├── layout/Header.jsx
│       │   ├── chat/ChatArea.jsx   # Message list + input row
│       │   ├── chat/MessageList.jsx# Bubbles + auto-scroll
│       │   └── lead/LeadPanel.jsx  # Live captured-fields panel
│       └── services/chatApi.js     # Axios client for POST /api/chat
│
└── server/                         # Node.js + Express backend
    ├── .env.example
    └── src/
        ├── server.js               # Entry point: connect DB, then listen
        ├── app.js                  # Builds & configures Express
        ├── config/
        │   ├── env.js              # Centralized environment variables
        │   ├── db.js               # Mongoose connection (graceful failure)
        │   └── gemini.js           # Shared Gemini client
        ├── controllers/
        │   ├── health.controller.js
        │   └── chat.controller.js  # Thin: validate → services → respond
        ├── middleware/
        │   ├── requestLogger.js
        │   ├── notFound.js
        │   └── errorHandler.js     # Centralized error handler
        ├── models/Lead.js          # Mongoose Lead schema
        ├── prompts/chatPrompt.js   # Gemini system instruction
        ├── routes/
        │   ├── index.js            # Mounts feature routers under /api
        │   ├── health.routes.js
        │   └── chat.routes.js
        ├── services/
        │   ├── chat.service.js      # Gemini: prompt, call, response validation
        │   └── lead.service.js      # Scoring, qualification, persistence
        ├── utils/ApiError.js
        └── validators/
            ├── chatRequest.validator.js
            └── chatResponse.validator.js
```

---

## Setup Instructions

### Prerequisites

- **Node.js 18+** and npm
- A running **MongoDB** (local, or a free MongoDB Atlas cluster)
- A **Gemini API key** (free from [Google AI Studio](https://aistudio.google.com/))

### 1. Backend

```bash
cd server
npm install
cp .env.example .env        # then edit .env with your MongoDB URI and Gemini key
npm run dev                 # starts on http://localhost:5000
```

The server connects to MongoDB **before** it starts listening. If the database is
unreachable it logs a clear message and exits, rather than running in a broken state.

Verify it's up:

```bash
curl http://localhost:5000/api/health
# { "success": true, "message": "Server is running" }
```

### 2. Frontend

```bash
cd client
npm install
# optional: cp .env.example .env   (only needed to point at a non-default backend)
npm run dev                 # starts on http://localhost:5173
```

Open **http://localhost:5173** and start chatting.

### Scripts

**server/** — `npm run dev` (nodemon), `npm start` (node)
**client/** — `npm run dev`, `npm run build`, `npm run preview`

---

## Environment Variables

### Server (`server/.env`)

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `PORT` | no | `5000` | Port the API listens on. |
| `NODE_ENV` | no | `development` | `development` \| `production` \| `test`. Controls stack traces in error responses. |
| `CORS_ORIGIN` | no | `http://localhost:5173` | Frontend origin allowed to call the API. |
| `MONGODB_URI` | **yes** | — | MongoDB connection string. The server won't start without a reachable database. |
| `GEMINI_API_KEY` | **yes** | — | Google Gemini API key. Required for the chat endpoint. |
| `GEMINI_MODEL` | no | `gemini-2.5-flash` | Gemini model to use. |

### Client (`client/.env`)

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `VITE_API_URL` | no | `http://localhost:5000` | Base URL of the backend API. |

---

## API Documentation

### `GET /api/health`

Health check.

**Response `200`**
```json
{ "success": true, "message": "Server is running" }
```

### `POST /api/chat`

Sends the conversation to the assistant and returns a reply, the extracted lead data, the
intent judgement, and the backend qualification result. Persists the lead if (and only if)
it qualifies.

**Request body**
```json
{
  "conversationHistory": [
    { "role": "user", "content": "I'm planning a honeymoon in Bali this December." },
    { "role": "assistant", "content": "That's exciting! How many travellers?" },
    { "role": "user", "content": "Two adults." }
  ],
  "currentLead": { "customer": { "name": null }, "travel": { "destination": "Bali" } },
  "conversationId": "3f2a...-uuid"
}
```

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `conversationHistory` | array of `{ role: "user" \| "assistant", content: string }` | **yes** | At least one message. |
| `currentLead` | object | no | The lead extracted so far; helps the model refine instead of re-ask. |
| `conversationId` | string | no | Stable id for the conversation. Required for a qualified lead to be **stored** (dedup key). Without it, a qualifying lead is scored but not persisted. |

**Response `200`**
```json
{
  "reply": "Perfect — may I have your name and contact number so a consultant can help?",
  "leadData": {
    "customer": { "name": null, "phone": null, "email": null },
    "travel": {
      "destination": "Bali", "departureCity": null, "travelDate": "December",
      "travellers": 2, "budget": null, "duration": null,
      "tripType": "Honeymoon", "specialRequirements": null
    }
  },
  "intent": { "shouldAskContact": true, "intentLevel": "High", "reason": "Specific destination, dates and travellers." },
  "qualification": { "leadScore": 65, "confidence": "Medium", "qualified": false }
}
```

**Error responses** — all share the shape `{ "success": false, "message": "..." }`:

| Status | When |
| --- | --- |
| `400` | Invalid request body (fails Zod validation). |
| `500` | Gemini key not configured, or the AI response could not be parsed/validated. |
| `502` | The Gemini service call failed. |

Malformed AI output is **never** returned to the client — it is logged server-side and
turned into a clean `500`.

---

## Lead Scoring Logic

Scoring is **deterministic and rule-based**, computed entirely in
`server/src/services/lead.service.js`. Gemini is never asked for the score. This keeps
scoring explainable, testable, and consistent.

### Score (0–100)

The score estimates **how valuable the lead is to the agency** — how likely this person is
to book, and how ready a consultant is to act on them. It is deliberately **not** a count of
how many fields are filled: signals are weighted by what they say about buying value, and
several captured fields carry no weight at all. Buying intent is scored on a graded scale;
every other signal adds a fixed weight when present. The maximum possible total is exactly 100:

| Signal | Points | Why it signals lead value |
| --- | --- | --- |
| Buying intent | **0 / 10 / 20** (Low / Medium / High) | The strongest predictor of whether the trip will actually be booked. The same destination is mentioned by idle browsers and by committed planners — *how* the customer engages is what separates them, so this is the largest single signal and graded, not a one-off bonus. |
| Budget | 15 | A stated budget marks a serious buyer and sets the revenue the trip is worth to the agency. |
| Destination | 15 | A concrete destination means a real trip exists to sell, not an idle question. |
| Travel Date | 15 | A timeframe makes the trip bookable and adds urgency — a consultant can act on it now. |
| Trip Type | 10 | Honeymoon, family, adventure… shapes the itinerary and confirms a specific trip in mind. |
| Name | 10 | Contact detail — needed to *reach* the lead and convert it (also a qualification gate, below). |
| Phone | 10 | Contact detail — the channel a consultant follows up on. |
| Travellers | 5 | Useful for sizing the itinerary, but a weak buying signal on its own. |
| **Maximum** | **100** | |

A field counts as present when it is not `null`, `undefined`, or an empty string.

**Deliberately unweighted.** `email`, `departureCity`, `duration`, and `specialRequirements`
are captured and shown, but add **zero** points: they help *service* a trip but say little
about whether the lead will convert. Filling them in never inflates the score — which is what
keeps this a value estimate rather than a field tally.

**Value vs. actionability.** The core trip signals (intent, budget, destination, date)
dominate, so a lead can be *strong* before it is *complete*: destination + budget + date +
high intent scores **65 (Medium)** with no other detail. Contact details (name + phone) then
turn that strong-but-unreachable interest into an actionable lead — adding them pushes the
same lead to **85 (High)** and lets it qualify for storage. Conversely, contact details with
no trip behind them stay low (name + phone alone = **20, Low**): a phone number is not, by
itself, a valuable lead.

### Confidence

The score maps to a confidence band:

| Score | Confidence | Typical lead state |
| --- | --- | --- |
| 0 – 40 | Low | Browsing — little or no concrete trip or intent yet. |
| 41 – 75 | Medium | Planning — a real trip is taking shape and/or intent is building. |
| 76 – 100 | High | Ready — strong intent plus enough trip detail (and usually contact) to act on. |

Confidence is a human-friendly banding of the **same** lead score — no separate calculation.
It exists so a consultant can triage by state (browsing / planning / ready) without reading the
number; because it is derived directly from the score, it rises and falls in lockstep with it.

### Qualification (decision to store)

A lead is **stored** only when **all three** conditions hold:

1. `name` is present, **and**
2. `phone` is present, **and**
3. `leadScore >= 70`.

Otherwise nothing is written to the database. This encodes the assignment's rule: don't
ask for — or store — contact details until there's genuine, well-specified intent.

**One lead per conversation.** Persistence is keyed on `conversationId`: if a lead already
exists for the conversation it is updated with the latest information, so continued chatting
refines the lead rather than creating duplicates.

Each stored lead also gets a deterministic `reason` (which fields drove the score) and a
short `summary` of the customer's requirements, alongside `createdAt` / `updatedAt`.

---

## AI Prompt Strategy

The single system instruction lives in `server/src/prompts/chatPrompt.js`, kept separate
from service code so it can be read and tuned in one place. It is built per-request by
`buildChatSystemInstruction(currentLead)`, which injects the lead captured so far so the
model refines existing data instead of re-asking.

The prompt instructs Gemini to:

- **Behave like a professional travel consultant** — natural, warm, helpful answers.
- **Remember the conversation** — the full history is passed as model input.
- **Extract structured travel details** — into a fixed JSON shape.
- **Never invent values** — use `null` for anything unknown, and keep the customer's own
  wording for fuzzy values (e.g. budget "around 2 lakh", date "sometime in December").
- **Judge intent** — classify `Low` / `Medium` / `High` with concrete anchors, and set
  `shouldAskContact` **only** when intent is strong *and* name + phone aren't already known
  (so it never asks too early).
- **Stay out of business logic** — it must **never** calculate a lead score and **never**
  decide whether to save a lead.
- **Always return valid JSON** — reinforced by the API's JSON output mode.

**Two layers of trust.** Gemini's response is returned as JSON (via `responseMimeType:
"application/json"`) and then validated against a Zod schema
(`chatResponse.validator.js`). The schema has no score and no "save" flag — even if the
model tried to include them, they'd be ignored. If the response can't be parsed or fails
validation, the raw output is logged and the client gets a clean error — never malformed data.

This is the deliberate split: **the LLM handles language and judgement; the backend owns
the numbers and the decision to persist.**

---

## Sample Conversations

Three representative conversations, showing the messages, the extracted lead data, the
intent judgement, and the backend qualification result. Scores are computed with the
[weights above](#lead-scoring-logic).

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
_Not stored._ Genuine interest, but no contact details and score below 70 — the assistant keeps helping rather than pushing for contact.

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
_Stored._ Name + phone present and score ≥ 70 → the lead is qualified and written to MongoDB. Continuing the conversation updates this same document (no duplicates).

---

## Assumptions

Reasonable assumptions made where the brief left room, per its guidance to "make a
reasonable assumption, write it down, and continue":

- **`conversationId` is supplied by the client.** Deduplication needs a stable id across a
  conversation's messages, which only the client knows. The frontend generates one per
  session (`crypto.randomUUID()`). It's optional on the API — a qualifying lead with no
  `conversationId` is scored but not persisted.
- **A stored lead is create-or-update.** "No duplicates" is implemented as one lead per
  conversation that stays current, rather than a write-once record.
- **Fuzzy values are stored as text.** `travelDate`, `budget`, and `duration` are kept as
  the customer's own wording (e.g. "sometime next year", "around 2 lakh"). Normalising them
  to typed values is deferred — it wasn't needed to qualify a lead.
- **Trip type is free-form** (no fixed enum) — trip types are open-ended, and an enum would
  reject valid inputs.
- **`leadScore` and `confidence` are required on a stored lead** — a persisted lead is, by
  definition, one that has been scored.
- **Conversation state is in-memory** on the client for the session. There is no
  Conversation/Chat model — only qualified leads are persisted, as the assignment allows.
- **Gemini model defaults to `gemini-2.5-flash`** — fast and free-tier friendly; overridable
  via `GEMINI_MODEL`.

---

## Future Improvements

- **Lead management dashboard** — list/search/filter stored leads (add read endpoints and a
  consultant-facing view).
- **Persist conversations** — an optional Conversation model to resume sessions and audit
  how a lead was captured.
- **Normalise fuzzy fields** — parse dates and budgets into typed, comparable values.
- **Automated test suite** — unit tests for scoring/qualification and integration tests for
  the chat endpoint, wired into CI.
- **Resilience & auth** — retries/backoff and streaming for Gemini, API rate limiting, and
  authentication on the lead data.
- **Deployment** — containerise and deploy the API and frontend; managed MongoDB.
