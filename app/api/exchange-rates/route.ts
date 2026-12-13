import { connection } from "next/server";
import { getExchangeRates } from "@/lib/exchange-rates";

/** The platform's hard limit for this route, in seconds (Frankfurter gets 5 of them). */
export const maxDuration = 15;

/**
 * GET /api/exchange-rates
 *
 * Today's European Central Bank reference rates for the currencies the app
 * can show prices in: how much of each one rupee buys. The browser does the
 * converting. No key needed, and nothing about the traveller is sent anywhere.
 *
 * Replies: 200 { date, perRupee } · 502 { error }
 */
export async function GET() {
  // Run at request time, never during `npm run build`: the build must not
  // depend on Frankfurter being reachable.
  await connection();

  try {
    const rates = await getExchangeRates();
    // Let Vercel's CDN keep the answer for an hour too: the rates change
    // only once per working day.
    return Response.json(rates, {
      headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" },
    });
  } catch {
    return Response.json(
      { error: "Couldn't get today's exchange rates, so prices are shown in rupees only." },
      { status: 502, headers: { "Cache-Control": "no-store" } },
    );
  }
}
