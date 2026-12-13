# Spec: Prices in your own currency (convertCurrency)

**Milestone:** M3 · **Status:** Approved

<!-- Claude drafted the top half from your request. Edit it freely: it's yours. -->

## 1. Why
As an international traveller, I want to see my budget and my plan's costs in my own currency as well as in rupees, so that I understand what the trip will cost me without converting in my head.

## 2. Done when
- [ ] In the trip form, next to the budget, I can choose **Show prices in**: Rupees only (the default), US dollar, Euro, British pound, Australian dollar, Canadian dollar, Singapore dollar or Japanese yen.
- [ ] When I pick a currency, under my ₹ budget I see its value in that currency, for example *"≈ $1,623 · ECB rate of 11 Dec 2026 · estimate"*. It updates as I type.
- [ ] In my plan, each day card shows **≈ ₹12,000 (≈ $130) (estimate)**. The budget box shows the total and my budget in both currencies, plus *"$1 ≈ ₹92.42 at the European Central Bank reference rate of 11 Dec 2026. Rates update once per working day; converted prices are estimates."*
- [ ] When I change the currency, the form and the plan update straight away, without planning again.
- [ ] If the exchange rates can't be fetched, I see *"Couldn't get today's exchange rates, so prices are shown in rupees only."* Planning still works.
- [ ] With **Rupees only**, the form and the plan look exactly as they do today.

## 3. Not now
- Typing the budget in another currency (the budget is still entered in rupees, and Gemini still plans in rupees)
- Letting Gemini call the tool itself, for example in the chat (*"What's that in euros?"*). That's a good follow-up spec.
- Live, bank or card rates, and fees
- Rates for the travel month (we show the latest working day's rate)
- Remembering my currency choice between visits
- Currencies beyond the eight in the list

---
<!-- Everything below is drafted by the AI and approved by you before any code. -->

## 4. Plan
- **How it works:**
  ```
  Browser                       Our server                         Frankfurter (free, no key)
  pick "US dollar" ──GET /api/exchange-rates──▶ getExchangeRates()
                                                (kept for an hour) ──GET /v1/latest?base=INR&symbols=USD,EUR,GBP,AUD,CAD,SGD,JPY──▶
                                                                   ◀── { date, rates: { USD: 0.01082, EUR: 0.01, … } }
                   ◀── { date: "2026-12-11", perRupee: { USD: 0.01082, … } }
  ₹1,50,000 × 0.01082 ≈ $1,623 (rounded)
  ```
  The prompt's `convertCurrency` becomes two small pieces:
  - **`getExchangeRates`** (server): **one** call to Frankfurter for all seven currencies, kept for an hour
  - **`convertCurrency`** (shared): the arithmetic. It returns the rounded amount, the rate date, and an estimate label.

  So the browser fetches the rates once per visit, when you first pick a currency. Switching currencies, typing a budget, and every price on the cards are then plain arithmetic: instant, with no more network calls.
- **Precision:** we tried the real API. Rates come back with 4–5 significant figures (₹1 = $0.01082, £0.0083505). Converting ₹25,000 this way gives $270.50, against $270.49 from Frankfurter's own `amount=25000` conversion, which is plenty for an estimate.
- **Why through our server, not straight from the browser:**
  - It's server-first, like the rest of the app.
  - We check Frankfurter's reply with Zod before using it.
  - One cached answer serves every visitor.
  - Frankfurter never sees anything about the traveller: the request is the same fixed URL every time.
- **Why the code converts, not Gemini:** prices on the cards must be exact and consistent. Code is instant, free and always rounds the same way, and the Gemini prompt doesn't change.
- **Files:**
  - `lib/currency.ts` (new, shared, no network): `DISPLAY_CURRENCIES` (code and name), the `ExchangeRates` Zod schema, `convertCurrency(amountINR, currency, rates)` and `formatMoney(amount, currency)`
  - `lib/exchange-rates.ts` (new, server-only): `getExchangeRates()`
    - Calls Frankfurter with a 5-second timeout.
    - Checks the reply with Zod: a date, and a positive rate for each of the seven currencies.
    - Is cached for an hour (`"use cache"` with `cacheLife("hours")`).
    - Throws on failure, so a failure is never cached.
  - `app/api/exchange-rates/route.ts` (new): `GET`
    - Returns `{ date, perRupee }` with a one-hour CDN cache header, because Vercel's in-memory cache doesn't always last between requests.
    - Returns 502 with a friendly message if Frankfurter is down, slow, or replies in an unexpected shape.
  - `components/trip-planner.tsx`:
    - Holds the chosen currency.
    - Fetches the rates the first time a currency other than rupees is chosen, and keeps them for the visit.
    - Passes both to the form and the plan.
  - `components/trip-form.tsx`: the **Show prices in** choice and the converted budget line
  - `components/itinerary-view.tsx`, `components/day-card.tsx`: converted amounts next to the rupee amounts, and the rate line
  - `lib/changelog.ts`, the README, and the Commands list in `CLAUDE.md`, `AGENTS.md` and `GEMINI.md`: add `GET /api/exchange-rates`
- **Data shapes:**
  ```ts
  // Frankfurter's reply, checked before use
  { amount: number, base: "INR", date: "YYYY-MM-DD", rates: { USD: number > 0, EUR: …, GBP: …, AUD: …, CAD: …, SGD: …, JPY: … } }

  DisplayCurrency = "INR" | "USD" | "EUR" | "GBP" | "AUD" | "CAD" | "SGD" | "JPY"
  ExchangeRates   = { date: "YYYY-MM-DD", perRupee: Record<"USD" | "EUR" | … | "JPY", number > 0> }
  convertCurrency(12000, "USD", rates) → { amount: 130, currency: "USD", date: "2026-12-11", estimate: true }
  ```
- **Model call:** none. Gemini still plans in rupees, and the prompts don't change.
- **Critic checklist notes:**
  - Frankfurter needs no key, so there's no new secret.
  - Nothing about the traveller is sent to Frankfurter.
  - Rates are fetched only when someone uses the page, never during `npm run build`, so the build still passes with no key and no network.

## 5. Tasks
- [x] Add `lib/currency.ts` (currency list, `ExchangeRates` schema, `convertCurrency`, `formatMoney`). Check rounding and formatting for USD, EUR and JPY with a short script. Run `npm run build`.
- [x] Add `lib/exchange-rates.ts` and `app/api/exchange-rates/route.ts`. Check with `curl`: `GET` returns all seven rates and a date, `POST` gives 405, and an unreachable Frankfurter gives a friendly 502. Run `npm run build`.
- [x] Planner and form: the currency choice, fetching the rates once, the converted budget line, and the "rupees only" message when the rates fail. Run `npm run build`.
- [x] Plan: converted amounts on the day cards and in the budget box, and the rate line. Check with a render script. Run `npm run build`.
- [x] Add the changelog line, and update the README and the Commands list in `CLAUDE.md`, `AGENTS.md` and `GEMINI.md` together. Run `npm run lint` and `npm run build`.

## 6. Check
- [ ] Every line in "Done when" is true
- [ ] `docs/critic-checklist.md` passes
- [x] `npm run lint` and `npm run build` pass, with no key set
- [ ] Tried on the live link: plan the example trip, switch between Rupees only, US dollar and Japanese yen, and compare one amount with a calculator
- [ ] Checked at phone width (about 390px): the longer cost lines don't overflow
