import { DayCard } from "@/components/day-card";
import { HowPlanWasMade } from "@/components/how-plan-was-made";
import type { AgentBriefs, CriticReview } from "@/lib/agents/briefs";
import { TripSummary } from "@/components/trip-summary";
import { convertedText, describeRate, formatRateDate, type ShowIn } from "@/lib/currency";
import type { PlanForecasts } from "@/lib/forecast";
import { formatINR } from "@/lib/format";
import { isWithinBudget, totalCost, type Itinerary } from "@/lib/itinerary";
import type { TripRequest } from "@/lib/trip-request";

/**
 * The whole plan: title, summary, estimated total vs budget, one card per
 * day, tips, and (on phones) a way back up to the form.
 */
export function ItineraryView({
  itinerary,
  request,
  onEditTrip,
  showIn = null,
  forecasts = null,
  briefs = null,
  review = null,
}: {
  itinerary: Itinerary;
  request: TripRequest;
  /** Also show prices in this currency; null for rupees only. */
  showIn?: ShowIn;
  /** One forecast (or null) per day, plus a note; null if there are none to show. */
  forecasts?: PlanForecasts | null;
  /** What each specialist agent decided; null to leave the section out. */
  briefs?: AgentBriefs | null;
  /** The critic's review of the plan; null if there isn't one. */
  review?: CriticReview | null;
  /** Scrolls back to the form. Phones only: on wide screens it's alongside. */
  onEditTrip: () => void;
}) {
  const total = totalCost(itinerary);
  const within = isWithinBudget(total, request.budgetINR);
  /** " (≈ $130)" after a rupee amount, or nothing for rupees only. */
  const inOwnCurrency = (amountINR: number) =>
    showIn ? ` (${convertedText(amountINR, showIn)})` : "";

  return (
    <section aria-labelledby="trip-title" className="break-words">
      <TripSummary request={request} className="mt-0" />

      <h2 id="trip-title" tabIndex={-1} className="mt-6 text-3xl font-semibold tracking-tight focus:outline-none">
        {itinerary.tripTitle}
      </h2>
      <p className="mt-2 text-white/80">{itinerary.summary}</p>

      <div
        className={`mt-5 rounded-xl border p-4 text-sm ${
          within
            ? "border-emerald-300/30 bg-emerald-400/10"
            : "border-amber-300/40 bg-amber-400/10"
        }`}
      >
        <p className="font-medium text-white">
          Estimated total ≈ {formatINR(total)}
          {inOwnCurrency(total)}:{" "}
          <span className={within ? "text-emerald-200" : "text-amber-200"}>
            {within ? "within" : "over"} your {formatINR(request.budgetINR)}
            {inOwnCurrency(request.budgetINR)} budget
          </span>
        </p>
        <p className="mt-1 text-white/60">Estimates only. Actual prices vary.</p>
        {showIn && (
          <p className="mt-1 text-white/60">
            {describeRate(showIn.currency, showIn.rates)} at the European Central Bank reference
            rate of {formatRateDate(showIn.rates.date)}. Rates update once per working day;
            converted prices are estimates.
          </p>
        )}
      </div>

      {forecasts?.note && (
        <p className="mt-4 text-sm text-white/65">
          <span aria-hidden="true">🌤️ </span>
          {forecasts.note}
        </p>
      )}

      <ol className="mt-6 space-y-4">
        {itinerary.days.map((day, i) => (
          <li key={day.day}>
            <DayCard day={day} showIn={showIn} forecast={forecasts?.days[i] ?? null} />
          </li>
        ))}
      </ol>

      {itinerary.tips.length > 0 && (
        <div className="mt-8">
          <h3 className="text-sm font-medium uppercase tracking-widest text-white/60">Tips</h3>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-white/85">
            {itinerary.tips.map((tip, i) => (
              <li key={`${i}-${tip}`}>{tip}</li>
            ))}
          </ul>
        </div>
      )}

      {briefs && <HowPlanWasMade briefs={briefs} review={review} showIn={showIn} />}

      <button
        type="button"
        onClick={onEditTrip}
        className="mt-8 w-full rounded-full border border-white/30 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200 lg:hidden"
      >
        ↑ Edit trip
      </button>
    </section>
  );
}
