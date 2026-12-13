import { formatINR } from "@/lib/format";
import { formatTravelers, formatTripDate, type TripRequest } from "@/lib/trip-request";

/**
 * One-line summary of a checked trip request:
 * "4 days in Jaipur, Udaipur in December · 2 adults, 1 senior · ₹1,50,000 · Forts & palaces, Food"
 */
export function TripSummary({
  request,
  className = "mt-4",
}: {
  request: TripRequest;
  className?: string;
}) {
  const { destination, month, days, travelers, budgetINR, interests, startDate } = request;
  const parts = [
    `${days} ${days === 1 ? "day" : "days"} in ${destination} in ${month}` +
      (startDate ? `, from ${formatTripDate(startDate)}` : ""),
    formatTravelers(travelers),
    formatINR(budgetINR),
    interests.join(", "),
  ];

  return (
    <div className={`${className} rounded-xl border border-emerald-300/30 bg-emerald-400/10 p-4 text-sm`}>
      <p className="font-medium text-emerald-200">Your trip request</p>
      <p className="mt-1 text-white/90">{parts.join(" · ")}</p>
      {request.mobilityNotes && (
        <p className="mt-1 text-white/70">Mobility: {request.mobilityNotes}</p>
      )}
    </div>
  );
}
