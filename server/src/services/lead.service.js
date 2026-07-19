import { Lead } from '../models/Lead.js';

/**
 * Lead business logic: scoring, qualification, and persistence.
 *
 * The LLM decides intent and extracts fields; everything in this file is
 * deterministic backend logic. Nothing here calls Gemini.
 */

// Points per captured field. These plus the maximum intent award (High = 20)
// sum to exactly 100.
const SCORE_WEIGHTS = {
  destination: 15,
  travelDate: 15,
  travellers: 5,
  budget: 15,
  tripType: 10,
  name: 10,
  phone: 10,
};

// Buying intent is the single strongest predictor of lead value, so it is
// scored on a graded scale rather than a one-off bonus: as the customer moves
// from casually browsing to actively planning, the score rises with them.
const INTENT_POINTS = {
  Low: 0,
  Medium: 10,
  High: 20,
};

// Treats null / undefined / '' as missing; any real value (incl. numbers) counts.
function has(value) {
  return value !== null && value !== undefined && value !== '';
}

/**
 * Deterministic, rule-based score from 0 to 100. Add each field's weight when
 * that field is present. Easy to read top-to-bottom and easy to explain.
 */
export function calculateLeadScore(leadData, intent) {
  const customer = leadData?.customer ?? {};
  const travel = leadData?.travel ?? {};

  let score = 0;
  if (has(travel.destination)) score += SCORE_WEIGHTS.destination;
  if (has(travel.travelDate)) score += SCORE_WEIGHTS.travelDate;
  if (has(travel.travellers)) score += SCORE_WEIGHTS.travellers;
  if (has(travel.budget)) score += SCORE_WEIGHTS.budget;
  if (has(travel.tripType)) score += SCORE_WEIGHTS.tripType;
  score += INTENT_POINTS[intent?.intentLevel] ?? 0;
  if (has(customer.name)) score += SCORE_WEIGHTS.name;
  if (has(customer.phone)) score += SCORE_WEIGHTS.phone;

  return Math.min(score, 100);
}

/** Maps a score to a confidence band. */
export function calculateConfidence(score) {
  if (score <= 40) return 'Low';
  if (score <= 75) return 'Medium';
  return 'High';
}

/** A lead is worth storing only with a name, a phone, and a strong score. */
export function isQualifiedLead(leadData, score) {
  const customer = leadData?.customer ?? {};
  return has(customer.name) && has(customer.phone) && score >= 70;
}

// Human-readable explanation of what drove the score (stored on the lead).
function buildReason(leadData, intent, score) {
  const customer = leadData?.customer ?? {};
  const travel = leadData?.travel ?? {};

  const present = [];
  if (has(travel.destination)) present.push('destination');
  if (has(travel.travelDate)) present.push('travel date');
  if (has(travel.travellers)) present.push('traveller count');
  if (has(travel.budget)) present.push('budget');
  if (has(travel.tripType)) present.push('trip type');
  if (has(customer.name)) present.push('name');
  if (has(customer.phone)) present.push('phone');

  const intentNote =
    intent?.intentLevel === 'High'
      ? ', with high buying intent'
      : intent?.intentLevel === 'Medium'
        ? ', with medium buying intent'
        : '';
  return `Scored ${score}/100 from: ${present.join(', ')}${intentNote}.`;
}

// Short summary of the customer's requirements (stored on the lead).
function buildSummary(leadData) {
  const customer = leadData?.customer ?? {};
  const travel = leadData?.travel ?? {};

  const bits = [];
  if (has(travel.tripType)) bits.push(travel.tripType);
  if (has(travel.destination)) bits.push(`to ${travel.destination}`);
  if (has(travel.travelDate)) bits.push(`(${travel.travelDate})`);
  if (has(travel.travellers)) bits.push(`for ${travel.travellers}`);
  if (has(travel.budget)) bits.push(`budget ${travel.budget}`);

  const who = has(customer.name) ? customer.name : 'Customer';
  return bits.length ? `${who}: ${bits.join(', ')}.` : `${who}: travel enquiry.`;
}

/**
 * Creates the lead, or updates the existing one for this conversation.
 * conversationId is unique, so this guarantees one lead per conversation
 * instead of duplicates as the chat continues.
 */
export async function createLead({ conversationId, leadData, score, confidence, reason, summary }) {
  const { customer, travel } = leadData;

  const fields = {
    customer: {
      name: customer.name,
      phone: customer.phone,
      email: customer.email ?? null,
    },
    travel: { ...travel },
    qualification: {
      leadScore: score,
      confidence,
      reason,
      summary,
    },
  };

  const existing = await Lead.findOne({ conversationId });
  if (existing) {
    existing.set(fields);
    return existing.save();
  }
  return Lead.create({ conversationId, ...fields });
}

/**
 * Orchestrates the backend side of one chat turn: score, band, qualify, and
 * persist only when qualified. Always returns the qualification summary for
 * the API response, whether or not anything was stored.
 */
export async function qualifyAndPersist({ conversationId, leadData, intent }) {
  const leadScore = calculateLeadScore(leadData, intent);
  const confidence = calculateConfidence(leadScore);
  const qualified = isQualifiedLead(leadData, leadScore);
  const reason = buildReason(leadData, intent, leadScore);
  const summary = buildSummary(leadData);

  if (qualified && conversationId) {
    await createLead({ conversationId, leadData, score: leadScore, confidence, reason, summary });
  } else if (qualified && !conversationId) {
    console.warn('Lead qualified but no conversationId was provided; skipping persistence.');
  }

  return { leadScore, confidence, qualified, reason, summary };
}
