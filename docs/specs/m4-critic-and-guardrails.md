# Spec: Critic agent and guardrails

**Milestone:** M4 · **Status:** Done · Spec 6 ([overview](m4-agents-overview.md)) · Part A needs specs 4 and 5 built first; Part B can be built any time

<!-- Claude drafted the top half from your request. Edit it freely: it's yours. -->

## 1. Why
- **As a traveller,** I want each plan reviewed before I see it, and fixed once if the review finds problems, so that I don't get days with too much driving, plans that ignore the weather, or costs far over my budget.
- **As the person running the app,** I want limits on how often and how long it can call Gemini and the free services, so that one busy visitor (or a script) can't run up costs, hit the free-tier limits for everyone, or leave requests hanging.

## 2. Done when

**Part A: critic**
- [x] While planning, the loading text adds *"…then a reviewer checks the plan."*
- [x] In **How this plan was made**, a **Review** section lists each plan check with ✓ or ✗ and a short note. It then says either **Passed first time**, or **Revised once** followed by the fixes that were made.
- [x] When the review finds problems, I get the revised plan. There is never more than one revision.
- [x] If the reviewer fails or runs out of time, I still get the plan, with *"Review unavailable for this plan"* in the Review section.
- [x] If there isn't enough time left for a revision, I get the first plan, and the reviewer's fixes appear as notes in the Review section instead of being lost.

**Part B: guardrails**
- [x] If I plan more than 5 trips in 10 minutes, I see *"You've planned 5 trips in the last 10 minutes. Please try again in about 4 minutes."* My form stays filled in. The chat and the city-fact button have their own limits and similar messages.
- [x] No plan is cut off by the platform. If time runs short, the slower optional steps (the revision, then the forecasts) are skipped, with a note.
- [x] Every agent stops after a fixed number of steps and tool calls. The tests show that a model trying to call a tool 30 times gets an answer after the limit, without 30 calls to the outside service.
- [x] The How it works page explains the reviewer, the revision loop and the limits, and its flowchart shows the critic and the "fix once" loop.

## 3. Not now
- More than one revision, or reviewing the revised plan again (your request: "run the composer once more with the fixes, then stop")
- A shared rate limit across all servers (it would need a database or a key-value store; see the Plan)
- Per-user accounts, quotas or billing
- The critic checking the code-level items in the checklist (security, lint, build): those are for people reviewing changes, not plans

---
<!-- Everything below is drafted by the AI and approved by you before any code. -->

## 4. Plan

### Part A: critic
- **The plan checks** (new `lib/agents/plan-checks.ts`, also listed in a new **"🧭 Plan quality"** section of `docs/critic-checklist.md`). Each one comes from that checklist's "AI output quality" items, turned into something you can judge from a plan:

  | id | Check | Who checks it |
  |---|---|---|
  | `days` | Exactly the days asked for, starting in the first city named | **Code** |
  | `route` | Each day's city and travel match the Logistics route | **Code** |
  | `budget` | The estimated total is within the budget (or the tips say how to save) | **Code** works out the total; the **critic** judges the tips |
  | `travel-fits` | The travel time leaves room for that day's activities | Critic |
  | `season` | The activities suit the weather, and places rated "avoid" are flagged | Critic (uses the Season brief) |
  | `group` | The pace suits the seniors, kids and mobility notes | Critic |
  | `interests` | Every interest picked shows up in the days | Critic (uses the Culture brief) |
  | `honest` | No prices or timetables stated as facts; uncertain things marked approximate | Critic |

- **The critic agent** (`lib/agents/critic.ts`) is one `runAgent` call: no tools, 1 step, up to 1,000 output tokens.
  - **It sees:** the trip, the four briefs, the plan, and code's results for `days`, `route` and `budget`.
  - **It returns:** a result for each check, plus up to 5 concrete fixes, for example *"Day 3: the 7 h drive leaves no time for Amber Fort; move the fort to day 4 morning."*
  - **Code decides pass or fix:** the plan passes only if every check passes. Gemini doesn't get to say "pass" on its own.
- **The loop** (in `app/api/itinerary/route.ts`):
  1. Agents (in parallel), then compose, then code checks, then critic.
  2. On **pass**, done.
  3. On **fix**, if there's time left: the composer runs **once more** with the first plan and the fixes, then code checks again, then done (no second critique). Otherwise, show the first plan and its fixes as notes.
  4. A critic error or timeout never fails the plan.
