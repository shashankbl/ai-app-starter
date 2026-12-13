# Spec: City facts instead of jokes

**Milestone:** M2 · **Status:** Approved

<!-- Claude drafted the top half from your request. Edit it freely: it's yours. -->

## 1. Why
As a traveller, I want a quick fact about an Indian city instead of a joke about robots, so that the button fits a trip planner. It still shows that the AI connection works.

## 2. Done when
- [ ] In **About this app**, I see a **🏙️ Tell me about an Indian city** button instead of **Tell me a joke**.
- [ ] When I click it, I see the city's name and one short fact about it, with *"✓ Gemini is connected"* and a note that the fact is AI-generated and worth double-checking. Clicking again usually gives a different city.
- [ ] When the key is missing or Gemini fails, I see a friendly message, the same as before.
- [ ] Nothing in the app, the README or the project rules still mentions jokes, apart from the M0 changelog entry, which is history.

## 3. Not now
- A fact about the city typed in the trip form
- Pictures, maps or links
- Saving or sharing facts
- Checking facts against a source

---
<!-- Everything below is drafted by the AI and approved by you before any code. -->

## 4. Plan
- **Files:**
  - `app/api/city-fact/route.ts` (new, server only), replacing `app/api/joke/route.ts`, which is deleted. It's `POST` only, like before, so nothing runs at build time. The server picks a random city from a fixed list of about 20 well-known cities across India, so the model doesn't always choose the same one.
  - `components/city-fact-button.tsx`, replacing `components/joke-button.tsx`, which is deleted. It uses the same idle, loading, done and error states.
  - `app/page.tsx`: uses the new button and adds a line to the M2 changelog entry
  - `README.md`: step 5, the M0 checklist, the file tree, and the "check your key" section and diagram now describe the city-fact button and `/api/city-fact`
  - `CLAUDE.md`, `AGENTS.md`, `GEMINI.md`: the Commands line changes to `POST /api/city-fact`. All three are changed together.
- **Data shapes:** reply `{ city, fact, model }` on success, or `{ error }` with status 502 or 503. The city comes from our list, not from the model. The fact is shown as plain text and never parsed, so no schema is needed for it.
- **Model call:** `generateText` with `GEMINI_MODEL`, at most about 150 output tokens.
  - System: *"You are a friendly India travel guide. Share one interesting, well-documented fact about the city you're given, in one or two sentences, that a traveller would enjoy: history, food, architecture or culture. Avoid exact numbers, prices and dates unless they're widely known. If you're not sure of a fact, share a general description instead. No preamble."*
  - Prompt: *"City: {city}, India."*

## 5. Tasks
- [x] Add `POST /api/city-fact` with the city list and delete `/api/joke`. Test it with `curl`. Run `npm run build` with no key set.
- [x] Add `CityFactButton`, use it on the home page and delete `JokeButton`. Add the changelog line. Run `npm run lint` and `npm run build`.
- [x] Update `README.md` and the Commands line in `CLAUDE.md`, `AGENTS.md` and `GEMINI.md`.

## 6. Check
- [ ] Every line in "Done when" is true
- [ ] `docs/critic-checklist.md` passes
- [x] `npm run lint` and `npm run build` pass
- [x] `grep -ri joke` finds only the M0 changelog entry and past specs
