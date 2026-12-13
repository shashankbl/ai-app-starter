"use client";

import { useEffect, useRef, useState } from "react";
import { ItineraryView } from "@/components/itinerary-view";
import { PlanPlaceholder } from "@/components/plan-placeholder";
import { TripChat } from "@/components/trip-chat";
import { TripForm } from "@/components/trip-form";
import { ExchangeRates, type DisplayCurrency, type ShowIn } from "@/lib/currency";
import { AgentBriefs, CriticReview } from "@/lib/agents/briefs";
import { PlanForecasts } from "@/lib/forecast";
import { Itinerary } from "@/lib/itinerary";
import type { TripRequest } from "@/lib/trip-request";

type PlannerState =
  | { status: "idle" }
  | { status: "loading"; request: TripRequest }
  | {
      status: "done";
      request: TripRequest;
      itinerary: Itinerary;
      forecasts: PlanForecasts | null;
      briefs: AgentBriefs | null;
      review: CriticReview | null;
    }
  | { status: "error"; request: TripRequest; message: string };

type RatesState =
  | { status: "idle" | "loading" }
  | { status: "ready"; rates: ExchangeRates }
  | { status: "error"; message: string };

const RATES_FAILED_MESSAGE =
  "Couldn't get today's exchange rates, so prices are shown in rupees only.";

/**
 * The planner: the trip form, the plan panel and the trip chat side by side
 * on wide screens (form | plan | chat), with the chat under the plan on
 * laptops and everything stacked on phones. The browser only talks to our
 * own /api routes; the Gemini key stays on the server.
 */
export function TripPlanner() {
  const [state, setState] = useState<PlannerState>({ status: "idle" });
  // Changes with every new plan, so the chat starts fresh for it.
  const [planNumber, setPlanNumber] = useState(0);
  // "Show prices in": a display setting, so changing it never re-plans.
  const [currency, setCurrency] = useState<DisplayCurrency>("INR");
  const [rates, setRates] = useState<RatesState>({ status: "idle" });

  const showIn: ShowIn =
    currency !== "INR" && rates.status === "ready" ? { currency, rates: rates.rates } : null;
  const ratesNote =
    currency === "INR"
      ? undefined
      : rates.status === "loading"
        ? { text: "Getting today's exchange rates…", problem: false }
        : rates.status === "error"
          ? { text: rates.message, problem: true }
          : undefined;

  /**
   * Switches the currency. The rates for all currencies arrive in one go the
   * first time, from our own /api/exchange-rates route, and are kept for the
   * visit. If that failed, choosing again tries again.
   */
  async function chooseCurrency(next: DisplayCurrency) {
    setCurrency(next);
    if (next === "INR" || rates.status === "ready" || rates.status === "loading") return;

    setRates({ status: "loading" });
    try {
      const res = await fetch("/api/exchange-rates");
      const data = await res.json();
      const parsed = ExchangeRates.safeParse(data);
      setRates(
        res.ok && parsed.success
          ? { status: "ready", rates: parsed.data }
          : { status: "error", message: data.error ?? RATES_FAILED_MESSAGE },
      );
    } catch {
      setRates({ status: "error", message: RATES_FAILED_MESSAGE });
    }
  }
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
    setPlanNumber((n) => n + 1);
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
      // The forecasts and briefs are extra: if they don't check out, show the
      // plan without them.
      const forecasts = PlanForecasts.safeParse(data.forecasts);
      const briefs = AgentBriefs.safeParse(data.briefs);
      const review = CriticReview.safeParse(data.review);
      setState({
        status: "done",
        request,
        itinerary: itinerary.data,
        forecasts:
          forecasts.success && forecasts.data.days.length === itinerary.data.days.length
            ? forecasts.data
            : null,
        briefs: briefs.success ? briefs.data : null,
        review: review.success ? review.data : null,
      });
    } catch {
      setState({
        status: "error",
        request,
        message: "Couldn't reach the server. Check your connection and try again.",
      });
    }
  }

  return (
    <div className="grid gap-8 text-left lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start xl:grid-cols-[minmax(0,4fr)_minmax(0,5fr)_minmax(0,4fr)] xl:gap-6">
      {/* Left: the form. On wide screens it stays in view while the plan scrolls. */}
      <div
        ref={formRef}
        className="scroll-mt-6 lg:sticky lg:top-6 lg:row-span-2 lg:max-h-[calc(100dvh-3rem)] lg:overflow-y-auto lg:p-1 xl:row-span-1"
      >
        <h2 className="mb-3 text-sm font-medium uppercase tracking-widest text-white/60">
          Your trip
        </h2>
        <TripForm
          onSubmit={plan}
          loading={state.status === "loading"}
          currency={currency}
          onCurrencyChange={chooseCurrency}
          showIn={showIn}
          ratesNote={ratesNote}
        />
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
            showIn={showIn}
            forecasts={state.forecasts}
            briefs={state.briefs}
            review={state.review}
          />
        )}
      </section>

      {/* Right (wide screens) or under the plan: questions about this plan. */}
      <section
        aria-labelledby="chat-heading"
        className="min-w-0 lg:col-start-2 xl:sticky xl:top-6 xl:col-start-3 xl:row-start-1"
      >
        <h2 id="chat-heading" className="mb-3 text-sm font-medium uppercase tracking-widest text-white/60">
          Ask about your trip
        </h2>
        <TripChat
          key={planNumber}
          trip={state.status === "done" ? state.request : null}
          itinerary={state.status === "done" ? state.itinerary : null}
          planning={state.status === "loading"}
        />
      </section>
    </div>
  );
}
