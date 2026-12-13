# How to use the spec template

A spec is a one-page plan you write **before** any code. It keeps you and your AI assistant agreed on what "done" means.

> **Think of it as a recipe card.** You decide the dish and how you'll know it tastes right. The cook (your AI assistant) writes the ingredients and steps. You approve the card before anyone turns on the stove.

```mermaid
flowchart LR
  A["✍️ You write<br/>Why · Done when · Not now"] --> B["🤖 AI drafts<br/>Plan · Tasks"]
  B --> C{"👀 You approve?"}
  C -- "change it" --> B
  C -- "yes" --> D["🛠️ AI builds<br/>one task at a time"]
  D --> E["✅ Check"]
  E --> F["🚀 Push"]
```

## Five steps

1. **Copy the template.** Duplicate `docs/spec-template.md` into this folder and name it after the milestone and feature, for example `docs/specs/m1-trip-form.md`.

2. **Write the top half yourself** (about 5 minutes):
   - **Why:** one user story.
   - **Done when:** 2–5 lines you can try in the browser. Include one for when something goes wrong.
   - **Not now:** what you're deliberately leaving out, so the AI doesn't build it.

3. **Ask your assistant to plan.** Paste this:
   ```
   Read docs/specs/<name>.md. Fill in Plan and Tasks only, then stop and wait for my approval.
   ```

4. **Review, then approve.** Read the Plan and Tasks. Ask for changes until they make sense, then set **Status** to `Approved` and say:
   ```
   Approved. Build the tasks one at a time and tick each one off in the spec.
   ```

5. **Check and ship.** Tick every box in **Check**, set **Status** to `Done`, add a line to the changelog in `lib/changelog.ts`, and push.

## Example: the top half

```markdown
# Spec: Trip request form

**Milestone:** M1 · **Status:** Draft

## 1. Why
As a traveller, I want to enter where and when I'm going, so that the planner knows what trip to plan.

## 2. Done when
- [ ] When I open the home page, I see a form for start city, destinations, dates and budget.
- [ ] When I submit a valid form, I see a summary of my trip request.
- [ ] When I leave a required field empty, I see which field needs fixing.

## 3. Not now
- Calling the AI (that's M2)
- Saving trips between visits
```

## Tips

- **Keep "Done when" testable.** "The form is nice" can't be checked. "When I leave the city empty, I see 'Start city is required'" can.
- **Small specs ship.** If you have more than about 5 "Done when" lines, split the spec in two.
- **The spec is the source of truth.** If you change your mind mid-build, update the spec first, then ask the AI to follow it.