- **Data shapes** (`lib/agents/briefs.ts`):
  ```ts
  CriticReview = {
    checks: { id: PlanCheckId, result: "pass" | "fail", note: string }[],  // one per check
    fixes: string[],                                                       // 0–5
    outcome: "passed" | "revised" | "notes only" | "unavailable",          // set by code
  }
  ```
  The API reply becomes `{ itinerary, briefs, review, forecasts }`.

### Part B: guardrails
- **Rate limiting** (`lib/rate-limit.ts`): fixed windows per visitor, keyed by the visitor's IP address as Vercel reports it.
  - The address is kept in memory only, never logged or stored, and forgotten when the window ends.
  - It applies before any model call. Going over the limit returns HTTP 429 with `Retry-After` and a friendly message.

  | Route | Limit |
  |---|---|
  | `/api/itinerary` | 5 plans per 10 minutes (each plan is up to 7 Gemini calls) |
  | `/api/chat` | 20 questions per 10 minutes |
  | `/api/city-fact` | 10 per 10 minutes |
  | `/api/health` | 5 per minute |

  **Honest limit:** this memory belongs to one server instance, and Vercel can run several, so a determined visitor could get more. A shared limit needs a key-value store such as Upstash Redis, which means a new package and a new service. That's under "Not now".
- **Step and tool-call caps** (`lib/agents/run-agent.ts`): each agent gets a fixed `maxSteps` (season 4, logistics 5, budget 1, culture 1, composer 1, critic 1) plus a **tool-call cap**.
  - The cap is 8 calls per agent per plan.
  - After that, the tool answers *"limit reached: finish with what you have"* without calling the outside service.
  - It's counted in the tool wrapper, because one step can contain many tool calls.
- **Time limits:**
  - **Route `maxDuration`:** itinerary 120 s, chat 60 s, city-fact 30 s, health 15 s, exchange-rates 15 s. *First task:* you confirm in the Vercel dashboard that your plan allows 120 s; if not, we lower it and the deadline with it.
  - **Itinerary deadline:** the pipeline also has its own **deadline**, about 10 seconds under `maxDuration`.
    - Specialists get 30 s and the composer 35 s.
    - The revision only starts if at least 40 s are left.
    - The forecasts are skipped if fewer than 8 s are left.

  That way the app always answers before the platform cuts it off.
- **Push:** your request ends with "and push". Each part is committed and pushed to `main` once its checks pass.

## 5. Tasks

**Part B: guardrails** (can be built before specs 4–5)
- [x] Confirm the Vercel function time limit for your plan, and set each route's `maxDuration`. Run `npm run build`. *(Set: chat 60, city-fact 30, health 15, exchange-rates 15. The itinerary route stays at 60 for now: today's single-call plan doesn't need more, and a value above your plan's limit would fail the deployment. Its deadline logic is in place, so spec 5 raises it to 120 once you've confirmed your plan allows it.)*
- [x] Add `lib/rate-limit.ts` and use it in all four Gemini routes. Test: the 6th plan in 10 minutes gets a 429 with `Retry-After`, the form message reads well, and other visitors aren't affected. Run `npm run build`.
- [x] Add the tool-call cap and fixed step caps to `runAgent` and the tool wrappers. Test with a test model that keeps asking for tools. Run `npm run build`.
- [x] Commit and push.

**Part A: critic** (after spec 5)
- [x] Add `lib/agents/plan-checks.ts`, the "🧭 Plan quality" section in `docs/critic-checklist.md`, and the `CriticReview` schema. Run `npm run build`.
- [x] Add `lib/agents/critic.ts`. Test with a test model: all-pass gives `passed`, a fail produces fixes, and code's checks override the model. Run `npm run build`.
- [x] Add the critic, the single revision and the deadline to the itinerary route. Test the whole loop with test models:
  - a pass
  - one revision, and no second revision
  - a critic failure, which still returns the plan
  - too little time for a revision

  Run `npm run build`.
- [x] Add the Review section to "How this plan was made" and the loading text, and add the critic and the "fix once" loop to the How it works page and flowchart. Run `npm run lint` and `npm run build`.
- [x] Commit and push.

## 6. Check
- [x] Every line in "Done when" is true
- [x] `docs/critic-checklist.md` passes, including the new "Plan quality" section
- [x] `npm run lint` and `npm run build` pass, with no key set and with no network
- [x] Tried on the live link: a normal trip, a trip designed to fail review (for example 4 cities in 3 days with a senior), and 6 plans in a row to see the limit

## After launch: more time
- With your plan's 300-second limit confirmed, the plan route's `maxDuration` is **120 s**, as this spec suggested. The revision still needs 20 s left to start, so with the extra time it runs far more often instead of becoming notes.
