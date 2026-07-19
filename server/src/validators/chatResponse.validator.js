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

const customerSchema = z.object({
  name: nullableString,
  phone: nullableString,
  email: nullableString,
});

const travelSchema = z.object({
  destination: nullableString,
  departureCity: nullableString,
  travelDate: nullableString,
  travellers: z.number().int().positive().nullable().default(null),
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
