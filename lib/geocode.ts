import { cacheLife } from "next/cache";
import { z } from "zod";

/**
 * geocodeCity: an Indian city's coordinates and state, from Open-Meteo
 * Geocoding (free, no key). Used by the agents' tools (getWeather,
 * getTravelTime). Server-only: import this from app/api/** or lib/agents only.
 */

export type Place = {
  name: string;
  latitude: number;
  longitude: number;
  /** The state (Open-Meteo's "admin1"), e.g. "Rajasthan". */
  state: string;
};

const GeocodingReply = z.object({
  results: z
    .array(
      z.object({
        name: z.string(),
        latitude: z.number().min(-90).max(90),
        longitude: z.number().min(-180).max(180),
        admin1: z.string().optional(),
      }),
    )
    .optional(), // no "results" at all when nothing matches
});

/** "Aurangābād" and "aurangabad" compare equal. */
function plain(text: string) {
  return text.normalize("NFD").replace(/\p{Mark}/gu, "").trim().toLowerCase();
}

/**
 * Finds a city in India. Without a state, takes the best match (count=1).
 * With a state, asks for up to 10 matches and keeps the one in that state,
 * because names repeat: there are Aurangabads in Maharashtra, Bihar and more.
 *
 * Returns null when nothing matches. Old names and regions don't match:
 * "Bangalore" and "Rajasthan" find nothing; "Bengaluru" and "Jaipur" do.
 * Throws if the service can't be reached, so a failure is never cached as
 * "no such city". Answers are kept for a day.
 */
export async function geocodeCity(name: string, state?: string): Promise<Place | null> {
  "use cache";
  cacheLife("days");

  const query = name.trim().slice(0, 100);
  if (!query) return null;

  const url = new URL("https://geocoding-api.open-meteo.com/v1/search");
  url.searchParams.set("name", query);
  url.searchParams.set("count", state ? "10" : "1");
  url.searchParams.set("countryCode", "IN");
  url.searchParams.set("language", "en");
  url.searchParams.set("format", "json");

  const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
  if (!res.ok) throw new Error(`Geocoding replied with HTTP ${res.status}`);
  const results = GeocodingReply.parse(await res.json()).results ?? [];

  const match = state
    ? results.find((r) => r.admin1 && plain(r.admin1) === plain(state))
    : results[0];
  if (!match) return null;

  return {
    name: match.name,
    latitude: match.latitude,
    longitude: match.longitude,
    state: match.admin1 ?? "",
  };
}
