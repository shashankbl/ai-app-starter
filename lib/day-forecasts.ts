import type { PlanForecasts } from "@/lib/forecast";
import type { Itinerary } from "@/lib/itinerary";
import { todayInIndia, type TripRequest } from "@/lib/trip-request";
import { addDays, daysBetween, FORECAST_DAYS, forecastWindow, getWeather } from "@/lib/weather";

/**
 * The forecast for each day card: code (not the model) asks getWeather for
 * each city in the plan, then picks each card's day by date. Server-only:
 * import this from app/api/** only.
 */

const SOURCE_NOTE = "Forecasts from Open-Meteo. They change, so check again before you go.";

/**
 * One forecast (or null) per day of the plan, plus a note for the traveller.
 * Never throws and never holds up the plan: with no start date or a trip
 * too far away it makes no calls at all, and a failed lookup just means no
 * weather line on that card.
 */
export async function forecastsForPlan(
  request: TripRequest,
  itinerary: Itinerary,
): Promise<PlanForecasts> {
  const withoutForecasts = (note: string | null): PlanForecasts => ({
    days: itinerary.days.map(() => null),
    note,
  });

  const { startDate } = request;
  if (!startDate) {
    return withoutForecasts(
      `Add a start date to see the forecast on each day (for trips within ${FORECAST_DAYS} days).`,
    );
  }

  const window = forecastWindow(request);
  if ("reason" in window) {
    const today = todayInIndia();
    return startDate > today
      ? withoutForecasts(
          `Your trip starts in ${daysBetween(today, startDate)} days. Forecasts only reach ${FORECAST_DAYS} days ahead, so check back closer to the date.`,
        )
      : withoutForecasts(null); // the trip is already over
  }

  // One lookup per city, all at the same time.
  const cities = [...new Set(itinerary.days.map((d) => d.city.trim()).filter(Boolean))];
  const results = new Map(
    await Promise.all(cities.map(async (city) => [city, await getWeather(city, undefined, request)] as const)),
  );

  const days = itinerary.days.map((d) => {
    const result = results.get(d.city.trim());
    if (!result?.available) return null;
    const date = addDays(startDate, d.day - 1);
    return result.days.find((day) => day.date === date) ?? null;
  });

  if (days.every((d) => d === null)) {
    const serviceDown = [...results.values()].some((r) => !r.available && r.reason.includes("unavailable"));
    return {
      days,
      note: serviceDown
        ? "Couldn't get the weather forecast right now. Your plan isn't affected."
        : "No forecast was found for the places in this plan.",
    };
  }

  const covered = daysBetween(window.from, window.to) + 1;
  return {
    days,
    note: window.note
      ? `${SOURCE_NOTE} They cover the ${covered === 1 ? "first day" : `first ${covered} days`}; the rest are more than ${FORECAST_DAYS} days away.`
      : SOURCE_NOTE,
  };
}
