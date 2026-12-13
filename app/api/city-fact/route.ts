import { google } from "@ai-sdk/google";
import { generateText } from "ai";
import {
  MISSING_KEY_MESSAGE,
  describeGeminiError,
  hasGeminiKey,
} from "@/lib/gemini-errors";
import { GEMINI_MODEL } from "@/lib/model";
import { rateLimited } from "@/lib/rate-limit";

/** Well-known cities across India. The server picks one, so facts vary. */
const CITIES = [
  "Agra", "Ahmedabad", "Amritsar", "Bengaluru", "Bhubaneswar",
  "Chennai", "Delhi", "Guwahati", "Hampi", "Hyderabad",
  "Jaipur", "Kochi", "Kolkata", "Leh", "Madurai",
  "Mumbai", "Mysuru", "Puducherry", "Shillong", "Varanasi",
] as const;

/** The platform's hard limit for this route, in seconds. */
export const maxDuration = 30;

/**
 * POST /api/city-fact
 *
 * Asks Gemini for one short fact about a random Indian city: a quick,
 * on-theme way to check the connection from the home page. POST, so it only
 * runs when someone clicks the button (never on prefetch or at build time).
 */
export async function POST(request: Request) {
  if (!hasGeminiKey()) {
    return Response.json({ error: MISSING_KEY_MESSAGE }, { status: 503 });
  }

  const limited = rateLimited(request, "cityFact");
  if (limited) return limited;

  const city = CITIES[Math.floor(Math.random() * CITIES.length)];

  try {
    const { text } = await generateText({
      model: google(GEMINI_MODEL),
      system:
        "You are a friendly India travel guide. Share one interesting, well-documented fact about the city you're given, in one or two sentences, that a traveller would enjoy: history, food, architecture or culture. Avoid exact numbers, prices and dates unless they're widely known. If you're not sure of a fact, share a general description instead. No preamble.",
      prompt: `City: ${city}, India.`,
      maxOutputTokens: 150,
      abortSignal: AbortSignal.timeout(20_000),
    });
    return Response.json({ city, fact: text.trim(), model: GEMINI_MODEL });
  } catch (error) {
    return Response.json(
      { error: describeGeminiError(error) },
      { status: 502 },
    );
  }
}
