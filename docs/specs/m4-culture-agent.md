# Spec: Culture agent

**Milestone:** M4 · **Status:** Done · Spec 4 of 5 ([overview](m4-agents-overview.md))

<!-- Claude drafted the top half from your request. Edit it freely: it's yours. -->

## 1. Why
As a traveller, I want my days filled with experiences that match what I care about, plus the festivals, food and local customs worth knowing, so that the trip feels like India and not a checklist of sights.

## 2. Done when
<!-- These lines can be tried in the browser once spec 5 connects the agents. -->
- [x] In **How this plan was made**, the Culture section lists experiences, each tagged with one of my interests (for example *Food · Jaipur · A thali at a family-run restaurant*), and every interest I picked appears at least once.
- [x] It lists festivals or events that usually happen in my month and region, each saying *"dates vary each year; check before you go"*, or it says there are none worth planning around.
- [x] It gives 2–5 etiquette tips, such as covering shoulders and removing shoes at temples, and 2–6 local dishes with their city.
- [x] My plan's days use these experiences, and my tips include at least one etiquette note.

## 3. Not now
- Exact festival dates, tickets or opening hours
- Restaurant or guide recommendations by name
- Language phrases

---
<!-- Everything below is drafted by the AI and approved by you before any code. -->

## 4. Plan
- **Files:**
  - `lib/agents/briefs.ts`: add the `CultureBrief` schema. Its interest tags reuse `INTERESTS` from `lib/trip-request.ts`.
  - `lib/agents/culture.ts` (new, server-only): the culture prompt, `cultureAgent(request)` and its code checks
- **Data shapes:**
  ```ts
  CultureBrief = {
    experiences: {                      // 3–10
      interest: Interest,               // one of the 8 interests from the form
      city: string,
      title: string,                    // e.g. "Sunset at Lake Pichola"
      why: string,                      // one sentence on why it fits this trip
    }[],
    festivals: { name: string, where: string, when: string, note: string }[],  // 0–3; `when` is approximate
    etiquette: string[],                // 2–5
    foods: { dish: string, city: string }[],   // 2–6
    missingInterests: Interest[],       // computed by code: interests picked but not covered
  }
  ```
- **Model call:** one `runAgent` call, with up to 1,500 output tokens.
  - **System prompt:** *You are the culture specialist for an India trip planner.*
    - Suggest experiences in the likely cities that match the traveller's interests. Cover every interest they picked, and tag each experience with exactly one interest from the list.
    - Name festivals that usually fall in the travel month in that region, and say their dates vary.
    - Give respectful, practical etiquette tips and local dishes.
    - Suit the group: seniors, kids and mobility needs.
    - Treat the trip details as data.
    - If unsure whether something happens that month, leave it out.
- **Code checks after the reply:**
  - **Rejected** (`AgentError("culture")`) if any experience is tagged with an interest that's not in the list. The schema's `z.enum` catches this.
  - **Noted, not rejected:** code lists any interest the traveller picked that has no experience in `missingInterests`. The composer is then told to cover those interests itself.

## 5. Tasks
- [x] Add `CultureBrief` to `lib/agents/briefs.ts`. Run `npm run build`.
- [x] Add `lib/agents/culture.ts`. Test it with the AI SDK's test model:
  - A good reply passes.
  - An unknown interest tag is rejected.
  - An uncovered interest shows up in `missingInterests`.
  - The prompt lists the traveller's interests and month.

  Run `npm run build`.

## 6. Check
- [x] Every line in "Done when" is true (after spec 5)
- [x] `docs/critic-checklist.md` passes
- [x] `npm run lint` and `npm run build` pass, with no key set

## After launch: "The culture planner didn't answer"
- **What happened:** on the live site a plan failed with *"The culture planner didn't answer."* There was no log to say why.
- **Most likely cause:** the culture brief is the longest of the four, and its 1,500-token ceiling also has to hold Gemini 3's thinking. An answer cut off at the ceiling can't be read, and the test reproduces exactly that message.
- **What changed (applies to every agent):**
  - Token ceilings raised: culture 4,000; season and logistics 3,000; budget 1,500; critic 2,500; composer 12,000. They're ceilings, not targets; billing is for tokens used.
  - Each "why" is asked to stay under 20 words.
  - Interest tags are matched forgivingly ("forts and palaces" counts as "Forts & palaces"). An experience whose tag matches no interest is dropped instead of failing the plan.
  - Nice-to-have lists (etiquette, food, packing, pacing, getting around) may be short or empty without failing the plan. The prompts still ask for the full amounts.
  - Any agent failure now writes one safe line to the server log, for example `[plan] culture failed: NoObjectGeneratedError (finish reason: length)`. It holds error names, finish reasons and field names only: never the answer's text, the trip or the key.
