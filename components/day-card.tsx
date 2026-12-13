import { convertedText, type ShowIn } from "@/lib/currency";
import { weatherIcon, type DayForecast } from "@/lib/forecast";
import { formatINR } from "@/lib/format";
import type { ItineraryDay } from "@/lib/itinerary";

const TRAVEL_LABELS = {
  car: { icon: "🚗", label: "Car" },
  train: { icon: "🚆", label: "Train" },
  bus: { icon: "🚌", label: "Bus" },
  flight: { icon: "✈️", label: "Flight" },
} as const;

/** 5.8 → "about 6 h", 6.4 → "about 6.5 h", 0.3 → "under 1 h". */
function formatHours(hours: number) {
  if (hours < 1) return "under 1 h";
  const rounded = Math.round(hours * 2) / 2;
  return `about ${rounded} h`;
}

/** One day of the plan. Purely presentational: no state, no effects. */
export function DayCard({
  day,
  showIn = null,
  forecast = null,
}: {
  day: ItineraryDay;
  showIn?: ShowIn;
  /** That day's forecast for the day's city, from Open-Meteo; null when there isn't one. */
  forecast?: DayForecast | null;
}) {
  const { travel } = day;
  const converted = convertedText(day.estCostINR, showIn);
  const parts = [
    { label: "Morning", text: day.morning },
    { label: "Afternoon", text: day.afternoon },
    { label: "Evening", text: day.evening },
  ];

  return (
    <article className="break-words rounded-xl border border-white/15 bg-slate-950/50 p-5 backdrop-blur-sm">
      <header>
        <p className="text-xs font-semibold uppercase tracking-widest text-amber-300">
          Day {day.day} · {day.city}
        </p>
        <h3 className="mt-1 text-lg font-semibold text-white">{day.theme}</h3>
      </header>

      {forecast && (
        <p className="mt-3 text-sm text-white/85">
          <span aria-hidden="true">{weatherIcon(forecast.rainChancePercent)} </span>
          {forecast.maxTempC} °C max ·{" "}
          {forecast.rainChancePercent === null
            ? "chance of rain unknown"
            : `${forecast.rainChancePercent}% chance of rain`}{" "}
          <span className="text-white/50">(forecast)</span>
        </p>
      )}

      {travel.mode !== "none" && (
        <p className="mt-3 inline-flex flex-wrap items-center gap-x-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-sm text-white/90">
          <span aria-hidden="true">{TRAVEL_LABELS[travel.mode].icon}</span>
          <span>{TRAVEL_LABELS[travel.mode].label}</span>
          <span aria-hidden="true">·</span>
          <span>
            {travel.from} → {travel.to}
          </span>
          <span aria-hidden="true">·</span>
          <span>{formatHours(travel.hours)} (approx.)</span>
        </p>
      )}

      <dl className="mt-4 space-y-3 text-sm">
        {parts.map(({ label, text }) => (
          <div key={label}>
            <dt className="font-medium text-white/60">{label}</dt>
            <dd className="mt-0.5 text-white/90">{text}</dd>
          </div>
        ))}
      </dl>

      <p className="mt-4 border-t border-white/10 pt-3 text-sm text-white/75">
        ≈ {formatINR(day.estCostINR)}
        {converted && <span className="text-white/90"> ({converted})</span>}{" "}
        <span className="text-white/50">(estimate)</span>
      </p>
    </article>
  );
}
