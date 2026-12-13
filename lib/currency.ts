import { z } from "zod";

/**
 * Showing rupee prices in a traveller's own currency. Shared by the browser
 * and the server; no network calls here (the rates come from
 * lib/exchange-rates.ts through /api/exchange-rates).
 */

/** The currencies a traveller can see prices in, besides rupees. */
export const FOREIGN_CURRENCIES = ["USD", "EUR", "GBP", "AUD", "CAD", "SGD", "JPY"] as const;

export type ForeignCurrency = (typeof FOREIGN_CURRENCIES)[number];
export type DisplayCurrency = "INR" | ForeignCurrency;

/** The choices in the form's "Show prices in" list, in order. */
export const DISPLAY_CURRENCIES: { code: DisplayCurrency; name: string }[] = [
  { code: "INR", name: "Rupees only" },
  { code: "USD", name: "US dollar" },
  { code: "EUR", name: "Euro" },
  { code: "GBP", name: "British pound" },
  { code: "AUD", name: "Australian dollar" },
  { code: "CAD", name: "Canadian dollar" },
  { code: "SGD", name: "Singapore dollar" },
  { code: "JPY", name: "Japanese yen" },
];

/**
 * European Central Bank reference rates: how much of each currency one
 * rupee buys, and the working day they're from. Updated once per working
 * day, so every conversion is an estimate.
 */
export const ExchangeRates = z.object({
  date: z.iso.date(),
  perRupee: z.record(z.enum(FOREIGN_CURRENCIES), z.number().positive()),
});

export type ExchangeRates = z.infer<typeof ExchangeRates>;

/**
 * The convertCurrency tool: a rupee amount in another currency, rounded to a
 * whole number, with the date of the rate it used. Always an estimate.
 */
export function convertCurrency(
  amountINR: number,
  currency: ForeignCurrency,
  rates: ExchangeRates,
) {
  return {
    amount: Math.round(amountINR * rates.perRupee[currency]),
    currency,
    date: rates.date,
    estimate: true as const,
  };
}

/** Formats a whole amount in a foreign currency: 1623 USD → "$1,623". */
export function formatMoney(amount: number, currency: ForeignCurrency) {
  return new Intl.NumberFormat("en", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

/** One unit of the currency in rupees, to two decimals: "$1 ≈ ₹92.42". */
export function describeRate(currency: ForeignCurrency, rates: ExchangeRates) {
  const rupees = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(1 / rates.perRupee[currency]);
  return `${formatMoney(1, currency)} ≈ ${rupees}`;
}

/** A rate's date for people: "2026-12-11" → "11 Dec 2026". */
export function formatRateDate(date: string) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`));
}

/** Show prices in another currency too (which one, and the rates), or null for rupees only. */
export type ShowIn = { currency: ForeignCurrency; rates: ExchangeRates } | null;

/** A rupee amount in the chosen currency, e.g. "≈ $130", or null for rupees only. */
export function convertedText(amountINR: number, showIn: ShowIn) {
  if (!showIn) return null;
  const { amount, currency } = convertCurrency(amountINR, showIn.currency, showIn.rates);
  return `≈ ${formatMoney(amount, currency)}`;
}
