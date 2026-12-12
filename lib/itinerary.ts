import { z } from "zod";
import { MAX_DAYS } from "@/lib/trip-request";

/**
 * The contract between the AI and the UI. Gemini must reply in this shape,
 * and Zod checks that it did. The descriptions are sent to the model as
 * guidance for each field.
 */

export const TRAVEL_MODES = ["none", "car", "train", "bus", "flight"] as const;

export const Travel = z.object({
  mode: z
    .enum(TRAVEL_MODES)
    .describe('How the group travels between cities that day; "none" if they stay in one city'),
  from: z.string().describe("City the day's journey starts from"),
  to: z.string().describe("City the day's journey ends in"),
  hours: z
    .number()
    .min(0)
    .max(24)
    .describe("Approximate door-to-door travel time in hours; 0 when mode is none"),
});

export const ItineraryDay = z.object({
  day: z.number().int().min(1).describe("Day number, starting at 1"),
  city: z.string().describe("Where the group spends this day"),
  theme: z.string().describe("A short title for the day, e.g. 'Pink City forts'"),
  morning: z.string().describe("Morning plan, one or two sentences"),
  afternoon: z.string().describe("Afternoon plan, one or two sentences"),
  evening: z.string().describe("Evening plan, one or two sentences"),
  travel: Travel,
  estCostINR: z
    .number()
    .int()
    .min(0)
    .describe("Rough estimate in INR for the whole group for this day; an estimate, not a price"),
});

export const Itinerary = z.object({
  tripTitle: z.string().describe("A short, friendly title for the trip"),
  summary: z.string().describe("Two or three sentences describing the trip"),
  days: z.array(ItineraryDay).min(1).max(MAX_DAYS),
  tips: z
    .array(z.string())
    .describe("Practical tips, including any assumptions made and that costs and times are estimates"),
});

export type Itinerary = z.infer<typeof Itinerary>;
export type ItineraryDay = z.infer<typeof ItineraryDay>;

/** True when the plan has exactly `days` days, numbered 1, 2, 3 and so on. */
export function hasExpectedDays(itinerary: Itinerary, days: number) {
  return (
    itinerary.days.length === days &&
    itinerary.days.every((d, i) => d.day === i + 1)
  );
}

/** Adds up the estimated cost of every day. An estimate, never a price. */
export function totalCost(itinerary: Itinerary) {
  return itinerary.days.reduce((sum, d) => sum + d.estCostINR, 0);
}

/** True when the estimated total fits inside the traveller's budget. */
export function isWithinBudget(total: number, budgetINR: number) {
  return total <= budgetINR;
}
