import { google } from "@ai-sdk/google";
import { generateText } from "ai";
import {
  MISSING_KEY_MESSAGE,
  describeGeminiError,
  hasGeminiKey,
} from "@/lib/gemini-errors";
import { GEMINI_MODEL } from "@/lib/model";

/**
 * POST /api/safety-tip
 *
 * Asks Gemini for one short, general travel-safety tip for India: a useful
 * way to check the connection from the landing page. POST, so it only runs
 * when someone clicks the button (never on prefetch or at build time).
 */
export async function POST() {
  if (!hasGeminiKey()) {
    return Response.json({ error: MISSING_KEY_MESSAGE }, { status: 503 });
  }

  try {
    const { text } = await generateText({
      model: google(GEMINI_MODEL),
      system:
        "You are a calm, practical travel advisor. Reply with one short, general safety tip for travellers in India, such as staying hydrated, keeping copies of documents, or using registered taxis. Pick a different topic each time. Do not mention specific phone numbers, prices, places, dates or seasons. Two sentences at most. No preamble.",
      prompt: "Give me a travel safety tip.",
      maxOutputTokens: 120,
    });
    return Response.json({ tip: text.trim(), model: GEMINI_MODEL });
  } catch (error) {
    return Response.json(
      { error: describeGeminiError(error) },
      { status: 502 },
    );
  }
}
