import { tool } from "ai";
import { cacheLife } from "next/cache";
import { z } from "zod";
import travelTimesData from "@/data/india-travel-times.json";
import { geocodeCity } from "@/lib/geocode";

/**
 * getTravelTime: how long a leg between two Indian cities takes. Road legs
 * use OSRM (free, no key); train and flight legs use the reviewed reference
 * data. A tool the logistics agent can call.
 * Server-only: import this from lib/agents only.
 */

// ── Reference data: data/india-travel-times.json ───────────────────────────

export const TRAVEL_TIME_MODES = ["car", "bus", "train", "flight"] as const;
export type TravelTimeMode = (typeof TRAVEL_TIME_MODES)[number];

/** The shape of data/india-travel-times.json. Every route must name one of the sources. */
export const TravelTimesFile = z
  .object({
    about: z.string(),
    sources: z.array(
      z.object({
        id: z.string().min(1),
        name: z.string().min(1),
        url: z.url(),
      }),
    ),
    routes: z.array(
      z.object({
        from: z.string().min(1),
        to: z.string().min(1),
        mode: z.enum(TRAVEL_TIME_MODES),
        hours: z.number().positive().max(48),
        source: z.string().min(1), // one of the source ids
      }),
    ),
  })
  .refine(
    (file) => file.routes.every((r) => file.sources.some((s) => s.id === r.source)),
    { error: "Every route in data/india-travel-times.json must name a source from its sources list" },
  );

/**
 * Checked as soon as this module loads, so a typo in the file stops the app
 * (and, once an API route imports the agents, `npm run build`) instead of
 * quietly giving wrong times.
 */
const TRAVEL_TIMES = TravelTimesFile.parse(travelTimesData);

/** "Aurangābād", " aurangabad " and "AURANGABAD" compare equal. */
function plain(text: string) {
  return text.normalize("NFD").replace(/\p{Mark}/gu, "").trim().toLowerCase();
}

/** A reviewed typical time for this leg, in either direction, or null. */
export function lookUpTravelTime(from: string, to: string, mode: TravelTimeMode) {
  const [a, b] = [plain(from), plain(to)];
  const route = TRAVEL_TIMES.routes.find(
    (r) =>
      r.mode === mode &&
      ((plain(r.from) === a && plain(r.to) === b) || (plain(r.from) === b && plain(r.to) === a)),
  );
  if (!route) return null;
  const source = TRAVEL_TIMES.sources.find((s) => s.id === route.source);
  return { hours: route.hours, sourceName: source?.name ?? route.source };
}

// ── Road routes: OSRM ──────────────────────────────────────────────────────

/** If OSRM has to move a city more than this to reach a road, there's no real road route. */
const MAX_SNAP_METRES = 5000;

const OsrmReply = z.object({
  code: z.string(),
  routes: z.array(z.object({ distance: z.number(), duration: z.number() })).optional(),
  waypoints: z.array(z.object({ distance: z.number() })).optional(),
});

/**
 * One call to the OSRM demo server: driving distance and no-traffic time,
 * or null when there's no real road route. Coordinates go longitude first.
 * Kept for a day (the demo server is for light use); failures are never kept.
 */
async function fetchRoadRoute(fromLat: number, fromLon: number, toLat: number, toLon: number) {
  "use cache";
  cacheLife("days");

  const points = `${fromLon.toFixed(4)},${fromLat.toFixed(4)};${toLon.toFixed(4)},${toLat.toFixed(4)}`;
  const res = await fetch(`https://router.project-osrm.org/route/v1/driving/${points}?overview=false`, {
    signal: AbortSignal.timeout(8000),
    headers: { "User-Agent": "india-trip-planner (workshop app)" },
  });
  const reply = OsrmReply.safeParse(await res.json().catch(() => null));
  if (!reply.success) throw new Error(`OSRM replied with HTTP ${res.status}`);

  const { code, routes, waypoints } = reply.data;
  if (code === "NoRoute" || code === "NoSegment") return null;
  if (code !== "Ok" || !routes?.[0]) throw new Error(`OSRM replied ${code}`);
  // We saw OSRM "drive" to Port Blair (an island) by moving it 500 km onto the mainland.
  if (waypoints?.some((w) => w.distance > MAX_SNAP_METRES)) return null;

  return {
    distanceKm: Math.round(routes[0].distance / 1000),
    hours: Math.round(routes[0].duration / 360) / 10, // one decimal
  };
}

