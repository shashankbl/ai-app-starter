# Spec: Generate an itinerary with Gemini

**Milestone:** M2 · **Status:** Approved

<!-- Claude drafted the top half. Edit it freely: it's yours. -->

## 1. Why
As a traveller, after I submit the trip form, I want a day-by-day plan made for my trip, so that I have a starting itinerary in seconds.

## 2. Done when
- [ ] When I submit a valid form, the button changes to **"Planning your trip…"**, and then I see the trip title, the summary and a plain list of days (*Day 1 · Jaipur · Pink City forts*).
- [ ] The plan has exactly as many days as I asked for, numbered 1, 2, 3 and so on.
- [ ] When the API key is missing, Gemini fails, or the reply doesn't match the schema, I see a friendly message and a **Try again** button, and my form is still filled in.
- [x] When someone sends a bad request straight to `POST /api/itinerary` (for example `days: 9`), they get a `400` that says which field is wrong.

## 3. Not now
- Day cards and cost totals (spec 3)
- Reference data for seasons and travel times: see [future-steps.md](future-steps.md)
- Streaming the plan as it's written
- Chat or follow-up questions. The form does the asking, and the model writes its assumptions in `tips`.
- Saving, sharing or editing plans

---
<!-- Everything below is drafted by the AI and approved by you before any code. -->

## 4. Plan
- **Files:**
  - `lib/prompts.ts` (new):
    - `TRAVEL_PLANNER_SYSTEM_PROMPT` holds your prompt, word for word.
    - `STRUCTURED_OUTPUT_RULES` is a short addendum for form mode: *"The trip details come from a form and are complete. Don't ask questions. If something is unclear, make a sensible assumption and say so in `tips`. On days with no travel, set travel mode to `none`. `estCostINR` is a rough estimate for the whole group for that day, as a whole number, not a quoted price. If you're unsure of a travel time, keep the journey short and say in `tips` that times are approximate."*
    - `buildTripPrompt(request)` turns a `TripRequest` into the user message, for example *"Kids (under 16): 0, Adults (16–65): 2, Seniors (over 65): 1"*.
  - `lib/itinerary.ts` (new): the `Itinerary` Zod schema, with `.describe()` on each field to guide the model
  - `app/api/itinerary/route.ts` (new, server only): `POST`. It validates the body with `TripRequest`, calls Gemini, validates the reply and checks the day count.
  - `components/trip-planner.tsx` (new, `"use client"`): owns the states (idle, loading, done, error) and calls `/api/itinerary`
  - `components/trip-form.tsx`: gets an `onSubmit` prop and a loading state
  - `lib/gemini-errors.ts`: adds a message for "the reply wasn't the right shape"
- **Data shapes:** your contract, with one addition marked ✱:
  ```ts
  Itinerary = z.object({
    tripTitle: z.string(),
    summary: z.string(),
    days: z.array(z.object({
      day: z.number().int().min(1),
      city: z.string(),
      theme: z.string(),
      morning: z.string(),
      afternoon: z.string(),
      evening: z.string(),
      travel: z.object({
        mode: z.enum(["none", "car", "train", "bus", "flight"]), // ✱ "none" = no travel that day
        from: z.string(),
        to: z.string(),
        hours: z.number().min(0).max(24),
      }),
      estCostINR: z.number().int().min(0), // an estimate for the whole group, never shown as a price
    })).min(1).max(4),
    tips: z.array(z.string()),
  })
  ```
  **API response:** `{ itinerary }` on success, or `{ error }` with status 400, 502 or 503, the same pattern as `/api/joke`.
- **Model call:** `generateText` with `output: Output.object({ schema: Itinerary })`, the AI SDK's structured output. We'll confirm the exact v7 API against the installed `ai` package before writing code. The call sends `system = TRAVEL_PLANNER_SYSTEM_PROMPT + STRUCTURED_OUTPUT_RULES` and `prompt = buildTripPrompt(request)`, with a capped output length. The model is `GEMINI_MODEL` from `lib/model.ts` (`gemini-3.5-flash-lite`, unchanged). If the reply has the wrong number of days, the route returns the friendly error.
- **Known gap:** there's no reference data yet, so travel times and seasons come from the model's own knowledge. The UI labels them as approximate (spec 3). Fixing this is in [future-steps.md](future-steps.md).

## 5. Tasks
- [x] Add `lib/prompts.ts` (your prompt word for word, the addendum, and `buildTripPrompt`). Run `npm run build`.
- [x] Add the `Itinerary` schema in `lib/itinerary.ts`. Run `npm run build`.
- [x] Add `POST /api/itinerary` with request validation and error handling. Test it with `curl`. Run `npm run build` with no key set.
- [x] Add `TripPlanner`: connect the form to the API and show the plain result and error states. Run `npm run lint` and `npm run build`.

## 6. Check
- [ ] Every line in "Done when" is true
- [ ] `docs/critic-checklist.md` passes, especially the Security section. The "data/*.json" item is a known gap, see above.
- [x] `npm run lint` and `npm run build` pass, and the build passes **without** a key
- [ ] Tried with the example trip (Jaipur, Udaipur in December, 4 days, 2 adults and 1 senior, ₹1,50,000, Forts & palaces and Food)
