import mongoose from 'mongoose';

// A lead groups three sub-objects (customer, travel, qualification) to mirror
// the structure in the assignment. Each sub-schema uses `_id: false` because
// these are embedded value objects, not standalone documents — they don't need
// their own ids.

const customerSchema = new mongoose.Schema(
  {
    // A lead only exists once we have a name and phone, so both are required.
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    // Email is optional. If present, it must at least look like an email.
    email: {
      type: String,
      trim: true,
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, 'Invalid email address'],
    },
  },
  { _id: false },
);

const travelSchema = new mongoose.Schema(
  {
    // All travel fields are optional: they get filled in gradually during the
    // conversation, and the assignment says to capture them "wherever available".
    destination: { type: String, trim: true },
    departureCity: { type: String, trim: true },
    // Free-form on purpose — users give fuzzy dates like "sometime next year".
    // Normalizing to a real Date is left to a later phase if ever needed.
    travelDate: { type: String, trim: true },
    travellers: { type: Number, min: 1 },
    // String, not Number: budgets arrive as text like "Rs 2,00,000" or "~2 lakh".
    budget: { type: String, trim: true },
    // String, not Number: "5 days", "a week", etc.
    duration: { type: String, trim: true },
    // Free-form (e.g. "Honeymoon"). Not an enum — trip types are open-ended and
    // an enum would reject valid inputs.
    tripType: { type: String, trim: true },
    specialRequirements: { type: String, trim: true },
  },
  { _id: false },
);

const qualificationSchema = new mongoose.Schema(
  {
    // A stored lead has, by definition, been scored — so score and confidence
    // are required. Computing them is service logic (a later milestone); the
    // model only guarantees the shape and range of what gets stored.
    leadScore: { type: Number, required: true, min: 0, max: 100 },
    confidence: { type: String, required: true, enum: ['Low', 'Medium', 'High'] },
    reason: { type: String, trim: true },
    summary: { type: String, trim: true },
  },
  { _id: false },
);

const leadSchema = new mongoose.Schema(
  {
    // One lead per conversation. `unique` also creates the index we look leads
    // up by. Required because a lead must be traceable back to its conversation.
    conversationId: { type: String, required: true, unique: true, trim: true },
    customer: { type: customerSchema, required: true },
    // Always present as an object (default {}), even before any field is filled.
    travel: { type: travelSchema, default: () => ({}) },
    qualification: { type: qualificationSchema, required: true },
  },
  // Auto-manages createdAt and updatedAt (the assignment's Metadata fields).
  { timestamps: true },
);

export const Lead = mongoose.model('Lead', leadSchema);
