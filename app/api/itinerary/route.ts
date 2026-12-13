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
import { Itinerary, hasExpectedDays } from "@/lib/itinerary";
import { GEMINI_MODEL } from "@/lib/model";
import {
  STRUCTURED_OUTPUT_RULES,
  TRAVEL_PLANNER_SYSTEM_PROMPT,
  buildTripPrompt,
} from "@/lib/prompts";
import { TripRequest } from "@/lib/trip-request";

/** Give Gemini time to write a multi-day plan before the platform cuts it off. */
export const maxDuration = 60;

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
 * Replies: 200 { itinerary, forecasts } · 400 { error, fieldErrors } · 502/503 { error }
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

  // 3. Ask Gemini for a plan in the Itinerary shape, then check it.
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
    });

    const itinerary = result.output;
    if (!hasExpectedDays(itinerary, parsed.data.days)) {
      return Response.json({ error: WRONG_SHAPE_MESSAGE }, { status: 502 });
    }

    // 4. The forecast for each day card. Never fails the plan: at worst each
    //    card just has no weather line.
    const forecasts = await forecastsForPlan(parsed.data, itinerary);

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
