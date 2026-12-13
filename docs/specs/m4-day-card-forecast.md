# Spec: Weather forecast on the day cards

**Milestone:** M4 · **Status:** Approved (you asked for it to be built before the remaining agents) · Uses `getWeather` from [spec 1](m4-season-agent.md)

<!-- Claude drafted the top half from your request. Edit it freely: it's yours. -->

## 1. Why
As a traveller whose trip is coming up soon, I want each day card to show that day's weather forecast for where I'll be, so that I can plan around rain or heat without looking it up myself.

## 2. Done when
- [ ] When my trip has a start date within the next 16 days, each day card shows that day's forecast for its city, for example **☀️ 26 °C max · 0% chance of rain (forecast)**. The icon follows the chance of rain: ☀️ under 30%, 🌦️ from 30%, 🌧️ from 60%, and 🌡️ when there's no rain figure.
- [ ] Above the cards, a line says where the forecasts come from (*"Forecasts from Open-Meteo. They change, so check again before you go."*), or why there aren't any:
  - **No start date:** *"Add a start date to see the forecast on each day (for trips within 16 days)."*
  - **Too far away:** *"Your trip starts in 40 days. Forecasts only reach 16 days ahead, so check back closer to the date."*
  - **Partly in range:** *"Forecasts cover the first 2 days; the rest are more than 16 days away."*
- [ ] A card with no forecast (beyond 16 days, or a city the forecast service can't find) shows no weather line, rather than a guess.
- [ ] If the weather service is down, the plan still arrives as usual, with a note that the forecast isn't available right now.
- [ ] The How it works page stays true: the sources table and "Good to know" mention Open-Meteo, and the flowchart's "Today" note says the day cards already get forecasts.

## 3. Not now
- Forecasts in the trip chat's answers
- Hourly weather, wind, humidity or weather alerts
- Typical weather for trips more than 16 days away (that's the season agent's job)
- Refreshing the forecast without planning again

---
<!-- Everything below is drafted by the AI and approved by you before any code. -->

## 4. Plan
- **Code, not the model:** after the plan is written and checked, `/api/itinerary` asks `getWeather` for each city in the plan, once per city and all at the same time. It then picks each card's day by date (start date + day − 1). Gemini never sees or writes these numbers.
- **Works today and after M4:** spec 5 replaces how the plan is written, not this step, so the forecasts keep working when the agents are switched on.
- **Files:**
  - `lib/forecast.ts` (new, shared, no network): the `DayForecast` and `PlanForecasts` Zod schemas and `weatherIcon(rainChance)`, so the browser can check the forecasts too
  - `lib/day-forecasts.ts` (new, server-only): `forecastsForPlan(request, itinerary)`, which returns one forecast (or `null`) per day plus a note
    - It never throws, and makes no calls without a start date.
  - `lib/weather.ts`: export the small date helpers it already has
  - `app/api/itinerary/route.ts`: the reply becomes `{ itinerary, forecasts }`
  - `components/trip-planner.tsx`: check `forecasts` with `PlanForecasts`. If they don't parse, the plan still shows, without weather.
  - `components/itinerary-view.tsx`: the forecast note above the cards
  - `components/day-card.tsx`: the weather line
  - `app/how-it-works/page.tsx` and `components/agent-flowchart.tsx`:
    - a sources row for Open-Meteo
    - a "Good to know" line on what Open-Meteo receives
    - the "Today" note and the Day cards box mention forecasts
  - `lib/changelog.ts`: add a line to the M4 entry
  - `docs/specs/m4-composer.md`: a note that the pipeline keeps this step
- **Data shapes:**
  ```ts
  DayForecast   = { date: "YYYY-MM-DD", maxTempC: number, rainChancePercent: number | null }
  PlanForecasts = { days: (DayForecast | null)[],   // one per day card, in order
                    note: string | null }            // where they're from, or why there aren't any
  ```
- **Time:** at most a few seconds after the plan. Each lookup has a 5-second limit, and results are cached (places for a day, forecasts for an hour).
- **Privacy:** Open-Meteo receives the plan's city names and the trip dates, nothing else.

## 5. Tasks
- [x] Add `lib/forecast.ts` and `lib/day-forecasts.ts`. Check them against the real forecast with trips 6 days away, 14 days away (partly in range), 40 days away, with no start date, and with the service down. Run `npm run build`.
- [x] Return `forecasts` from `/api/itinerary`. Check the route with a test model, so no key is needed. Run `npm run build`.
- [x] Show the weather line on the cards and the note above them. Check with a render script. Run `npm run build`.
- [x] Update the How it works page, the flowchart's "Today" note, the changelog and the composer spec. Run `npm run lint` and `npm run build`.

## 6. Check
- [ ] Every line in "Done when" is true
- [ ] `docs/critic-checklist.md` passes
- [x] `npm run lint` and `npm run build` pass, with no key set and with no network
- [ ] Tried on the live link with a start date about a week away, and with no start date
