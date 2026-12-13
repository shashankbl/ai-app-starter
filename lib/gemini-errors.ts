/**
 * Friendly messages for Gemini problems, shared by the API routes.
 * Server-only: import this from app/api/** only.
 */

export const MISSING_KEY_MESSAGE =
  "GOOGLE_GENERATIVE_AI_API_KEY is not set. Add it to .env.local (laptop) or Vercel → Settings → Environment Variables, then restart or redeploy.";

export const WRONG_SHAPE_MESSAGE =
  "The planner's reply didn't come back in the expected shape. Please try again.";

export const TIMEOUT_MESSAGE = "Gemini took too long to answer. Please try again.";

/** True when the Gemini API key is configured on the server. */
export function hasGeminiKey() {
  return Boolean(process.env.GOOGLE_GENERATIVE_AI_API_KEY);
}

/**
 * Turns an error from a Gemini call into a message that's safe to show.
 * Uses only the HTTP status code, never the raw error, which may echo
 * request details.
 */
export function describeGeminiError(error: unknown) {
  // Our own time limits (AbortSignal.timeout) end a call with one of these.
  const name = typeof error === "object" && error !== null && "name" in error ? String(error.name) : "";
  if (name === "TimeoutError" || name === "AbortError") return TIMEOUT_MESSAGE;

  const status =
    typeof error === "object" && error !== null && "statusCode" in error
      ? Number((error as { statusCode?: number }).statusCode)
      : undefined;

  if (status === 400 || status === 401 || status === 403) {
    return "Gemini rejected the API key. Check it in Google AI Studio and paste it again.";
  }
  if (status === 404) {
    return "Gemini doesn't recognise the model in lib/model.ts. Check the model ID in Google AI Studio.";
  }
  if (status === 429) {
    return "Gemini rate limit or quota reached. Wait a minute and try again.";
  }
  return `Gemini call failed${status ? ` (HTTP ${status})` : ""}.`;
}
