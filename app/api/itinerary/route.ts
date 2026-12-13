import { google } from "@ai-sdk/google";
import {
  generateText,
  NoObjectGeneratedError,
  NoOutputGeneratedError,
  Output,
} from "ai";
import { z } from "zod";
import {
  MISSING_KEY_MESSAGE,
  WRONG_SHAPE_MESSAGE,
  describeGeminiError,
  hasGeminiKey,
} from "@/lib/gemini-errors";
import { forecastsForPlan } from "@/lib/day-forecasts";
import { rateLimited } from "@/lib/rate-limit";
import { startDeadline, withinTime } from "@/lib/deadline";
import { Itinerary, hasExpectedDays } from "@/lib/itinerary";
import { GEMINI_MODEL } from "@/lib/model";
import {
  STRUCTURED_OUTPUT_RULES,
  TRAVEL_PLANNER_SYSTEM_PROMPT,
  buildTripPrompt,
} from "@/lib/prompts";
import { TripRequest } from "@/lib/trip-request";

/**
 * The platform's hard limit for this route, in seconds. It must be a plain
 * number here. Keep DEADLINE_MS below in step with it.
 */
export const maxDuration = 60;

/** Our own limit: 10 s under maxDuration, so we always answer first. */
const DEADLINE_MS = (60 - 10) * 1000;
/** The forecasts are optional: they're skipped if less than this is left. */
const FORECAST_MIN_MS = 8_000;

/**
 * POST /api/itinerary
 *
 * Takes the trip form's details, asks Gemini for a day-by-day plan in the
 * Itinerary shape, checks the reply and returns it. Server-only: the API
 * key is read here and never sent to the browser.
 *
 * Then code (not the model) adds the weather forecast for each day, when
 * the trip starts within 16 days.
 *
 * Replies: 200 { itinerary, forecasts } · 400 { error, fieldErrors } · 429/502/503 { error }
 */
export async function POST(request: Request) {
  // 1. Never trust the browser: check the request with the same schema as the form.
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json(
      { error: "Send the trip details as JSON." },
      { status: 400 },
    );
  }

  const parsed = TripRequest.safeParse(body);
  if (!parsed.success) {
    const fieldErrors = z.flattenError(parsed.error).fieldErrors;
    const [field, messages] = Object.entries(fieldErrors)[0] ?? [];
    return Response.json(
      {
        error: field
          ? `Check "${field}": ${messages?.[0]}`
          : "Some trip details need fixing.",
        fieldErrors,
      },
      { status: 400 },
    );
  }

  // 2. The key must be set on the server.
  if (!hasGeminiKey()) {
    return Response.json({ error: MISSING_KEY_MESSAGE }, { status: 503 });
  }

  // Each plan is several Gemini calls: a few per visitor per 10 minutes.
  const limited = rateLimited(request, "plan");
  if (limited) return limited;

  // 3. Ask Gemini for a plan in the Itinerary shape, then check it. The
  //    plan may use the whole time budget: it matters more than the forecasts.
  const deadline = startDeadline(DEADLINE_MS);
  try {
    const result = await generateText({
      model: google(GEMINI_MODEL),
      system: `${TRAVEL_PLANNER_SYSTEM_PROMPT}\n\n${STRUCTURED_OUTPUT_RULES}`,
      prompt: buildTripPrompt(parsed.data),
      output: Output.object({
        name: "Itinerary",
        description: "A day-by-day India trip plan with estimated costs and tips.",
        schema: Itinerary,
      }),
      maxOutputTokens: 8000,
      abortSignal: deadline.signal(),
    });

    const itinerary = result.output;
    if (!hasExpectedDays(itinerary, parsed.data.days)) {
      return Response.json({ error: WRONG_SHAPE_MESSAGE }, { status: 502 });
    }

    // 4. The forecast for each day card. Never fails the plan: at worst each
    //    card just has no weather line.
    const skipped = () => ({
      days: itinerary.days.map(() => null),
      note: "The forecast was skipped because the plan took a while. Plan again for the weather.",
    });
    const forecasts =
      deadline.left() >= FORECAST_MIN_MS
        ? await withinTime(forecastsForPlan(parsed.data, itinerary), deadline.left(), skipped)
        : skipped();

    return Response.json({ itinerary, forecasts });
  } catch (error) {
    if (
      NoObjectGeneratedError.isInstance(error) ||
      NoOutputGeneratedError.isInstance(error)
    ) {
      return Response.json({ error: WRONG_SHAPE_MESSAGE }, { status: 502 });
    }
    return Response.json(
      { error: describeGeminiError(error) },
      { status: 502 },
    );
  }
}
