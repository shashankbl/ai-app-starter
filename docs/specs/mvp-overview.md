# MVP overview: India Trip Planner

This page shows the whole MVP at once: how the parts fit and which spec builds which part. Each spec below is one page, and each is approved and built on its own, in order.

## What the MVP does

A traveller fills in one short form (where, month, 1–4 days, who, budget in INR, interests). The server asks Gemini for a day-by-day plan in a fixed shape, which is the **Itinerary** schema. The page shows each day as a card, with costs clearly marked as estimates.

## The three specs

| # | Spec | Milestone | What you can see when it's done | Needs |
| --- | --- | --- | --- | --- |
| 1 | [Trip form](m1-trip-form.md) | M1 | A validated form and a summary of your request. No AI yet. | – |
| 2 | [Generate itinerary](m2-generate-itinerary.md) | M2 | Submit the form and get a plan from Gemini, shown as a plain list | 1 |
| 3 | [Day cards](m2-day-cards.md) | M2 | The plan as day cards, with an estimated total compared to your budget | 2 |

What comes after the MVP is in [future-steps.md](future-steps.md), starting with reference data for seasons and travel times.

## The parts

| Part | Where | Runs on | Job |
| --- | --- | --- | --- |
| Trip form | `components/trip-form.tsx` | Browser | Collects the request and shows errors next to each field |
| Trip planner | `components/trip-planner.tsx` | Browser | Holds the state (form, loading, result, error) and calls the API |
| Itinerary view | `components/itinerary-view.tsx`, `day-card.tsx` | Browser | Draws the plan |
| TripRequest schema | `lib/trip-request.ts` | Both | The form's shape, checked in the browser **and** again on the server |
| Itinerary schema | `lib/itinerary.ts` | Both | The contract between the AI and the UI |
| Prompts | `lib/prompts.ts` | Server | Your system prompt, plus a function that turns a request into a message |
| Itinerary API | `app/api/itinerary/route.ts` | Server only | Reads the key, calls Gemini, validates the reply, returns JSON |
| Model ID | `lib/model.ts` | Server | `GEMINI_MODEL` = `gemini-3.5-flash-lite`, kept in one place |

The API key is read only inside `app/api/itinerary/route.ts`, and the browser never sees it. The browser only talks to our own `/api/itinerary`, the same pattern as the city-fact button.

## One request, start to finish

```mermaid
sequenceDiagram
  actor U as Traveller
  participant F as Trip form (browser)
  participant A as /api/itinerary (server)
  participant G as Gemini

  U->>F: Fills in the form, clicks "Plan my trip"
  F->>F: Checks fields with TripRequest (Zod)
  alt a field is wrong
    F-->>U: Shows the error next to that field
  else all good
    F->>A: POST the TripRequest as JSON
    A->>A: Checks it again with TripRequest (never trust the browser)
    A->>G: System prompt + trip details, schema = Itinerary
    G-->>A: JSON reply
    A->>A: Validates with Itinerary (Zod), checks the day count
    alt the reply is bad or Gemini fails
      A-->>F: { error: "friendly message" }
      F-->>U: Shows the message, keeps the form filled in
    else valid
      A-->>F: { itinerary }
      F-->>U: Shows day cards, tips, estimated cost vs budget
    end
  end
```

## Why a schema and not free text

The model may only reply in the `Itinerary` shape. The AI SDK asks Gemini for JSON matching the schema, and Zod checks the reply. If a field is missing or the wrong type, we show a friendly error and never draw a broken page. The UI never has to guess what the model meant.

## Known gap in the MVP

There's no reference data yet, so travel times and seasons come from the model's own knowledge. The prompt tells the model to keep journeys short when it's unsure, and the UI marks hours as "approx.". [future-steps.md](future-steps.md) describes the fix.
