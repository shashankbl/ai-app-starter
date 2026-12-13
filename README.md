# India Trip Planner: AI Developers Workshop starter

The starter app for the [AI Developers Workshop](https://shashankbl.github.io/ai_developer_workshop/). Over two days you'll turn this "Coming soon" page into a multi-agent trip planner for India, one milestone at a time.

> **Think of it like a restaurant opening its doors with a "Coming soon" sign.** Nothing is on the menu yet, but the kitchen, the address and the front door all work. Every feature you build later is just a change to a place that already exists: push, and it's live.

**Milestone M0 (this repo):** get the app running on your laptop and live on a public `.vercel.app` link. No AI features yet.

---

## Before you start

You need the tools from the workshop **Setup Guide**:

| Tool | Check it works |
| --- | --- |
| Node.js 20.9 or newer (current LTS recommended) | `node -v` in a terminal |
| GitHub Desktop, signed in to your GitHub account | Open it |
| VS Code | Open it |
| A Vercel account (Hobby, free), signed in with GitHub | [vercel.com](https://vercel.com) |
| A Gemini API key from Google AI Studio | Keep it somewhere private; **never** paste it in the chat |

## Get started: nine steps, about 16 minutes

```mermaid
flowchart LR
  A["📥 Clone"] --> B["🔑 .env.local"]
  B --> C["💻 npm install<br/>npm run dev"]
  C --> D["👀 localhost:3000"]
  D --> E["☁️ Publish to<br/>your GitHub"]
  E --> F["▲ Import into Vercel<br/>+ add key"]
  F --> G["🚀 your-name.vercel.app"]
```

### On your laptop

1. **Clone the repo.** In GitHub Desktop: **File → Clone repository → URL**. Paste the link from the workshop chat and click **Clone**.
2. **Open the folder in VS Code.** In GitHub Desktop: **Repository → Open in Visual Studio Code**.
3. **Add your API key.** In VS Code, copy `.env.example` and name the copy `.env.local`. Open `.env.local` and paste your Gemini key right after the `=`, with no spaces or quotes:
   ```
   GOOGLE_GENERATIVE_AI_API_KEY=your-key-here
   ```
   > On Windows, make sure the file is really called `.env.local` and not `.env.local.txt`.
4. **Install and start.** Open VS Code's terminal (**Terminal → New Terminal**) and run:
   ```bash
   npm install
   ```
   ```bash
   npm run dev
   ```
5. **See it.** Open [http://localhost:3000](http://localhost:3000). You should see **India Trip Planner: Coming soon: your trip planner**.
   Under **About this app**, click **🏙️ Tell me about an Indian city**. A city fact with **✓ Gemini is connected** means your key works.

### Put it online

6. **Publish to your GitHub.** In GitHub Desktop, click **Publish repository**. Keep **Keep this code private** checked if you like; either works.
   Check the **Changes** tab first: `.env.local` must **not** be listed.
7. **Import into Vercel.** On [vercel.com](https://vercel.com): **Add New → Project**, find your repo, and click **Import**. Leave the framework preset as **Next.js** and the root directory as is.
8. **Add your key to Vercel.** Before deploying, open **Environment Variables** and add:
   - Name: `GOOGLE_GENERATIVE_AI_API_KEY`
   - Value: your Gemini key
9. **Deploy.** Click **Deploy**, wait about a minute, then open your `<name>.vercel.app` link. Try it on your phone too, and post the link in the cohort chat 🎉

From now on, every push to `main` redeploys automatically.

### You're done with M0 when

- [ ] `npm run dev` serves the starter page with no errors in the terminal
- [ ] The project is in **your own** GitHub repo, and `.env.local` is **not** in it
- [ ] Your `.vercel.app` link loads the same page from a phone or another browser
- [ ] `GOOGLE_GENERATIVE_AI_API_KEY` is set in Vercel → Settings → Environment Variables
- [ ] **Tell me about an Indian city** works on your live link
- [ ] You posted your live link in the cohort chat

---

## Keeping your key safe 🔐

> **Analogy:** the API key is the key to the restaurant's pantry. The kitchen (the server) holds it. Diners (the browser) never see it; they only get the dishes.

```mermaid
flowchart LR
  subgraph Browser["🌐 Visitor's browser (public)"]
    P["Page"]
  end
  subgraph Server["🔒 Server: your laptop or Vercel"]
    R["app/api/**<br/>route handlers"]
    K[("GOOGLE_GENERATIVE_AI_API_KEY")]
  end
  G["✨ Gemini"]
  P -- "fetch /api/..." --> R
  K -. read only here .-> R
  R -- "key sent here" --> G
```

- The key lives in exactly **two** places: `.env.local` on your laptop and Vercel's environment variables.
- Only server code (`app/api/**`) reads it. Never use it in a `"use client"` component.
- **Never** prefix a secret with `NEXT_PUBLIC_`: anything with that prefix is sent to every visitor's browser.
- Never paste the key into the chat or show it while screen-sharing. If it leaks, delete it in Google AI Studio and create a new one.

---

## Folder tour

```
ai-app-starter/
├── app/
│   ├── page.tsx              # The home page: planner, city-fact button, footer
│   ├── changelog/page.tsx    # /changelog: what's new, linked from the footer
│   ├── how-it-works/page.tsx # /how-it-works: the app explained in plain words, linked from the footer
│   ├── layout.tsx            # Shared HTML shell, fonts and page title
│   ├── globals.css           # Tailwind CSS setup and colours
│   └── api/
│       ├── itinerary/route.ts # POST /api/itinerary: four agents + composer write the plan (server only)
│       ├── health/route.ts   # GET /api/health: checks your Gemini key (server only)
│       ├── city-fact/route.ts # POST /api/city-fact: asks Gemini for a city fact (server only)
│       ├── chat/route.ts     # POST /api/chat: streams answers about your trip (server only)
│       └── exchange-rates/route.ts # GET /api/exchange-rates: today's ECB rates (no key needed)
├── components/
│   ├── city-fact-button.tsx  # "Tell me about an Indian city" button (runs in the browser)
│   ├── trip-chat.tsx         # "Ask about your trip" chat: reads the streamed answer (browser)
│   ├── how-plan-was-made.tsx # "How this plan was made": each agent's brief, under the plan
│   ├── agent-flowchart.tsx   # The agent flowchart on /how-it-works
│   └── rangoli.tsx           # Decorative rangoli art for the landing page
├── lib/
│   ├── model.ts              # GEMINI_MODEL: the one place the model ID lives
│   ├── gemini-errors.ts      # Friendly messages for key and model problems
│   ├── chat.ts               # The chat's Zod schemas and limits
│   ├── currency.ts           # convertCurrency: rupees → USD, EUR… (shared, no network)
│   ├── exchange-rates.ts     # Fetches and caches the rates from Frankfurter (server only)
│   ├── agents/               # The M4 agents: season, logistics, budget, culture, compose, critic,
│   │                         #   their briefs (Zod), the plan checks and runAgent (step and tool-call limits)
│   ├── geocode.ts            # geocodeCity: city → coordinates and state (Open-Meteo)
│   ├── weather.ts            # getWeather tool: daily forecast for the trip's dates (Open-Meteo)
│   ├── travel-time.ts        # getTravelTime tool: road routes (OSRM) and reference data
│   ├── day-forecasts.ts      # The forecast for each day card
│   ├── rate-limit.ts         # Per-visitor limits for the Gemini routes
│   ├── deadline.ts           # Time budgets, so a route always answers in time
│   └── changelog.ts          # The changelog entries shown on /changelog
├── data/                     # Reference data, checked with Zod when it loads
│   └── india-travel-times.json # Reviewed train and flight times (empty until rows are added)
├── docs/
│   ├── spec-template.md      # One-page spec: copy it for every new feature
│   ├── specs/                # Your specs live here (README.md explains how)
│   └── critic-checklist.md   # Review every change against this
├── public/                   # Static files served as-is
├── CLAUDE.md                 # Project rules for AI coding assistants…
├── AGENTS.md                 # …the same rules for Codex, Cursor and others…
├── GEMINI.md                 # …and for Gemini CLI
├── .env.example              # Template for .env.local (no real key in it)
└── package.json              # Scripts and dependencies
```

**Already installed for later milestones:** the [Vercel AI SDK](https://ai-sdk.dev) (`ai`, `@ai-sdk/google`) for model calls, and [Zod](https://zod.dev) for checking that data has the shape we expect.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the dev server at `localhost:3000` and reloads as you edit |
| `npm run build` | Builds the production version (what Vercel runs). Works without a key |
| `npm run start` | Serves the production build locally (after `npm run build`) |
| `npm run lint` | Checks the code for common mistakes |

## Checking the Gemini connection

Two ways to check that your key works, so a problem shows up now and not halfway through M1. Both use the model in `lib/model.ts` (`gemini-3.5-flash-lite`).

**🏙️ Tell me about an Indian city** (under **About this app** on the home page): the friendly way. The button calls `POST /api/city-fact` on your own server, which picks a random Indian city and asks Gemini for one short fact about it. Your browser never sees the key.

```mermaid
sequenceDiagram
  participant B as 🌐 Browser
  participant S as 🔒 /api/city-fact (server)
  participant G as ✨ Gemini
  B->>S: POST /api/city-fact
  S->>G: "City: Varanasi, India" + API key
  G-->>S: one short fact
  S-->>B: { city, fact }
```

**`/api/health`**: the technical way. Open it in the browser to see a JSON report.

| What you see | Meaning |
| --- | --- |
| A city fact, or `"ok": true` | Key works 🎉 |
| "... is not set" | No key found. Check `.env.local` (then restart `npm run dev`) or Vercel's env variables (then redeploy) |
| "Gemini rejected the API key" | Key is wrong or was deleted. Paste it again from Google AI Studio |
| "Gemini doesn't recognise the model" | The model ID in `lib/model.ts` is wrong or retired |
| "rate limit or quota reached" | Too many calls. Wait a minute |

> Each city fact and each visit to `/api/health` is a real (small) Gemini call that counts against your quota, so don't share your link with a crowd until you add limits.

## Working with AI coding assistants

`CLAUDE.md`, `AGENTS.md` and `GEMINI.md` hold the **same** project rules (stack, security, conventions). Your assistant reads them automatically, so it knows to keep the key server-side, use `lib/model.ts`, and so on. If you change a rule, change it in all three files.

> `next dev` adds a managed Next.js block to the end of `AGENTS.md`. That's expected; commit it with your work.

### Spec first, then code

Every feature starts as a one-page spec. You write what you want and how you'll know it's done; your assistant drafts the plan and waits for your approval before coding.

```mermaid
flowchart LR
  A["✍️ You write<br/>Why · Done when · Not now"] --> B["🤖 AI drafts<br/>Plan · Tasks"]
  B --> C{"👀 You approve?"}
  C -- "change it" --> B
  C -- "yes" --> D["🛠️ AI builds"]
  D --> E["✅ Check"]
  E --> F["🚀 Push"]
```

1. Copy `docs/spec-template.md` to `docs/specs/<milestone>-<feature>.md` and fill in the top half.
2. Ask your assistant: *"Read docs/specs/&lt;name&gt;.md. Fill in Plan and Tasks only, then stop and wait for my approval."*
3. Review, approve, and let it build one task at a time.
4. Check it against the spec and `docs/critic-checklist.md`.
5. Add an entry to the `changelog` list in `lib/changelog.ts`, then push. It's live.

Step-by-step guide with an example: [`docs/specs/README.md`](docs/specs/README.md).

---

## Common problems and fixes

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| `npm: command not found` | Node.js not installed, or the terminal was open during install | Reopen the terminal; otherwise redo Setup Guide Step 3 |
| `npm install` fails with network or permission errors | Corporate proxy or VPN | Turn off the VPN, or ask for a volunteer breakout room |
| Port 3000 already in use | Another dev server is running | Stop it with Ctrl+C, or open the port Next.js suggests |
| `.env.local` shows up in GitHub Desktop's changes | `.gitignore` missing, or file misnamed (e.g. `.env.local.txt` on Windows) | Rename the file; confirm `.gitignore` lists `.env*.local` |
| `/api/health` says the key is not set, but it's in `.env.local` | Dev server started before the file was saved | Stop with Ctrl+C and run `npm run dev` again |
| `/api/health` works locally but not on Vercel | Key not added in Vercel, or added after the deploy | Add it in Vercel → Settings → Environment Variables, then **Redeploy** |
| Vercel build fails | Wrong root directory or framework preset | Root is the repo root; preset is **Next.js** |
| Vercel can't see the repo | GitHub access not granted to Vercel | Vercel → Add GitHub account → allow the repo |
| More than 10 minutes behind | Any of the above | Check out the `cp-0-deployed` branch, then publish and deploy from there |

## License

[MIT](LICENSE)
