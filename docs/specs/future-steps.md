# Future steps (after the MVP)

These ideas are **not** part of the MVP (M1 and M2). Each one becomes its own spec, made from `docs/spec-template.md`, when we pick it up.

## 1. Reference data for seasons and travel times

**Why it matters:** the project rules say travel times and seasons should come from `data/*.json`, not from the model's memory. In the MVP the model estimates them, and the UI labels them "approx.". That's a known gap against `docs/critic-checklist.md`.

**What's blocking it:** there's no reference data yet. Someone has to provide it, or collect it from public sources (state tourism sites, Indian Railways timetables, IMD climate summaries) and review every row.

**Rough shape once data exists:**
- `data/india-seasons.json`: for each region, a rating (`best` / `good` / `avoid`) and a short note for each month, plus a `sources` list
- `data/india-travel-times.json`: routes as `{ from, to, mode, hours }`, plus a `sources` list
- `lib/reference-data.ts`: Zod schemas, parsed when the module loads, so a typo fails `npm run build`
- A season note under the form, for example *"May in Rajasthan: ⚠ very hot, not ideal"*

## 2. Plans grounded in that data

- Put the matching season note and route times into the prompt, with the rule *"use these; don't guess"*
- After generating a plan, the code corrects each travel leg's hours from the data and marks it *"adjusted to the typical time"*
- Show a season warning when the month is rated `avoid`
- Show pacing notes, for example back-to-back long travel days, or no rest day for seniors

## 3. Later ideas

- Longer trips (more than 4 days), once output length and pacing are proven
- Budgets in USD, converted from INR
- Saving and sharing plans
- Multiple agents working together (M4)
