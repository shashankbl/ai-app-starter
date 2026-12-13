# Critic checklist

Run through this before you call a change done, whether a person or an AI assistant wrote it. Anything unchecked is either fixed or written down as a known gap.

## 🔐 Security

- [ ] The API key is read only in server code (`app/api/**` or a module they import)
- [ ] No `NEXT_PUBLIC_` variable holds a secret
- [ ] The key never appears in logs, error messages, responses or committed files
- [ ] `.env.local` is not in `git status`

## ✅ Does it meet the spec?

- [ ] Every acceptance criterion in the milestone spec is true
- [ ] Nothing out of scope slipped in (new dependencies, databases, auth)

## 🤖 AI output quality

- [ ] Structured model output is validated with a Zod schema
- [ ] The app handles a model error or timeout with a friendly message, not a crash
- [ ] Travel times and seasons come from `data/*.json`, not from the model's memory
- [ ] Plans are realistic: travel time between stops fits in the day, and the season suits the place
- [ ] The prompt tells the model what to do when it doesn't know

## 🧭 Plan quality (checked in every plan by the critic agent)

The critic reviews each plan against these before the traveller sees it, and the composer revises the plan once if any fail. The list lives in code in `lib/agents/plan-checks.ts`: keep the two in step.

- [ ] Exactly the days asked for, starting in the first city named *(checked by code)*
- [ ] Each day's city and travel match the Logistics route *(checked by code)*
- [ ] The estimated total is within the budget *(checked by code)*
- [ ] Travel time leaves room for that day's activities
- [ ] Activities suit the weather; places rated "avoid" are flagged
- [ ] The pace suits the seniors, kids and mobility notes
- [ ] Every interest picked shows up in the days
- [ ] No prices or timetables stated as facts; uncertain things marked approximate

## 🧑‍💻 Code health

- [ ] The model ID comes from `lib/model.ts`
- [ ] `npm run lint` passes
- [ ] `npm run build` passes with **no** API key set
- [ ] New code is small, named clearly, and server-first

## 🚀 Ship it

- [ ] It works on `localhost:3000`
- [ ] After pushing, it works on the `.vercel.app` link, from a phone too
- [ ] `/api/health` returns `"ok": true` on the live link
