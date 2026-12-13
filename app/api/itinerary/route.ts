import { z } from "zod";
import { budgetAgent } from "@/lib/agents/budget";
import { composeItinerary } from "@/lib/agents/compose";
import { cultureAgent } from "@/lib/agents/culture";
import { logisticsAgent } from "@/lib/agents/logistics";
import { AGENT_LABELS, AgentError } from "@/lib/agents/run-agent";
import { seasonAgent } from "@/lib/agents/season";
import { forecastsForPlan } from "@/lib/day-forecasts";
import { startDeadline, withinTime } from "@/lib/deadline";
import { MISSING_KEY_MESSAGE, describeGeminiError, hasGeminiKey } from "@/lib/gemini-errors";
import { rateLimited } from "@/lib/rate-limit";
import { TripRequest } from "@/lib/trip-request";

/**
 * The platform's hard limit for this route, in seconds. It must be a plain
 * number here. Keep DEADLINE_MS below in step with it.
 */
export const maxDuration = 60;

/** Our own limit: 10 s under maxDuration, so we always answer first. */
const DEADLINE_MS = (60 - 10) * 1000;
/** The four specialists run at the same time and share this limit. */
const SPECIALISTS_MS = 22_000;
/** The forecasts are optional: they're skipped if less than this is left. */
const FORECAST_MIN_MS = 8_000;

/**
 * POST /api/itinerary
 *
 * Checks the trip, then four specialist agents (season, logistics, budget,
 * culture) work on it at the same time, each returning a brief. The composer
 * writes the day-by-day plan from the briefs, and code makes every day follow
 * the Logistics route. Finally code adds each day's weather forecast when the
 * trip starts within 16 days. Server-only: the API key is read here and
 * never sent to the browser.
 *
 * Replies: 200 { itinerary, briefs, forecasts } · 400 { error, fieldErrors } · 429/502/503 { error }
 */
export async function POST(request: Request) {
  // 1. Never trust the browser: check the request with the same schema as the form.
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Send the trip details as JSON." }, { status: 400 });
  }

  const parsed = TripRequest.safeParse(body);
  if (!parsed.success) {
    const fieldErrors = z.flattenError(parsed.error).fieldErrors;
    const [field, messages] = Object.entries(fieldErrors)[0] ?? [];
    return Response.json(
      {
        error: field ? `Check "${field}": ${messages?.[0]}` : "Some trip details need fixing.",
        fieldErrors,
      },
      { status: 400 },
    );
  }

  // 2. The key must be set on the server, and each visitor gets a few plans
  //    per 10 minutes (each plan is several Gemini calls).
  if (!hasGeminiKey()) {
    return Response.json({ error: MISSING_KEY_MESSAGE }, { status: 503 });
  }
  const limited = rateLimited(request, "plan");
  if (limited) return limited;

  const trip = parsed.data;
  const deadline = startDeadline(DEADLINE_MS);

  try {
    // 3. Four specialists at the same time. If one fails, the others are
    //    stopped, so we don't pay for answers we'd throw away.
    const stop = new AbortController();
    const signal = AbortSignal.any([stop.signal, deadline.signal(), AbortSignal.timeout(SPECIALISTS_MS)]);
    const stopOthersIfItFails = <T>(work: Promise<T>) =>
      work.catch((error: unknown) => {
        stop.abort();
        throw error;
      });
    const [season, logistics, budget, culture] = await Promise.all([
      stopOthersIfItFails(seasonAgent(trip, signal)),
      stopOthersIfItFails(logisticsAgent(trip, signal)),
      stopOthersIfItFails(budgetAgent(trip, signal)),
      stopOthersIfItFails(cultureAgent(trip, signal)),
    ]);
    const briefs = { season, logistics, budget, culture };

    // 4. The composer writes the plan from the briefs (with whatever time is
    //    left), and code makes each day follow the Logistics route.
    const itinerary = await composeItinerary(trip, briefs, {
      signal: deadline.signal(),
      timeoutMs: deadline.left(),
    });

    // 5. The forecast for each day card. Never fails the plan: at worst each
    //    card just has no weather line.
    const skipped = () => ({
      days: itinerary.days.map(() => null),
      note: "The forecast was skipped because the plan took a while. Plan again for the weather.",
    });
    const forecasts =
      deadline.left() >= FORECAST_MIN_MS
        ? await withinTime(forecastsForPlan(trip, itinerary), deadline.left(), skipped)
        : skipped();

    return Response.json({ itinerary, briefs, forecasts });
  } catch (error) {
    return Response.json({ error: describePlanError(error) }, { status: 502 });
  }
}

/**
 * A message the traveller can act on. A rate limit or key problem gets
 * Gemini's usual message; otherwise it names the agent that failed. Uses
 * only status codes and error names, never the raw error.
 */
function describePlanError(error: unknown) {
  if (!(error instanceof AgentError)) return describeGeminiError(error);
  const label = AGENT_LABELS[error.agent as keyof typeof AGENT_LABELS] ?? "planner";
  const status = error.statusCode;
  if (status && [400, 401, 403, 404, 429].includes(status)) return describeGeminiError({ statusCode: status });

  const causeName = (error.cause as { name?: string } | undefined)?.name;
  if (causeName === "TimeoutError" || causeName === "AbortError") {
    return `The ${label} took too long. Please try again.`;
  }
  return `The ${label} didn't answer. Please try again.`;
}
