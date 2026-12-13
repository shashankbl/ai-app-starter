import { z } from "zod";
import { budgetAgent } from "@/lib/agents/budget";
import type { CriticReview } from "@/lib/agents/briefs";
import { composeItinerary } from "@/lib/agents/compose";
import { codeChecks, reviewPlan } from "@/lib/agents/critic";
import { cultureAgent } from "@/lib/agents/culture";
import { logisticsAgent } from "@/lib/agents/logistics";
import { AGENT_LABELS, AgentError, failureSummary } from "@/lib/agents/run-agent";
import { seasonAgent } from "@/lib/agents/season";
import { forecastsForPlan } from "@/lib/day-forecasts";
import { startDeadline, withinTime } from "@/lib/deadline";
import { MISSING_KEY_MESSAGE, describeGeminiError, hasGeminiKey } from "@/lib/gemini-errors";
import { rateLimited } from "@/lib/rate-limit";
import { TripRequest } from "@/lib/trip-request";

/**
 * The platform's hard limit for this route, in seconds. It must be a plain
 * number here. Keep DEADLINE_MS below in step with it. (The Vercel plan
 * allows up to 300 s; 120 s leaves room for the agents, the composer, the
 * review and one revision without keeping travellers waiting too long.)
 */
export const maxDuration = 120;

/** Our own limit: 10 s under maxDuration, so we always answer first. */
const DEADLINE_MS = (120 - 10) * 1000;
/** The four specialists run at the same time and share this limit. */
const SPECIALISTS_MS = 30_000;
/** The review needs at least this much time left to start, and gets at most the second. */
const CRITIC_MIN_MS = 8_000;
const CRITIC_MAX_MS = 12_000;
/** The one revision only starts if this much time is left (the composer is the slowest step). */
const REVISION_MIN_MS = 20_000;
/** The forecasts are optional: they're skipped if less than this is left. */
const FORECAST_MIN_MS = 8_000;

/**
 * POST /api/itinerary
 *
 * Checks the trip, then four specialist agents (season, logistics, budget,
 * culture) work on it at the same time, each returning a brief. The composer
 * writes the day-by-day plan from the briefs, and code makes every day follow
 * the Logistics route. A critic reviews the plan; if it finds problems and
 * there's time, the composer revises it once (never more). Finally code adds
 * each day's weather forecast when the trip starts within 16 days.
 * Server-only: the API key is read here and never sent to the browser.
 *
 * Replies: 200 { itinerary, briefs, review, forecasts } · 400 { error, fieldErrors } · 429/502/503 { error }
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
    let itinerary = await composeItinerary(trip, briefs, {
      signal: deadline.signal(),
      timeoutMs: deadline.left(),
    });

    // 5. The critic reviews the plan. If it finds problems, the composer
    //    revises once (if there's time), then we stop: no second review. The
    //    review never fails the plan.
    const unavailable = (note: string): CriticReview => ({ checks: [], fixes: [], outcome: "unavailable", note });
    let review: CriticReview;
    if (deadline.left() < CRITIC_MIN_MS) {
      review = unavailable("The planning took most of the time, so there wasn't time to review it.");
    } else {
      try {
        const first = await reviewPlan(trip, itinerary, briefs, {
          signal: deadline.signal(),
          timeoutMs: Math.min(CRITIC_MAX_MS, deadline.left()),
        });
        if (!first.needsFix) {
          review = { checks: first.checks, fixes: [], outcome: "passed", note: null };
        } else if (deadline.left() < REVISION_MIN_MS) {
          review = {
            checks: first.checks,
            fixes: first.fixes,
            outcome: "notes only",
            note: "There wasn't time to revise the plan, so the reviewer's fixes are listed here instead.",
          };
        } else {
          try {
            itinerary = await composeItinerary(trip, briefs, {
              signal: deadline.signal(),
              timeoutMs: deadline.left(),
              revision: { plan: itinerary, fixes: first.fixes },
            });
            // Code's checks again, on the final plan; the critic's were on the first draft.
            const final = codeChecks(trip, itinerary, briefs);
            review = {
              checks: first.checks.map((c) => final.find((f) => f.id === c.id) ?? c),
              fixes: first.fixes,
              outcome: "revised",
              note: "The plan was revised once with these fixes. The reviewer's checks were on the first draft; code's checks are on the final plan.",
            };
          } catch (error) {
            console.warn(`[plan] revision failed: ${failureSummary(error)}`);
            review = {
              checks: first.checks,
              fixes: first.fixes,
              outcome: "notes only",
              note: "The revision didn't finish, so here's the first plan with the reviewer's fixes as notes.",
            };
          }
        }
      } catch (error) {
        console.warn(`[plan] review unavailable: ${failureSummary(error)}`);
        review = unavailable("The reviewer didn't answer in time.");
      }
    }

    // 6. The forecast for each day card. Never fails the plan: at worst each
    //    card just has no weather line.
    const skipped = () => ({
      days: itinerary.days.map(() => null),
      note: "The forecast was skipped because the plan took a while. Plan again for the weather.",
    });
    const forecasts =
      deadline.left() >= FORECAST_MIN_MS
        ? await withinTime(forecastsForPlan(trip, itinerary), deadline.left(), skipped)
        : skipped();

    return Response.json({ itinerary, briefs, review, forecasts });
  } catch (error) {
    // A safe one-line reason for the server log (see failureSummary), so a
    // failure like "The culture planner didn't answer" can be diagnosed.
    const agent = error instanceof AgentError ? error.agent : "plan";
    console.warn(`[plan] ${agent} failed: ${failureSummary(error)}`);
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
