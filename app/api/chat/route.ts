import { google } from "@ai-sdk/google";
import {
  createTextStreamResponse,
  streamText,
  type TextStreamPart,
  type ToolSet,
} from "ai";
import { ChatRequest } from "@/lib/chat";
import { rateLimited } from "@/lib/rate-limit";
import {
  MISSING_KEY_MESSAGE,
  describeGeminiError,
  hasGeminiKey,
} from "@/lib/gemini-errors";
import { GEMINI_MODEL } from "@/lib/model";
import {
  CHAT_RULES,
  TRAVEL_PLANNER_SYSTEM_PROMPT,
  buildChatContext,
} from "@/lib/prompts";

/** Give Gemini time to finish an answer before the platform cuts it off. */
export const maxDuration = 60;

const NO_ANSWER_MESSAGE =
  "The planner didn't answer that. Try asking in a different way.";

/**
 * POST /api/chat
 *
 * Answers a follow-up question about the traveller's trip. The browser sends
 * the trip, its plan and the conversation so far; nothing is stored here.
 * The answer is streamed back as plain text, piece by piece, as Gemini
 * writes it. Server-only: the API key is read here and never sent to the
 * browser.
 *
 * Replies: 200 text/plain stream · 400 { error } · 429/502/503 { error }
 */
export async function POST(request: Request) {
  // 1. Never trust the browser: check everything it sent.
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json(
      { error: "Send your question as JSON." },
      { status: 400 },
    );
  }

  const parsed = ChatRequest.safeParse(body);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return Response.json(
      { error: issue?.message ?? "Your question couldn't be sent." },
      { status: 400 },
    );
  }

  // 2. The key must be set on the server.
  if (!hasGeminiKey()) {
    return Response.json({ error: MISSING_KEY_MESSAGE }, { status: 503 });
  }

  const limited = rateLimited(request, "chat");
  if (limited) return limited;

  // 3. Ask Gemini. If the traveller presses Stop, request.signal aborts and
  //    Gemini stops writing too.
  const { trip, itinerary, messages } = parsed.data;
  const result = streamText({
    model: google(GEMINI_MODEL),
    system: `${TRAVEL_PLANNER_SYSTEM_PROMPT}\n\n${CHAT_RULES}\n\n${buildChatContext(trip, itinerary)}`,
    messages,
    maxOutputTokens: 800,
    // Stop if the traveller presses Stop, or before the platform's limit.
    abortSignal: AbortSignal.any([request.signal, AbortSignal.timeout(50_000)]),
    // We handle errors below. Without this, the SDK prints the raw error to
    // the server log, and raw errors can echo request details.
    onError: () => {},
  });
  const parts = result.stream.getReader();

  // 4. Wait for the first piece of the answer. Most problems (a rejected key,
  //    a rate limit) show up before any text, so they still get a clear JSON
  //    error instead of a broken stream.
  let first: string | null;
  try {
    first = await nextText(parts);
  } catch (error) {
    return Response.json(
      { error: describeGeminiError(error) },
      { status: 502 },
    );
  }
  if (first === null) {
    return Response.json({ error: NO_ANSWER_MESSAGE }, { status: 502 });
  }

  // 5. Stream the rest. If Gemini fails partway, end the stream with an
  //    error so the browser knows the answer was cut off. The error itself
  //    is never sent or logged: it could echo request details.
  const text = new ReadableStream<string>({
    start(controller) {
      controller.enqueue(first);
    },
    async pull(controller) {
      try {
        const piece = await nextText(parts);
        if (piece === null) controller.close();
        else controller.enqueue(piece);
      } catch {
        controller.error(new Error("The answer was cut off."));
      }
    },
    cancel() {
      return parts.cancel();
    },
  });

  return createTextStreamResponse({
    stream: text,
    headers: { "Cache-Control": "no-store" },
  });
}

/**
 * Reads Gemini's stream until the next piece of answer text. Returns null
 * when the answer is finished (or stopped), and throws if Gemini reports an
 * error. Other parts of the stream (start, finish, usage) are skipped.
 */
async function nextText(
  parts: ReadableStreamDefaultReader<TextStreamPart<ToolSet>>,
): Promise<string | null> {
  while (true) {
    const { done, value } = await parts.read();
    if (done || value.type === "abort") return null;
    if (value.type === "error") throw value.error;
    if (value.type === "text-delta" && value.text) return value.text;
  }
}
