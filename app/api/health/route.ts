import { google } from "@ai-sdk/google";
import { generateText } from "ai";
import { connection } from "next/server";
import {
  MISSING_KEY_MESSAGE,
  describeGeminiError,
  hasGeminiKey,
} from "@/lib/gemini-errors";
import { GEMINI_MODEL } from "@/lib/model";
import { rateLimited } from "@/lib/rate-limit";

/** The platform's hard limit for this route, in seconds. */
export const maxDuration = 15;

/**
 * GET /api/health
 *
 * Confirms the Gemini API key works by making one tiny model call.
 * Server-only: the key is read here and never sent to the browser.
 */
export async function GET(request: Request) {
  // Run on every request, never at build time, so `npm run build`
  // passes without a key.
  await connection();

  if (!hasGeminiKey()) {
    return Response.json(
      { ok: false, model: GEMINI_MODEL, error: MISSING_KEY_MESSAGE },
      { status: 503 },
    );
  }

  const limited = rateLimited(request, "health", { ok: false, model: GEMINI_MODEL });
  if (limited) return limited;

  const started = Date.now();
  try {
    const { text } = await generateText({
      model: google(GEMINI_MODEL),
      prompt: "Reply with the single word: OK",
      maxOutputTokens: 5,
      abortSignal: AbortSignal.timeout(10_000),
    });
    return Response.json({
      ok: true,
      model: GEMINI_MODEL,
      reply: text.trim(),
      latencyMs: Date.now() - started,
    });
  } catch (error) {
    return Response.json(
      { ok: false, model: GEMINI_MODEL, error: describeGeminiError(error) },
      { status: 502 },
    );
  }
}
