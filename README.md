# AI-Powered Travel Lead Assistant

An AI assistant that chats naturally with travellers, understands their trip
requirements, and detects when a conversation shows enough buying intent to
qualify as a sales lead.

> **Status: initial project setup.** This commit contains only the scaffold —
> project structure, an Express server with a health check, and a React + Vite +
> Tailwind frontend shell. The database, AI, chat, and lead-scoring logic are
> intentionally not implemented yet.

## Structure

```
ai-travel-lead-assistant/
├── client/   # React + Vite + Tailwind frontend
└── server/   # Node.js + Express backend
```

## Getting started

Prerequisites: Node.js 18+ and npm.

### Backend

```bash
cd server
npm install
cp .env.example .env   # then edit values as needed
npm run dev            # starts on http://localhost:5000
```

Verify it is running:

```bash
curl http://localhost:5000/api/health
# { "success": true, "message": "Server is running" }
```

### Frontend

```bash
cd client
npm install
npm run dev            # starts on http://localhost:5173
```

## Scripts

**server/**
- `npm run dev` — start with nodemon (auto-restart on change)
- `npm start` — start with plain node

**client/**
- `npm run dev` — Vite dev server
- `npm run build` — production build
- `npm run preview` — preview the production build

## Tech stack

React, Vite, Tailwind CSS, Node.js, Express, MongoDB (Mongoose), Gemini, Zod,
and Axios. See the setup notes below for why each was chosen.
