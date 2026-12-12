"use client";

import { useEffect, useRef, useState } from "react";
import { ItineraryView } from "@/components/itinerary-view";
import { TripForm } from "@/components/trip-form";
import { Itinerary } from "@/lib/itinerary";
import type { TripRequest } from "@/lib/trip-request";

type PlannerState =
  | { status: "idle" }
  | { status: "loading"; request: TripRequest }
  | { status: "done"; request: TripRequest; itinerary: Itinerary }
  | { status: "error"; request: TripRequest; message: string };

/**
 * Connects the trip form to /api/itinerary. The browser only talks to our
 * own API route; the Gemini key stays on the server.
 */
export function TripPlanner() {
  const [state, setState] = useState<PlannerState>({ status: "idle" });
  const formRef = useRef<HTMLDivElement>(null);

  // When a plan arrives, move focus (and the screen) to its title.
  useEffect(() => {
    if (state.status === "done") document.getElementById("trip-title")?.focus();
  }, [state.status]);

  /** Back to the form. It stayed mounted while hidden, so the answers are kept. */
  function planAnother() {
    setState({ status: "idle" });
    requestAnimationFrame(() =>
      formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }),
    );
  }

  async function plan(request: TripRequest) {
    setState({ status: "loading", request });
    try {
      const res = await fetch("/api/itinerary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(request),
      });
      const data = await res.json();
      const itinerary = Itinerary.safeParse(data.itinerary);
      if (!res.ok || !itinerary.success) {
        setState({
          status: "error",
          request,
          message: data.error ?? "Something went wrong. Please try again.",
        });
        return;
      }
      setState({ status: "done", request, itinerary: itinerary.data });
    } catch {
      setState({
        status: "error",
        request,
        message: "Couldn't reach the server. Check your connection and try again.",
      });
    }
  }

  return (
    <div className="mt-10 text-left">
      {/* Hidden, not removed, while a plan is shown, so "Plan another trip" keeps the answers. */}
      <div ref={formRef} hidden={state.status === "done"} className="scroll-mt-6">
        <TripForm onSubmit={plan} loading={state.status === "loading"} />
      </div>

      <div aria-live="polite">
        {state.status === "loading" && (
          <p className="mt-4 text-center text-sm text-white/70">
            Planning your trip… this can take up to a minute.
          </p>
        )}

        {state.status === "error" && (
          <div className="mt-4 rounded-xl border border-rose-300/40 bg-rose-500/10 p-4 text-sm">
            <p className="text-rose-200">{state.message}</p>
            <button
              type="button"
              onClick={() => plan(state.request)}
              className="mt-3 rounded-full border border-white/30 px-4 py-1.5 text-sm font-medium text-white transition hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200"
            >
              Try again
            </button>
          </div>
        )}
      </div>

      {state.status === "done" && (
        <ItineraryView
          itinerary={state.itinerary}
          request={state.request}
          onPlanAnother={planAnother}
        />
      )}
    </div>
  );
}
