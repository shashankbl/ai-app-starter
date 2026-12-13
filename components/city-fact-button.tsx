"use client";

import { useState } from "react";

type FactState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "done"; city: string; fact: string; model: string }
  | { status: "error"; message: string };

/**
 * "Tell me about an Indian city" button: one short fact about a random city.
 * It also checks the Gemini connection end to end. The browser only talks to
 * our own /api/city-fact route; the API key stays on the server.
 */
export function CityFactButton() {
  const [state, setState] = useState<FactState>({ status: "idle" });

  async function getFact() {
    setState({ status: "loading" });
    try {
      const res = await fetch("/api/city-fact", { method: "POST" });
      const data = await res.json();
      if (!res.ok || typeof data.fact !== "string" || typeof data.city !== "string") {
        setState({
          status: "error",
          message: data.error ?? "Something went wrong. Try again.",
        });
        return;
      }
      setState({ status: "done", city: data.city, fact: data.fact, model: data.model });
    } catch {
      setState({
        status: "error",
        message: "Couldn't reach the server. Is it running?",
      });
    }
  }

  return (
    <div className="mt-8 flex flex-col items-center gap-4">
      <button
        type="button"
        onClick={getFact}
        disabled={state.status === "loading"}
        className="rounded-full bg-amber-300 px-6 py-2.5 text-sm font-semibold text-slate-950 shadow-lg shadow-amber-500/20 transition hover:bg-amber-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200 disabled:cursor-wait disabled:opacity-70"
      >
        {state.status === "loading" ? "Thinking…" : "🏙️ Tell me about an Indian city"}
      </button>

      <div aria-live="polite" className="w-full">
        {state.status === "done" && (
          <figure className="rounded-xl border border-white/15 bg-slate-950/40 p-4 text-left backdrop-blur-sm">
            <p className="text-xs font-semibold uppercase tracking-widest text-amber-300">
              {state.city}
            </p>
            <blockquote className="mt-1 text-white/90">{state.fact}</blockquote>
            <figcaption className="mt-2 flex flex-wrap gap-x-3 text-xs">
              <span className="text-emerald-300">✓ Gemini is connected · {state.model}</span>
              <span className="text-white/50">AI-generated fact: worth double-checking.</span>
            </figcaption>
          </figure>
        )}
        {state.status === "error" && (
          <p className="rounded-xl border border-rose-300/30 bg-rose-950/50 p-4 text-left text-sm text-rose-100 backdrop-blur-sm">
            {state.message}
          </p>
        )}
      </div>
    </div>
  );
}
