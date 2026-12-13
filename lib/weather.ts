import { tool } from "ai";
import { cacheLife } from "next/cache";
import { z } from "zod";
import { geocodeCity } from "@/lib/geocode";
import { todayInIndia, type TripRequest } from "@/lib/trip-request";

/**
 * getWeather: the daily forecast for a city over the trip's dates, from
 * Open-Meteo (free, no key). A tool the season agent can call.
 * Server-only: import this from lib/agents only.
 */

/**
 * Open-Meteo forecasts today plus the next 15 days, counting from today's
 * date in UTC. (Between midnight and 05:30 in India it's still yesterday in
 * UTC, and asking for the 16th Indian day returns an error.)
 */
export const FORECAST_DAYS = 16;

export type DailyWeather = {
  date: string; // "YYYY-MM-DD"
  maxTempC: number;
  rainChancePercent: number | null; // null when Open-Meteo has no figure for that day
};

export type WeatherResult =
  | { available: true; place: string; state: string; days: DailyWeather[]; note: string | null }
  | { available: false; place: string; reason: string };

/** "2026-12-20" plus 3 days → "2026-12-23". */
export function addDays(date: string, days: number) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Whole days from one date to another. */
export function daysBetween(from: string, to: string) {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

/**
 * Which of the trip's days can have a forecast. Pure, so it's easy to test:
 * either the dates to ask for, or why there's no forecast.
 */
export function forecastWindow(
  trip: Pick<TripRequest, "startDate" | "days">,
  today = todayInIndia(),
  lastForecastDay = addDays(new Date().toISOString().slice(0, 10), FORECAST_DAYS - 1),
): { from: string; to: string; note: string | null } | { reason: string } {
  if (!trip.startDate) {
    return { reason: "No start date was given, so there's no forecast. Use typical conditions for the month." };
  }
  const tripEnd = addDays(trip.startDate, trip.days - 1);

  if (tripEnd < today) {
    return { reason: "The trip dates have passed, so there's no forecast. Use typical conditions for the month." };
  }
  if (trip.startDate > lastForecastDay) {
    const away = daysBetween(today, trip.startDate);
    return {
      reason: `The trip starts in ${away} days and forecasts only reach ${FORECAST_DAYS} days ahead. Use typical conditions for the month.`,
    };
  }

  const from = trip.startDate < today ? today : trip.startDate;
  const to = tripEnd > lastForecastDay ? lastForecastDay : tripEnd;
  const covered = daysBetween(from, to) + 1;
  return {
    from,
    to,
    note: covered < trip.days ? `The forecast covers ${covered} of the trip's ${trip.days} days.` : null,
  };
}

const ForecastReply = z.object({
  daily: z.object({
    time: z.array(z.iso.date()),
    temperature_2m_max: z.array(z.number()),
    precipitation_probability_max: z.array(z.number().nullable()),
  }),
});

/** One call to Open-Meteo's forecast. Kept for an hour; failures are never kept. */
async function fetchForecast(latitude: number, longitude: number, from: string, to: string) {
  "use cache";
  cacheLife("hours");

  const url = new URL("https://api.open-meteo.com/v1/forecast");
  url.searchParams.set("latitude", latitude.toFixed(2));
  url.searchParams.set("longitude", longitude.toFixed(2));
  url.searchParams.set("daily", "temperature_2m_max,precipitation_probability_max");
  url.searchParams.set("timezone", "Asia/Kolkata");
  url.searchParams.set("start_date", from);
  url.searchParams.set("end_date", to);

  const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
  if (!res.ok) throw new Error(`Forecast replied with HTTP ${res.status}`);
  const { daily } = ForecastReply.parse(await res.json());
  return daily.time.map((date, i) => ({
    date,
    maxTempC: Math.round(daily.temperature_2m_max[i] ?? NaN),
    rainChancePercent: daily.precipitation_probability_max[i] ?? null,
  })).filter((d) => Number.isFinite(d.maxTempC));
}

/**
 * The forecast for one city over the trip's dates. Never throws: on any
 * problem it says why there's no forecast, so the agent can carry on with
 * typical conditions.
 */
export async function getWeather(
  city: string,
  state: string | undefined,
  trip: Pick<TripRequest, "startDate" | "days">,
): Promise<WeatherResult> {
  const window = forecastWindow(trip);
  if ("reason" in window) return { available: false, place: city, reason: window.reason };

  try {
    const place = await geocodeCity(city, state);
    if (!place) {
      return {
        available: false,
        place: city,
        reason: `Couldn't find "${city}"${state ? ` in ${state}` : ""}. Try the city's official name (for example Bengaluru, not Bangalore), or a city instead of a region.`,
      };
    }
    const days = await fetchForecast(place.latitude, place.longitude, window.from, window.to);
    return { available: true, place: place.name, state: place.state, days, note: window.note };
  } catch {
    return {
      available: false,
      place: city,
      reason: "The weather service is unavailable right now. Use typical conditions for the month.",
    };
  }
}

/**
 * getWeather as an AI SDK tool. The model only chooses the city: the trip's
 * dates come from the request, so it can't get them wrong. Every result is
 * also passed to `onResult`, so code (not the model) puts the numbers in the
 * season brief.
 */
export function weatherTool(
  trip: Pick<TripRequest, "startDate" | "days">,
  onResult: (result: WeatherResult) => void,
) {
  return tool({
    description:
      "Daily max temperature (°C) and chance of rain (%) for an Indian city over this trip's dates. Says why when there's no forecast (no start date, or more than 16 days away).",
    inputSchema: z.object({
      city: z.string().trim().min(1).max(100).describe("City name, e.g. Jaipur. Use official names (Bengaluru, Mumbai)."),
      state: z.string().trim().max(60).optional().describe("The Indian state, to tell apart cities with the same name"),
    }),
    execute: async ({ city, state }) => {
      const result = await getWeather(city, state, trip);
      onResult(result);
      return result;
    },
  });
}
