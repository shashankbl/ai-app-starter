import { z } from "zod";
import { Itinerary } from "@/lib/itinerary";
import { TripRequest } from "@/lib/trip-request";

/**
 * The "Ask about your trip" chat's shapes and limits. Shared by the browser
 * (to trim and check what it sends) and the server (to check it again).
 * No secrets here.
 */

/** The most messages sent with each question: older ones are left out. */
export const MAX_CHAT_MESSAGES = 20;
/** The longest question a traveller can type. */
export const MAX_QUESTION_CHARS = 500;
/** The longest message of any kind (earlier answers can be longer than questions). */
export const MAX_MESSAGE_CHARS = 4000;
/** The plan is sent back with each question; a real one is far smaller than this. */
const MAX_ITINERARY_CHARS = 20000;

export const ChatMessage = z.object({
  role: z.enum(["user", "assistant"]),
  content: z
    .string()
    .trim()
    .min(1, { error: "Messages can't be empty." })
    .max(MAX_MESSAGE_CHARS, { error: "A message is too long." }),
});

export const ChatRequest = z.object({
  trip: TripRequest,
  itinerary: Itinerary.refine(
    (itinerary) => JSON.stringify(itinerary).length <= MAX_ITINERARY_CHARS,
    { error: "The plan is too long to ask about." },
  ),
  messages: z
    .array(ChatMessage)
    .min(1, { error: "Ask a question first." })
    .max(MAX_CHAT_MESSAGES, { error: "The conversation is too long." })
    .refine((messages) => messages.at(-1)?.role === "user", {
      error: "The last message must be your question.",
    })
    .refine((messages) => (messages.at(-1)?.content.length ?? 0) <= MAX_QUESTION_CHARS, {
      error: `Keep your question under ${MAX_QUESTION_CHARS} characters.`,
    }),
});

export type ChatMessage = z.infer<typeof ChatMessage>;
export type ChatRequest = z.infer<typeof ChatRequest>;

/** Suggested first questions, shown as buttons when the chat is empty. */
export const SUGGESTED_QUESTIONS = [
  "What should I pack?",
  "Which food shouldn't I miss?",
  "Is this pace OK for everyone in our group?",
] as const;
