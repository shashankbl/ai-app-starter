import { z } from "zod";
import { Travel } from "@/lib/itinerary";
import { MONTHS } from "@/lib/trip-request";

/**
 * The briefs the planning agents return: one typed object per agent.
 * Shared by the server (to check what the agents produce) and the browser
 * (to check the briefs before showing them). No network code here.
 */

// ── Season agent ───────────────────────────────────────────────────────────

/**
 * What the season agent's model writes. Deliberately loose (no minimum
 * lengths), so a stray empty string doesn't fail the whole plan: code tidies
 * it up and then checks the result against SeasonBrief.
 */
export const SeasonJudgement = z.object({
  places: z
    .array(
      z.object({
        place: z.string().describe("A city or area the trip is likely to visit"),
        rating: z
          .enum(["best", "good", "avoid"])
          .describe('How good the travel month is there; "avoid" if it is risky or miserable'),
        weather: z
          .string()
          .describe("One sentence on the weather that month, e.g. 'Warm days, cool nights, around 10–25 °C'"),
        watchOut: z
          .array(z.string())
          .describe("Up to 3 warnings, e.g. 'Dense morning fog can delay trains'"),
      }),
    )
    .describe("1 to 6 places, the main ones on this trip"),
  packing: z.array(z.string()).describe("1 to 6 short packing items that suit the weather"),
  summary: z.string().describe("One or two sentences about travelling there in this month"),
});

/** One place's daily forecast, copied by code straight from getWeather. */
export const PlaceForecast = z.object({
  place: z.string(),
  state: z.string(),
  days: z.array(
    z.object({
      date: z.iso.date(),
      maxTempC: z.number(),
      rainChancePercent: z.number().nullable(),
    }),
  ),
  note: z.string().nullable(), // e.g. "The forecast covers 2 of the trip's 4 days."
});

/** The season agent's brief, after code has tidied and checked it. */
export const SeasonBrief = z.object({
  month: z.enum(MONTHS),
  places: z
    .array(
      z.object({
        place: z.string().min(1).max(80),
        rating: z.enum(["best", "good", "avoid"]),
        weather: z.string().min(1).max(300),
        watchOut: z.array(z.string().min(1).max(200)).max(3),
      }),
    )
    .min(1)
    .max(6),
  packing: z.array(z.string().min(1).max(100)).min(1).max(6),
  summary: z.string().min(1).max(400),
  forecasts: z.array(PlaceForecast).max(6),
  /** Why there's no forecast, e.g. "The trip starts in 40 days…"; null when there is one. */
  forecastNote: z.string().nullable(),
});

export type SeasonJudgement = z.infer<typeof SeasonJudgement>;
export type PlaceForecast = z.infer<typeof PlaceForecast>;
export type SeasonBrief = z.infer<typeof SeasonBrief>;

// ── Logistics agent ────────────────────────────────────────────────────────

/** What the logistics agent's model writes. Loose on purpose: code checks and tidies it. */
export const LogisticsJudgement = z.object({
  route: z
    .array(
      z.object({
        day: z.number().int().describe("Day number, starting at 1"),
        city: z.string().describe("Where the group sleeps that night"),
        travel: Travel,
      }),
    )
    .describe("Exactly one entry per day of the trip, in order"),
  pacingNotes: z
    .array(z.string())
    .describe("1 to 4 notes on pace and rest, e.g. 'Slow first morning after the 6 h drive, for the senior traveller'"),
  localTransport: z
    .array(z.string())
    .describe("1 to 4 tips on getting around inside the cities"),
});

/** Where a leg's time came from. */
export const TIME_SOURCES = ["road route", "reference data", "estimate", "none"] as const;

/** The logistics agent's brief, after code has checked and tidied it. */
export const LogisticsBrief = z.object({
  route: z
    .array(
      z.object({
        day: z.number().int().min(1),
        city: z.string().min(1).max(80),
        travel: Travel,
        /** Road distance, filled in by code from getTravelTime; null if unknown. */
        distanceKm: z.number().nullable(),
        /** Filled in by code: "road route" (OSRM), "reference data", "estimate" or "none". */
        timeSource: z.enum(TIME_SOURCES),
      }),
    )
    .min(1),
  pacingNotes: z.array(z.string().min(1).max(200)).min(1).max(4),
  localTransport: z.array(z.string().min(1).max(200)).min(1).max(4),
});

export type LogisticsJudgement = z.infer<typeof LogisticsJudgement>;
export type LogisticsBrief = z.infer<typeof LogisticsBrief>;

// ── Budget agent ───────────────────────────────────────────────────────────

export const STAY_LEVELS = ["budget", "mid-range", "premium"] as const;
export const BUDGET_VERDICTS = ["comfortable", "tight", "not enough"] as const;

/** What the budget agent's model writes: judgement only. Code does all the arithmetic. */
export const BudgetJudgement = z.object({
  sharePercent: z
    .object({
      stay: z.number(),
      food: z.number(),
      transport: z.number(),
      activities: z.number(),
    })
    .describe("Whole-number percentages of the daily budget for each part, adding up to 100. Transport means local transport plus travel between cities."),
  stayLevel: z.enum(STAY_LEVELS).describe("The kind of stay this budget buys for this group, place and month"),
  verdict: z.enum(BUDGET_VERDICTS).describe("Whether the budget is comfortable, tight or not enough"),
  reason: z.string().describe("One sentence explaining the verdict"),
  savingTips: z.array(z.string()).describe("Up to 3 ways to save money; empty if the budget is comfortable"),
});

/** Rupees for each part of a day: always adds up to the daily budget. */
const Split = z.object({
  stay: z.number().int().min(0),
  food: z.number().int().min(0),
  transport: z.number().int().min(0),
  activities: z.number().int().min(0),
});

/** The budget agent's brief, after code has added the rupees and checked it. */
export const BudgetBrief = z.object({
  /** The whole group's budget for one day: budgetINR ÷ days, worked out by code. */
  perDayINR: z.number().int().positive(),
  sharePercent: Split,
  /** perDayINR split by the shares, worked out by code; adds up to perDayINR exactly. */
  perDaySplitINR: Split,
  stayLevel: z.enum(STAY_LEVELS),
  verdict: z.enum(BUDGET_VERDICTS),
  reason: z.string().min(1).max(300),
  savingTips: z.array(z.string().min(1).max(200)).max(3),
});

export type BudgetJudgement = z.infer<typeof BudgetJudgement>;
export type BudgetBrief = z.infer<typeof BudgetBrief>;
