# Spec: Trip form

**Milestone:** M1 · **Status:** Approved

<!-- Claude drafted the top half from your trip-form table. Edit it freely: it's yours. -->

## 1. Why
As a traveller planning a short trip in India, I want to fill in one form saying where, when, how long, who's coming, my budget and my interests, so that the planner has everything it needs without asking me follow-up questions.

## 2. Done when
- [ ] When I open the home page, I see a trip form instead of "Coming soon", with these fields: **Region or cities**, **Month**, **Days**, **Travelers** (Kids under 16, Adults 16–65, Seniors over 65, plus an optional mobility note), **Budget (INR)** and **Interests**.
- [ ] When I type a budget like `150000`, it shows as **₹1,50,000** (Indian digit grouping).
- [ ] When I submit a valid form, I see a one-line summary: *"4 days in Jaipur, Udaipur in December · 2 adults, 1 senior · ₹1,50,000 · Forts & palaces, Food"*.
- [ ] When I leave a field empty or out of range (for example 5 days, or no adults or seniors), I see a message next to that field saying what to fix, for example *"Trips can be 1 to 4 days"*, and nothing is submitted.

## 3. Not now
- Calling the AI (spec 2)
- Budgets in USD: INR only
- Exact dates: month only
- A separate "starting city" field: the first city in **Region or cities** counts as the start
- Saving the form between visits

---
<!-- Everything below is drafted by the AI and approved by you before any code. -->

## 4. Plan
- **Files:**
  - `lib/trip-request.ts` (new): the `TripRequest` Zod schema, the `MONTHS` and `INTERESTS` lists, and `formatTravelers()`. It holds no secrets, so the browser and the server share it.
  - `lib/format.ts` (new): `formatINR(n)` using `Intl.NumberFormat("en-IN")`
  - `components/trip-form.tsx` (new, `"use client"`): the form, with per-field errors from `safeParse`
  - `components/trip-summary.tsx` (new): the one-line summary
  - `app/page.tsx`: swap the "Coming soon" pill for the form and add an M1 changelog entry. The joke button stays.
- **Data shapes:**
  ```ts
  TripRequest = z.object({
    destination: z.string().trim().min(2).max(100),      // "Region or cities"; the first city is the start
    month: z.enum(MONTHS),                                // "January" … "December"
    days: z.coerce.number().int().min(1).max(4),
    travelers: z.object({
      kids:    z.coerce.number().int().min(0).max(10),   // under 16
      adults:  z.coerce.number().int().min(0).max(10),   // 16 to 65
      seniors: z.coerce.number().int().min(0).max(10),   // over 65
    }).refine(t => t.adults + t.seniors >= 1, "Add at least one adult or senior"),
    mobilityNotes: z.string().trim().max(200).optional(), // e.g. "senior uses a cane"
    budgetINR: z.coerce.number().int().min(1000).max(10_000_000),
    interests: z.array(z.enum(INTERESTS)).min(1).max(5),
  })
  INTERESTS = ["Forts & palaces", "Food", "Temples", "Nature & wildlife",
               "Beaches", "Mountains", "Culture & arts", "Shopping"]
  ```
  Interests are toggle chips from this fixed list of 8, so the prompt always gets clean values.
- **Model call:** none.

## 5. Tasks
- [x] Add `lib/trip-request.ts` and `lib/format.ts`. Run `npm run build`.
- [x] Add `TripForm` with all fields and per-field errors. Show it on the home page. Run `npm run build`.
- [x] Add `TripSummary` and show it after a valid submit. Run `npm run build`.
- [x] Add the M1 changelog entry. Run `npm run lint` and `npm run build`.

## 6. Check
- [ ] Every line in "Done when" is true
- [ ] `docs/critic-checklist.md` passes
- [x] `npm run lint` and `npm run build` pass
- [ ] The form works on a phone-width screen
