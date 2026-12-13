"use client";

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import {
  MAX_CHAT_MESSAGES,
  MAX_MESSAGE_CHARS,
  MAX_QUESTION_CHARS,
  SUGGESTED_QUESTIONS,
  type ChatMessage,
} from "@/lib/chat";
import type { Itinerary } from "@/lib/itinerary";
import type { TripRequest } from "@/lib/trip-request";

type ChatStatus = "idle" | "waiting" | "streaming";

/** What went wrong, and what Try again needs to ask the same question again. */
type ChatError = { message: string; question: string; before: ChatMessage[] };

type TripChatProps = {
  /** The trip and its plan, or null while there's no plan yet. */
  trip: TripRequest | null;
  itinerary: Itinerary | null;
  /** True while a new plan is being written. */
  planning?: boolean;
};

/**
 * "Ask about your trip": follow-up questions about the current plan.
 * The browser talks only to our own /api/chat route, which streams the answer
 * back as plain text; we add each piece to the answer as it arrives.
 * Nothing is saved: a new plan (or a refresh) starts a fresh chat.
 */
export function TripChat({ trip, itinerary, planning = false }: TripChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [status, setStatus] = useState<ChatStatus>("idle");
  const [error, setError] = useState<ChatError | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const logRef = useRef<HTMLDivElement>(null);
  const followRef = useRef(true);

  const ready = trip !== null && itinerary !== null;
  const busy = status !== "idle";

  // Stop any answer still streaming when the chat goes away (e.g. a new plan).
  useEffect(() => () => abortRef.current?.abort(), []);

  // Keep the newest text in view, unless the traveller has scrolled up to read.
  useEffect(() => {
    const log = logRef.current;
    if (log && followRef.current) log.scrollTop = log.scrollHeight;
  }, [messages, status, error]);

  function onScroll() {
    const log = logRef.current;
    if (log) followRef.current = log.scrollHeight - log.scrollTop - log.clientHeight < 40;
  }

  async function ask(question: string, before: ChatMessage[] = messages) {
    const text = question.trim();
    if (!ready || busy || !text) return;

    const history: ChatMessage[] = [...before, { role: "user", content: text }];
    setMessages(history);
    setInput("");
    setError(null);
    setStatus("waiting");
    followRef.current = true;

    const controller = new AbortController();
    abortRef.current = controller;
    let answer = "";

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ trip, itinerary, messages: toSend(history) }),
        signal: controller.signal,
      });
      if (!res.ok || !res.body) {
        const data = await res.json().catch(() => ({}));
        setError({
          message: data.error ?? "Something went wrong. Please try again.",
          question: text,
          before,
        });
        return;
      }

      // Read the answer piece by piece as the server sends it.
      setStatus("streaming");
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        answer += decoder.decode(value, { stream: true });
        setMessages([...history, { role: "assistant", content: answer }]);
      }
    } catch {
      // Stop was pressed: keep whatever was written so far, no error.
      if (!controller.signal.aborted) {
        setError({
          message: answer
            ? "The answer was cut off."
            : "Couldn't reach the server. Check your connection and try again.",
          question: text,
          before,
        });
      }
    } finally {
      abortRef.current = null;
      setStatus("idle");
    }
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    ask(input);
  }

  // Enter sends; Shift+Enter starts a new line.
  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      ask(input);
    }
  }

  return (
    <div className="flex h-[32rem] max-h-[80dvh] flex-col rounded-xl border border-white/15 bg-slate-950/40 backdrop-blur-sm xl:h-[calc(100dvh-5.5rem)] xl:max-h-none">
      {/* The conversation. aria-live is off so screen readers don't read every
          streamed word; the status line below announces when an answer is ready. */}
      <div
        ref={logRef}
        onScroll={onScroll}
        role="log"
        aria-live="off"
        aria-label="Conversation about your trip"
        className="flex-1 space-y-3 overflow-y-auto p-4"
      >
        {!ready && (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <p aria-hidden="true" className="text-3xl">
              💬
            </p>
            <p className="mt-3 text-sm text-white/65">
              {planning
                ? "Your plan is on its way. Then you can ask about it here."
                : "Plan a trip first, then ask questions about it here."}
            </p>
          </div>
        )}

        {ready && messages.length === 0 && (
          <div className="text-sm text-white/75">
            <p>
              Ask anything about <span className="font-medium text-white">{itinerary.tripTitle}</span>:
              packing, food, pace, getting around.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {SUGGESTED_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => ask(q)}
                  className="rounded-full border border-white/25 px-3 py-1.5 text-left text-sm text-white/85 transition hover:border-amber-300/60 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((m, i) => (
          <ChatBubble key={i} message={m} />
        ))}

        {status === "waiting" && (
          <p className="w-fit rounded-xl bg-white/10 px-3 py-2 text-sm text-white/60 motion-safe:animate-pulse">
            Thinking…
          </p>
        )}

        {error && (
          <div className="rounded-xl border border-rose-300/40 bg-rose-500/10 p-3 text-sm">
            <p className="text-rose-200">{error.message}</p>
            <button
              type="button"
              onClick={() => ask(error.question, error.before)}
              disabled={busy}
              className="mt-2 rounded-full border border-white/30 px-3 py-1 text-sm font-medium text-white transition hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200"
            >
              Try again
            </button>
          </div>
        )}
      </div>

      <p role="status" className="sr-only">
        {status === "waiting" ? "The planner is answering…" : ""}
        {status === "idle" && messages.at(-1)?.role === "assistant" ? "Answer ready." : ""}
      </p>

      {/* Ask a question */}
      <form onSubmit={onSubmit} className="border-t border-white/10 p-3">
        <label htmlFor="chat-input" className="sr-only">
          Your question
        </label>
        <div className="flex items-end gap-2">
          <textarea
            id="chat-input"
            rows={2}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKeyDown}
            maxLength={MAX_QUESTION_CHARS}
            disabled={!ready}
            placeholder={ready ? "Ask about your trip…" : "Waiting for your plan"}
            className="max-h-32 min-h-11 flex-1 resize-none rounded-lg border border-white/20 bg-white/10 px-3 py-2 text-sm text-white placeholder:text-white/40 focus-visible:border-amber-300 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50"
          />
          {busy ? (
            <button
              type="button"
              onClick={() => abortRef.current?.abort()}
              className="rounded-full border border-white/30 px-4 py-2 text-sm font-medium text-white transition hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200"
            >
              Stop
            </button>
          ) : (
            <button
              type="submit"
              disabled={!ready || !input.trim()}
              className="rounded-full bg-amber-300 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-amber-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Send
            </button>
          )}
        </div>
        <p className="mt-1.5 flex justify-between gap-2 text-xs text-white/45">
          <span>AI answers: double-check prices and timetables.</span>
          {input.length > MAX_QUESTION_CHARS - 100 && (
            <span>
              {input.length}/{MAX_QUESTION_CHARS}
            </span>
          )}
        </p>
      </form>
    </div>
  );
}

function ChatBubble({ message }: { message: ChatMessage }) {
  const mine = message.role === "user";
  return (
    <div
      className={`max-w-[90%] whitespace-pre-wrap break-words rounded-xl px-3 py-2 text-sm ${
        mine ? "ml-auto bg-amber-300/15 text-amber-50" : "bg-white/10 text-white/90"
      }`}
    >
      <span className="sr-only">{mine ? "You: " : "Planner: "}</span>
      {message.content}
    </div>
  );
}

/**
 * The conversation as the server expects it: the last messages only,
 * starting with a question, and without questions that never got an answer
 * or answers stopped before they said anything (so questions and answers
 * take turns).
 */
function toSend(history: ChatMessage[]) {
  const said = history
    .filter((m) => m.content.trim() !== "")
    .map((m) => ({ ...m, content: m.content.slice(0, MAX_MESSAGE_CHARS) }));
  const turns = said.filter(
    (m, i) => !(m.role === "user" && said[i + 1]?.role === "user"),
  );
  const recent = turns.slice(-MAX_CHAT_MESSAGES);
  while (recent[0]?.role === "assistant") recent.shift();
  return recent;
}