// ── getTravelTime ──────────────────────────────────────────────────────────

export type TravelTimeResult =
  | {
      found: true;
      from: string;
      to: string;
      mode: TravelTimeMode;
      hours: number;
      distanceKm: number | null;
      source: "road route" | "reference data";
      note: string;
    }
  | { found: false; from: string; to: string; mode: TravelTimeMode; reason: string };

/**
 * How long a leg takes. Car and bus: OSRM's no-traffic driving time (a
 * minimum, not a promise), falling back to reference data if OSRM fails.
 * Train and flight: reference data only. Never throws: when there's no
 * answer it says why, so the agent can estimate and say so.
 */
export async function getTravelTime(
  from: string,
  to: string,
  mode: TravelTimeMode,
  fromState?: string,
  toState?: string,
): Promise<TravelTimeResult> {
  const leg = { from, to, mode };
  const fromReference = (): TravelTimeResult | null => {
    const ref = lookUpTravelTime(from, to, mode);
    return ref
      ? { found: true, ...leg, hours: ref.hours, distanceKm: null, source: "reference data", note: `Typical time, from ${ref.sourceName}.` }
      : null;
  };

  if (plain(from) === plain(to)) {
    return { found: false, ...leg, reason: "Both ends are the same city, so there's no journey." };
  }

  if (mode === "train" || mode === "flight") {
    return (
      fromReference() ?? {
        found: false,
        ...leg,
        reason: `There's no reviewed ${mode} time for this leg yet. Estimate it and say it's approximate.`,
      }
    );
  }

  try {
    const [a, b] = await Promise.all([geocodeCity(from, fromState), geocodeCity(to, toState)]);
    const missing = !a ? from : !b ? to : null;
    if (missing || !a || !b) {
      return {
        found: false,
        ...leg,
        reason: `Couldn't find "${missing}". Try the city's official name (for example Bengaluru, not Bangalore).`,
      };
    }
    const road = await fetchRoadRoute(a.latitude, a.longitude, b.latitude, b.longitude);
    if (!road) {
      return (
        fromReference() ?? {
          found: false,
          ...leg,
          reason: `There's no road route between ${a.name} and ${b.name} (for example an island). Choose a train, flight or ferry and say the time is approximate.`,
        }
      );
    }
    return {
      found: true,
      ...leg,
      hours: road.hours,
      distanceKm: road.distanceKm,
      source: "road route",
      note:
        mode === "bus"
          ? "No-traffic driving time: buses are usually slower. Add time for traffic and stops."
          : "No-traffic driving time. Add time for traffic and stops.",
    };
  } catch {
    return (
      fromReference() ?? {
        found: false,
        ...leg,
        reason: "The road-route service is unavailable right now. Estimate the time and say it's approximate.",
      }
    );
  }
}

/**
 * getTravelTime as an AI SDK tool. Every result is also passed to
 * `onResult`, so code (not the model) can copy distances and minimum times
 * into the logistics brief.
 */
export function travelTimeTool(onResult: (result: TravelTimeResult) => void) {
  return tool({
    description:
      "Distance and travel time for one leg between two Indian cities. Car and bus: a no-traffic driving time from road routes (add time for traffic and stops). Train and flight: a reviewed typical time if there is one. Says why when there's no answer.",
    inputSchema: z.object({
      from: z.string().trim().min(1).max(100).describe("Starting city, official name (e.g. Bengaluru)"),
      to: z.string().trim().min(1).max(100).describe("Destination city, official name"),
      mode: z.enum(TRAVEL_TIME_MODES),
      fromState: z.string().trim().max(60).optional().describe("State of the starting city, if names could repeat"),
      toState: z.string().trim().max(60).optional().describe("State of the destination city, if names could repeat"),
    }),
    execute: async ({ from, to, mode, fromState, toState }) => {
      const result = await getTravelTime(from, to, mode, fromState, toState);
      onResult(result);
      return result;
    },
  });
}
