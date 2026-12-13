/**
 * The plan checks: what the critic reviews in every plan. They turn the
 * "AI output quality" items in docs/critic-checklist.md into things you can
 * judge from a plan, and that file's "Plan quality" section lists them too:
 * keep the two in step. Shared (no network), so the browser can show them.
 */

export const PLAN_CHECKS = [
  { id: "days", label: "Exactly the days asked for, starting in the first city named", by: "code" },
  { id: "route", label: "Each day's city and travel match the Logistics route", by: "code" },
  { id: "budget", label: "The estimated total is within the budget", by: "code" },
  { id: "travel-fits", label: "Travel time leaves room for that day's activities", by: "critic" },
  { id: "season", label: "Activities suit the weather; places rated \"avoid\" are flagged", by: "critic" },
  { id: "group", label: "The pace suits the seniors, kids and mobility notes", by: "critic" },
  { id: "interests", label: "Every interest picked shows up in the days", by: "critic" },
  { id: "honest", label: "No prices or timetables stated as facts; uncertain things marked approximate", by: "critic" },
] as const;

export type PlanCheckId = (typeof PLAN_CHECKS)[number]["id"];

export const PLAN_CHECK_IDS = PLAN_CHECKS.map((c) => c.id) as [PlanCheckId, ...PlanCheckId[]];

/** The checks the critic agent judges (the others are worked out by code). */
export const CRITIC_CHECK_IDS = PLAN_CHECKS.filter((c) => c.by === "critic").map((c) => c.id) as [
  PlanCheckId,
  ...PlanCheckId[],
];
