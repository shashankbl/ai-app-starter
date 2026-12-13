# Spec: Split-screen planner

**Milestone:** M2 · **Status:** Approved

<!-- Claude drafted the top half from your request. Edit it freely: it's yours. -->

## 1. Why
As a traveller, I want the trip form and my plan side by side on one screen, so that I can tweak my answers and plan again while still seeing the result, without jumping back and forth.

## 2. Done when
- [ ] On a laptop-width screen (1024px or wider), I see the trip form on the left and a plan panel on the right. Before I plan, the right side says *"Your plan will appear here"*.
- [ ] While planning, the right side shows placeholder cards with *"Planning your trip…"*, and the form stays visible and filled in.
- [ ] When the plan arrives, it appears on the right. The form stays in view while I scroll through the cards, and I can change a field and click **Plan my trip** again without losing anything.
- [ ] On a phone, the form is on top and the plan below. When the plan arrives, the page scrolls to it, and an **Edit trip** button takes me back up to the form.
- [ ] When something goes wrong, the message and **Try again** appear in the plan panel.

## 3. Not now
- A draggable divider between the two sides
- Comparing two plans side by side
- A separate link (URL) for each plan, or saving plans
- Changes to the form's fields or the cards' content

---
<!-- Everything below is drafted by the AI and approved by you before any code. -->

## 4. Plan
- **Layout:**
  ```
  ┌────────────────────────────────────────────────────────────┐
  │ India Trip Planner · compact header                        │
  ├──────────────────────┬─────────────────────────────────────┤
  │ Trip form            │ Plan panel                          │
  │ (stays in view       │  · empty: "Your plan will appear…"  │
  │  while you scroll)   │  · loading: placeholder cards       │
  │                      │  · error: message + Try again       │
  │ [ Plan my trip ]     │  · done: summary, total, day cards  │
  ├──────────────────────┴─────────────────────────────────────┤
  │ About: joke button · changelog                             │
  └────────────────────────────────────────────────────────────┘
  Phone (under 1024px): header → form → plan panel → about
  ```
  The form takes about 40% of the width and the plan about 60%, inside a wider page (about 1150px instead of the current 576px).
- **Files:**
  - `app/page.tsx`: a compact header instead of the large centred hero. The joke button and changelog move to an "About" section below the planner. The night-sky background and rangoli art stay.
  - `components/trip-planner.tsx`: a two-column grid on wide screens. The form sits in a sticky left column with its own scroll if it's taller than the screen. The right column is the plan panel. The form is no longer hidden while a plan is shown, so it always keeps your answers.
  - `components/plan-placeholder.tsx` (new): the empty state and the loading placeholder cards
  - `components/itinerary-view.tsx`: **Plan another trip** becomes **Edit trip**. It's shown only on phones, where it scrolls up to the form. On wide screens the form is already beside the plan.
- **Data shapes:** no changes.
- **Model call:** no changes.
- **Effect on spec 3:** its "Plan another trip" line is replaced by this spec's **Edit trip** line.

## 5. Tasks
- [x] Add `PlanPlaceholder` (empty and loading states). Run `npm run build`.
- [x] Make `TripPlanner` a two-column grid with a sticky form column and the plan panel on the right, and stop hiding the form. Run `npm run build`.
- [x] Swap **Plan another trip** for a phone-only **Edit trip**, and scroll to the plan when it arrives on phones. Run `npm run build`.
- [x] Compact header in `app/page.tsx`, move the joke button and changelog into an About section, and add a changelog line. Run `npm run lint` and `npm run build`.

## 6. Check
- [ ] Every line in "Done when" is true
- [ ] `docs/critic-checklist.md` passes
- [x] `npm run lint` and `npm run build` pass
- [ ] Checked at phone width (about 390px), tablet width (about 768px) and laptop width (1280px or more)
