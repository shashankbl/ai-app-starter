# Spec: Agentic flowchart on the How it works page

**Milestone:** M4 · **Status:** Approved · Follows [m4-how-it-works-page.md](m4-how-it-works-page.md) (Done)

<!-- Claude drafted the top half from your request. Edit it freely: it's yours. -->

## 1. Why
As a traveller or workshop participant, I want to see the agentic pattern behind my plan as a flowchart: specialist agents working in parallel, the tools they call, and a composer that brings their work together. That way I understand how the planner reaches its answers and where each piece of information comes from.

## 2. Done when
- [ ] The How it works page has a section titled **How the planner thinks**, with a flowchart:
  - **Trip form → Our server checks it**
  - then four **specialist agents side by side**: Season, Logistics, Budget, Culture
  - each agent shows the **tools** it calls and the outside service behind each tool:
    - Season: getWeather → geocodeCity → Open-Meteo
    - Logistics: getTravelTime → geocodeCity, OSRM and reference data
    - Budget: arithmetic done by code
    - Culture: no tools
  - then their four briefs flow into the **Composer**, then **Code checks** (day count, route copied from Logistics), then **Day cards** and **How this plan was made**
- [ ] A short legend explains the box types: **agent (Gemini)**, **tool**, **outside service**, **code**.
- [ ] Each part of the flowchart says whether it's **live** or **coming soon**, and stays truthful as specs 1–5 ship. Today only the plain "Gemini writes the plan" path is live.
- [ ] On a laptop the agents sit side by side. On a phone the chart runs top to bottom, the agents stack, and nothing overflows. The text stays real text that can be read aloud, not a picture of text.

## 3. Not now
- Animation, or showing live progress while a plan is being made
- Clicking a box to see that agent's prompt
- Flowcharts for the chat or currency features (they're one step each)

---
<!-- Everything below is drafted by the AI and approved by you before any code. -->

## 4. Plan
- **How it's drawn:** HTML and Tailwind, not Mermaid.
  - Mermaid would mean a new package, or loading an outside script on every visit to the page. Both go against the project rules.
  - HTML boxes with arrow connectors give the same picture and turn into a vertical chart on phones.
  - The text stays real text: screen readers can follow it, and a list version is read in order.
- **Truthful labels:** each box carries a small badge, **Live** or **Coming in M4**, set from one list in the page. When spec 5 ships, its task flips the badges and rewrites step 3 (already in the composer spec).
- **Files:**
  - `components/agent-flowchart.tsx` (new, server component): the chart, built from a small description of the agents and their tools, so its labels can't drift from the specs
  - `app/how-it-works/page.tsx`: add the **How the planner thinks** section after the four steps, with the legend and one sentence explaining the pattern (*"several specialists work at the same time, each with its own tools; one composer combines their work, and code checks the result"*)
  - `lib/changelog.ts`: add a line to the M4 entry
- **Data shapes:** none (static content).
- **Model call:** none.

## 5. Tasks
- [x] Add `components/agent-flowchart.tsx` with the legend and the Live / Coming badges. Run `npm run build`.
- [x] Add the section to the How it works page, plus the changelog line. Run `npm run lint` and `npm run build`.
- [x] Check the served page at laptop and phone widths: every label from "Done when" is present, and the badges are right for today.

## 6. Check
- [ ] Every line in "Done when" is true
- [ ] `docs/critic-checklist.md` passes
- [x] `npm run lint` and `npm run build` pass, with no key set
- [ ] Checked at phone width (about 390px) and on a laptop
