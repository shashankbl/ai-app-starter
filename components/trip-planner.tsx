"use client";

import { useEffect, useRef, useState } from "react";
import { ItineraryView } from "@/components/itinerary-view";
import { PlanPlaceholder } from "@/components/plan-placeholder";
import { TripForm } from "@/components/trip-form";
import { Itinerary } from "@/lib/itinerary";
import type { TripRequest } from "@/lib/trip-request";

type PlannerState =
  | { status: "idle" }
  | { status: "loading"; request: TripRequest }
  | { status: "done"; request: TripRequest; itinerary: Itinerary }
  | { status: "error"; request: TripRequest; message: string };

/**
 * The split-screen planner: the trip form on the left, the plan panel on the
 * right (stacked on phones). The browser only talks to our own
 * /api/itinerary route; the Gemini key stays on the server.
 */
export function TripPlanner() {
  const [state, setState] = useState<PlannerState>({ status: "idle" });
  const formRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLElement>(null);

  // When a plan arrives, focus its title. If the plan panel is out of view
  // (always the case on phones, where it sits below the form), scroll to it.
  useEffect(() => {
    if (state.status !== "done") return;
    document.getElementById("trip-title")?.focus({ preventScroll: true });
    const top = panelRef.current?.getBoundingClientRect().top ?? 0;
    if (top < 0 || top > window.innerHeight / 2) {
      panelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [state.status]);

  /** Phones only: jump back up to the form, which always keeps its answers. */
  function editTrip() {
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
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
    <div className="grid gap-8 text-left lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start">
      {/* Left: the form. On wide screens it stays in view while the plan scrolls. */}
      <div
        ref={formRef}
        className="scroll-mt-6 lg:sticky lg:top-6 lg:max-h-[calc(100dvh-3rem)] lg:overflow-y-auto lg:p-1"
      >
        <h2 className="mb-3 text-sm font-medium uppercase tracking-widest text-white/60">
          Your trip
        </h2>
        <TripForm onSubmit={plan} loading={state.status === "loading"} />
      </div>

      {/* Right: the plan panel. */}
      <section ref={panelRef} aria-labelledby="plan-heading" className="min-w-0 scroll-mt-6">
        <h2 id="plan-heading" className="mb-3 text-sm font-medium uppercase tracking-widest text-white/60">
          Your plan
        </h2>

        <div aria-live="polite">
          {state.status === "idle" && <PlanPlaceholder />}
          {state.status === "loading" && <PlanPlaceholder loading />}
          {state.status === "error" && (
            <div className="rounded-xl border border-rose-300/40 bg-rose-500/10 p-5 text-sm backdrop-blur-sm">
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

        {/* Outside the live region, so screen readers don't read every card aloud. */}
        {state.status === "done" && (
          <ItineraryView
            itinerary={state.itinerary}
            request={state.request}
            onEditTrip={editTrip}
          />
        )}
      </section>
    </div>
  );
}
