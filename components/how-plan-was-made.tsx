import type { ReactNode } from "react";
import { FESTIVAL_DATES_CAVEAT, type AgentBriefs, type LogisticsBrief } from "@/lib/agents/briefs";
import { convertedText, type ShowIn } from "@/lib/currency";
import { weatherIcon } from "@/lib/forecast";
import { formatINR } from "@/lib/format";

/**
 * "How this plan was made": what each specialist agent decided, closed by
 * default below the tips. Purely presentational: the briefs come from
 * /api/itinerary and were checked with AgentBriefs in the planner.
 */

const MODE_LABELS = { car: "🚗 Car", bus: "🚌 Bus", train: "🚆 Train", flight: "✈️ Flight" } as const;

const TIME_SOURCE_LABELS: Record<LogisticsBrief["route"][number]["timeSource"], string> = {
  "road route": "checked against the no-traffic road route",
  "reference data": "from reviewed reference data",
  estimate: "estimate",
  none: "",
};

const RATING_STYLES = {
  best: "bg-emerald-400/20 text-emerald-200",
  good: "bg-sky-400/20 text-sky-200",
  avoid: "bg-rose-400/20 text-rose-200",
} as const;

const VERDICT_STYLES = {
  comfortable: "bg-emerald-400/20 text-emerald-200",
  tight: "bg-amber-400/20 text-amber-200",
  "not enough": "bg-rose-400/20 text-rose-200",
} as const;

const BUDGET_PARTS = [
  ["stay", "Stay"],
  ["food", "Food"],
  ["transport", "Transport and travel"],
  ["activities", "Activities"],
] as const;

/** "2026-12-20" → "Sun 20 Dec". */
function shortDate(date: string) {
  return new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" })
    .format(new Date(`${date}T00:00:00Z`))
    .replace(",", "");
}

function Part({ icon, title, children }: { icon: string; title: string; children: ReactNode }) {
  return (
    <section className="break-words rounded-lg border border-white/10 bg-white/5 p-4">
      <h3 className="font-medium text-white">
        <span aria-hidden="true" className="mr-2">
          {icon}
        </span>
        {title}
      </h3>
      <div className="mt-2 space-y-3 text-sm text-white/80">{children}</div>
    </section>
  );
}

function Label({ children }: { children: ReactNode }) {
  return <p className="text-xs font-semibold uppercase tracking-wider text-white/50">{children}</p>;
}

