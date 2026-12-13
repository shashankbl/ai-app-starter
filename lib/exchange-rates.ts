import { cacheLife } from "next/cache";
import { z } from "zod";
import { ExchangeRates, FOREIGN_CURRENCIES } from "@/lib/currency";

/**
 * Today's exchange rates from Frankfurter (free, no key), which publishes the
 * European Central Bank's reference rates once per working day.
 * Server-only: import this from app/api/** only.
 */

/** The same fixed request every time: nothing about the traveller is sent. */
const FRANKFURTER_URL = `https://api.frankfurter.dev/v1/latest?base=INR&symbols=${FOREIGN_CURRENCIES.join(",")}`;

/** Frankfurter's reply, checked before we use it. */
const FrankfurterReply = z.object({
  base: z.literal("INR"),
  date: z.iso.date(),
  rates: z.record(z.enum(FOREIGN_CURRENCIES), z.number().positive()),
});

/**
 * How much of each currency one rupee buys, and the rates' date.
 * One call covers all seven currencies, and the answer is kept for about an
 * hour. On any problem this throws, and errors are never cached, so the next
 * request tries again.
 */
export async function getExchangeRates(): Promise<ExchangeRates> {
  "use cache";
  cacheLife("hours");

  const res = await fetch(FRANKFURTER_URL, { signal: AbortSignal.timeout(5000) });
  if (!res.ok) throw new Error(`Frankfurter replied with HTTP ${res.status}`);
  const reply = FrankfurterReply.parse(await res.json());
  return { date: reply.date, perRupee: reply.rates };
}
