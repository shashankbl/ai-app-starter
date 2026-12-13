import { z } from "zod";

/**
 * The trip form's shape. Shared by the browser (to show errors next to each
 * field) and, from M2, the server (to check requests again). No secrets here.
 */

export const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

export const INTERESTS = [
  "Forts & palaces",
  "Food",
  "Temples",
  "Nature & wildlife",
  "Beaches",
  "Mountains",
  "Culture & arts",
  "Shopping",
] as const;

export const MAX_DAYS = 4;
export const MAX_INTERESTS = 5;

/** A count of travellers in one group: a whole number from 0 to 10. */
const travelerCount = (label: string) =>
  z.coerce
    .number({ error: `Enter a number of ${label}` })
    .int(`Enter a whole number of ${label}`)
    .min(0, `${label[0].toUpperCase()}${label.slice(1)} can't be negative`)
    .max(10, `Up to 10 ${label}`);

export const TripRequest = z.object({
  /** "Region or cities". The first city named is the starting point. */
  destination: z
    .string()
    .trim()
    .min(2, "Enter a region or at least one city")
    .max(100, "Keep this under 100 characters"),
  month: z.enum(MONTHS, { error: "Choose a month" }),
  days: z.coerce
    .number({ error: `Trips can be 1 to ${MAX_DAYS} days` })
    .int(`Trips can be 1 to ${MAX_DAYS} days`)
    .min(1, `Trips can be 1 to ${MAX_DAYS} days`)
    .max(MAX_DAYS, `Trips can be 1 to ${MAX_DAYS} days`),
  travelers: z
    .object({
      kids: travelerCount("kids"), // under 16
      adults: travelerCount("adults"), // 16 to 65
      seniors: travelerCount("seniors"), // over 65
    })
    .refine((t) => t.adults + t.seniors >= 1, "Add at least one adult or senior"),
  /** Optional, e.g. "senior uses a cane". */
  mobilityNotes: z
    .string()
    .trim()
    .max(200, "Keep this under 200 characters")
    .optional(),
  budgetINR: z.coerce
    .number({ error: "Enter a budget in rupees" })
    .int("Enter a whole number of rupees")
    .min(1000, "Enter a budget of at least ₹1,000")
    .max(10_000_000, "Enter a budget of at most ₹1,00,00,000"),
  interests: z
    .array(z.enum(INTERESTS))
    .min(1, "Pick at least one interest")
    .max(MAX_INTERESTS, `Pick up to ${MAX_INTERESTS} interests`),
  /**
   * Optional first day of the trip, "YYYY-MM-DD". With it, the season agent
   * can fetch a real forecast when the trip is within 16 days. Not checked
   * against today here: the chat re-checks the trip later, when the date may
   * have passed. The form checks that instead.
   */
  startDate: z.iso.date({ error: "Enter a date like 2026-12-20" }).optional(),
}).refine(
  (trip) =>
    !trip.startDate ||
    !/^\d{4}-\d{2}-\d{2}$/.test(trip.startDate) || // a malformed date has its own error
    MONTHS[Number(trip.startDate.slice(5, 7)) - 1] === trip.month,
  { error: "The start date must be in the month you picked", path: ["startDate"] },
);

export type TripRequest = z.infer<typeof TripRequest>;

/** Today's date in India, "YYYY-MM-DD", whatever the computer's time zone. */
export function todayInIndia(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(now);
}

/** "2026-12-20" → "Sun 20 Dec 2026". */
export function formatTripDate(date: string) {
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`));
}

/** "2 adults, 1 senior, 1 kid" (groups with zero people are left out). */
export function formatTravelers({ kids, adults, seniors }: TripRequest["travelers"]) {
  const parts: [number, string, string][] = [
    [adults, "adult", "adults"],
    [seniors, "senior", "seniors"],
    [kids, "kid", "kids"],
  ];
  return parts
    .filter(([count]) => count > 0)
    .map(([count, one, many]) => `${count} ${count === 1 ? one : many}`)
    .join(", ");
}