function Pill({ className, children }: { className: string; children: ReactNode }) {
  return <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${className}`}>{children}</span>;
}

export function HowPlanWasMade({ briefs, showIn = null }: { briefs: AgentBriefs; showIn?: ShowIn }) {
  const { season, logistics, budget, culture } = briefs;
  const inOwnCurrency = (amountINR: number) => (showIn ? ` (${convertedText(amountINR, showIn)})` : "");

  return (
    <details className="group mt-8 rounded-xl border border-white/15 bg-slate-950/40 backdrop-blur-sm">
      <summary className="cursor-pointer list-none rounded-xl px-5 py-4 font-medium text-white marker:hidden focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200">
        <span aria-hidden="true" className="mr-2 inline-block transition group-open:rotate-90">
          ▸
        </span>
        How this plan was made
        <span className="ml-2 text-sm font-normal text-white/55">four specialists, then a composer</span>
      </summary>

      <div className="space-y-4 px-5 pb-5">
        <Part icon="🌤️" title="Season">
          <p>{season.summary}</p>
          <div>
            <Label>Typical conditions in {season.month} (approximate)</Label>
            <ul className="mt-1.5 space-y-2">
              {season.places.map((p) => (
                <li key={p.place}>
                  <span className="font-medium text-white">{p.place}</span>{" "}
                  <Pill className={RATING_STYLES[p.rating]}>{p.rating}</Pill> {p.weather}
                  {p.watchOut.length > 0 && (
                    <ul className="mt-1 space-y-0.5 pl-4 text-amber-100/90">
                      {p.watchOut.map((w) => (
                        <li key={w}>⚠ {w}</li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <Label>Forecast</Label>
            {season.forecasts.length > 0 ? (
              <ul className="mt-1.5 space-y-1.5">
                {season.forecasts.map((f) => (
                  <li key={`${f.place}-${f.state}`}>
                    <span className="font-medium text-white">
                      {f.place}
                      {f.state && `, ${f.state}`}
                    </span>
                    :{" "}
                    {f.days
                      .map(
                        (d) =>
                          `${shortDate(d.date)} ${weatherIcon(d.rainChancePercent)} ${d.maxTempC} °C · ${d.rainChancePercent ?? "?"}% rain`,
                      )
                      .join("  |  ")}
                    {f.note && <span className="text-white/55"> ({f.note})</span>}
                  </li>
                ))}
                <li className="text-xs text-white/50">Forecast from Open-Meteo.</li>
              </ul>
            ) : (
              <p className="mt-1 text-white/65">{season.forecastNote ?? "No forecast for these dates."}</p>
            )}
          </div>
          <p>
            <span className="font-medium text-white">Pack:</span> {season.packing.join(" · ")}
          </p>
        </Part>

        <Part icon="🧭" title="Logistics">
          <ol className="space-y-1.5">
            {logistics.route.map((d) => (
              <li key={d.day}>
                <span className="font-medium text-white">
                  Day {d.day} · {d.city}
                </span>
                {d.travel.mode === "none" ? (
                  <span className="text-white/60"> · no travel</span>
                ) : (
                  <>
                    {" "}
                    · {MODE_LABELS[d.travel.mode]} from {d.travel.from}
                    {d.distanceKm !== null && ` · ${d.distanceKm} km`} · about {d.travel.hours} h
                    <span className="text-white/55"> ({TIME_SOURCE_LABELS[d.timeSource]})</span>
                  </>
                )}
              </li>
            ))}
          </ol>
          <div>
            <Label>Pace</Label>
            <ul className="mt-1 list-disc space-y-0.5 pl-5">
              {logistics.pacingNotes.map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
          </div>
          <div>
            <Label>Getting around</Label>
            <ul className="mt-1 list-disc space-y-0.5 pl-5">
              {logistics.localTransport.map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
          </div>
        </Part>

        <Part icon="💰" title="Budget">
          <p>
            <span className="font-medium text-white">
              {formatINR(budget.perDayINR)}
              {inOwnCurrency(budget.perDayINR)} a day
            </span>{" "}
            for the whole group, for a <span className="font-medium text-white">{budget.stayLevel}</span> stay.
          </p>
          <table className="w-full text-left">
            <caption className="sr-only">How each day&apos;s budget is split</caption>
            <tbody className="divide-y divide-white/10">
              {BUDGET_PARTS.map(([key, label]) => (
                <tr key={key}>
                  <th scope="row" className="py-1 pr-2 font-normal text-white/80">
                    {label}
                  </th>
                  <td className="py-1 pr-2 text-right text-white/55">{budget.sharePercent[key]}%</td>
                  <td className="py-1 text-right font-medium text-white">
                    {formatINR(budget.perDaySplitINR[key])}
                    <span className="font-normal text-white/60">{inOwnCurrency(budget.perDaySplitINR[key])}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p>
            <Pill className={VERDICT_STYLES[budget.verdict]}>{budget.verdict}</Pill> {budget.reason}
          </p>
          {budget.savingTips.length > 0 && (
            <div>
              <Label>Ways to save</Label>
              <ul className="mt-1 list-disc space-y-0.5 pl-5">
                {budget.savingTips.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </div>
          )}
          <p className="text-xs text-white/50">Estimates only, never quoted prices.</p>
        </Part>

        <Part icon="🎭" title="Culture">
          <ul className="space-y-1.5">
            {culture.experiences.map((e) => (
              <li key={`${e.city}-${e.title}`}>
                <span className="text-amber-200">{e.interest}</span> · {e.city} ·{" "}
                <span className="font-medium text-white">{e.title}</span>
                <span className="text-white/60"> {e.why}</span>
              </li>
            ))}
          </ul>
          <div>
            <Label>Festivals and events</Label>
            {culture.festivals.length > 0 ? (
              <ul className="mt-1 space-y-1">
                {culture.festivals.map((f) => (
                  <li key={f.name}>
                    <span className="font-medium text-white">{f.name}</span> · {f.where} · {f.when}
                    {f.note && <span className="text-white/70"> {f.note}</span>}{" "}
                    <span className="text-white/50">{FESTIVAL_DATES_CAVEAT}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-1 text-white/65">None worth planning around this month.</p>
            )}
          </div>
          <div>
            <Label>Etiquette</Label>
            <ul className="mt-1 list-disc space-y-0.5 pl-5">
              {culture.etiquette.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </div>
          <p>
            <span className="font-medium text-white">Try:</span>{" "}
            {culture.foods.map((f) => `${f.dish} (${f.city})`).join(" · ")}
          </p>
        </Part>
      </div>
    </details>
  );
}
