# Spec: How it works page

**Milestone:** M4 · **Status:** Approved

<!-- Claude drafted the top half from your request. Edit it freely: it's yours. -->

## 1. Why
As a traveller (or a workshop participant), I want one page that explains in plain words how the planner turns my answers into a plan, where its information comes from, and what it does with my details, so that I know how far to trust it.

## 2. Done when
- [ ] The footer reads **India Trip Planner · AI Developers Workshop · Changelog · How it works**, and **How it works** takes me to `/how-it-works`.
- [ ] The page has a **← Back to the planner** link, uses the same night-sky style as the changelog, and the browser tab says *"How it works · India Trip Planner"*. It loads when opened directly or refreshed.
- [ ] It shows the journey from form to plan as four simple steps: **You describe your trip → Our server checks it → Gemini writes the plan → You get day cards**, each with one or two sentences.
- [ ] It explains each feature in a sentence or two: the trip plan, **Ask about your trip**, **Show prices in**, and **Tell me about an Indian city**.
- [ ] A **Where the information comes from** table lists each source: plans, answers and city facts (Google Gemini, AI-generated) and exchange rates (European Central Bank via Frankfurter, once per working day). It also says how far to trust each one.
- [ ] A **Good to know** section says:
  - Costs and travel times are estimates.
  - AI can be wrong, so check timetables, opening hours and visa rules.
  - Nothing is saved: there are no accounts, and a refresh starts over.
  - What leaves the app: the trip details go to Gemini; exchange-rate lookups send nothing about you; the API key never reaches the browser.
- [ ] It describes only what's live today. The M4 specialist planners aren't mentioned until they're switched on.
- [ ] On a phone it's easy to read and nothing overflows. The four steps stack instead of sitting side by side.

## 3. Not now
- Mentioning the M4 specialist planners, weather forecasts or road times (spec 5 updates this page when they go live)
- An interactive or animated diagram, or Mermaid (it would need a new package or an outside script)
- Technical details for developers (that's what the README and `docs/workflow.html` are for)
- An FAQ, contact form or feedback link

---
<!-- Everything below is drafted by the AI and approved by you before any code. -->

## 4. Plan
- **Layout:**
  ```
  ← Back to the planner
  HOW IT WORKS
  From your answers to a day-by-day plan          (intro: one sentence)

  ┌─────────────┐ → ┌─────────────┐ → ┌─────────────┐ → ┌─────────────┐
  │ 1 You       │   │ 2 Our server│   │ 3 Gemini    │   │ 4 Day cards │   (2×2 grid on tablets,
  │ describe…   │   │ checks it   │   │ writes…     │   │ …           │    stacked on phones)
  └─────────────┘   └─────────────┘   └─────────────┘   └─────────────┘

  What you can do           four short feature cards
  Where the information comes from   table: what · source · how fresh · how far to trust it
  Good to know              short list
  ```
- **Files:**
  - `app/how-it-works/page.tsx` (new): a static server component, with no `"use client"`, no data fetching and no model call. It's prerendered at build time like `/changelog`, and its `metadata` title is "How it works · India Trip Planner".
  - `app/page.tsx`: add **How it works** to the footer, after **Changelog**
  - `lib/changelog.ts`: add a line to the M4 entry (and create that entry, since M4 has none yet)
  - `README.md`: add `how-it-works/page.tsx` to the folder tour
- **Data shapes:** none. The page is plain text and markup.
- **Model call:** none.
- **Keeping it true:** the page states facts about the app, such as "rates update once per working day" and "nothing is saved". I'll check each one against the code before writing it. When a later spec changes how the app works, that spec should also update this page.

## 5. Tasks
- [x] Add `app/how-it-works/page.tsx` with the four steps, features, sources table and "Good to know". Run `npm run build`.
- [x] Add the footer link, the changelog line and the README entry. Run `npm run lint` and `npm run build`.
- [x] Check the served page: it returns 200, has the right title and back link, and the footer link works.

## 6. Check
- [ ] Every line in "Done when" is true
- [ ] `docs/critic-checklist.md` passes
- [x] `npm run lint` and `npm run build` pass, with no key set
- [ ] Checked at phone width (about 390px) and on a laptop
