import { z } from "zod";

/**
 * Forecasts shown on the day cards. Shared by the server (which fetches
 * them in lib/day-forecasts.ts) and the browser (which checks them before
 * showing them). No network code here.
 */

/** One day's forecast for one place, straight from Open-Meteo. */
export const DayForecast = z.object({
  date: z.iso.date(),
  maxTempC: z.number(),
  rainChancePercent: z.number().min(0).max(100).nullable(),
});

/** One forecast (or null) per day card, in order, plus a note for the traveller. */
export const PlanForecasts = z.object({
  days: z.array(DayForecast.nullable()),
  /** Where the forecasts come from, or why there aren't any. */
  note: z.string().nullable(),
});

export type DayForecast = z.infer<typeof DayForecast>;
export type PlanForecasts = z.infer<typeof PlanForecasts>;

/** ☀️ under 30% chance of rain, 🌦️ from 30%, 🌧️ from 60%; 🌡️ when there's no rain figure. */
export function weatherIcon(rainChancePercent: number | null) {
  if (rainChancePercent === null) return "🌡️";
  if (rainChancePercent < 30) return "☀️";
  return rainChancePercent < 60 ? "🌦️" : "🌧️";
}
