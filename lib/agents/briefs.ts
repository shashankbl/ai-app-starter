import { z } from "zod";
import { CRITIC_CHECK_IDS, PLAN_CHECK_IDS } from "@/lib/agents/plan-checks";
import { Travel } from "@/lib/itinerary";
import { INTERESTS, MONTHS } from "@/lib/trip-request";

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
  packing: z.array(z.string().min(1).max(100)).max(6),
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
  // Nice to have: a short or empty list never fails the plan.
  pacingNotes: z.array(z.string().min(1).max(200)).max(4),
  localTransport: z.array(z.string().min(1).max(200)).max(4),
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

// ── Culture agent ──────────────────────────────────────────────────────────

/** Shown next to every festival: their dates move from year to year. */
export const FESTIVAL_DATES_CAVEAT = "Dates vary each year; check before you go.";

/**
 * What the culture agent's model writes. Loose on purpose: code matches each
 * interest tag to the form's interests (forgiving case and "and" for "&")
 * and drops an experience whose tag matches none, rather than failing the plan.
 */
export const CultureJudgement = z.object({
  experiences: z
    .array(
      z.object({
        interest: z.string().describe(`Exactly one of: ${INTERESTS.join(", ")}`),
        city: z.string().describe("The city where it happens"),
        title: z.string().describe("A short name, e.g. 'Sunset at Lake Pichola'"),
        why: z.string().describe("One sentence on why it suits this trip and group"),
      }),
    )
    .describe("3 to 10 experiences that together cover every interest the traveller picked"),
  festivals: z
    .array(
      z.object({
        name: z.string(),
        where: z.string(),
        when: z.string().describe("Roughly when it usually falls, e.g. 'usually mid-November'"),
        note: z.string().describe("One sentence on what it means for the trip (crowds, closures, a chance to join in)"),
      }),
    )
    .describe("0 to 3 festivals or events that usually fall in the travel month in this region; empty if none worth planning around"),
  etiquette: z.array(z.string()).describe("2 to 5 respectful, practical etiquette tips"),
  foods: z
    .array(z.object({ dish: z.string(), city: z.string() }))
    .describe("2 to 6 local dishes worth trying, with the city"),
});

/** The culture agent's brief, after code has tidied and checked it. */
export const CultureBrief = z.object({
  experiences: z
    .array(
      z.object({
        interest: z.enum(INTERESTS),
        city: z.string().min(1).max(80),
        title: z.string().min(1).max(120),
        why: z.string().min(1).max(300),
      }),
    )
    .min(1) // the prompt asks for 3–10; one is enough to build on
    .max(10),
  festivals: z
    .array(
      z.object({
        name: z.string().min(1).max(100),
        where: z.string().min(1).max(100),
        when: z.string().min(1).max(100),
        note: z.string().max(300),
      }),
    )
    .max(3),
  // The prompt asks for 2–5 and 2–6; fewer never fails the plan.
  etiquette: z.array(z.string().min(1).max(200)).max(5),
  foods: z.array(z.object({ dish: z.string().min(1).max(80), city: z.string().min(1).max(80) })).max(6),
  /** Interests the traveller picked that no experience covers: filled in by code for the composer. */
  missingInterests: z.array(z.enum(INTERESTS)),
});

export type CultureJudgement = z.infer<typeof CultureJudgement>;
export type CultureBrief = z.infer<typeof CultureBrief>;

// ── All four briefs ────────────────────────────────────────────────────────

/** What the four specialists hand the composer, and what "How this plan was made" shows. */
export const AgentBriefs = z.object({
  season: SeasonBrief,
  logistics: LogisticsBrief,
  budget: BudgetBrief,
  culture: CultureBrief,
});

export type AgentBriefs = z.infer<typeof AgentBriefs>;

// ── Critic agent ───────────────────────────────────────────────────────────

/** What the critic's model writes: a result for each check it judges, and fixes. */
export const CriticJudgement = z.object({
  checks: z
    .array(
      z.object({
        // Any text: entries for checks the critic wasn't asked about are
        // ignored by code rather than failing the whole review.
        id: z.string().describe(`One of: ${CRITIC_CHECK_IDS.join(", ")}`),
        result: z.enum(["pass", "fail"]),
        note: z.string().describe("One short sentence: what's good, or what's wrong and on which day"),
      }),
    )
    .describe("One entry for each check you were asked to judge"),
  fixes: z
    .array(z.string())
    .describe("Up to 5 concrete fixes for the failed checks, each naming the day, e.g. 'Day 3: the 7 h drive leaves no time for Amber Fort; move it to day 4 morning'"),
});

export const REVIEW_OUTCOMES = ["passed", "revised", "notes only", "unavailable"] as const;

/** The review shown in "How this plan was made", after code has merged in its own checks. */
export const CriticReview = z.object({
  checks: z.array(
    z.object({
      id: z.enum(PLAN_CHECK_IDS),
      result: z.enum(["pass", "fail"]),
      note: z.string().max(300),
      by: z.enum(["code", "critic"]),
    }),
  ),
  fixes: z.array(z.string().min(1).max(300)).max(5),
  /**
   * passed: every check passed. revised: the composer rewrote the plan once
   * with the fixes. notes only: there were fixes but no time (or the rewrite
   * failed), so they're shown as notes. unavailable: the review didn't run.
   */
  outcome: z.enum(REVIEW_OUTCOMES),
  /** Anything else the traveller should know about the review, e.g. why it was skipped. */
  note: z.string().max(300).nullable(),
});

export type CriticJudgement = z.infer<typeof CriticJudgement>;
export type CriticReview = z.infer<typeof CriticReview>;
