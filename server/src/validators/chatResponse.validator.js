import { z } from 'zod';

/**
 * Shape the Gemini response MUST match before we trust it.
 *
 * The customer/travel objects are required (the prompt always emits them), but
 * each leaf field is nullable and defaults to null — so if the model drops a
 * null-valued key, we still return a fully-shaped object instead of failing.
 *
 * Note: this deliberately has NO lead score and NO "save" decision — those are
 * not the model's job (scoring is a later milestone; saving is server logic).
 */
const nullableString = z.string().nullable().default(null);

// Gemini is asked for a whole number, but (like the surrounding fields) it
// sometimes returns the traveller count as a string ("4", "4 adults"). Pull the
// leading integer out so a valid reply isn't rejected over a type mismatch;
// a value with no number becomes null (unknown) rather than failing the whole
// response. Real numbers and null pass through untouched.
const travellersField = z.preprocess((value) => {
  if (typeof value === 'string') {
    const match = value.match(/\d+/);
    return match ? Number(match[0]) : null;
  }
  return value;
}, z.number().int().positive().nullable().default(null));

const customerSchema = z.object({
  name: nullableString,
  phone: nullableString,
  email: nullableString,
});

const travelSchema = z.object({
  destination: nullableString,
  departureCity: nullableString,
  travelDate: nullableString,
  travellers: travellersField,
  budget: nullableString,
  duration: nullableString,
  tripType: nullableString,
  specialRequirements: nullableString,
});

export const chatResponseSchema = z.object({
  reply: z.string().min(1),
  leadData: z.object({
    customer: customerSchema,
    travel: travelSchema,
  }),
  intent: z.object({
    shouldAskContact: z.boolean(),
    intentLevel: z.enum(['Low', 'Medium', 'High']),
    reason: z.string(),
  }),
});
