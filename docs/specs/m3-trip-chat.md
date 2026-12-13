# Spec: Ask about your trip (streaming chat)

**Milestone:** M3 · **Status:** Done

<!-- Claude drafted the top half from your request. Edit it freely: it's yours. -->

## 1. Why
As a traveller who has just got a plan, I want to ask follow-up questions about it ("What should I pack?", "Is day 2 too tiring for my parents?") and watch the answer appear as it's written, so that I can understand and adjust my trip without starting over.

## 2. Done when
- [x] On a wide screen (1280px or wider), I see three columns: the trip form, my plan, and an **Ask about your trip** chat on the right. Before I have a plan, the chat says *"Plan a trip first, then ask questions about it here"*, and I can't type yet.
- [x] Once my plan arrives, I can type a question, or tap a suggestion such as **What should I pack?**, and the answer appears word by word in the chat.
- [x] The answers are about **my** trip: they mention my cities, days, travellers or budget where it helps. Price answers are ranges marked as estimates.
- [x] While an answer is streaming, a **Stop** button ends it and keeps what was written so far.
- [x] If I ask about something unrelated to my trip, the chat politely says it can only help with this trip.
- [x] If I make a new plan, the chat starts fresh, because the old answers were about the old plan.
- [x] When the key is missing, Gemini fails, or the answer is cut off, I see a friendly message in the chat and a **Try again** button that asks the same question again.
- [x] On a phone or tablet (under 1280px), the chat sits below the plan, and nothing overflows the screen.

## 3. Not now
- The chat changing the day cards (it can suggest changes in words; to get new cards you edit the form and plan again)
- Saving the conversation: it's gone when you refresh the page
- Markdown formatting in answers (bold, tables); answers are plain text with simple lists
- Up-to-date facts from the web (train timetables, opening hours, live prices)
- Rate limiting per visitor (we cap message length, count and answer length instead)

---
<!-- Everything below is drafted by the AI and approved by you before any code. -->

## 4. Plan
- **Layout:**
  ```
  Wide screen (1280px or wider)
  ┌─────────────────────────────────────────────────────────────────┐
  │ India Trip Planner · compact header                             │
  ├───────────────┬─────────────────────────┬───────────────────────┤
  │ Your trip     │ Your plan               │ Ask about your trip   │
  │ (form, stays  │ summary, total,         │ (stays in view)       │
  │  in view)     │ day cards, tips         │  you: What to pack?   │
  │               │                         │  planner: For Jaipur… │
  │ [Plan my trip]│                         │ [ type a question ][↑]│
  └───────────────┴─────────────────────────┴───────────────────────┘
  1024–1279px: form | plan, chat below the plan in the right column
  Phone: form → plan → chat
  ```
  Columns about 30% / 40% / 30%, in a wider page (about 1440px instead of 1150px). The day cards are already one column, so they still fit.
- **How streaming works:** the browser sends the question to our own route. The server asks Gemini with `streamText` and passes each piece of text to the browser as soon as it arrives. The browser reads the reply bit by bit and adds it to the answer bubble. The browser never talks to Gemini, and the key stays on the server.
- **No new packages.** The AI SDK's `useChat` hook needs a new package (`@ai-sdk/react`). Reading a plain text stream with `fetch` takes about 30 lines and needs nothing new.
- **Nothing stored on the server.** Each request sends the trip, the plan and the conversation so far. The server checks all of it, answers, and forgets it.
- **Files:**
  - `lib/chat.ts` (new): the chat's Zod schemas and limits
  - `lib/prompts.ts`: add `CHAT_RULES` and `buildChatContext(trip, itinerary)`
  - `app/api/chat/route.ts` (new): checks the request, calls `streamText`, streams the text back
  - `components/trip-chat.tsx` (new, client): the message list, suggestions, input, Send, Stop and Try again, and reading the stream
  - `components/trip-planner.tsx`: a three-column grid on wide screens. The chat gets the current trip and plan, and a key that changes with each new plan so it starts fresh.
  - `app/page.tsx`: widen the page on wide screens
  - `lib/changelog.ts`, the README, and the Commands list in `CLAUDE.md`, `AGENTS.md` and `GEMINI.md`: add `POST /api/chat`
- **Data shapes** (`lib/chat.ts`):
  ```ts
  ChatMessage = { role: "user" | "assistant", content: string }   // 1–4,000 characters
  ChatRequest = {
    trip: TripRequest,       // the same schema as the form
    itinerary: Itinerary,    // the same schema as the plan
    messages: ChatMessage[], // 1–20 messages; the last one is the new question (≤ 500 characters)
  }
  ```
  The browser sends only the last 20 messages.
- **Model call:** `streamText` with `GEMINI_MODEL`, `maxOutputTokens: 800`, and the browser's abort signal, so **Stop** also stops Gemini.
  - **System prompt:** the planner prompt + `CHAT_RULES` + the trip and plan, labelled as data.
  - **`CHAT_RULES`:**
    - Answer follow-up questions about this trip.
    - The details are complete, so don't ask for them.
    - Keep answers short: under about 120 words, plain text, with "- " lists.
    - Give prices as ranges marked as estimates.
    - For timetables, opening hours and visa or health rules, say they change and suggest the official source.
    - Call travel times and season advice approximate, and suggest checking before booking. *(Added during the critic-checklist review.)*
    - For questions unrelated to the trip, say briefly that you can only help with this trip.
    - To change the plan, describe the change, and suggest editing the form and planning again.
    - If you don't know, say so.
  - **Reply:** plain text (`text/plain`), streamed. There's no structured output, so nothing to check with Zod; the text is only displayed, never parsed.
- **Errors:**
  - The server waits for Gemini's first piece of the reply before it starts streaming.
  - Problems that show up before that piece get a normal JSON error, the same as `/api/itinerary`: a bad request (400), a missing key (503), or a rejected key or rate limit (502 with `describeGeminiError`).
  - If Gemini fails partway, the server ends the stream with an error. The browser keeps the partial answer and adds *"The answer was cut off."* with **Try again**.
- **Known gap:** there's no reference data yet, so when the chat talks about travel times or the best season, that comes from the model's own knowledge. The chat rules tell it to say these are approximate. Fixing this is in [future-steps.md](future-steps.md), the same gap as the M2 plans.

## 5. Tasks
- [x] Add `lib/chat.ts` (schemas and limits), and `CHAT_RULES` and `buildChatContext` in `lib/prompts.ts`. Check the schemas with a short script. Run `npm run build`.
- [x] Add `app/api/chat/route.ts`. Check its 400, 405 and 503 answers with `curl` (no key here). Run `npm run build`.
- [x] Add `components/trip-chat.tsx`: messages, suggestions, input, reading the stream, Stop, and the error with Try again. Run `npm run build`.
- [x] Put the chat in `TripPlanner` (three columns from 1280px, a fresh chat for each new plan) and widen the page. Run `npm run build`.
- [x] Add the changelog line, and update the README and the Commands list in `CLAUDE.md`, `AGENTS.md` and `GEMINI.md` together. Run `npm run lint` and `npm run build`.

## 6. Check
- [x] Every line in "Done when" is true
- [x] `docs/critic-checklist.md` passes, especially the Security section: the key is read only in `app/api/chat`, it never appears in a reply or stream, and the bundle has no system prompt. The "data/*.json" item is a known gap, see above.
- [x] `npm run lint` and `npm run build` pass, with no key set
- [x] Tried on the live link with the example trip: three questions, one **Stop**, and one unrelated question
- [x] Checked at phone width (about 390px), 1024px and 1280px or wider
