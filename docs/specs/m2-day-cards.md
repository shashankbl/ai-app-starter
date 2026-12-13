# Spec: Show the itinerary as day cards

**Milestone:** M2 · **Status:** Approved

<!-- Claude drafted the top half. Edit it freely: it's yours. -->

## 1. Why
As a traveller, I want each day of my plan shown as its own clear card with an estimated cost, so that I can scan the trip quickly and see whether it roughly fits my budget.

## 2. Done when
- [ ] When a plan arrives, I see the trip title and summary, then one card per day showing **Day 2 · Udaipur**, the theme, and **Morning / Afternoon / Evening** sections.
- [ ] On a travel day, the card shows a travel line such as **🚆 Train · Jaipur → Udaipur · about 6 h (approx.)**. On a day with no travel, there's no travel line.
- [ ] Each card shows **≈ ₹12,000 (estimate)**, and above the cards I see the total, for example *"Estimated total ≈ ₹48,000: within your ₹1,50,000 budget"* (or *"over your budget"*), followed by *"Estimates only. Actual prices vary."*
- [ ] Below the cards I see the tips list and a **Plan another trip** button that takes me back to the form with my answers kept. *(Replaced by **Edit trip** in [m2-split-screen.md](m2-split-screen.md).)*
- [ ] On a phone the cards stack in one column and nothing overflows the screen.

## 3. Not now
- Editing or reordering days
- Maps, photos, booking links
- PDF export, printing or share links
- Currency conversion

---
<!-- Everything below is drafted by the AI and approved by you before any code. -->

## 4. Plan
- **Files:**
  - `components/itinerary-view.tsx` (new): header, budget line, the day cards and the tips
  - `components/day-card.tsx` (new): one day. It's purely presentational, with no state and no `"use client"` of its own.
  - `lib/itinerary.ts`: adds `totalCost(itinerary)`, which adds up `estCostINR` across the days, and `isWithinBudget(total, budgetINR)`
  - `components/trip-planner.tsx`: shows `ItineraryView` in place of the plain list from spec 2
  - `app/page.tsx`: adds the M2 changelog entry
- **Data shapes:** no new schemas. Uses `Itinerary` and `TripRequest`.
- **Showing that costs are estimates:** every amount starts with "≈" and has "(estimate)" or "Estimated" next to it. There's one disclaimer line under the total.
- **Travel icons:** 🚗 car, 🚆 train, 🚌 bus, ✈️ flight. Hours always say "approx.". A day with `mode: "none"` hides the travel line.
- **Model call:** none.

## 5. Tasks
- [x] Add `totalCost` and `isWithinBudget` to `lib/itinerary.ts`. Run `npm run build`.
- [x] Add `DayCard`. Run `npm run build`.
- [x] Add `ItineraryView` (header, budget line, cards, tips, "Plan another trip") and use it in `TripPlanner`. Run `npm run build`.
- [x] Check the layout at phone width and add the M2 changelog entry. Run `npm run lint` and `npm run build`.

## 6. Check
- [ ] Every line in "Done when" is true
- [ ] `docs/critic-checklist.md` passes
- [x] `npm run lint` and `npm run build` pass
- [ ] Looks right on the `.vercel.app` link from a phone
